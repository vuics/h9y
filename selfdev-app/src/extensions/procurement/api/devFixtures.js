const ago = hours => new Date(Date.now() - hours * 3600000).toISOString()

export const cards = [
  { id: 1042, title: '1,3-бутадиен — промышленная партия', substanceName: '1,3-Butadiene', casNumber: '106-99-0', purity: '≥ 99.5%', targetVolume: '20 MT', stage: 'NEGOTIATION', rfqStatus: 'APPROVED', normalizationStatus: 'NORMALIZED', completeness: 'NEEDS_CLARIFICATION', supplierCount: 4, proposalCount: 3, sourcing: { runId: 'SRC-1042-DEMO', status: 'COMPLETED', candidateCount: 2, greenCandidateCount: 1, verifiedCandidateCount: 1 }, updatedAt: ago(1) },
  { id: 1038, title: 'Силиконовый модификатор для косметики', substanceName: 'Silicone modifier', casNumber: '63148-62-9', purity: 'Cosmetic grade', targetVolume: '2 MT', stage: 'SOURCING', rfqStatus: 'AWAITING_APPROVAL', normalizationStatus: 'NEEDS_REVIEW', completeness: 'NEEDS_HUMAN_REVIEW', supplierCount: 7, proposalCount: 1, updatedAt: ago(4) },
  { id: 1031, title: 'Бензол, аналитический стандарт', substanceName: 'Benzene', casNumber: '71-43-2', purity: '≥ 99.9%', targetVolume: '25 KG', stage: 'COMPARISON', rfqStatus: 'APPROVED', normalizationStatus: 'NORMALIZED', completeness: 'COMPLETE', supplierCount: 3, proposalCount: 3, updatedAt: ago(9) },
  { id: 1024, title: 'Формальдегид 37%', substanceName: 'Formaldehyde solution', casNumber: '50-00-0', purity: '37%', targetVolume: '5 MT', stage: 'WAITING_SUPPLIER', rfqStatus: 'APPROVED', normalizationStatus: 'NORMALIZED', completeness: 'NEEDS_CLARIFICATION', supplierCount: 5, proposalCount: 2, updatedAt: ago(27) },
]

const sourcingRun = {
  id: 'SRC-1042-DEMO', cardId: 1042, requestedCas: '106-99-0', requestedProductName: '1,3-Butadiene', status: 'COMPLETED',
  queryPlan: ['"106-99-0" manufacturer production capacity', '"1,3-Butadiene" environmental permit plant'],
  sources: [
    { id: 'SOURCE-1', url: 'https://example.invalid/company/butadiene', finalUrl: 'https://example.invalid/company/butadiene', domain: 'example.invalid', title: 'Jiangsu Meridian Materials — Butadiene', sourceType: 'OFFICIAL_COMPANY', query: '"106-99-0" manufacturer', retrievedAt: ago(3), fetchStatus: 'FETCHED', claimCount: 3, extractionWarnings: [], status: 'ANALYZED', retryable: false },
    { id: 'SOURCE-2', url: 'https://regulator.example.invalid/permit/42', finalUrl: 'https://regulator.example.invalid/permit/42', domain: 'regulator.example.invalid', title: 'Environmental operating permit', sourceType: 'REGULATOR', query: 'butadiene environmental permit', retrievedAt: ago(2), fetchStatus: 'FETCHED', claimCount: 2, extractionWarnings: [], status: 'ANALYZED', retryable: false },
    { id: 'SOURCE-3', url: 'https://market.example.invalid/listing/77', finalUrl: 'https://market.example.invalid/listing/77', domain: 'market.example.invalid', title: 'Butadiene supplier listing', sourceType: 'MARKETPLACE', query: '106-99-0 supplier', retrievedAt: ago(2), fetchStatus: 'FETCHED', claimCount: 1, extractionWarnings: [], status: 'ANALYZED', retryable: false },
  ],
  candidates: [
    { webOffers: [{ id: 'WEB-1', product: 'Бутадиен 99%', price: '5533.50', amount: 5533.5, currency: 'RUB', pack: '0,250 л', unitPrice: 22.134, unit: 'мл', purity: '99%', availability: 'IN_STOCK', brand: 'Acros Organics', quote: 'всего за 5533.50 руб, в наличии', url: 'https://meridian.example.invalid/butadiene' }, { id: 'WEB-3', product: 'Бутадиен', price: '1359.20', amount: 1359.2, currency: 'RUB', pack: '500 мл', unitPrice: 2.72, unit: 'мл', purity: null, availability: 'ON_ORDER', brand: 'Solarbio', quote: '500 мл 1359.20 ₽', url: 'https://meridian.example.invalid/butadiene-500' }, { id: 'WEB-2', product: 'Бутадиен', price: '290', amount: 290, currency: 'RUB', pack: '3 мл', unitPrice: 96.6667, unit: 'мл', purity: null, availability: 'ON_ORDER', brand: null, quote: '3 мл 290 руб', url: 'https://meridian.example.invalid/butadiene-3' }, { id: 'WEB-4', product: 'Бутадиен', price: '725 000', amount: 725000, currency: 'RUB', pack: 'Бочка 200 л', unitPrice: 3.625, unit: 'мл', purity: null, availability: 'IN_STOCK', brand: null, bulk: true, quote: 'Бочка 200 л 725 000 ₽', url: 'https://meridian.example.invalid/butadiene-drum' }], id: 'CAND-MERIDIAN', name: 'Jiangsu Meridian Materials', aliases: ['Meridian Materials'], country: 'CN', website: 'https://example.invalid/company', role: 'MANUFACTURER', score: 86, preliminaryStatus: 'GREEN', reviewDecision: 'VERIFIED_MANUFACTURER', promotedSupplierId: 'SUP-B72D', reliabilitySignals: [{ text: 'Точный CAS указан в официальном каталоге', points: 30, potential: 0 }, { text: 'Производственная площадка подтверждена разрешением регулятора', points: 25, potential: 0 }, { text: 'Заявлена мощность 120 000 тонн в год', points: 10, potential: 0 }], riskSignals: [], evidenceGaps: [{ text: 'Экспортная лицензия требует актуализации', points: 0, potential: 10 }], contacts: [{ channel: 'email', address: 'sales@example.invalid', sourceUrl: 'https://example.invalid/contact', retrievedAt: ago(1), discoveredBy: 'SITE_PROBE' }], sourceIds: ['SOURCE-1', 'SOURCE-2'], evidence: [
      { id: 'CLAIM-1', category: 'PRODUCT_MATCH', polarity: 'POSITIVE', value: 'CAS 106-99-0 присутствует в каталоге', quote: '1,3-Butadiene, CAS No. 106-99-0, polymerization grade.', sourceId: 'SOURCE-1', sourceUrl: 'https://example.invalid/company/butadiene', sourceType: 'OFFICIAL_COMPANY', sourceRetrievedAt: ago(3) },
      { id: 'CLAIM-2', category: 'PRODUCTION_CAPACITY', polarity: 'POSITIVE', value: '120 000 тонн в год', quote: 'The production unit has a nameplate capacity of 120,000 metric tonnes per year.', sourceId: 'SOURCE-1', sourceUrl: 'https://example.invalid/company/butadiene', sourceType: 'OFFICIAL_COMPANY', sourceRetrievedAt: ago(3) },
      { id: 'CLAIM-3', category: 'ENVIRONMENTAL_PERMIT', polarity: 'POSITIVE', value: 'Разрешение на эксплуатацию установки', quote: 'Permit covers operation of the butadiene extraction unit at the listed facility.', sourceId: 'SOURCE-2', sourceUrl: 'https://regulator.example.invalid/permit/42', sourceType: 'REGULATOR', sourceRetrievedAt: ago(2), validUntil: '2028-12-31' },
    ], reviewHistory: [{ decision: 'VERIFIED_MANUFACTURER', note: 'Сопоставлены официальный каталог и действующее разрешение регулятора. CAS и площадка совпадают.', actorPrincipalKey: 'USER:fixture-buyer', reviewedAt: ago(1) }] },
    { id: 'CAND-TRADING', name: 'Fixture Industrial Trading', aliases: [], country: 'CN', website: 'https://market.example.invalid/listing/77', role: 'UNKNOWN', score: 34, preliminaryStatus: 'RED', reviewDecision: 'UNREVIEWED', reliabilitySignals: [{ text: 'Найден листинг с точным CAS', points: 10, potential: 0 }], riskSignals: [{ text: 'Найдена только B2B-площадка', points: -15, potential: 0 }, { text: 'Нет подтверждения собственного производства', points: -20, potential: 0 }], evidenceGaps: [{ text: 'Производственная площадка', points: 0, potential: 25 }, { text: 'Мощности', points: 0, potential: 10 }, { text: 'Лицензии и разрешения', points: 0, potential: 10 }], contacts: [], sourceIds: ['SOURCE-3'], evidence: [{ id: 'CLAIM-4', category: 'PRODUCT_MATCH', polarity: 'POSITIVE', value: 'Листинг с CAS 106-99-0', quote: 'High purity 1,3-butadiene, CAS 106-99-0 available for export.', sourceId: 'SOURCE-3', sourceUrl: 'https://market.example.invalid/listing/77', sourceType: 'MARKETPLACE', sourceRetrievedAt: ago(2) }], reviewHistory: [] },
  ],
  errors: [], initiatedByPrincipalKey: 'USER:fixture-buyer', createdAt: ago(4), updatedAt: ago(1), completedAt: ago(1), automaticVerification: false,
  progress: { stage: 'COMPLETED', discoveredSources: 3, processedSources: 3, percent: 100, sourceStatusCounts: { ANALYZED: 3 }, evidenceSources: 3, retryableSources: 0 },
  decisionNote: 'Traffic-light status is preliminary and evidence-based. Only an authorized human review may verify a manufacturer or distributor.',
}

const defaultQueryTemplates = [
  '"{cas}" manufacturer producer',
  '"{name}" manufacturer production plant',
  '"{cas}" "production capacity"',
  '"{name}" environmental permit regulator',
]

const laboratoryQueryTemplates = ['{name} купить', '{name} {cas} купить', '{cas} реактив купить']

export const sourcingQueryTemplates = {
  templates: defaultQueryTemplates.map((template, index) => ({ id: `QT-FIXTURE-${index}`, template, enabled: true })),
  profiles: [
    {
      id: 'production',
      name: 'Производство',
      templates: defaultQueryTemplates.map((template, index) => ({ id: `QT-FIXTURE-${index}`, template, enabled: true })),
      defaultTemplates: defaultQueryTemplates,
      isDefault: true,
      settings: { depth: 'MAX', engineIds: null, siteProbe: true, synonymLimit: 3, ratingMode: 'MAKER' },
    },
    {
      id: 'laboratory',
      name: 'Лаборатория',
      templates: laboratoryQueryTemplates.map((template, index) => ({ id: `QT-LAB-${index}`, template, enabled: true })),
      defaultTemplates: laboratoryQueryTemplates,
      isDefault: true,
      settings: { depth: 'MAX', engineIds: null, siteProbe: false, synonymLimit: 0, ratingMode: 'SELLER' },
    },
    {
      id: 'QP-FIXTURE',
      name: 'Пилотная партия',
      templates: [{ id: 'QT-PILOT-0', template: '{name} пилотная партия', enabled: true }],
      defaultTemplates: [],
      isDefault: false,
      settings: { depth: 'FAST', engineIds: ['brave'], siteProbe: true, synonymLimit: 1, ratingMode: 'SELLER' },
    },
  ],
  defaultProfileId: 'production',
  variables: ['cas', 'name'],
  defaultTemplates: defaultQueryTemplates,
  synonymLimit: 3,
  defaultSynonymLimit: 3,
  maxSynonymLimit: 10,
  isDefault: true,
  updatedAt: null,
  updatedByPrincipalKey: null,
  scopeNote: 'The search plan is shared by every procurement card in this installation.',
}

export const sourcingEngines = {
  engines: [
    { id: 'brave', label: 'Brave Search', kind: 'WEB_SEARCH', available: true, detail: 'Готов к работе.' },
    { id: 'ddgs', label: 'DuckDuckGo (ddgs)', kind: 'WEB_SEARCH', available: true, detail: 'Не требует ключа API.' },
    { id: 'openserp', label: 'OpenSERP', kind: 'WEB_SEARCH', available: false, detail: 'Не задан OPENSERP_BASE_URL.' },
  ],
  // Measured on the installation's own finished runs; the fixture states a
  // plausible one so the cost note has something to render.
  analysisSecondsPerSource: 12,
  maxAnalysedSources: 300,
  configuredBy: 'SOURCING_SEARCH_ENGINES',
  scopeNote: 'Which engines exist is a deployment decision; which of them a run uses is chosen per run.',
}

export function sourcingFixtureForCard(cardId) {
  // 90001 is the purchase's position with prices on sites.
  if (String(cardId) === '90001') return { ...sourcingRun, cardId: 90001, ratingMode: 'SELLER' }
  if (String(cardId) === '90011') return labRun
  return String(cardId) === String(sourcingRun.cardId) ? sourcingRun : null
}

export function sourcingFixtureById(runId) {
  if (String(runId) === 'SRC-RUN-90001') return sourcingFixtureForCard(90001)
  if (String(runId) === LAB_RUN_ID) return labRun
  return String(runId) === sourcingRun.id ? sourcingRun : null
}


// A laboratory purchase as a laboratory pilot saw it on 10.12.2026
// (CMP-F773DBBEEC): ten simple reagents, nine waiting for approval, one
// failed; sodium sulfate found at a Russian maker, on Ozon, at Sigma-Aldrich in
// four packs, in China in yuan, in India and in Estonia.
const LAB_RUN_ID = 'SRC-RUN-90011'
const labOffer = (id, pack, amount, currency, unitPrice, unit, extra = {}) => ({
  id, product: 'Натрий сернокислый безводный', price: String(amount), amount, currency, pack, unitPrice, unit,
  purity: 'ч.д.а.', availability: 'IN_STOCK', brand: null, quote: `${pack} — ${amount} ${currency}`, url: `https://${id.toLowerCase()}.example.invalid/`, ...extra,
})
const labCandidate = (id, name, country, website, score, signals, risks, webOffers) => ({
  id, name, aliases: [], country, website, role: 'MANUFACTURER', score,
  preliminaryStatus: score >= 70 ? 'GREEN' : score >= 20 ? 'YELLOW' : 'RED', reviewDecision: 'UNREVIEWED',
  reliabilitySignals: signals.map(([text, points]) => ({ text, points, potential: 0 })),
  riskSignals: risks.map(([text, points]) => ({ text, points, potential: 0 })),
  evidenceGaps: [{ text: 'Производственная площадка', points: 0, potential: 25 }],
  contacts: [{ channel: 'email', address: `sales@${id.toLowerCase()}.example.invalid`, sourceUrl: website, retrievedAt: ago(30), discoveredBy: 'SITE_PROBE' }],
  sourceIds: [], evidence: [], reviewHistory: [], webOffers,
})
const labRun = {
  id: LAB_RUN_ID, cardId: 90011, requestedCas: '7757-82-6', requestedProductName: 'Натрия сульфат безводный', status: 'COMPLETED', ratingMode: 'SELLER',
  queryPlan: ['натрия сульфат безводный купить', '7757-82-6 реактив купить'], sources: [],
  candidates: [
    labCandidate('CAND-LOBA', 'Loba Chemie Pvt. Ltd.', 'IN', 'https://lobachemie.example.invalid', 30,
      [['Вещество с точным CAS на собственном сайте компании', 30]], [],
      [labOffer('LOBA-500', '500 г', 450, 'INR', 0.9, 'г', { availability: 'ON_ORDER' })]),
    labCandidate('CAND-REACHEM', 'ООО «Реахим-Сервис»', 'RU', 'https://reachem-service.example.invalid', 20,
      [['Вещество упомянуто сторонним каталогом', 10], ['Сведения подтверждены независимым доменом', 10]], [],
      [labOffer('REACHEM-1KG', '1 кг', 690, 'RUB', 0.69, 'г'), labOffer('REACHEM-5KG', '5 кг', 3100, 'RUB', 0.62, 'г', { availability: 'ON_ORDER' })]),
    labCandidate('CAND-SIGMA', 'Sigma-Aldrich', 'US', 'https://sigmaaldrich.example.invalid', 10,
      [['Вещество упомянуто сторонним каталогом', 10]], [],
      [
        labOffer('SIGMA-25', '25 г', 3120, 'RUB', 124.8, 'г', { brand: 'Sigma-Aldrich', purity: '≥99%' }),
        labOffer('SIGMA-100', '100 г', 6480, 'RUB', 64.8, 'г', { brand: 'Sigma-Aldrich', purity: '≥99%' }),
        labOffer('SIGMA-500', '500 г', 14900, 'RUB', 29.8, 'г', { brand: 'Sigma-Aldrich', purity: '≥99%', availability: 'ON_ORDER' }),
        labOffer('SIGMA-1KG', '1 кг', 22400, 'RUB', 22.4, 'г', { brand: 'Sigma-Aldrich', purity: '≥99%', availability: 'ON_ORDER' }),
      ]),
    labCandidate('CAND-MERCK', 'Merck KGaA', 'DE', 'https://merck.example.invalid', 10,
      [['Вещество упомянуто сторонним каталогом', 10]], [],
      [labOffer('MERCK-500', '500 г', 96.4, 'EUR', 0.1928, 'г', { brand: 'Supelco' })]),
    labCandidate('CAND-TALLINN', 'Tallinn Chemicals OÜ', 'EE', 'https://tallinnchem.example.invalid', 10,
      [['Вещество упомянуто сторонним каталогом', 10]], [],
      [labOffer('TALLINN-1KG', '1 кг', 38, 'EUR', 0.038, 'г')]),
    labCandidate('CAND-MACKLIN', 'Shanghai Macklin Biochemical', 'CN', 'https://macklin.example.invalid', 5,
      [['Вещество упомянуто сторонним каталогом', 10]], [['Найдена только B2B-площадка', -5]],
      [labOffer('MACKLIN-1KG', '1 кг', 98.64, '¥', 0.09864, 'г', { availability: 'UNKNOWN' })]),
    { ...labCandidate('CAND-OZON', 'Химмаркет (Ozon)', null, 'https://www.ozon.ru/seller/himmarket-1', 5,
      [['Вещество с точным названием в листинге', 5]], [],
      [labOffer('OZON-500', '500 г', 389, 'RUB', 0.778, 'г', { url: 'https://www.ozon.ru/product/natriy-sulfat-bezvodnyy-500-g-1' })]), role: 'DISTRIBUTOR' },
  ],
  errors: [], initiatedByPrincipalKey: 'USER:fixture-buyer', createdAt: ago(30), updatedAt: ago(28), completedAt: ago(28), automaticVerification: false,
  progress: { stage: 'COMPLETED', discoveredSources: 18, processedSources: 18, percent: 100, sourceStatusCounts: { ANALYZED: 18 }, evidenceSources: 12, retryableSources: 0 },
}
const labReagents = [
  ['Изопропанол', '67-63-0', 4, 2], ['Ацетон', '67-64-1', 3, 1], ['Натрия хлорид', '7647-14-5', 3, 2],
  ['Калия дигидрофосфат', '7778-77-0', 2, 1], ['Этанол 96%', '64-17-5', 3, 1], ['Гексан', '110-54-3', 2, 1],
  ['Толуол', '108-88-3', 2, 1], ['Кислота серная', '7664-93-9', 3, 1],
]
const labCampaign = {
  campaignId: 'CMP-F773DEMO',
  title: 'Натрия сульфат безводный и ещё 9',
  status: 'AWAITING_REVIEW',
  reach: 'OUTREACH',
  importId: 'IMP-F773DEMO',
  progress: { total: 10, settled: 10, awaitingReview: 9, failed: 1, byStage: { AWAITING_REVIEW: 9, FAILED: 1 }, phases: { review: 9, failed: 1 }, candidateTotal: 29, contactTotal: 12, verifiedTotal: 0, requestTotal: 0, responseTotal: 0 },
  createdAt: ago(30),
  updatedAt: ago(28),
  completedAt: ago(28),
  plan: { reach: 'OUTREACH', channels: ['EMAIL', 'WEB_FORM'], approveRfq: true, confirmCandidates: true, draftFirst: true, maxResults: 10, engineIds: null, queryTemplateIds: null, siteProbe: true },
  errors: [],
  events: [
    { at: ago(28), kind: 'STATUS', actor: null, cardId: null, data: { status: 'AWAITING_REVIEW' } },
    { at: ago(30), kind: 'CREATED', actor: 'user:demo', cardId: null, data: { cards: 10, plan: { reach: 'OUTREACH' } } },
  ],
  cancelRequested: false,
  members: [
    { cardId: 90011, webPriceCount: 7, webPrices: { currency: 'RUB', unit: 'г', min: 0.62, max: 124.8, median: 0.778 }, title: 'Натрия сульфат безводный', casNumber: '7757-82-6', stage: 'AWAITING_REVIEW', sourcingRunId: LAB_RUN_ID, candidateCount: 7, contactCount: 5, verifiedCount: 0, requestCount: 0, responseCount: 0, escalationCount: 0, errorCode: null, waitingFor: 'CANDIDATE_REVIEW', startedAt: ago(30), finishedAt: ago(28) },
    ...labReagents.map(([title, casNumber, candidateCount, contactCount], index) => ({ cardId: 90012 + index, title, casNumber, stage: 'AWAITING_REVIEW', sourcingRunId: `SRC-RUN-${90012 + index}`, candidateCount, contactCount, verifiedCount: 0, requestCount: 0, responseCount: 0, escalationCount: 0, errorCode: null, waitingFor: 'CANDIDATE_REVIEW', startedAt: ago(30), finishedAt: ago(28) })),
    { cardId: 90020, title: 'Тетраэтоксисилан', casNumber: '78-10-4', stage: 'FAILED', sourcingRunId: null, candidateCount: 0, contactCount: 0, verifiedCount: 0, requestCount: 0, responseCount: 0, escalationCount: 0, errorCode: 'CARD_NOT_NORMALIZED', waitingFor: null, startedAt: ago(30), finishedAt: ago(30) },
  ],
}

// One campaign in each state a reader needs to recognise: a run still going,
// and a finished one whose remaining work is a decision rather than a search.
const campaigns = [
  labCampaign,
  {
    campaignId: 'CMP-FIXTURE01',
    title: '1,3-Бутадиен и ещё 3',
    status: 'AWAITING_REVIEW',
    reach: 'OUTREACH',
    importId: 'IMP-FIXTURE01',
    progress: { total: 4, settled: 4, awaitingReview: 3, failed: 1, byStage: { AWAITING_REVIEW: 3, FAILED: 1 }, candidateTotal: 27, contactTotal: 19 },
    createdAt: ago(4),
    updatedAt: ago(2),
    completedAt: ago(2),
    plan: { reach: 'OUTREACH', channels: ['EMAIL', 'ECHEMI', 'WEB_FORM'], approveRfq: true, draftFirst: false, maxResults: 10, engineIds: null, queryTemplateIds: null, siteProbe: true },
    errors: [],
    // Newest first, as the API sends it.
    events: [
      { at: ago(2), kind: 'STATUS', actor: null, cardId: null, data: { status: 'AWAITING_REVIEW' } },
      { at: ago(2.2), kind: 'AWAITING_REVIEW', actor: null, cardId: 90003, data: { title: 'Глицин' } },
      { at: ago(2.4), kind: 'CONTACTS_FINISHED', actor: null, cardId: 90003, data: { title: 'Глицин', contacts: 4 } },
      { at: ago(2.8), kind: 'PLAN_CHANGED', actor: 'user:demo', cardId: null, data: { changes: { approve_rfq: { from: true, to: false } }, requeued: 0 } },
      { at: ago(3), kind: 'SEARCH_FINISHED', actor: null, cardId: 90003, data: { title: 'Глицин', candidates: 7 } },
      { at: ago(3.5), kind: 'SEARCH_FAILED', actor: null, cardId: 90004, data: { title: 'Бензол', code: 'CARD_NOT_NORMALIZED' } },
      { at: ago(3.9), kind: 'SEARCH_STARTED', actor: null, cardId: 90003, data: { title: 'Глицин' } },
      { at: ago(4), kind: 'CREATED', actor: 'user:demo', cardId: null, data: { cards: 4, plan: { reach: 'OUTREACH' } } },
    ],
    cancelRequested: false,
    members: [
      { cardId: 90001, webPriceCount: 3, webPrices: { currency: 'RUB', unit: 'мл', min: 2.72, max: 96.67, median: 22.13 }, title: '1,3-Бутадиен', casNumber: '106-99-0', stage: 'AWAITING_REVIEW', sourcingRunId: 'SRC-RUN-90001', candidateCount: 9, contactCount: 7, verifiedCount: 0, requestCount: 0, responseCount: 0, escalationCount: 0, errorCode: null, waitingFor: 'CANDIDATE_REVIEW', startedAt: ago(4), finishedAt: ago(3) },
      { cardId: 90002, title: 'Ксилит', casNumber: '87-99-0', stage: 'AWAITING_REVIEW', sourcingRunId: 'SRC-RUN-90002', candidateCount: 11, contactCount: 8, verifiedCount: 0, requestCount: 0, responseCount: 0, escalationCount: 0, errorCode: null, waitingFor: 'CANDIDATE_REVIEW', startedAt: ago(4), finishedAt: ago(3), stepProgress: { label: 'Источники', done: 12, total: 40, percent: 30, running: true, research: true } },
      { cardId: 90003, title: 'Глицин', casNumber: '56-40-6', marketplaceStatus: 'NEEDS_REVIEW', stage: 'AWAITING_REVIEW', sourcingRunId: 'SRC-RUN-90003', candidateCount: 7, contactCount: 4, verifiedCount: 0, requestCount: 0, responseCount: 0, escalationCount: 0, errorCode: null, waitingFor: 'CANDIDATE_REVIEW', startedAt: ago(4), finishedAt: ago(2) },
      { cardId: 90004, title: 'Бензол', casNumber: '71-43-2', stage: 'FAILED', sourcingRunId: null, candidateCount: 0, contactCount: 0, verifiedCount: 0, requestCount: 0, responseCount: 0, escalationCount: 0, errorCode: 'CARD_NOT_NORMALIZED', waitingFor: null, startedAt: ago(4), finishedAt: ago(4) },
    ],
  },
  // A purchase of one substance: the list names it by its CAS, not "0 из 1".
  {
    campaignId: 'CMP-FIXTURE02',
    title: 'Toluene',
    status: 'RUNNING',
    reach: 'OUTREACH',
    importId: 'IMP-FIXTURE02',
    progress: { total: 1, settled: 0, awaitingReview: 0, failed: 0, byStage: { SOURCING: 1 }, candidateTotal: 0, contactTotal: 0, requestTotal: 0, responseTotal: 0 },
    substance: { cardId: 376, title: 'Toluene', casNumber: '108-88-3', stage: 'SOURCING', waitingFor: null },
    createdAt: ago(0.2),
    updatedAt: ago(0.1),
    completedAt: null,
    plan: { reach: 'OUTREACH', channels: ['EMAIL', 'ECHEMI'], approveRfq: true, draftFirst: false, maxResults: 10, engineIds: null, queryTemplateIds: null, siteProbe: true },
    errors: [],
    events: [{ at: ago(0.2), kind: 'CREATED', actor: 'user:demo', cardId: null, data: { cards: 1, plan: { reach: 'OUTREACH' } } }],
    cancelRequested: false,
    members: [
      { cardId: 376, title: 'Toluene', casNumber: '108-88-3', stage: 'SOURCING', sourcingRunId: 'SRC-RUN-376', candidateCount: 0, contactCount: 0, verifiedCount: 0, requestCount: 0, responseCount: 0, escalationCount: 0, errorCode: null, waitingFor: null, startedAt: ago(0.2), finishedAt: null },
    ],
  },
]

// The list carries the summary only, exactly as the API's own list route does:
// a fixture that returned members would hide a page reading a field the real
// response never sends.
export const campaignList = {
  items: campaigns.map(item => ({
    campaignId: item.campaignId,
    title: item.title,
    status: item.status,
    reach: item.reach,
    importId: item.importId,
    progress: item.progress,
    ...(item.substance ? { substance: item.substance } : {}),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    completedAt: item.completedAt,
  })),
}

export function campaignReviewFixture(campaignId) {
  const campaign = campaigns.find(item => item.campaignId === String(campaignId))
  if (!campaign) return null
  const candidate = (suffix, role, score, decision = 'UNREVIEWED') => ({
    candidateId: `CAND-${suffix}`,
    name: `Zhejiang ${suffix} Chemical Co.`,
    country: 'CN',
    website: `https://${suffix.toLowerCase()}.example.invalid`,
    role,
    score,
    preliminaryStatus: score >= 70 ? 'GREEN' : 'YELLOW',
    reviewDecision: decision,
    promotedSupplierId: null,
    contactCount: score >= 70 ? 2 : 0,
    signals: ['Продукт подтверждён на официальном сайте', 'Роль производителя заявлена на сайте'],
    risks: score >= 70 ? [] : ['Источники содержат противоречивые сведения'],
  })
  // The laboratory purchase shows its real candidates, with the scores and the
  // reasons the pilot asked about.
  const fromRun = member => (member.sourcingRunId === LAB_RUN_ID ? labRun.candidates.map(item => ({
    candidateId: item.id, name: item.name, country: item.country, website: item.website, role: item.role, score: item.score,
    preliminaryStatus: item.preliminaryStatus, reviewDecision: item.reviewDecision, promotedSupplierId: null, contactCount: item.contacts.length,
    signals: item.reliabilitySignals.map(signal => signal.text), risks: item.riskSignals.map(signal => signal.text),
    reliabilitySignals: item.reliabilitySignals, riskSignals: item.riskSignals, webOffers: item.webOffers,
  })) : null)
  return {
    campaignId: campaign.campaignId,
    title: campaign.title,
    status: campaign.status,
    approveRfq: true,
    confirmCandidates: true,
    pendingCandidates: 4,
    pendingRfq: 2,
    items: campaign.members.map(member => ({
      cardId: member.cardId,
      title: member.title,
      casNumber: member.casNumber,
      stage: member.stage,
      sourcingRunId: member.sourcingRunId,
      blockedBy: member.stage === 'FAILED' ? member.errorCode : null,
      candidates: fromRun(member) || (member.stage === 'AWAITING_REVIEW'
        ? [
          candidate(`${member.cardId}A`, 'MANUFACTURER', 78),
          candidate(`${member.cardId}B`, 'UNKNOWN', 54),
          // Decided on an earlier visit: folded away, and revisable.
          candidate(`${member.cardId}C`, 'DISTRIBUTOR', 66, 'VERIFIED_DISTRIBUTOR'),
        ]
        : []),
      // The identity problem the approval screen settles before an RFQ exists.
      normalization: member.stage === 'FAILED'
        ? {
          status: 'NEEDS_REVIEW',
          reasons: ['Введённое название не совпадает с названием или синонимами PubChem.'],
          preferredName: 'Benzene',
          casMatches: true,
          nameMatches: false,
          suggestedCas: null,
        }
        : null,
      rfq: member.stage === 'AWAITING_REVIEW'
        ? {
          status: 'PREPARED',
          documentFingerprint: 'a'.repeat(64),
          approvedAt: null,
          subject: `Request for quotation — ${member.title} (CAS ${member.casNumber})`,
          bodyMarkdown: `Dear Sir or Madam,\n\nWe are sourcing ${member.title}, CAS ${member.casNumber}.`,
          russian: {
            subject: `Запрос цены — ${member.title} (CAS ${member.casNumber})`,
            bodyMarkdown: `Здравствуйте!\n\nНас интересует ${member.title}, CAS ${member.casNumber}.`,
          },
        }
        : null,
    })),
  }
}

export function campaignFixtureById(campaignId) {
  return campaigns.find(item => item.campaignId === String(campaignId)) || null
}

const daysAgo = days => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

/** One event of a conversation's row of marks, as the digest sends it. */
const ribbonMessage = (id, direction, days, preview, extra = {}) => ({
  kind: 'message', id: `COMM-DEMO-${id}`, at: daysAgo(days), direction, channel: 'email',
  automatic: false, failed: false, preview, ...extra,
})

export function campaignConversationsFixture(campaignId) {
  const campaign = campaigns.find(item => item.campaignId === String(campaignId))
  if (!campaign) return null
  // Demonstration mode shows the case the screen exists for: requests prepared
  // under draft-first, every one of them waiting for a person to send it.
  const items = campaign.members
    .filter(member => member.stage === 'AWAITING_REVIEW')
    .map((member, index) => ({
      cardId: member.cardId,
      title: member.title,
      casNumber: member.casNumber,
      awaitingPerson: 1,
      conversations: [{
        assignmentId: `NEG-${member.cardId}-${index}F`,
        supplierId: suppliers[index % suppliers.length].id,
        supplierName: suppliers[index % suppliers.length].name,
        channel: 'email',
        status: 'READY',
        nextAction: 'SEND_INITIAL_RFQ',
        automationPaused: false,
        answered: false,
        awaitingPerson: true,
        waitingFor: 'SEND',
      },
      // And one that is not a letter at all: the supplier declined and the
      // agent was stopped on it. «Отправить» cannot settle it; its page can.
      ...(index === 0 ? [{
        assignmentId: `NEG-${member.cardId}-${index}P`,
        supplierId: suppliers[2].id,
        supplierName: suppliers[2].name,
        channel: 'email',
        status: 'ACTIVE',
        nextAction: 'CLARIFY',
        automationPaused: true,
        answered: true,
        awaitingPerson: true,
        waitingFor: 'PAUSED',
        events: [
          ribbonMessage('C1', 'OUTBOUND', 9, 'Request for quotation: CAS 64-17-5'),
          ribbonMessage('C2', 'INBOUND', 7, 'Could you confirm the quantity and purity?'),
          ribbonMessage('C3', 'OUTBOUND', 7, '10 kg, 99.5% min, CoA required'),
          ribbonMessage('C4', 'INBOUND', 3, 'Sorry, we cannot offer this grade.'),
          { kind: 'escalation', id: 'ESC-90001-5', at: daysAgo(3), resolved: false, title: 'Отказ поставщика: продолжать ли' },
        ],
        eventTotal: 5,
      },
      // The rows of marks the conversations section is read by: one supplier
      // silent for over a week, one whose letter bounced, one that answered.
      {
        assignmentId: `NEG-${member.cardId}-${index}W`,
        supplierId: suppliers[3 % suppliers.length].id,
        supplierName: `${suppliers[3 % suppliers.length].name} (тишина)`,
        channel: 'email',
        status: 'WAITING_SUPPLIER',
        nextAction: 'FOLLOW_UP',
        automationPaused: false,
        answered: false,
        awaitingPerson: false,
        events: [
          ribbonMessage('W1', 'OUTBOUND', 14, 'Request for quotation'),
          ribbonMessage('W2', 'INBOUND', 14, 'Out of office until Monday', { automatic: true }),
          ribbonMessage('W3', 'OUTBOUND', 9, 'Reminder: request for quotation'),
        ],
        eventTotal: 3,
      },
      {
        assignmentId: `NEG-${member.cardId}-${index}B`,
        supplierId: suppliers[4 % suppliers.length].id,
        supplierName: `${suppliers[4 % suppliers.length].name} (недоставлено)`,
        channel: 'whatsapp',
        status: 'WAITING_SUPPLIER',
        nextAction: 'FOLLOW_UP',
        automationPaused: false,
        answered: false,
        // The last letter bounced on the channel still in use: nobody waits on
        // the supplier, a person has to choose another address.
        awaitingPerson: true,
        waitingFor: 'UNDELIVERED',
        events: [
          ribbonMessage('B1', 'OUTBOUND', 4, 'Request for quotation', { failed: true, channel: 'whatsapp' }),
        ],
        eventTotal: 2,
      }] : [])],
    }))
  return {
    campaignId: campaign.campaignId,
    draftFirst: true,
    channels: ['EMAIL', 'WEB_FORM'],
    items,
    total: items.length,
    awaitingPerson: items.length,
    // The other half of the story the screen tells: verified companies the
    // campaign has no allowed way to write to.
    unreachable: campaign.members.slice(0, 1).map(member => ({
      cardId: member.cardId,
      title: member.title,
      casNumber: member.casNumber,
      suppliers: [{
        supplierId: suppliers[1].id,
        name: suppliers[1].name,
        otherChannels: ['whatsapp'],
      }],
    })),
    unreachableTotal: 1,
  }
}

export function campaignMarketplaceFixture(campaignId) {
  const campaign = campaigns.find(item => item.campaignId === String(campaignId))
  if (!campaign) return null
  if (campaign === labCampaign) return { campaignId: campaign.campaignId, enabled: false, items: [], total: 0, posted: 0, pending: 0, awaitingApproval: 0, rejected: 0, quotations: null, running: false }
  // One request per substance, in the three states the block has to explain:
  // posted, waiting for the specialist's approval, and blocked on an RFQ.
  // NEEDS_REVIEW is the state the block and the substance row exist for: the
  // platform asked for a person and the request is neither out nor lost.
  // The fourth was turned down by the platform: it says so in its own words.
  const states = ['SUBMITTED', 'AWAITING_APPROVAL', 'NEEDS_REVIEW', 'REJECTED']
  const items = campaign.members.map((member, index) => ({
    cardId: member.cardId,
    title: member.title,
    casNumber: member.casNumber,
    status: states[index % states.length],
    inquiryId: `ECHEMI-${member.cardId}-4F2A`,
    platformInquiryId: index % states.length === 0 ? 'RFQ2043117' : null,
    // Stopped by "Verify you are human" after Send: the form is held open.
    verificationStage: states[index % states.length] === 'NEEDS_REVIEW' ? 'AFTER_SUBMIT' : null,
    error: states[index % states.length] === 'NEEDS_REVIEW'
      ? 'ECHEMI-357-52C3BB59. Кнопка отправки нажата, но подтверждения площадки мы не увидели. Повторять автоматически не будем: заявка могла уйти. Проверьте её в браузере. Inquiry created: NO'
      : null,
    // Posted three days ago and answered on the platform, one offer not yet
    // collected, and none of them visible: the case «Разместить заново» is for.
    quotations: states[index % states.length] === 'SUBMITTED'
      ? { published: 3, visible: 2, ingested: 2, unread: 1, collectedAt: ago(5) }
      : null,
    repostable: states[index % states.length] === 'SUBMITTED',
    platformMessage: states[index % states.length] === 'REJECTED'
      ? 'Площадка не опубликовала заявку: в списке она помечена «Invalid Inquiries». Продавцы её не видят — ищите это вещество другими каналами.'
      : null,
  }))
  return {
    campaignId: campaign.campaignId,
    enabled: true,
    items,
    total: items.length,
    posted: items.filter(item => item.status === 'SUBMITTED').length,
    pending: items.filter(item => item.status === 'PREPARED').length,
    awaitingApproval: items.filter(item => item.status === 'AWAITING_APPROVAL').length,
    rejected: items.filter(item => item.status === 'REJECTED').length,
    quotations: { published: 3, ingested: 2, unread: 1, hidden: 1, lastCollectedAt: ago(5) },
    running: false,
  }
}

export const suppliers = [
  { id: 'SUP-A19F', name: 'Qingdao Nova Chemical Co.', country: 'CN', qualificationStatus: 'UNDER_REVIEW', contacts: [{ id: 'CONTACT-91', name: 'Lin Wei', role: 'Export manager', channel: 'email', address: 'lin.wei@fixture.invalid', verificationStatus: 'VERIFIED', active: true }], capabilities: [{ casNumber: '106-99-0', productName: '1,3-Butadiene', verificationStatus: 'CLAIMED', source: 'ECHEMI_MARKETPLACE_LISTING', sourceUrl: 'https://example.invalid/source/1' }], updatedAt: ago(1) },
  { id: 'SUP-B72D', name: 'Jiangsu Meridian Materials', country: 'CN', qualificationStatus: 'QUALIFIED', contacts: [{ id: 'CONTACT-27', name: 'Mei Chen', role: 'International sales', channel: 'whatsapp', address: '+86 •••• 1842', verificationStatus: 'VERIFIED', active: true }], capabilities: [{ casNumber: '106-99-0', productName: 'Butadiene, polymerization grade', verificationStatus: 'VERIFIED', source: 'OFFICIAL_CATALOGUE', sourceUrl: 'https://example.invalid/source/2' }], updatedAt: ago(3) },
  { id: 'SUP-C11A', name: 'Arclight Fine Chemicals', country: 'DE', qualificationStatus: 'UNVERIFIED', contacts: [{ id: 'CONTACT-33', name: 'Sofia Klein', role: 'Sales', channel: 'email', address: 'sofia.klein@fixture.invalid', verificationStatus: 'UNVERIFIED', active: true }], capabilities: [{ casNumber: '71-43-2', productName: 'Benzene analytical standard', verificationStatus: 'CLAIMED', source: 'MANUAL' }], updatedAt: ago(16) },
]

export const negotiations = [
  { id: 'NEG-1042-A1', cardId: 1042, cardTitle: cards[0].title, supplierId: 'SUP-A19F', supplierName: suppliers[0].name, contactId: 'CONTACT-91', contactName: 'Lin Wei', channel: 'email', status: 'WAITING_SUPPLIER', nextAction: 'FOLLOW_UP', nextActionAt: ago(-18), lastDispatchStatus: 'DELIVERED', requiresHuman: false, updatedAt: ago(7) },
  { id: 'NEG-1042-B2', cardId: 1042, cardTitle: cards[0].title, supplierId: 'SUP-B72D', supplierName: suppliers[1].name, contactId: 'CONTACT-27', contactName: 'Mei Chen', channel: 'whatsapp', status: 'ESCALATED', nextAction: 'FOLLOW_UP', lastDispatchStatus: 'DELIVERED', requiresHuman: true, updatedAt: ago(2) },
  // Paused because the card moved under it: the conversation is alive, and one
  // decision — continue, restart, stop — is owed by a person.
  { id: 'NEG-1042-C3', cardId: 1042, cardTitle: cards[0].title, supplierId: 'SUP-A19F', supplierName: suppliers[0].name, contactId: 'CONTACT-91', contactName: 'Lin Wei', channel: 'email', status: 'PAUSED_BY_CHANGE', nextAction: 'FOLLOW_UP', lastDispatchStatus: 'DELIVERED', requiresHuman: false, updatedAt: ago(1), cardChange: { detectedAt: ago(1), previousRfqId: 'RFQ-1042', currentRfqId: 'RFQ-1042', rfqStatus: 'DRAFT', rfqApproved: false, changedFields: [{ field: 'target_volume', before: '20 MT', after: '35 MT' }, { field: 'purity', before: '99.5%', after: '99.7%' }], draftStatus: 'PREPARING', draftCompositionId: null, resolution: null } },
  { id: 'NEG-1024-A3', cardId: 1024, cardTitle: cards[3].title, supplierId: 'SUP-A19F', supplierName: suppliers[0].name, contactId: 'CONTACT-91', contactName: 'Lin Wei', channel: 'email', status: 'FAILED', nextAction: 'SEND_INITIAL_RFQ', lastDispatchStatus: 'FAILED', lastWorkerError: 'Почтовый шлюз отклонил сообщение после последней попытки.', requiresHuman: true, updatedAt: ago(13) },
]

export const messages = [
  { id: 'MSG-1', kind: 'system_outbound', author: 'Procurement Agent', text: 'RFQ-1042 отправлен: запрошены цена, MOQ, CoA/TDS, сроки и условия оплаты.', createdAt: ago(30), status: 'DELIVERED' },
  { id: 'MSG-2', kind: 'supplier', author: 'Lin Wei', channel: 'email', text: 'Предлагаем 1,3-бутадиен 99,5%. Цена — 1 240 USD/MT, FCA Shanghai. MOQ 18 MT.', createdAt: ago(9), status: 'RECEIVED', sourceId: 'SRC-1042-01', spans: [
    { field: 'purity', label: 'Чистота', value: '99.5%', status: 'PRESENT', start: 24, end: 29, quote: '99,5%' },
    { field: 'price', label: 'Цена', value: '1240', status: 'PRESENT', start: 38, end: 50, quote: '1 240 USD/MT' },
    { field: 'incoterm', label: 'Базис', value: 'FCA', status: 'PRESENT', start: 52, end: 64, quote: 'FCA Shanghai' },
    { field: 'moq', label: 'MOQ', value: '18 MT', status: 'PRESENT', start: 66, end: 75, quote: 'MOQ 18 MT' },
  ] },
  { id: 'MSG-3', kind: 'interpretation', author: 'Supplier Response Intelligence', text: 'Извлечены цена, валюта, базис и MOQ. Не подтверждены CoA, TDS, срок поставки и условия оплаты.', createdAt: ago(8), status: 'PROCESSED' },
  { id: 'MSG-4', kind: 'human', author: 'Специалист закупок', text: 'Проверить, входит ли экспортное оформление в FCA, и запросить образец.', createdAt: ago(6), status: 'RECORDED' },
]

/** Contacts the demonstration supplier can actually be written to. */
export const negotiationContacts = [
  { contactId: 'CONTACT-91', name: 'Lin Wei', channel: 'email', address: 'lin.wei@qingdao-nova.example', verificationStatus: 'VERIFIED', active: true, usable: true, workerDispatch: true, isCurrent: true },
  { contactId: 'CONTACT-92', name: 'Lin Wei', channel: 'whatsapp', address: '+8613800138000', verificationStatus: 'VERIFIED', active: true, usable: true, workerDispatch: true, isCurrent: false },
  { contactId: 'CONTACT-93', name: 'Форма на сайте', channel: 'web_form', address: 'https://qingdao-nova.example/rfq', verificationStatus: 'UNVERIFIED', active: true, usable: true, workerDispatch: false, isCurrent: false },
]

/** The quotation the demonstration reply produced, tied to that reply. */
export const negotiationQuotes = [
  {
    responseId: 'RESP-1042-01', revision: 2, isLatest: true, communicationId: 'MSG-2',
    channel: 'email', receivedAt: ago(9), completeness: 'NEEDS_CLARIFICATION',
    productIdentityStatus: 'MATCHED', conflictingFields: [], missingFields: ['payment_terms'],
    fields: [
      { key: 'price', label: 'Цена', value: '1 240 USD/MT', status: 'PRESENT' },
      { key: 'quoted_quantity', label: 'Количество', value: '20 MT', status: 'PRESENT' },
      { key: 'moq', label: 'MOQ', value: '18 MT', status: 'PRESENT' },
      { key: 'incoterm', label: 'Базис', value: 'FCA Shanghai', status: 'PRESENT' },
      { key: 'lead_time', label: 'Срок', value: null, status: 'UNKNOWN' },
      { key: 'payment_terms', label: 'Оплата', value: null, status: 'UNKNOWN' },
      { key: 'purity', label: 'Чистота', value: '99.5%', status: 'PRESENT' },
      { key: 'grade', label: 'Грейд', value: 'Industrial', status: 'PRESENT' },
      { key: 'manufacturer', label: 'Производитель', value: null, status: 'UNKNOWN' },
      { key: 'offered_product', label: 'Предложено', value: '1,3-бутадиен', status: 'PRESENT' },
      { key: 'sample_available', label: 'Образец', value: null, status: 'UNKNOWN' },
    ],
  },
]

export const proposals = [
  { id: 'RESP-90011-01', cardId: 90011, cardTitle: 'Натрия сульфат безводный', cardCas: '7757-82-6', supplierName: 'ООО «Реахим-Сервис»', supplierCountry: 'RU', supplierWebsite: 'https://reachem-service.example.invalid', revision: 1, completeness: 'COMPLETE', productIdentityStatus: 'MATCHED', price: '690', currency: 'RUB', priceUnit: 'кг', quantity: '5 кг', moq: '1 кг', incoterm: null, namedPlace: null, leadTime: '2 рабочих дня', paymentTerms: 'по счёту', grade: 'ч.д.а.', purity: '99%', coa: 'PROVIDED', fieldStates: {}, warnings: [], updatedAt: ago(20) },
  { id: 'RESP-90011-02', cardId: 90011, cardTitle: 'Натрия сульфат безводный', cardCas: '7757-82-6', supplierName: 'Sigma-Aldrich (через посредника)', supplierCountry: 'US', supplierWebsite: 'https://sigmaaldrich.example.invalid', revision: 1, completeness: 'COMPLETE', productIdentityStatus: 'MATCHED', price: '22 400', currency: 'RUB', priceUnit: 'кг', quantity: '5 кг', moq: null, incoterm: null, namedPlace: null, leadTime: '4-5 weeks', grade: 'ACS reagent', purity: '≥99%', coa: 'PROVIDED', fieldStates: {}, warnings: [], updatedAt: ago(19) },
  { id: 'RESP-90011-03', cardId: 90011, cardTitle: 'Натрия сульфат безводный', cardCas: '7757-82-6', supplierName: 'Loba Chemie Pvt. Ltd.', supplierCountry: 'IN', supplierWebsite: 'https://lobachemie.example.invalid', revision: 1, completeness: 'NEEDS_CLARIFICATION', productIdentityStatus: 'MATCHED', price: '11.5', currency: 'USD', priceUnit: 'KG', quantity: '5 KG', moq: '25 KG', incoterm: 'CIP', namedPlace: 'Moscow', leadTime: '28–35 days', grade: 'AR', purity: '99%', coa: 'CLAIMED_AVAILABLE', fieldStates: {}, warnings: [], updatedAt: ago(18) },
  { id: 'RESP-90011-04', cardId: 90011, cardTitle: 'Натрия сульфат безводный', cardCas: '7757-82-6', supplierName: 'Shanghai Macklin Biochemical', supplierCountry: 'CN', supplierWebsite: 'https://macklin.example.invalid', revision: 1, completeness: 'NEEDS_CLARIFICATION', productIdentityStatus: 'MATCHED', price: '98.64', currency: 'CNY', priceUnit: 'KG', quantity: '5 KG', moq: null, incoterm: 'EXW', namedPlace: 'Shanghai', leadTime: null, grade: 'AR', purity: '99%', coa: 'UNKNOWN', fieldStates: {}, warnings: [], updatedAt: ago(18) },
  { id: 'RESP-1042-01', cardId: 1042, quotes: [{ index: 0, price: '1 240', currency: 'USD', priceUnit: 'MT', incoterm: 'CIF', namedPlace: 'Novorossiysk', excluded: null }, { index: 1, price: '288', currency: 'USD', priceUnit: null, incoterm: null, namedPlace: null, excluded: { reason: 'цена другого вещества', at: ago(1), by: 'USER:demo' } }], supplierId: 'SUP-A19F', supplierName: suppliers[0].name, supplierWebsite: 'https://qingdao-nova.example/', revision: 2, completeness: 'NEEDS_CLARIFICATION', productIdentityStatus: 'MATCHED', price: '1 240', currency: 'USD', priceUnit: 'MT', quantity: '20 MT', moq: '18 MT', incoterm: 'FCA', namedPlace: 'Shanghai', leadTime: undefined, paymentTerms: undefined, grade: 'Industrial', purity: '99.5%', coa: 'CLAIMED_AVAILABLE', tds: 'UNKNOWN', sds: 'CLAIMED_ATTACHED', sampleAvailable: undefined, fieldStates: { price: 'PRESENT', leadTime: 'UNKNOWN', paymentTerms: 'UNKNOWN', coa: 'PRESENT', tds: 'UNKNOWN', sampleAvailable: 'UNKNOWN' }, originalValues: { price: 'USD 1240 per metric ton', incoterm: 'FCA Shanghai' }, warnings: ['Не подтверждены условия оплаты', 'Не указан срок поставки'], updatedAt: ago(8) },
  { id: 'RESP-1042-02', cardId: 1042, supplierId: 'SUP-B72D', supplierName: suppliers[1].name, supplierWebsite: 'https://meridian-materials.example/', revision: 1, completeness: 'NEEDS_HUMAN_REVIEW', productIdentityStatus: 'UNVERIFIED', price: '1 310', currency: 'USD', priceUnit: 'MT', quantity: '20 MT', moq: '20 MT', incoterm: 'CIP', namedPlace: 'Moscow', leadTime: '28–35 days', paymentTerms: '30% advance / 70% before shipment', grade: 'Polymerization grade', purity: '99.7%', coa: 'PROVIDED', tds: 'PROVIDED', sds: 'PROVIDED', sampleAvailable: 'Available', fieldStates: { price: 'PRESENT', leadTime: 'PRESENT', paymentTerms: 'PRESENT', coa: 'PRESENT', tds: 'PRESENT', sampleAvailable: 'PRESENT' }, originalValues: { price: 'USD 1,310/MT', leadTime: '4-5 weeks after deposit' }, warnings: ['CAS не указан в ответе поставщика: идентичность продукта требует проверки'], updatedAt: ago(3) },
  // Two answers to a campaign substance, so its row shows a price range.
  { id: 'RESP-90001-01', cardId: 90001, supplierId: 'SUP-A19F', supplierName: suppliers[0].name, revision: 1, completeness: 'NEEDS_CLARIFICATION', productIdentityStatus: 'MATCHED', price: '831.51', currency: 'USD', priceUnit: 'KG', quantity: '1000 KG', moq: '500 KG', incoterm: 'FCA', namedPlace: 'Shanghai', coa: 'UNKNOWN', tds: 'UNKNOWN', sds: 'UNKNOWN', fieldStates: {}, warnings: [], evidence: {}, sourceReferences: [], updatedAt: ago(2) },
  { id: 'RESP-90001-02', cardId: 90001, supplierId: 'SUP-B72D', supplierName: suppliers[1].name, revision: 1, completeness: 'COMPLETE', productIdentityStatus: 'MATCHED', price: '1 200', currency: 'USD', priceUnit: 'KG', quantity: '1000 KG', moq: '250 KG', incoterm: 'CIP', namedPlace: 'Moscow', coa: 'PROVIDED', tds: 'PROVIDED', sds: 'PROVIDED', fieldStates: {}, warnings: [], evidence: {}, sourceReferences: [], updatedAt: ago(1) },
  { id: 'RESP-1042-03', cardId: 1042, supplierName: 'Fixture Industrial Trading', revision: 3, completeness: 'CONFLICTING', productIdentityStatus: 'MISMATCH', price: '1 180', currency: 'USD', priceUnit: 'MT', quantity: '20 MT', moq: '10 MT', incoterm: 'EXW', namedPlace: 'Ningbo', leadTime: '21 days', paymentTerms: 'T/T', grade: 'Industrial', purity: '99%', coa: 'CLAIMED_ATTACHED', tds: 'UNKNOWN', sds: 'UNKNOWN', fieldStates: { price: 'PRESENT', purity: 'CONFLICT', coa: 'AMBIGUOUS', tds: 'UNKNOWN' }, originalValues: { purity: '99% min / 99.5% typical' }, warnings: ['Предложенная чистота противоречива', 'Идентичность продукта не совпадает с запросом'], updatedAt: ago(2) },
]

export const escalations = [
  { id: 'ESC-1042-77', cardId: 1042, negotiationId: 'NEG-1042-B2', cardTitle: cards[0].title, supplierId: 'SUP-B72D', supplierName: suppliers[1].name, contactId: 'CONTACT-27', status: 'OPEN', priority: 88, title: 'Не подтверждена идентичность продукта', recommendation: 'Сверить CAS и спецификацию до продолжения переговоров.', risks: [{ category: 'PRODUCT_IDENTITY', code: 'product_identity_unverified', reason: 'В ответе поставщика нет CAS-номера.', evidence: ['We can offer polymerization grade material.'] }], assignedTo: 'Мария Соколова', createdAt: ago(3), updatedAt: ago(2) },
  { id: 'ESC-1038-12', cardId: 1038, cardTitle: cards[1].title, supplierId: 'SUP-A19F', supplierName: suppliers[0].name, status: 'IN_REVIEW', priority: 72, title: 'Требуется выбор аналога и грейда', recommendation: 'Специалисту сопоставить техническую спецификацию с областью применения.', risks: [{ category: 'GRADE_SELECTION', code: 'grade_ambiguity', reason: 'Найдено несколько несовпадающих силиконовых формул.', evidence: [] }], assignedTo: 'Алексей Орлов', createdAt: ago(22), updatedAt: ago(4) },
]

// One open case on a purchase position, so the purchase page shows its
// Эскалации section with something in it.
escalations.push({
  ...escalations[0],
  id: 'ESC-90001-5',
  cardId: 90001,
  cardTitle: '1,3-Бутадиен',
  negotiationId: 'NEG-90001-0F',
  supplierId: 'SUP-A19F',
  supplierName: suppliers[0].name,
  status: 'OPEN',
})

export const activity = [
  { id: 'ACT-1', type: 'supplier_response', level: 'success', title: 'Ответ поставщика обработан', description: 'Обновлено предложение RESP-1042-01, ревизия 2.', entityType: 'proposal', entityId: 'RESP-1042-01', cardId: 1042, createdAt: ago(1) },
  { id: 'ACT-2', type: 'attachment_failure', level: 'error', title: 'Не удалось обработать вложение', description: 'Файл с паспортом качества не распознан. Автоматическая повторная попытка завершилась ошибкой.', entityType: 'negotiation', entityId: 'NEG-1042-B2', cardId: 1042, retryStatus: 'FAILED_FINAL', diagnostic: 'attachment_ingestion: unsupported embedded image encoding', createdAt: ago(2) },
  { id: 'ACT-3', type: 'escalation', level: 'warning', title: 'Создана эскалация', description: 'Идентичность продукта требует проверки специалистом.', entityType: 'escalation', entityId: 'ESC-1042-77', cardId: 1042, createdAt: ago(3) },
  { id: 'ACT-4', type: 'message_failure', level: 'error', title: 'RFQ не доставлен', description: 'Почтовый шлюз отклонил сообщение. Следующая попытка не запланирована.', entityType: 'negotiation', entityId: 'NEG-1024-A3', cardId: 1024, retryStatus: 'FAILED_FINAL', diagnostic: 'smtp: 550 recipient rejected', createdAt: ago(13) },
  { id: 'ACT-5', type: 'normalization', level: 'warning', title: 'Вещество требует ручной проверки', description: 'CAS и название дают неоднозначное соответствие.', entityType: 'card', entityId: '1038', cardId: 1038, createdAt: ago(18) },
]

export function overviewFixture() {
  return {
    kpis: { activeCards: 4, waitingSupplier: 2, needsSpecialist: 3, readyProposals: 1, pricedProposals: 3, failures: 2 },
    stages: [
      { id: 'SOURCING', label: 'Поиск и проверка', count: 1, cards: cards.filter(item => item.stage === 'SOURCING') },
      { id: 'NEGOTIATION', label: 'Переговоры', count: 2, cards: cards.filter(item => ['NEGOTIATION', 'WAITING_SUPPLIER'].includes(item.stage)) },
      { id: 'COMPARISON', label: 'Сравнение', count: 1, cards: cards.filter(item => item.stage === 'COMPARISON') },
    ],
    attention: escalations,
    recentActivity: activity.slice(0, 4),
  }
}

export const playbookItems = [
  { itemId: 'PB-DEMO-DIR-1', kind: 'DIRECTIVE', title: 'Не раскрывать целевую цену и объём потребности', body: 'Не называй поставщику ориентир цены и целевой годовой объём из карточки позиции.', language: 'any', topic: null, scope: { cardIds: [], supplierIds: [], countries: [], channels: [], stages: [], specificity: 0 }, forbidsDisclosure: ['TARGET_PRICE'], verbatim: false, enabled: true, version: 1, provenance: 'DEFAULT', needsCustomerReview: false, history: [] },
  { itemId: 'PB-DEMO-DIR-2', kind: 'DIRECTIVE', title: 'Китай: экспортная лицензия', body: 'Если поставщик находится в Китае, уточни наличие экспортной лицензии на это вещество.', language: 'any', topic: null, scope: { cardIds: [], supplierIds: [], countries: ['CN'], channels: [], stages: [], specificity: 1 }, forbidsDisclosure: [], verbatim: false, enabled: true, version: 2, provenance: 'DEFAULT', needsCustomerReview: false, history: [] },
  { itemId: 'PB-DEMO-BLK-1', kind: 'BLOCK', title: 'Ответ о применении вещества', body: '[ТРЕБУЕТ ЗАПОЛНЕНИЯ ЗАКАЗЧИКОМ] Укажите, что сообщать поставщику о применении.', language: 'any', topic: 'APPLICATION', scope: { cardIds: [], supplierIds: [], countries: [], channels: [], stages: [], specificity: 0 }, forbidsDisclosure: [], verbatim: false, enabled: true, version: 1, provenance: 'DEFAULT', needsCustomerReview: true, history: [] },
  { itemId: 'PB-DEMO-LCK-1', kind: 'LOCKED_CLAUSE', title: 'Точный CAS без замены', body: 'Please quote this exact CAS: a different product, grade or concentration is not a substitute without written approval.', language: 'en', topic: null, scope: { cardIds: [], supplierIds: [], countries: [], channels: [], stages: ['FIRST_CONTACT'], specificity: 1 }, forbidsDisclosure: [], verbatim: true, enabled: true, version: 1, provenance: 'DEFAULT', needsCustomerReview: false, history: [] },
]

export const compositions = [
  { compositionId: 'CMP-DEMO-1', assignmentId: 'NEG-1042-B2', cardId: 1042, supplierId: 'SUP-B72D', contactId: 'CONTACT-27', channel: 'email', language: 'en', stage: 'CLARIFICATION', trigger: 'INBOUND_MESSAGE', reviewMode: 'DRAFT_FIRST', status: 'DRAFT', appliedItems: [{ itemId: 'PB-DEMO-DIR-1', kind: 'DIRECTIVE', title: 'Не раскрывать целевую цену и объём потребности', version: 1, topic: null, reason: 'Действует для всех сообщений.' }, { itemId: 'PB-DEMO-DIR-2', kind: 'DIRECTIVE', title: 'Китай: экспортная лицензия', version: 2, topic: null, reason: 'Правило задано для стран: CN.' }], detectedTopics: ['DOCUMENTS', 'DELIVERY_TERMS'], missingFields: ['coa', 'incoterm'], withheld: ['TARGET_PRICE'], checks: [{ check: 'NOT_EMPTY', status: 'PASSED', detail: 'Черновик содержит текст.' }, { check: 'LOCKED_CLAUSES_PRESENT', status: 'SKIPPED', detail: 'Для этой стадии обязательные формулировки не заданы.' }, { check: 'NO_FORBIDDEN_DISCLOSURE', status: 'PASSED', detail: 'Закрытые данные карточки не раскрыты: TARGET_PRICE' }, { check: 'NO_UNFILLED_PLACEHOLDER', status: 'PASSED', detail: 'Незаполненных шаблонных маркеров нет.' }], draftText: 'Thank you for the quotation.\n\nCould you please confirm:\n1. The delivery basis you can offer and the lead time.\n2. Whether a recent CoA can be provided before shipment.\n\nWe also need confirmation of your export licence for this substance.', editedText: null, draftSha256: 'a'.repeat(64), sourceResponseId: 'RESP-1042-02', sourceCommunicationId: null, communicationId: null, wasEdited: false, createdAt: ago(2), decidedAt: null, decidedByPrincipalKey: null, decisionNote: null },
  { compositionId: 'CMP-DEMO-2', assignmentId: 'NEG-1042-A1', cardId: 1042, supplierId: 'SUP-A19F', contactId: 'CONTACT-11', channel: 'email', language: 'en', stage: 'FIRST_CONTACT', trigger: 'FIRST_CONTACT', reviewMode: 'AUTO', status: 'SENT', appliedItems: [{ itemId: 'PB-DEMO-LCK-1', kind: 'LOCKED_CLAUSE', title: 'Точный CAS без замены', version: 1, topic: null, reason: 'Правило задано для стадии FIRST_CONTACT.' }], detectedTopics: [], missingFields: [], withheld: [], checks: [{ check: 'LOCKED_CLAUSES_PRESENT', status: 'PASSED', detail: 'Все обязательные формулировки присутствуют дословно: Точный CAS без замены' }], draftText: 'Hello,\n\nWe are looking for Acetone (CAS 67-64-1), 20 MT.\n\nPlease quote this exact CAS: a different product, grade or concentration is not a substitute without written approval.', editedText: null, draftSha256: 'b'.repeat(64), sourceResponseId: null, sourceCommunicationId: null, communicationId: 'COMM-DEMO-9', wasEdited: false, createdAt: ago(30), decidedAt: ago(30), decidedByPrincipalKey: 'USER:demo', decisionNote: null },
]

export function playbookVocabularyFixture() {
  return {
    kinds: ['DIRECTIVE', 'BLOCK', 'LOCKED_CLAUSE'],
    topics: ['APPLICATION', 'VOLUME', 'GRADE', 'DOCUMENTS', 'DELIVERY_TERMS', 'SAMPLE', 'PAYMENT', 'COMPANY'],
    stages: ['FIRST_CONTACT', 'CLARIFICATION', 'FOLLOW_UP', 'NEGOTIATION', 'CLOSING'],
    disclosureGuards: ['TARGET_PRICE', 'TARGET_VOLUME', 'APPLICATION_AREA', 'SPECIALIST_COMMENTS'],
    languages: ['any', 'ru', 'en'],
  }
}

export function playbookFixture(filters = {}) {
  const items = playbookItems.filter(item => !filters.kind || item.kind === filters.kind)
  return {
    items,
    counts: { DIRECTIVE: 2, BLOCK: 1, LOCKED_CLAUSE: 1 },
    needsCustomerReview: playbookItems.filter(item => item.needsCustomerReview).length,
  }
}

export function playbookItemFixture(itemId) {
  const item = playbookItems.find(entry => entry.itemId === itemId)
  return item ? { ...item, usageCount: 3 } : null
}

export function compositionsFixture(filters = {}) {
  return {
    compositions: compositions.filter(item =>
      (!filters.status || item.status === filters.status) &&
      (!filters.assignmentId || item.assignmentId === filters.assignmentId)),
    hasMore: false,
  }
}

export function compositionFixture(compositionId) {
  return compositions.find(item => item.compositionId === compositionId) || null
}

export function negotiationActivityFixture() {
  return {
    generatedAt: ago(0),
    counts: { queued: 2, active: 1, waitingSupplier: 2, followUpDue: 1, ready: 1, escalated: 1, stale: 0, complete: 3, dueNow: 1, quarantine: 1, awaitingReview: 1 },
    dueNow: [{ id: 'NEG-1042-B2', cardId: 1042, cardTitle: cards[0].title, supplierId: 'SUP-B72D', supplierName: suppliers[1].name, channel: 'email', status: 'FOLLOW_UP_DUE', nextActionAt: ago(1) }],
    scheduled: [{ id: 'NEG-1042-A1', cardId: 1042, cardTitle: cards[0].title, supplierId: 'SUP-A19F', supplierName: suppliers[0].name, channel: 'email', status: 'WAITING_SUPPLIER', nextActionAt: ago(-20) }],
    stuck: [{ id: 'NEG-1024-A3', cardId: 1024, cardTitle: cards[2]?.title || 'Карточка #1024', supplierId: 'SUP-A19F', supplierName: suppliers[0].name, channel: 'email', status: 'ESCALATED', lastWorkerError: 'smtp: 550 recipient rejected', escalationReason: 'Черновик сообщения отклонён специалистом' }],
    quarantine: [{ id: 'UNASSIGNED-DEMO-1', channel: 'email', address: 'sales@unknown-trading.example', bridgeJid: 'procurement-email4@procurementassistant.x.h9y.localhost', conversationId: null, externalMessageId: 'demo-1', subject: 'Acetone 99.5% — quotation', text: 'Dear Sir, we can supply acetone at competitive price. Please advise your requirement.', attachmentUrls: [], status: 'NEEDS_IDENTIFICATION', resolvedAssignmentId: null, dismissalReason: null, createdAt: ago(5) }],
    quarantineTotal: 1,
  }
}

export function quarantineFixture(filters = {}) {
  const all = negotiationActivityFixture().quarantine
  return {
    messages: all.filter(item => !filters.channel || item.channel === filters.channel),
    status: filters.status || 'NEEDS_IDENTIFICATION',
  }
}

// What contacted suppliers' own sites say about the substance, before and
// beside their replies. Always a hint with its source, never the offer.
export const siteLookups = [
  { cardId: 1042, supplierId: 'SUP-A19F', supplierName: suppliers[0].name, supplierWebsite: 'https://qingdao-nova.example/', negotiationId: 'NEG-1042-A1', status: 'FOUND', grades: [{ label: 'Polymerization grade', quote: '1,3-Butadiene 106-99-0, Polymerization grade, 99.5% min', sourceUrl: 'https://qingdao-nova.example/products/butadiene' }], sourceUrl: 'https://qingdao-nova.example/products/butadiene', water: { value: '≤ 20 ppm', quote: 'Water ≤ 20 ppm', sourceUrl: 'https://qingdao-nova.example/products/butadiene' }, documents: { sds: 'https://qingdao-nova.example/files/butadiene-sds.pdf' }, website: 'https://qingdao-nova.example/', checkedAt: ago(20), pagesRead: 2 },
  { cardId: 1042, supplierId: 'SUP-B72D', supplierName: suppliers[1].name, supplierWebsite: 'https://meridian-materials.example/', negotiationId: 'NEG-1042-B2', status: 'NOT_FOUND', grades: [], sourceUrl: null, water: null, documents: {}, website: 'https://meridian-materials.example/', checkedAt: ago(20), pagesRead: 4 },
  { cardId: 1042, supplierId: 'SUP-C11A', supplierName: suppliers[2].name, supplierWebsite: 'https://arclight.example/', negotiationId: 'NEG-1042-C3', status: 'FOUND', grades: [{ label: 'Industrial grade', quote: 'Butadiene (CAS 106-99-0), Industrial grade', sourceUrl: 'https://arclight.example/catalog/106-99-0' }], sourceUrl: 'https://arclight.example/catalog/106-99-0', water: null, documents: { coa: 'https://arclight.example/coa/106-99-0.pdf' }, website: 'https://arclight.example/', checkedAt: ago(6), pagesRead: 1 },
]

export const awaitingSuppliers = [
  { cardId: 1042, supplierId: 'SUP-C11A', supplierName: suppliers[2].name, supplierWebsite: 'https://arclight.example/', negotiationId: 'NEG-1042-C3', negotiationStatus: 'WAITING_SUPPLIER' },
]

export const siteRuns = {
  1042: { runId: 'SGR-DEMO', running: false, total: 3, done: 3, found: 2, stopped: false, startedAt: ago(6.1), finishedAt: ago(6) },
}
