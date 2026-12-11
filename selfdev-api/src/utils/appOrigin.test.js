import test from 'node:test'
import assert from 'node:assert/strict'
import conf from '../conf.js'
import { resetOrigin } from '../utils/appOrigin.js'

test('the reset link returns to a whitelisted app the request came from', () => {
  const allowed = conf.cors.whitelist[0]
  assert.equal(resetOrigin({ headers: { origin: allowed } }), allowed)
})

test('an unknown or missing origin falls back to the platform app', () => {
  assert.equal(resetOrigin({ headers: { origin: 'https://evil.example' } }), conf.webApp.origin)
  assert.equal(resetOrigin({ headers: {} }), conf.webApp.origin)
})
