import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { randomUUID } from 'node:crypto'

import { apply, ROUTE_PATH, TOOL_NAME } from '../index.js'
import {
  collectTargetSessionIds,
  jsonlSessionDirectory,
  removeProjectionCache,
} from '../src/delete-chat.js'

async function makeTemp(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'chat-delete-test-'))
  t.after(async () => { await rm(root, { recursive: true, force: true }) })
  return root
}

async function makeSessionArtifact(root, id) {
  const dir = path.join(root, 'project', id)
  await mkdir(dir, { recursive: true })
  const file = path.join(dir, 'session.v4.jsonl.zstd')
  await writeFile(file, 'log')
  await writeFile(path.join(dir, 'session.lock'), '')
  return { dir, location: { kind: 'jsonl', path: file } }
}

function snapshot(id, location, extra = {}) {
  return {
    header: { id, cwd: '/tmp/project', ...extra },
    location,
  }
}

function createHarness({ snapshots = [], sessions = [], agents = [], archive = true } = {}) {
  const emitted = []
  const archived = []
  const tools = new Map()
  const routes = new Map()
  const services = {
    sessions: { list: () => sessions },
    agents: { list: () => agents },
    workspaceRegistry: archive
      ? {
          archiveSession: async (id, options) => {
            archived.push({ id, options })
          },
        }
      : undefined,
  }
  const ctx = {
    sessionPersistence: { list: async () => snapshots },
    get: name => services[name],
    emit: (...args) => emitted.push(args),
    logger: { warn: () => {} },
    effect: fn => {
      const disposer = fn()
      return disposer
    },
    inject(dependencies, callback) {
      callback({
        tools: {
          register: definition => {
            tools.set(definition.name, definition)
            return () => tools.delete(definition.name)
          },
        },
        webServer: {
          register: route => {
            routes.set(route.path, route)
            return () => routes.delete(route.path)
          },
        },
        effect: fn => fn(),
      })
    },
  }
  apply(ctx)
  return { emitted, archived, tools, routes, services }
}

function mockResponse() {
  return {
    status: 0,
    headers: {},
    body: '',
    writeHead(status, headers) {
      this.status = status
      this.headers = headers
    },
    end(text) {
      this.body = text
    },
  }
}

function mockRequest(method, body) {
  const request = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
  request.method = method
  request.headers = { 'content-type': 'application/json' }
  return request
}

async function exists(file) {
  try {
    await stat(file)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

test('collectTargetSessionIds keeps the root and hidden descendants only', () => {
  const headers = [
    { id: 'root' },
    { id: 'sub', parentSession: 'root', origin: 'subagent' },
    { id: 'side', parentSession: 'root', origin: 'side' },
    { id: 'fork', parentSession: 'root' },
    { id: 'grand', parentSession: 'sub', origin: 'subagent' },
    { id: 'other' },
  ]
  assert.deepEqual(collectTargetSessionIds(headers, 'root'), ['root', 'sub', 'side', 'grand'])
  assert.deepEqual(collectTargetSessionIds(headers, 'fork'), ['fork'])
})

test('jsonlSessionDirectory accepts only canonical absolute JSONL artifacts', () => {
  const accepted = jsonlSessionDirectory({ kind: 'jsonl', path: '/data/sessions/project/id/session.v4.jsonl.zstd' })
  assert.equal(accepted, '/data/sessions/project/id')
  assert.equal(jsonlSessionDirectory({ kind: 'jsonl', path: '/data/sessions/project/id/session.jsonl' }), '/data/sessions/project/id')
  assert.throws(() => jsonlSessionDirectory({ kind: 'sqlite' }), /does not expose/)
  assert.throws(() => jsonlSessionDirectory({ kind: 'jsonl', path: 'relative/session.v4.jsonl.zstd' }), /absolute/)
  assert.throws(() => jsonlSessionDirectory({ kind: 'jsonl', path: '/data/sessions/project/id/other.bin' }), /unexpected/)
  assert.throws(() => jsonlSessionDirectory({ kind: 'jsonl', path: '/session.v4.jsonl.zstd' }), /filesystem root/)
})

test('removeProjectionCache removes a matching cache record and ignores absence', async (t) => {
  const home = await makeTemp(t)
  const id = `session-${randomUUID()}`
  const sessionsDir = path.join(home, 'storages', 'session_projcache', 'sessions')
  await mkdir(sessionsDir, { recursive: true })
  const cacheFile = path.join(sessionsDir, `${id}.json`)
  await writeFile(cacheFile, '{}')
  assert.equal(await removeProjectionCache(id, { env: { DSH_HOME: home }, home }), true)
  assert.equal(await exists(cacheFile), false)
  assert.equal(await removeProjectionCache(id, { env: { DSH_HOME: home }, home }), false)
  assert.equal(await removeProjectionCache('../escape', { env: { DSH_HOME: home }, home }), false)
})

test('the delete_chat tool removes a cold chat and its hidden related histories', async (t) => {
  const root = await makeTemp(t)
  process.env.DSH_HOME = root
  t.after(() => { delete process.env.DSH_HOME })
  const rootId = `session-${randomUUID()}`
  const subId = `session-${randomUUID()}`
  const sideId = `session-${randomUUID()}`
  const forkId = `session-${randomUUID()}`
  const rootArtifact = await makeSessionArtifact(root, rootId)
  const subArtifact = await makeSessionArtifact(root, subId)
  const sideArtifact = await makeSessionArtifact(root, sideId)
  const forkArtifact = await makeSessionArtifact(root, forkId)
  const harness = createHarness({
    snapshots: [
      snapshot(rootId, rootArtifact.location),
      snapshot(subId, subArtifact.location, { parentSession: rootId, origin: 'subagent' }),
      snapshot(sideId, sideArtifact.location, { parentSession: rootId, origin: 'side' }),
      snapshot(forkId, forkArtifact.location, { parentSession: rootId }),
    ],
  })
  const tool = harness.tools.get(TOOL_NAME)
  assert.ok(tool, 'tool is registered')
  const result = await tool.execute({ session_id: rootId }, {
    agent: { id: 'caller-session' },
    signal: new AbortController().signal,
  })
  assert.equal(result.deleted, true)
  assert.equal(result.session_id, rootId)
  assert.deepEqual(new Set(result.deleted_session_ids), new Set([rootId, subId, sideId]))
  assert.deepEqual(result.failed_session_ids, [])
  assert.equal(await exists(rootArtifact.dir), false)
  assert.equal(await exists(subArtifact.dir), false)
  assert.equal(await exists(sideArtifact.dir), false)
  assert.equal(await exists(forkArtifact.dir), true)
  assert.deepEqual(harness.archived, [])
  const removed = harness.emitted.filter(([event]) => event === 'api-session/removed').map(([, id]) => id)
  assert.deepEqual(new Set(removed), new Set([rootId, subId, sideId]))
  const rendered = tool.output.render({ session_id: rootId }, result)
  assert.match(rendered[0].text, /2 hidden related sessions/)
  const partial = tool.output.render({ session_id: rootId }, { ...result, failed_session_ids: [subId] })
  assert.match(partial[0].text, /Could not remove 1 hidden related session/)
})

test('delete_chat refuses to delete the calling chat', async (t) => {
  const root = await makeTemp(t)
  const id = `session-${randomUUID()}`
  const artifact = await makeSessionArtifact(root, id)
  const harness = createHarness({ snapshots: [snapshot(id, artifact.location)] })
  await assert.rejects(
    harness.tools.get(TOOL_NAME).execute({ session_id: id }, {
      agent: { id },
      signal: new AbortController().signal,
    }),
    /cannot delete itself/,
  )
  assert.equal(await exists(artifact.dir), true)
  assert.deepEqual(harness.emitted, [])
})

test('the owner-only route deletes a live chat after stopping and archiving it', async (t) => {
  const root = await makeTemp(t)
  process.env.DSH_HOME = root
  t.after(() => { delete process.env.DSH_HOME })
  const id = `session-${randomUUID()}`
  const artifact = await makeSessionArtifact(root, id)
  const header = { id, cwd: '/tmp/project' }
  const session = { id, header }
  const agent = { id, session }
  const harness = createHarness({
    snapshots: [snapshot(id, artifact.location)],
    sessions: [session],
    agents: [agent],
  })
  const route = harness.routes.get(ROUTE_PATH)
  assert.ok(route, 'route is registered')
  assert.equal(route.auth, 'required')
  const request = mockRequest('POST', { sessionId: id })
  const response = mockResponse()
  await route.handler(request, response)
  assert.equal(response.status, 403)
  assert.equal(await exists(artifact.dir), true)

  const ownerRequest = mockRequest('POST', { sessionId: id })
  const ownerResponse = mockResponse()
  await route.handler(ownerRequest, ownerResponse, { principal: { kind: 'owner' } })
  assert.equal(ownerResponse.status, 200)
  const payload = JSON.parse(ownerResponse.body)
  assert.equal(payload.ok, true)
  assert.deepEqual(payload.deletedSessionIds, [id])
  assert.deepEqual(payload.failedSessionIds, [])
  assert.deepEqual(harness.archived, [{ id, options: { stopActivity: true } }])
  assert.equal(await exists(artifact.dir), false)
  assert.deepEqual(harness.emitted, [['api-session/removed', id]])
})

test('the route rejects a wrong method without deleting', async (t) => {
  const root = await makeTemp(t)
  const id = `session-${randomUUID()}`
  const artifact = await makeSessionArtifact(root, id)
  const harness = createHarness({ snapshots: [snapshot(id, artifact.location)] })
  const response = mockResponse()
  await harness.routes.get(ROUTE_PATH).handler(
    mockRequest('GET'),
    response,
    { principal: { kind: 'owner' } },
  )
  assert.equal(response.status, 405)
  assert.equal(await exists(artifact.dir), true)
})

test('a backend without a file location fails before any mutation', async (t) => {
  const root = await makeTemp(t)
  const id = `session-${randomUUID()}`
  const artifact = await makeSessionArtifact(root, id)
  const harness = createHarness({
    snapshots: [{ header: { id, cwd: '/tmp/project' }, location: { kind: 'sqlite' } }],
    sessions: [{ id, header: { id, cwd: '/tmp/project' } }],
  })
  await assert.rejects(
    harness.tools.get(TOOL_NAME).execute({ session_id: id }, {
      agent: { id: 'caller' },
      signal: new AbortController().signal,
    }),
    /does not expose/,
  )
  assert.deepEqual(harness.archived, [])
  assert.equal(await exists(artifact.dir), true)
})

test('a live chat without the workspace registry is not deleted', async (t) => {
  const root = await makeTemp(t)
  const id = `session-${randomUUID()}`
  const artifact = await makeSessionArtifact(root, id)
  const header = { id, cwd: '/tmp/project' }
  const harness = createHarness({
    snapshots: [snapshot(id, artifact.location)],
    sessions: [{ id, header, }],
    archive: false,
  })
  await assert.rejects(
    harness.tools.get(TOOL_NAME).execute({ session_id: id }, {
      agent: { id: 'caller' },
      signal: new AbortController().signal,
    }),
    /workspace registry is unavailable/,
  )
  assert.equal(await exists(artifact.dir), true)
  assert.deepEqual(harness.emitted, [])
})

test('a live-only chat with no stored log is archived and announced', async (t) => {
  const root = await makeTemp(t)
  process.env.DSH_HOME = root
  t.after(() => { delete process.env.DSH_HOME })
  const id = `session-${randomUUID()}`
  const header = { id, cwd: '/tmp/project' }
  const session = { id, header }
  const harness = createHarness({ sessions: [session], agents: [{ id, session }] })
  const result = await harness.tools.get(TOOL_NAME).execute({ session_id: id }, {
    agent: { id: 'caller' },
    signal: new AbortController().signal,
  })
  assert.deepEqual(result.deleted_session_ids, [id])
  assert.deepEqual(harness.archived, [{ id, options: { stopActivity: true } }])
  assert.deepEqual(harness.emitted, [['api-session/removed', id]])
})
