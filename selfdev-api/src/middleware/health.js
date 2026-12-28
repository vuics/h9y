// What Kubernetes asks the server. Mounted before every other middleware: the
// answers need no session, and a session is the thing that may be missing.

const PING_TIMEOUT_MS = 2000

const withTimeout = (promise, ms) => {
  let timer
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms) }),
  ]).finally(() => clearTimeout(timer))
}

// Alive while it answers at all. The database is not asked: restarting the
// server does not bring a database back, and would only add a crash loop to
// its outage.
export const live = (req, res) => res.json({ status: 'ok' })

// Ready when both of its MongoDB connections answer: the models' and the
// sessions'. In the outage of 28.12.2026 the first had recovered and the
// second had not, so everyone signed in got a 500 from a server that looked up.
export const ready = ({ checks, timeoutMs = PING_TIMEOUT_MS }) => async (req, res) => {
  const results = await Promise.all(Object.entries(checks).map(async ([name, check]) => {
    try {
      await withTimeout(Promise.resolve().then(check), timeoutMs)
      return [name, true]
    } catch {
      return [name, false]
    }
  }))
  const ok = results.every(([, passed]) => passed)
  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'unavailable',
    ...Object.fromEntries(results),
  })
}
