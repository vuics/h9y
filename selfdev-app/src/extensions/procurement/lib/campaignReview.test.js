import test from 'node:test'
import assert from 'node:assert/strict'

import { dispatchProblems, reviewBadges, reviewOpen, scoreReason, suggestedVerdict, verdictKey, VERDICT_GROUPS, writtenToCount } from './campaignReview.js'

const candidate = (decision = 'UNREVIEWED') => ({ candidateId: 'C', reviewDecision: decision })
const item = extra => ({ cardId: 1, candidates: [], rfq: null, normalization: null, blockedBy: null, ...extra })

test('a decision is a company under one substance', () => {
  assert.notEqual(verdictKey(1, 'C'), verdictKey(2, 'C'))
})

test('a substance asks for a person while anything in it is undecided', () => {
  assert.equal(reviewOpen(item({ candidates: [candidate()] })), true)
  assert.equal(reviewOpen(item({ rfq: { status: 'PREPARED' } })), true)
  assert.equal(reviewOpen(item({ normalization: { reasons: [] } })), true)
  assert.equal(reviewOpen(item({ candidates: [candidate('REJECTED')], rfq: { status: 'APPROVED' } })), false)
  assert.equal(reviewOpen(item({ candidates: [candidate()], blockedBy: 'STAGE_SOURCING' })), false)
  assert.equal(reviewOpen(undefined), false)
})

const labels = value => reviewBadges(value).map(badge => `${badge.tone}:${badge.label}`)

test('the folded header says what was approved, coloured by who acts', () => {
  assert.deepEqual(labels(item({ candidates: [candidate(), candidate(), candidate('VERIFIED_MANUFACTURER')], rfq: { status: 'PREPARED', documentFingerprint: 'f' } })),
    ['warning:2 на решении', 'complete:компаний подтверждено: 1', 'warning:Текст запроса ждёт согласования'])
  // Past the approval the stage is not repeated: what was approved is.
  assert.deepEqual(labels(item({ blockedBy: 'STAGE_NEGOTIATION', candidates: [candidate('PRICE_REQUEST'), candidate('REJECTED')], rfq: { status: 'APPROVED' } })),
    ['complete:компаний подтверждено: 1', 'complete:Текст запроса согласован'])
  assert.deepEqual(labels(item({ blockedBy: 'STAGE_SOURCING' })), ['muted:поиск ещё идёт'])
  assert.deepEqual(labels(item({ normalization: { reasons: [] }, rfq: { status: 'NOT_PREPARED' } })), ['danger:идентичность не подтверждена', 'muted:Текст запроса не подготовлен'])
  assert.deepEqual(labels(item({})), ['muted:нечего согласовывать'])
})

test('a company starts on its concluded role, else a price request, else evidence', () => {
  assert.deepEqual(suggestedVerdict({ role: 'MANUFACTURER', contactCount: 0 }), { value: 'VERIFIED_MANUFACTURER', reason: 'рекомендую' })
  assert.deepEqual(suggestedVerdict({ role: 'DISTRIBUTOR', contactCount: 2 }), { value: 'VERIFIED_DISTRIBUTOR', reason: 'рекомендую' })
  assert.deepEqual(suggestedVerdict({ role: 'UNKNOWN', contactCount: 2, preliminaryStatus: 'YELLOW' }), { value: 'PRICE_REQUEST', reason: 'есть контакт' })
  assert.deepEqual(suggestedVerdict({ role: 'UNKNOWN', contactCount: 0 }), { value: 'NEEDS_MORE_EVIDENCE', reason: 'нет данных' })
  // High risk is a person's call even with someone to write to.
  assert.deepEqual(suggestedVerdict({ role: 'UNKNOWN', contactCount: 3, preliminaryStatus: 'RED' }), { value: 'NEEDS_MORE_EVIDENCE', reason: 'нет данных' })
})

test('a problem with sending names the company it is about', () => {
  const problems = dispatchProblems({ results: [{ cardId: 3, errors: [
    { supplierId: 'SUP-1', supplierName: 'Химпром-М', code: 'NO_USABLE_CONTACT' },
    { supplierId: 'SUP-2', code: 'NO_USABLE_CONTACT' },
  ] }] })
  assert.deepEqual(problems.map(problem => problem.supplier), ['Химпром-М', 'SUP-2'])
  assert.deepEqual(problems.map(problem => problem.supplierId), ['SUP-1', 'SUP-2'])
})

test('a score is explained beside it: its level, what raised it, what lowered it', () => {
  assert.equal(
    scoreReason({ score: 30, signals: ['Вещество с точным CAS на собственном сайте компании'], risks: [] }),
    'Оценка низкая: о компании мало подтверждённых сведений. Есть: вещество с точным CAS на собственном сайте компании.',
  )
  assert.equal(
    scoreReason({ score: 78, signals: [], risks: ['Источники содержат противоречивые сведения.'] }),
    'Оценка высокая: компания и вещество подтверждены несколькими источниками. Минус: источники содержат противоречивые сведения.',
  )
  assert.equal(scoreReason({ score: 55 }), 'Оценка средняя: часть сведений не подтверждена.')
})

test('the decisions are grouped by whether a request is sent', () => {
  const groups = Object.fromEntries(VERDICT_GROUPS.map(group => [group.label, group.verdicts.map(([value]) => value)]))
  assert.deepEqual(groups, {
    'Написать': ['VERIFIED_MANUFACTURER', 'VERIFIED_DISTRIBUTOR', 'PRICE_REQUEST'],
    'Не писать': ['NEEDS_MORE_EVIDENCE', 'REJECTED'],
  })
})

test('the bulk total counts the companies that will be written to, with somewhere to write', () => {
  const items = [{
    cardId: 1,
    candidates: [
      { candidateId: 'a', reviewDecision: 'UNREVIEWED', contactCount: 2 },
      { candidateId: 'b', reviewDecision: 'UNREVIEWED', contactCount: 0 },
      { candidateId: 'c', reviewDecision: 'VERIFIED_DISTRIBUTOR', contactCount: 1 },
      { candidateId: 'd', reviewDecision: 'UNREVIEWED', contactCount: 3 },
    ],
  }]
  const verdicts = { [verdictKey(1, 'a')]: 'VERIFIED_MANUFACTURER', [verdictKey(1, 'b')]: 'PRICE_REQUEST', [verdictKey(1, 'd')]: 'REJECTED' }
  assert.equal(writtenToCount(items, verdicts), 2)
  assert.equal(writtenToCount(items, {}), 1)
})
