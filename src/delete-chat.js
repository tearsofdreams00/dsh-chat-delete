/**
 * Filesystem-facing helpers for permanent chat deletion.
 *
 * DSH 0.3.0-rc.2 exposes no session-deletion API, so the plugin removes the
 * session-owned JSONL artifact directory itself. Every path comes from the
 * mounted persistence backend's snapshot location and is validated before
 * anything is removed.
 */

import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** Stable, user-visible failure classification for deletion and its routes. */
export class ChatDeleteError extends Error {
  /**
   * @param {string} code - stable failure code.
   * @param {string} message - human-readable reason.
   * @param {{ cause?: unknown }} [options] - optional underlying error.
   */
  constructor(code, message, options) {
    super(message, options)
    this.name = 'ChatDeleteError'
    this.code = code
  }
}

/** Canonical generation log filenames written by the JSONL persistence backend. */
const JSONL_SESSION_LOG = /^session(?:\.v\d+)?\.jsonl(?:\.zstd)?$/

/**
 * Collect the chat plus hidden subagent/side histories rooted at it.
 * Concrete forks are independent chats even when they record a parent, so
 * only `subagent` and `side` origins belong to the deleted chat.
 * @param {Iterable<{ id?: unknown, parentSession?: unknown, origin?: unknown }>} headers - every known session header.
 * @param {string} rootId - chat the user asked to delete.
 * @returns {string[]} root first, then its hidden descendants in header order.
 */
export function collectTargetSessionIds(headers, rootId) {
  const all = []
  for (const header of headers) {
    if (header !== null && typeof header === 'object' && typeof header.id === 'string') all.push(header)
  }
  const ordered = [rootId]
  const ids = new Set(ordered)
  let grew = true
  while (grew) {
    grew = false
    for (const header of all) {
      if (ids.has(header.id)) continue
      if (typeof header.parentSession !== 'string' || !ids.has(header.parentSession)) continue
      if (header.origin !== 'subagent' && header.origin !== 'side') continue
      ids.add(header.id)
      ordered.push(header.id)
      grew = true
    }
  }
  return ordered
}

/**
 * Resolve and validate the session-owned directory of a JSONL artifact.
 * @param {{ kind?: unknown, path?: unknown } | undefined} location - persistence snapshot location.
 * @returns {string} absolute session-owned directory safe to remove recursively.
 */
export function jsonlSessionDirectory(location) {
  if (location === undefined || location === null || location.kind !== 'jsonl') {
    throw new ChatDeleteError(
      'unsupported_backend',
      `Chat storage backend "${String(location?.kind ?? 'unknown')}" does not expose a JSONL file location.`,
    )
  }
  if (typeof location.path !== 'string' || !path.isAbsolute(location.path)) {
    throw new ChatDeleteError('delete_failed', 'The stored chat location is not an absolute file path.')
  }
  if (!JSONL_SESSION_LOG.test(path.basename(location.path))) {
    throw new ChatDeleteError('delete_failed', `Refusing to delete unexpected session artifact "${path.basename(location.path)}".`)
  }
  const directory = path.dirname(location.path)
  if (directory === path.dirname(directory)) {
    throw new ChatDeleteError('delete_failed', 'Refusing to delete a filesystem root as a chat directory.')
  }
  return directory
}

/**
 * Remove the session-owned artifact directory holding the log, its retained
 * format generations, and the writer lock file.
 * @param {{ kind?: unknown, path?: unknown }} location - persistence snapshot location.
 * @param {typeof fs.rm} [rm] - injectable removal for tests.
 * @returns {Promise<void>} resolves when the directory is gone or was already gone.
 */
export async function removeJsonlSession(location, rm = fs.rm) {
  const directory = jsonlSessionDirectory(location)
  try {
    await rm(directory, { recursive: true, force: true })
  } catch (error) {
    throw new ChatDeleteError(
      'delete_failed',
      `Could not remove the stored chat directory: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    )
  }
}

/**
 * Candidate projection-cache files for one session in the default home layout.
 * @param {string} sessionId - stored session identity.
 * @param {NodeJS.ProcessEnv} env - environment carrying an optional DSH_HOME.
 * @param {string} home - user's home directory fallback.
 * @returns {string[]} existing-layout candidates; empty for an unsafe filename.
 */
export function projectionCacheCandidates(sessionId, env = process.env, home = os.homedir()) {
  if (typeof sessionId !== 'string' || sessionId.length === 0 || sessionId.length > 200) return []
  if (!/^[A-Za-z0-9._-]+$/.test(sessionId) || sessionId === '.' || sessionId === '..') return []
  const dshHome = typeof env.DSH_HOME === 'string' && env.DSH_HOME.length > 0 ? env.DSH_HOME : path.join(home, '.dsh')
  return [path.join(dshHome, 'storages', 'session_projcache', 'sessions', `${sessionId}.json`)]
}

/**
 * Best-effort removal of the derived projection checkpoint for a deleted chat.
 * The session log is authoritative; a stale cache record is inert without it.
 * @param {string} sessionId - stored session identity.
 * @param {object} [options] - override environment or removal primitive for tests.
 * @returns {Promise<boolean>} true when a cache file was removed.
 */
export async function removeProjectionCache(sessionId, options = {}) {
  const unlink = options.unlink ?? fs.unlink
  const candidates = projectionCacheCandidates(sessionId, options.env, options.home)
  let removed = false
  for (const candidate of candidates) {
    try {
      await unlink(candidate)
      removed = true
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        // Cache cleanup is best effort; deletion of the log itself already succeeded.
      }
    }
  }
  return removed
}
