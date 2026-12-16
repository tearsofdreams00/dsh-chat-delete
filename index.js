/**
 * Host half of the chat-delete plugin.
 *
 * Exposes one deletion operation to the Web UI over an owner-only POST route
 * and to the agent as the `delete_chat` tool. The operation archives and stops
 * a still-loaded chat before removing its JSONL artifact directory, so a
 * running agent cannot immediately write a replacement log.
 */

import os from 'node:os'

import {
  ChatDeleteError,
  collectTargetSessionIds,
  jsonlSessionDirectory,
  removeJsonlSession,
  removeProjectionCache,
} from './src/delete-chat.js'

/** Cordis services this plugin cannot work without. */
export const inject = ['sessionPersistence']

/** Exact route the browser half posts deletion requests to. */
export const ROUTE_PATH = '/chat-delete/delete'

/** Tool name the agent calls. */
export const TOOL_NAME = 'delete_chat'

const MAX_BODY_BYTES = 16 * 1024
const MAX_SESSION_ID_CHARS = 512

const TOOL_PARAMETERS = {
  type: 'object',
  properties: {
    session_id: {
      type: 'string',
      description: 'Exact id of the chat to delete permanently. Refuses the chat the tool call runs in.',
    },
  },
  required: ['session_id'],
  additionalProperties: false,
}

const TOOL_OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    deleted: { type: 'boolean' },
    session_id: { type: 'string' },
    deleted_session_ids: { type: 'array', items: { type: 'string' } },
    failed_session_ids: { type: 'array', items: { type: 'string' } },
  },
  required: ['deleted', 'session_id', 'deleted_session_ids', 'failed_session_ids'],
  additionalProperties: false,
}

/** @param {unknown} error @returns {string} human-readable failure text. */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

/** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} body */
function sendJson(res, status, body) {
  const text = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(text)
}

/**
 * Read a small JSON request body without buffering an unbounded upload.
 * @param {import('node:http').IncomingMessage} req - request stream.
 * @param {number} limit - maximum accepted bytes.
 * @returns {Promise<any>} parsed JSON body.
 */
function readJsonBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let settled = false
    const cleanup = () => {
      req.off('data', onData)
      req.off('end', onEnd)
      req.off('error', onError)
      req.off('aborted', onAborted)
    }
    const fail = (error) => {
      if (settled) return
      settled = true
      cleanup()
      req.resume()
      reject(error)
    }
    const onData = (chunk) => {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      size += bytes.length
      if (size > limit) {
        fail(new ChatDeleteError('body_too_large', `Request body exceeds ${limit} bytes.`))
        return
      }
      chunks.push(bytes)
    }
    const onEnd = () => {
      if (settled) return
      settled = true
      cleanup()
      const text = Buffer.concat(chunks).toString('utf8')
      if (text.trim().length === 0) {
        reject(new ChatDeleteError('invalid_request', 'Request body is required.'))
        return
      }
      try {
        resolve(JSON.parse(text))
      } catch (error) {
        reject(new ChatDeleteError('invalid_request', 'Request body must be valid JSON.', { cause: error }))
      }
    }
    const onError = (error) => fail(new ChatDeleteError('invalid_request', `Could not read the request body: ${messageOf(error)}`, { cause: error }))
    const onAborted = () => fail(new ChatDeleteError('invalid_request', 'The request was aborted.'))
    req.on('data', onData)
    req.on('end', onEnd)
    req.on('error', onError)
    req.on('aborted', onAborted)
  })
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host plugin context.
 */
export function apply(ctx) {
  const persistence = ctx.sessionPersistence

  /**
   * Permanently delete one chat and its hidden related histories.
   * @param {string} sessionId - chat identity.
   * @param {{ callerSessionId?: string, signal?: AbortSignal }} [options] - caller identity and cancellation.
   * @returns {Promise<{ rootSessionId: string, deletedSessionIds: string[], liveSessionIds: string[] }>} deletion receipt.
   */
  async function deleteChat(sessionId, options = {}) {
    if (typeof sessionId !== 'string' || sessionId.trim().length === 0 || sessionId.length > MAX_SESSION_ID_CHARS) {
      throw new ChatDeleteError('invalid_request', `sessionId must be a non-empty string of at most ${MAX_SESSION_ID_CHARS} characters.`)
    }
    if (options.callerSessionId !== undefined && options.callerSessionId === sessionId) {
      throw new ChatDeleteError('current_chat', 'The current chat cannot delete itself. Open another chat and try again.')
    }
    options.signal?.throwIfAborted?.()

    let snapshots
    try {
      snapshots = await persistence.list()
    } catch (error) {
      throw new ChatDeleteError('list_failed', `Could not read the stored chat list: ${messageOf(error)}`, { cause: error })
    }
    const snapshotById = new Map(snapshots.map(snapshot => [snapshot.header.id, snapshot]))
    const liveSessions = ctx.get('sessions')?.list() ?? []
    const liveAgents = ctx.get('agents')?.list() ?? []
    const liveSessionIds = new Set(liveSessions.map(session => session.id))
    const liveAgentIds = new Set(liveAgents.map(agent => agent.id))
    const headers = new Map()
    for (const snapshot of snapshots) headers.set(snapshot.header.id, snapshot.header)
    for (const session of liveSessions) headers.set(session.id, session.header)
    for (const agent of liveAgents) headers.set(agent.id, agent.session.header)
    if (!headers.has(sessionId)) {
      throw new ChatDeleteError('not_found', `Chat "${sessionId}" was not found in live sessions or stored history.`)
    }

    const targetIds = collectTargetSessionIds(headers.values(), sessionId)
    const isLive = targetId => liveSessionIds.has(targetId) || liveAgentIds.has(targetId)

    // Validate every persisted target before changing anything.
    for (const targetId of targetIds) {
      const snapshot = snapshotById.get(targetId)
      if (snapshot === undefined) continue
      jsonlSessionDirectory(snapshot.location)
    }

    const liveTargets = targetIds.filter(isLive)
    const archive = ctx.get('workspaceRegistry')
    if (liveTargets.length > 0 && archive === undefined) {
      throw new ChatDeleteError(
        'live_without_archive',
        'A loaded chat cannot be removed safely because the workspace registry is unavailable. Restart DSH and delete the chat again.',
      )
    }
    for (const targetId of liveTargets) {
      try {
        await archive.archiveSession(targetId, { stopActivity: true })
      } catch (error) {
        throw new ChatDeleteError(
          'archive_failed',
          `Could not stop and archive the loaded chat "${targetId}" before deleting it: ${messageOf(error)}`,
          { cause: error },
        )
      }
    }

    const deletedSessionIds = []
    const failures = []
    for (const targetId of targetIds) {
      const snapshot = snapshotById.get(targetId)
      if (snapshot === undefined) {
        // A live chat without a stored artifact is already gone from disk.
        deletedSessionIds.push(targetId)
        continue
      }
      try {
        await removeJsonlSession(snapshot.location)
        deletedSessionIds.push(targetId)
      } catch (error) {
        failures.push({ id: targetId, message: messageOf(error) })
      }
    }

    for (const targetId of deletedSessionIds) {
      await removeProjectionCache(targetId, { env: process.env, home: os.homedir() })
    }

    // The Session list is Host-pushed; connected clients drop removed rows.
    // Announcement covers every removed target even when a later one failed.
    for (const targetId of deletedSessionIds) ctx.emit('api-session/removed', targetId)

    const rootFailure = failures.find(failure => failure.id === sessionId)
    if (rootFailure !== undefined) {
      throw new ChatDeleteError(
        'delete_failed',
        `Could not delete the stored chat "${sessionId}": ${rootFailure.message}`,
      )
    }

    return {
      rootSessionId: sessionId,
      deletedSessionIds,
      failedSessionIds: failures.map(failure => failure.id),
      liveSessionIds: liveTargets,
    }
  }

  const routeHandler = async (req, res, peer) => {
    if (peer?.principal?.kind !== 'owner') {
      sendJson(res, 403, { ok: false, code: 'forbidden', message: 'Only the owner of this DSH host can delete chats.' })
      return
    }
    if (req.method !== 'POST') {
      res.writeHead(405, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        allow: 'POST',
      })
      res.end(JSON.stringify({ ok: false, code: 'invalid_request', message: 'Use POST for chat deletion.' }))
      return
    }
    try {
      const payload = await readJsonBody(req, MAX_BODY_BYTES)
      const sessionId = payload?.sessionId
      if (typeof sessionId !== 'string' || sessionId.length === 0) {
        throw new ChatDeleteError('invalid_request', 'sessionId is required.')
      }
      const result = await deleteChat(sessionId)
      sendJson(res, 200, {
        ok: true,
        deletedSessionIds: result.deletedSessionIds,
        failedSessionIds: result.failedSessionIds,
      })
    } catch (error) {
      const known = error instanceof ChatDeleteError
      const code = known ? error.code : 'internal'
      const status = code === 'not_found' ? 404
        : code === 'body_too_large' ? 413
          : code === 'delete_failed' || code === 'archive_failed' || code === 'list_failed' || code === 'internal' ? 500
            : 400
      if (!known) ctx.logger?.warn?.(`chat-delete: ${messageOf(error)}`)
      sendJson(res, status, { ok: false, code, message: messageOf(error) })
    }
  }

  const tool = {
    name: TOOL_NAME,
    description:
      'Permanently delete one chat and its stored conversation history from disk. '
      + 'Use only when the user explicitly asks to delete a chat. Idle chats are removed immediately; '
      + 'a running chat is stopped and archived first. Refuses the chat the tool call runs in.',
    parameters: TOOL_PARAMETERS,
    output: {
      schema: TOOL_OUTPUT_SCHEMA,
      render(_args, value) {
        const ids = Array.isArray(value.deleted_session_ids) ? value.deleted_session_ids : []
        const related = ids.length - 1
        const failed = Array.isArray(value.failed_session_ids) ? value.failed_session_ids.length : 0
        const base = related > 0
          ? `Deleted chat ${value.session_id} and ${related} hidden related session${related === 1 ? '' : 's'}.`
          : `Deleted chat ${value.session_id}.`
        return [{
          type: 'text',
          text: failed > 0 ? `${base} Could not remove ${failed} hidden related session${failed === 1 ? '' : 's'}.` : base,
        }]
      },
    },
    async execute(args, exec) {
      if (args === null || typeof args !== 'object' || Array.isArray(args)) {
        throw new Error('session_id is required.')
      }
      const sessionId = args.session_id
      if (typeof sessionId !== 'string' || sessionId.length === 0) {
        throw new Error('session_id must be a non-empty string.')
      }
      const result = await deleteChat(sessionId, {
        callerSessionId: exec?.agent?.id,
        signal: exec?.signal,
      })
      return {
        deleted: true,
        session_id: result.rootSessionId,
        deleted_session_ids: result.deletedSessionIds,
        failed_session_ids: result.failedSessionIds,
      }
    },
  }

  ctx.inject(['tools'], (toolCtx) => {
    toolCtx.effect(() => toolCtx.tools.register(tool), 'chat-delete: delete_chat tool')
  })

  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: ROUTE_PATH,
      auth: 'required',
      handler: routeHandler,
    }), 'chat-delete: delete route')
  })
}
