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

export function procurementOnly({ user, activation }) {
  return Boolean(user?.email) && !isPlatformAdmin(user) && PROCUREMENT_GRANTED.has(activation?.state)
}

/** Where a buyer lands instead of a platform page. */
export const PROCUREMENT_HOME = '/procurement'
