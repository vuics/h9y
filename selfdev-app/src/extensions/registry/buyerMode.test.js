import test from 'node:test'
import assert from 'node:assert/strict'

import { isPlatformAdmin, procurementAppHref, procurementOnly } from './buyerMode.js'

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

test('the procurement operator keeps the platform without the admin role', () => {
  const operator = { email: 'operator@example.invalid', roles: ['user'] }
  const capability = { serviceAvailable: true, platformAccess: true }
  assert.equal(procurementOnly({ user: operator, activation: { state: 'active' }, capability }), false)
  // A buyer of an organization is held to purchases by the service.
  assert.equal(procurementOnly({ user: buyer, activation: { state: 'active' }, capability: { serviceAvailable: true, platformAccess: false } }), true)
  // While the service is down its last word is unknown: a buyer stays a buyer.
  assert.equal(procurementOnly({ user: buyer, activation: { state: 'service-unavailable' }, capability: { serviceAvailable: false } }), true)
})

test('a user without access to purchases keeps the platform', () => {
  assert.equal(procurementOnly({ user: buyer, activation: { state: 'permission-denied' } }), false)
  assert.equal(procurementOnly({ user: buyer, activation: { state: 'build-unavailable' } }), false)
  assert.equal(procurementOnly({ user: buyer, activation: undefined }), false)
  assert.equal(procurementOnly({ user: null, activation: { state: 'active' } }), false)
})

test('a procurement link opens the same page in the procurement app', () => {
  assert.equal(procurementAppHref('https://prc.example/', '/procurement/cards/42', '?tab=rfq'), 'https://prc.example/procurement/cards/42?tab=rfq')
  assert.equal(procurementAppHref('https://prc.example', '/dash'), 'https://prc.example/procurement')
})

test('without a procurement app the workspace stays here', () => {
  assert.equal(procurementAppHref('', '/procurement/cards/42'), '')
})
