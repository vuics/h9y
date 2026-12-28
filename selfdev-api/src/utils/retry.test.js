import test from 'node:test'
import assert from 'node:assert/strict'

import { retryUntilDone } from './retry.js'

test('repeats a refused action until it succeeds, waiting longer each time', async () => {
  const waits = []
  let calls = 0
  const result = await retryUntilDone(async () => {
    calls += 1
    if (calls < 5) throw new Error('ECONNREFUSED')
    return 'connected'
  }, { firstDelayMs: 1000, maxDelayMs: 3000, sleep: async ms => { waits.push(ms) } })
  assert.equal(result, 'connected')
  assert.deepEqual(waits, [1000, 2000, 3000, 3000])
})

test('does not repeat an action that succeeded', async () => {
  let calls = 0
  await retryUntilDone(async () => { calls += 1 }, { sleep: async () => assert.fail('waited') })
  assert.equal(calls, 1)
})
