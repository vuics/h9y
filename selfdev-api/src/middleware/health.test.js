import test from 'node:test'
import assert from 'node:assert/strict'

import { live, ready } from './health.js'

const response = () => ({
  code: 200,
  status(code) { this.code = code; return this },
  json(body) { this.body = body; return this },
})

test('ready when every connection answers', async () => {
  const res = response()
  await ready({ checks: { db: async () => {}, sessions: async () => {} } })({}, res)
  assert.equal(res.code, 200)
  assert.deepEqual(res.body, { status: 'ok', db: true, sessions: true })
})

test('not ready when the sessions are not connected, though the models are', async () => {
  const res = response()
  await ready({ checks: { db: async () => {}, sessions: () => { throw new Error('refused') } } })({}, res)
  assert.equal(res.code, 503)
  assert.deepEqual(res.body, { status: 'unavailable', db: true, sessions: false })
})

test('a connection that never answers counts as not ready', async () => {
  const res = response()
  await ready({ checks: { db: () => new Promise(() => {}) }, timeoutMs: 10 })({}, res)
  assert.equal(res.code, 503)
})

test('alive without asking the database', () => {
  const res = response()
  live({}, res)
  assert.equal(res.code, 200)
})
