// Repeat an action until it succeeds, waiting longer after every failure.
//
// For what the server needs at its start and that may start later than the
// server does: after a power cut the whole cluster comes up at once, and a
// connection tried a single time stayed refused until somebody restarted it.
export async function retryUntilDone(action, {
  firstDelayMs = 1000,
  maxDelayMs = 15000,
  onFailure = () => {},
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms)),
} = {}) {
  let delayMs = firstDelayMs
  for (;;) {
    try {
      return await action()
    } catch (err) {
      onFailure(err, delayMs)
      await sleep(delayMs)
      delayMs = Math.min(delayMs * 2, maxDelayMs)
    }
  }
}
