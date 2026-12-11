import conf from '../conf.js'

/** Where the reset link sends the person: back to the app they asked from.
 *
 * Several apps sign in against this API (the platform, the procurement app),
 * and a buyer sent to the platform to reset a password lands somewhere they
 * cannot use. Only an origin on the CORS whitelist is honoured, so the link
 * can never point outside the installation's own sites.
 */
export function resetOrigin(req) {
  const origin = String(req?.headers?.origin || '')
  return origin && conf.cors.whitelist.includes(origin) ? origin : conf.webApp.origin
}
