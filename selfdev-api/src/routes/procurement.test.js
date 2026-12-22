import test from 'node:test'
import assert from 'node:assert/strict'
import { identityHeaders, normalizeFeatures, organizationHeader } from './extensions.js'
import conf from '../conf.js'
import { isAllowedProcurementRequest, isReadableProcurementPath, normalizeProcurementResponse, timeoutFor } from './procurement.js'

test('gateway exposes only the explicitly allow-listed read API', () => {
  assert.equal(isReadableProcurementPath('/overview'), true)
  assert.equal(isReadableProcurementPath('/cards/1042'), true)
  assert.equal(isReadableProcurementPath('/cards/1042/sourcing'), true)
  assert.equal(isReadableProcurementPath('/sourcing/SRC-1042-A1B2'), true)
  assert.equal(isReadableProcurementPath('/proposals/compare'), true)
  assert.equal(isReadableProcurementPath('/admin/raw-collections'), false)
  assert.equal(isReadableProcurementPath('/cards/1042/delete'), false)
})

test('gateway allow-lists only the deterministic card mutations', () => {
  assert.equal(isAllowedProcurementRequest('POST', '/cards'), true)
  assert.equal(isAllowedProcurementRequest('PATCH', '/cards/42'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/cards/42/normalize'), true)
  assert.equal(isAllowedProcurementRequest('GET', '/cards/42/rfq'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/cards/42/rfq/prepare'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/cards/42/rfq/approve'), true)
  assert.equal(isAllowedProcurementRequest('GET', '/cards/42/echemi'), true)
  assert.equal(isAllowedProcurementRequest('GET', '/cards/42/echemi/browser-access'), true)
  assert.equal(isAllowedProcurementRequest('GET', '/echemi/checks'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/cards/42/echemi/search'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/cards/42/echemi/inquiries'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/cards/42/echemi/inquiries/ECHEMI-42-A1B2/preview'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/cards/42/echemi/inquiries/ECHEMI-42-A1B2/approve'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/cards/42/echemi/inquiries/ECHEMI-42-A1B2/submit'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/cards/42/sourcing/runs'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/sourcing/SRC-42-A1B2/sources'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/sourcing/SRC-42-A1B2/candidates/CAND-1/review'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/sourcing/SRC-42-A1B2/candidates/CAND-1/promote'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/sourcing/SRC-42-A1B2/candidates/CAND-1/delete'), false)
  assert.equal(isAllowedProcurementRequest('POST', '/suppliers'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/suppliers/SUP-1/capabilities'), true)
  // The workspace reads its licence notice here; /capabilities stays closed.
  assert.equal(isAllowedProcurementRequest('GET', '/license'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/suppliers/SUP-1/contacts'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/negotiations'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/negotiations/NEG-1/queue'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/negotiations/NEG-1/follow-up'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/negotiations/NEG-1/responses'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/proposals/RESP-1/clarification'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/escalations/ESC-1/claim'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/escalations/ESC-1/recommendations'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/escalations/ESC-1/resolution'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/escalations/ESC-1/delete'), false)
  assert.equal(isAllowedProcurementRequest('GET', '/proposals/export'), true)
  assert.equal(isAllowedProcurementRequest('GET', '/supplier-response-attachments/ATT-1'), true)
  assert.equal(isAllowedProcurementRequest('PATCH', '/suppliers/SUP-1/contacts/CONTACT-1'), true)
  assert.equal(isAllowedProcurementRequest('PATCH', '/suppliers/SUP-1/qualification'), true)
  assert.equal(isAllowedProcurementRequest('DELETE', '/cards/42'), false)
  assert.equal(isAllowedProcurementRequest('POST', '/cards/42/approve-rfq'), false)
})

test('gateway allow-lists the paged stage board', () => {
  assert.equal(isReadableProcurementPath('/overview/board'), true)
  assert.equal(isAllowedProcurementRequest('GET', '/overview/board'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/overview/board'), false)
  assert.equal(isReadableProcurementPath('/overview/board/raw'), false)
})

test('gateway allow-lists the bulk card import lifecycle', () => {
  assert.equal(isReadableProcurementPath('/card-imports'), true)
  assert.equal(isReadableProcurementPath('/card-imports/IMP-A1B2C3D4E5'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/card-imports'), true)
  assert.equal(isAllowedProcurementRequest('PATCH', '/card-imports/IMP-1/mapping'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/card-imports/IMP-1/confirm'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/card-imports/IMP-1/normalize'), true)
  assert.equal(isAllowedProcurementRequest('POST', '/card-imports/IMP-1/cancel'), true)
  // An unwanted import can be deleted (its cards stay); nothing else is invented.
  assert.equal(isAllowedProcurementRequest('POST', '/card-imports/IMP-1/delete'), true)
  assert.equal(isAllowedProcurementRequest('DELETE', '/card-imports/IMP-1'), false)
  assert.equal(isAllowedProcurementRequest('PATCH', '/card-imports/IMP-1'), false)
  assert.equal(isReadableProcurementPath('/card-imports/IMP-1/rows/1/raw'), false)
})

test('gateway replaces client identity with the authenticated Selfdev user', () => {
  const headers = identityHeaders({
    _id: 'user-42',
    email: 'buyer@example.test',
    roles: ['admin'],
  })
  assert.equal(headers['x-selfdev-subject-id'], 'user-42')
  assert.equal(headers['x-selfdev-subject-email'], 'buyer@example.test')
  assert.equal(headers['x-selfdev-subject-roles'], undefined)
  assert.equal(headers.accept, 'application/json')
})

test('gateway exposes safe user-facing FastAPI errors', () => {
  assert.deepEqual(normalizeProcurementResponse(403, {
    detail: { code: 'PERMISSION_DENIED', message: 'Permission AUDIT_READ is required.' },
  }), {
    result: 'error',
    code: 'PERMISSION_DENIED',
    message: 'Permission AUDIT_READ is required.',
  })
  assert.deepEqual(normalizeProcurementResponse(200, { items: [] }), { items: [] })
})

test('a FastAPI validation error names the offending field instead of a generic failure', () => {
  const normalized = normalizeProcurementResponse(422, {
    detail: [
      { type: 'extra_forbidden', loc: ['body', 'touched'], msg: 'Extra inputs are not permitted' },
      { type: 'missing', loc: ['body', 'message'], msg: 'Field required' },
    ],
  })

  assert.equal(normalized.code, 'REQUEST_INVALID')
  assert.match(normalized.message, /touched: Extra inputs are not permitted/)
  assert.match(normalized.message, /message: Field required/)
  assert.equal(normalized.details.length, 2)
})

test('a domain error keeps its own code and message', () => {
  const normalized = normalizeProcurementResponse(409, {
    detail: { code: 'RFQ_NOT_PREVIEWED', message: 'Preview the filled form before approving it.' },
  })

  assert.equal(normalized.code, 'RFQ_NOT_PREVIEWED')
  assert.equal(normalized.message, 'Preview the filled form before approving it.')
})

test('every slow endpoint family has its own timeout rule', () => {
  // The interactive default is 15s; an endpoint that waits on a model and is not
  // listed here fails as "request timed out" with nothing in the logs to explain
  // it, which is exactly how the simulation endpoint shipped broken.
  assert.equal(timeoutFor('/communication/simulate'), conf.procurement.simulationTimeoutMs)
  assert.equal(timeoutFor('/cards/1/sourcing/runs'), conf.procurement.sourcingTimeoutMs)
  assert.equal(timeoutFor('/negotiations/NEG-1/responses'), conf.procurement.responseTimeoutMs)
  assert.equal(timeoutFor('/card-imports'), conf.procurement.importTimeoutMs)
  assert.equal(timeoutFor('/negotiations/NEG-1/web-form/preview'), conf.procurement.echemiTimeoutMs)
  // Collection runs each offer through the extraction model, so it needs its
  // own budget and must win over the general Echemi rule it sits inside.
  assert.equal(
    timeoutFor('/cards/1/echemi/quotations/collect'),
    conf.procurement.echemiQuoteCollectionTimeoutMs,
  )
  assert.notEqual(
    conf.procurement.echemiQuoteCollectionTimeoutMs,
    conf.procurement.echemiTimeoutMs,
  )
  assert.equal(timeoutFor('/cards'), conf.procurement.timeoutMs)
})

test('deployment switches reach the browser as booleans', () => {
  // The capability payload is rebuilt field by field, so a switch that is not
  // listed silently never arrives — which is how the simulator stayed visible
  // after it was turned off upstream.
  assert.deepEqual(normalizeFeatures({ supplierSimulation: false }), { supplierSimulation: false })
  assert.deepEqual(normalizeFeatures({ supplierSimulation: 'false' }), { supplierSimulation: false })
  assert.deepEqual(normalizeFeatures({ supplierSimulation: true }), { supplierSimulation: true })
  assert.deepEqual(normalizeFeatures(undefined), {})
  assert.deepEqual(normalizeFeatures({ nested: { a: 1 } }), {})
})

test('gateway forwards a well-formed organization choice and nothing else', () => {
  assert.deepEqual(
    organizationHeader({ headers: { 'x-procurement-organization': 'beta_2' } }),
    { 'x-procurement-organization': 'beta_2' },
  )
  assert.deepEqual(organizationHeader({ headers: { 'x-procurement-organization': 'Beta' } }), {})
  assert.deepEqual(organizationHeader({ headers: { 'x-procurement-organization': 'a/../b' } }), {})
  assert.deepEqual(organizationHeader({ headers: {} }), {})
  assert.deepEqual(organizationHeader(undefined), {})
})
