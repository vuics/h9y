import conf from '../conf.js'
import { procurementCapability } from '../routes/extensions.js'
import { warn } from '../services.js'

/** Workspace-only people reach their workspace and nothing else of the platform.
 *
 * An extension may answer `platformAccess: false` for a person it serves: they
 * signed in for that extension's workspace (an organization's buyer, say), not
 * to build agents. Hiding the platform's menu from them is not enough, because
 * the session cookie they hold opens every platform endpoint; this guard is
 * where the refusal actually happens.
 *
 * Platform administrators are never held. Requests with no session user pass
 * through untouched: bearer keys (agents, integrations) are checked by their
 * own routes, and anonymous routes refuse on their own.
 */

// What a workspace-only person still needs: signing in and out, password
// recovery, the availability check every app makes on load, their profile and
// own settings (interface language), the chat with the workspace's agent, the
// extension list, and the extension's own gateway (added per extension below).
const ALWAYS_ALLOWED = [
  '/v1/login',
  '/v1/logout',
  '/v1/forgot',
  '/v1/reset',
  '/v1/available',
  '/v1/profile',
  '/v1/settings',
  '/v1/xmpp',
  '/v1/extensions',
]

const underPrefix = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`)

export function isAllowedForWorkspaceOnly(path, extensionIds = []) {
  const prefixes = [...ALWAYS_ALLOWED, ...extensionIds.map(id => `/v1/${id}`)]
  return prefixes.some(prefix => underPrefix(path, prefix))
}

export const isPlatformAdmin = user => Array.isArray(user?.roles) && user.roles.includes('admin')

// One capability check per person per minute, not per request. A failed check
// keeps the last answer, so a redeploy of the extension service neither locks
// buyers into the platform nor locks platform users out of it.
const TTL_MS = 60 * 1000
const cache = new Map()

async function workspaceOnlyExtensions(req) {
  const key = String(req.user._id)
  const now = Date.now()
  const cached = cache.get(key)
  if (cached && now - cached.at < TTL_MS) return cached.ids

  const capability = await procurementCapability(req)
  if (capability.serviceAvailable === false) {
    if (cached) return cached.ids
    warn('platform-access: extension unavailable, no previous answer for user', key)
    return []
  }
  const ids = capability.enabled && capability.platformAccess === false ? [capability.id] : []
  cache.set(key, { ids, at: now })
  return ids
}

export function platformAccessGuard({ resolve = workspaceOnlyExtensions } = {}) {
  return async (req, res, next) => {
    if (!conf.platformAccess.guard) return next()
    if (!req.user || typeof req.isAuthenticated !== 'function' || !req.isAuthenticated()) return next()
    if (isPlatformAdmin(req.user)) return next()
    if (!req.path.startsWith('/v1/')) return next()
    try {
      const ids = await resolve(req)
      if (!ids.length || isAllowedForWorkspaceOnly(req.path, ids)) return next()
      return res.status(403).json({
        result: 'error',
        code: 'WORKSPACE_ONLY',
        message: 'This account works in its workspace only',
      })
    } catch (error) {
      return next(error)
    }
  }
}

export function clearPlatformAccessCache() {
  cache.clear()
}
