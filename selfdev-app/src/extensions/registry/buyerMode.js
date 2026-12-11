/** Procurement-only mode: a buyer who came for purchases sees purchases.
 *
 * Asked for by a laboratory pilot on 10.12.2026: the platform's tabs (панель,
 * чат, карта, омни, данные) mean nothing to a person who buys reagents, and
 * they were the first thing such a person saw after signing in.
 *
 * No new flag: a platform administrator carries the `admin` role on the user
 * (the same role `Secret` routes and the API's `check-auth` read); anyone else
 * with access to the procurement section is a buyer. A procurement service
 * restarting does not turn a buyer back into a platform user for a minute.
 */
export const isPlatformAdmin = user => Array.isArray(user?.roles) && user.roles.includes('admin')

const PROCUREMENT_GRANTED = new Set(['active', 'service-unavailable'])

/** The procurement service lets this person use the platform too.
 *
 * Its operator (PROCUREMENT_SUPERADMINS) works across organizations and keeps
 * the platform; so does anyone it has added to no organization. Only an answer
 * from a running service counts: while it restarts, a buyer stays a buyer.
 * The API guard (selfdev-api middleware/platform-access.js) reads the same flag.
 */
const platformAllowed = capability =>
  capability?.serviceAvailable !== false && capability?.platformAccess === true

export function procurementOnly({ user, activation, capability }) {
  return Boolean(user?.email) &&
    !isPlatformAdmin(user) &&
    !platformAllowed(capability) &&
    PROCUREMENT_GRANTED.has(activation?.state)
}

/** Where a buyer lands instead of a platform page. */
export const PROCUREMENT_HOME = '/procurement'

/** The same page in the procurement app, when there is one (conf.procurementApp).
 *
 * Keeps old links working after the move: /procurement/cards/42?x=1 on the
 * platform opens /procurement/cards/42?x=1 there. Empty when the workspace
 * still lives in this app.
 */
export function procurementAppHref(appUrl, path = PROCUREMENT_HOME, search = '') {
  const base = String(appUrl || '').replace(/\/$/, '')
  if (!base) return ''
  const local = String(path || '').startsWith(PROCUREMENT_HOME) ? path : PROCUREMENT_HOME
  return `${base}${local}${search || ''}`
}
