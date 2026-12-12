// What a log line may show of a configuration or a document: everything but
// its secrets. A key that names a secret loses its value, and a URL keeps its
// host but not the user:password in it. Deleting secrets by hand, one key at a
// time, missed every one added later (an Arango password, the procurement
// service token and the files upload secret were printed at every start).

const SECRET_KEY = /pass(word|wd)?$|passphrase|secret|token$|key$|credential|unseal|sshusername/i
const URL_CREDENTIALS = /(\b[a-z][a-z0-9+.-]*:\/\/)[^/\s:@]+:[^/\s@]+@/gi

export const REDACTED = '***'

export function redactSecrets (value, seen = new WeakSet()) {
  if (typeof value === 'string') {
    return value.replace(URL_CREDENTIALS, `$1${REDACTED}@`)
  }
  if (value === null || typeof value !== 'object') {
    return value
  }
  if (seen.has(value)) {
    return '[Circular]'
  }
  seen.add(value)
  if (Array.isArray(value)) {
    return value.map(item => redactSecrets(item, seen))
  }
  if (value instanceof Date || value instanceof RegExp) {
    return value
  }
  const out = {}
  for (const [key, item] of Object.entries(value)) {
    out[key] = SECRET_KEY.test(key) && item !== undefined && item !== null && item !== ''
      ? REDACTED
      : redactSecrets(item, seen)
  }
  return out
}
