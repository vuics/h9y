import test from 'node:test'
import assert from 'node:assert/strict'

import {
  isPlatformAdmin, procurementAppHref, procurementOnly,
  readRememberedPlatformAccess, rememberPlatformAccess,
} from './buyerMode.js'

const buyer = { email: 'buyer@example.invalid', roles: ['user'] }
const admin = { email: 'admin@example.invalid', roles: ['user', 'admin'] }

test('a buyer with access to purchases sees only purchases', () => {
  const held = { serviceAvailable: true, platformAccess: false }
  assert.equal(procurementOnly({ user: buyer, activation: { state: 'active' }, capability: held }), true)
  // A restart of the procurement service does not show a known buyer the platform.
  assert.equal(procurementOnly({ user: buyer, activation: { state: 'service-unavailable' }, capability: { serviceAvailable: false }, remembered: false }), true)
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
})

test('a service restart keeps the last answer, and with none keeps the platform open', () => {
  const down = { activation: { state: 'service-unavailable' }, capability: { serviceAvailable: false } }
  // A buyer seen before stays a buyer; the operator seen before keeps the platform.
  assert.equal(procurementOnly({ user: buyer, ...down, remembered: false }), true)
  assert.equal(procurementOnly({ user: buyer, ...down, remembered: true }), false)
  // Nobody to remember: like the API guard, the platform stays open (/hive while
  // the procurement pods restart, 12.12.2026).
  assert.equal(procurementOnly({ user: buyer, ...down }), false)
})

test('the answer is remembered per person, only from a running service', () => {
  const store = new Map()
  const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  const user = { _id: 'u1', email: 'u1@example.invalid' }
  assert.equal(readRememberedPlatformAccess(user, storage), undefined)
  rememberPlatformAccess(user, { serviceAvailable: true, platformAccess: false }, storage)
  assert.equal(readRememberedPlatformAccess(user, storage), false)
  rememberPlatformAccess(user, { serviceAvailable: false }, storage)
  assert.equal(readRememberedPlatformAccess(user, storage), false)
  assert.equal(readRememberedPlatformAccess({ _id: 'u2' }, storage), undefined)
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
