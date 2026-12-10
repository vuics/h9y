import test from 'node:test'
import assert from 'node:assert/strict'

import { isPlatformAdmin, procurementOnly } from './buyerMode.js'

const buyer = { email: 'buyer@example.invalid', roles: ['user'] }
const admin = { email: 'admin@example.invalid', roles: ['user', 'admin'] }

test('a buyer with access to purchases sees only purchases', () => {
  assert.equal(procurementOnly({ user: buyer, activation: { state: 'active' } }), true)
  // A restart of the procurement service does not show a buyer the platform.
  assert.equal(procurementOnly({ user: buyer, activation: { state: 'service-unavailable' } }), true)
})

test('an administrator sees the whole platform as before', () => {
  assert.equal(isPlatformAdmin(admin), true)
  assert.equal(procurementOnly({ user: admin, activation: { state: 'active' } }), false)
})

test('a user without access to purchases keeps the platform', () => {
  assert.equal(procurementOnly({ user: buyer, activation: { state: 'permission-denied' } }), false)
  assert.equal(procurementOnly({ user: buyer, activation: { state: 'build-unavailable' } }), false)
  assert.equal(procurementOnly({ user: buyer, activation: undefined }), false)
  assert.equal(procurementOnly({ user: null, activation: { state: 'active' } }), false)
})
