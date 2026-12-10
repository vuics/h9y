import test from 'node:test'
import assert from 'node:assert/strict'

import {
  countryFlag, deliveryWords, groupOffersBySubstance, groupPacksBySeller, hasComparablePrice, humanPrice, leadTimeWords,
  marketplaceOf, moneyWords, offerBasis, offerBasisWords, offerNote, offerNoteWords, packsWord, priceRanges, priceSummary,
  pricedCount, sortByOrigin, sortByPrice, splitSuppliers, statusTally, supplierOrigin, threadsWithOffers, UNFRIENDLY_COUNTRIES,
} from './offers.js'

// Numbers are grouped with a no-break space so «1 200» never wraps; the tests
// read them with an ordinary one.
const plain = value => (Array.isArray(value) ? value.map(plain) : String(value).replace(/\u00a0/g, ' '))

const offer = (cardId, price, extra = {}) => ({ cardId, cardTitle: `Вещество ${cardId}`, price, currency: 'USD', priceUnit: 'KG', completeness: 'NEEDS_CLARIFICATION', updatedAt: '2026-09-18', ...extra })

test('an amount without currency or unit is not a comparable price', () => {
  assert.equal(hasComparablePrice(offer(1, 10)), true)
  assert.equal(hasComparablePrice(offer(1, 10, { currency: null })), false)
  assert.equal(hasComparablePrice(offer(1, null)), false)
})

test('prices are a range per currency and unit, never a single "best"', () => {
  assert.deepEqual(plain(priceRanges([offer(1, 1200), offer(1, 831.51), offer(1, 5, { currency: 'CNY' }), offer(1, null)])), [
    '831,51–1 200 долларов за 1 кг',
    '5 юаней за 1 кг',
  ])
})

test('offers group by substance, the ones with prices first', () => {
  const groups = groupOffersBySubstance([
    offer(2, null),
    offer(1, 10, { completeness: 'COMPLETE' }),
    offer(1, 12),
    offer(2, null, { cardTitle: undefined }),
  ])
  assert.deepEqual(groups.map(group => [group.cardId, group.offers.length, group.priced, group.complete]), [[1, 2, 2, 1], [2, 2, 0, 0]])
  assert.equal(groups[0].title, 'Вещество 1')
})

test('offers sort cheapest first within a currency, unpriced last', () => {
  const sorted = sortByPrice([
    offer(1, 142, { id: 'c' }),
    offer(1, null, { id: 'none' }),
    offer(1, 140, { id: 'cny', currency: 'CNY' }),
    offer(1, 113.5, { id: 'a' }),
  ])
  assert.deepEqual(sorted.map(item => item.id), ['cny', 'a', 'c', 'none'])
})

test('basis and note read as the supplier wrote them', () => {
  assert.equal(offerBasis({ incoterm: 'CIP', namedPlace: 'Москва' }), 'CIP Москва')
  assert.equal(offerBasis({ incoterm: 'EXW', namedPlace: null }), 'EXW')
  assert.equal(offerNote({ moq: '1 MT', paymentTerms: '100% T/T' }), 'MOQ 1 MT; 100% T/T')
  assert.equal(offerNote({}), '')
})

test('suppliers split into offered and silent, people first among the silent', () => {
  const threads = [
    { assignmentId: 'NEG-1', supplierId: 'S1', status: 'WAITING_SUPPLIER' },
    { assignmentId: 'NEG-2', supplierId: 'S2', status: 'WAITING_SUPPLIER' },
    { assignmentId: 'NEG-3', supplierId: 'S3', status: 'QUEUED', awaitingPerson: true },
  ]
  const { offered, silent } = splitSuppliers([offer(1, 10, { negotiationId: 'NEG-1' }), offer(1, 9, { supplierId: 'ECHEMI-7' })], threads)
  assert.deepEqual(offered.map(row => row.thread?.assignmentId ?? null), [null, 'NEG-1'])
  assert.deepEqual(silent.map(thread => thread.assignmentId), ['NEG-3', 'NEG-2'])
})

test('the silent ones are tallied by status, largest group first', () => {
  const threads = [{ s: 'в очереди' }, { s: 'ждём поставщика' }, { s: 'ждём поставщика' }]
  assert.equal(statusTally(threads, thread => thread.s), '2 ждём поставщика · 1 в очереди')
})

test('every conversation keeps its offer, people first, then offers', () => {
  const threads = [
    { assignmentId: 'NEG-1', supplierId: 'S1' },
    { assignmentId: 'NEG-2', supplierId: 'S2' },
    { assignmentId: 'NEG-3', supplierId: 'S3', awaitingPerson: true },
  ]
  const rows = threadsWithOffers([offer(1, 10, { id: 'R2', negotiationId: 'NEG-2' })], threads)
  assert.deepEqual(rows.map(row => [row.thread.assignmentId, row.offer?.id ?? null]), [['NEG-3', null], ['NEG-2', 'R2'], ['NEG-1', null]])
})

test('an offer set aside is not among the offers of its substance', () => {
  const groups = groupOffersBySubstance([
    { id: 'A', cardId: 1, price: '100', currency: 'USD', priceUnit: 'KG' },
    { id: 'B', cardId: 1, price: '1', currency: 'USD', priceUnit: 'KG', excluded: { reason: 'поддельный домен' } },
  ])
  assert.deepEqual(groups[0].offers.map(offer => offer.id), ['A'])
})

test('every price is named, a pack price with its pack', () => {
  // CMP-B24A6FE2EB, 09.11: Chemdad's "1700 CNY" for 5 ml stood behind
  // Gentaur's "140 EUR, единица не указана", and Пущинские's КП had no currency.
  const offers = [
    offer(7, 140, { currency: 'EUR', priceUnit: null, quantity: null }),
    offer(7, 1700, { currency: 'CNY', priceUnit: null, quantity: '5 ML' }),
    offer(7, 7947.45, { currency: null, priceUnit: 'ШТ' }),
    offer(7, 13.5, { priceUnit: 'MG' }),
    offer(7, null),
  ]
  assert.deepEqual(plain(priceSummary(offers)), [
    '13,5 доллара за 1 мг',
    '140 евро, единица не указана',
    '1 700 юаней за 5 мл',
    '7 947,45 за 1 штуку, валюта не указана',
  ])
  assert.equal(pricedCount(offers), 4)
})

test('prices read in words, with approximate rubles for a foreign currency', () => {
  // Laboratory pilot, 10.12.2026: «98,640 ¥/г» — непонятно.
  assert.equal(plain(humanPrice({ amount: 98.64, currency: '¥', unit: 'г' }, { CNY: 11 })), '98,64 юаня за 1 г (≈ 1 085 руб.)')
  assert.equal(plain(humanPrice({ amount: 1200, currency: 'USD', unit: 'KG' }, null)), '1 200 долларов за 1 кг')
  assert.equal(humanPrice({ amount: 690, currency: 'RUB', unit: 'кг' }, { CNY: 11 }), '690 рублей за 1 кг')
  assert.equal(moneyWords(1, 'RMB'), '1 юань')
  assert.equal(moneyWords(3, '€'), '3 евро')
  assert.equal(moneyWords(21, '₽'), '21 рубль')
  assert.equal(moneyWords(450, '₹'), '450 рупий')
  assert.equal(moneyWords(12, 'XYZ'), '12 XYZ')
  assert.equal(humanPrice({ amount: null, currency: 'USD' }), null)
})

test('a supplier carries its flag and whether its country sells to Russia', () => {
  assert.equal(countryFlag('CN'), '🇨🇳')
  assert.equal(countryFlag('russia'), '🇷🇺')
  assert.equal(countryFlag(null), '')
  assert.deepEqual([supplierOrigin('RU').kind, supplierOrigin('Китай').kind, supplierOrigin('IN').kind], ['russia', 'friendly', 'friendly'])
  // «В Эстонии нам ничего не продадут»: every EU state is on the 430-р list.
  assert.deepEqual([supplierOrigin('EE').label, supplierOrigin('US').label, supplierOrigin('DE').label], ['недружественная страна', 'недружественная страна', 'недружественная страна'])
  assert.equal(supplierOrigin(null).label, 'страна не указана')
  assert.equal(supplierOrigin(null, 'https://reachem.ru/catalog').kind, 'russia')
  assert.equal(UNFRIENDLY_COUNTRIES.has('CN'), false)
  const sorted = sortByOrigin([{ c: 'US' }, { c: null }, { c: 'CN' }, { c: 'RU' }, { c: 'EE' }], item => supplierOrigin(item.c))
  assert.deepEqual(sorted.map(item => item.c), ['RU', 'CN', null, 'US', 'EE'])
})

test('one seller is one row, its packs folded under it', () => {
  const pack = (seller, country, unitPrice, pack, extra = {}) => ({ id: `${seller}-${pack}`, candidateId: seller, seller, country, unitPrice, amount: unitPrice * 100, currency: 'RUB', unit: 'г', pack, ...extra })
  const groups = groupPacksBySeller([
    pack('Sigma-Aldrich', 'US', 31.2, '100 г'),
    pack('Sigma-Aldrich', 'US', 22.4, '1 кг'),
    pack('Sigma-Aldrich', 'US', 124.8, '25 г'),
    pack('Sigma-Aldrich', 'US', 29.8, '500 г'),
    pack('Химмаркет', 'RU', 0.78, '500 г', { url: 'https://www.ozon.ru/product/natriy-sulfat-1' }),
    pack('Реахим', 'RU', 0.69, '1 кг'),
    pack('Loba Chemie', 'IN', 0.9, '500 г'),
  ])
  assert.deepEqual(groups.map(group => [group.seller, group.count]), [['Реахим', 1], ['Химмаркет', 1], ['Loba Chemie', 1], ['Sigma-Aldrich', 4]])
  const sigma = groups.at(-1)
  assert.equal(sigma.best.pack, '1 кг')
  assert.deepEqual(sigma.packs.map(item => item.pack), ['1 кг', '500 г', '100 г', '25 г'])
  assert.equal(sigma.origin.kind, 'unfriendly')
  assert.equal(groups[1].marketplace, 'Ozon')
  assert.equal(packsWord(4), '4 фасовки')
  assert.equal(packsWord(5), '5 фасовок')
  assert.equal(packsWord(1), '1 фасовка')
})

test('marketplaces are told apart by their domain', () => {
  assert.equal(marketplaceOf('https://www.wildberries.ru/catalog/1/detail.aspx'), 'Wildberries')
  assert.equal(marketplaceOf(null, 'https://market.yandex.ru/product--x/1'), 'Яндекс Маркет')
  assert.equal(marketplaceOf('https://ozon-chem.example/'), null)
  assert.equal(marketplaceOf('not a url'), null)
})

test('delivery is said in days or weeks, and stock without a time says so', () => {
  assert.equal(leadTimeWords('28–35 days'), '28–35 дней')
  assert.equal(leadTimeWords('2 days'), '2 дня')
  assert.equal(leadTimeWords('4-5 weeks after deposit'), '4–5 недель после предоплаты')
  assert.equal(leadTimeWords('about 3 weeks'), '~3 недели')
  assert.equal(leadTimeWords('5 working days'), '5 рабочих дней')
  assert.equal(leadTimeWords('2 рабочих дня'), '2 рабочих дня')
  assert.equal(deliveryWords({ availability: 'IN_STOCK' }), 'в наличии, срок не указан')
  assert.equal(deliveryWords({ availability: 'IN_STOCK', leadTime: '2 days' }), 'в наличии, доставка 2 дня')
  assert.equal(deliveryWords({}), 'срок не указан')
})

test('basis and minimum order are explained in words', () => {
  assert.equal(offerBasisWords({ incoterm: 'CIP', namedPlace: 'Moscow' }), 'CIP Москва — продавец оплачивает доставку и страховку до места')
  assert.equal(offerBasisWords({ incoterm: 'EXW' }), 'EXW — забрать со склада продавца')
  assert.equal(offerBasisWords({}), null)
  assert.equal(offerNoteWords({ moq: '500 KG', paymentTerms: '100% T/T' }), 'минимальный заказ 500 кг; 100% T/T')
})

test('prices are compared in rubles per the same unit, against the cheapest', async () => {
  const { priceComparison, dearerWords } = await import('./offers.js')
  const rates = { CNY: 11, USD: 80 }
  const result = priceComparison([
    { key: 'r', name: 'ООО «Реахим-Сервис»', amount: '690', currency: 'RUB', unit: 'кг' },
    { key: 's', name: 'Sigma-Aldrich', amount: '22 400', currency: 'RUB', unit: 'кг' },
    { key: 'l', name: 'Loba', amount: '11.5', currency: 'USD', unit: 'KG' },
    { key: 'm', name: 'Macklin', amount: '98.64', currency: 'CNY', unit: 'g' },
    { key: 'x', name: 'Без валюты', amount: '5', currency: null, unit: 'кг' },
  ], rates)
  assert.equal(plain(result.summary), 'Дешевле всех — ООО «Реахим-Сервис»: 690 руб. за 1 кг. Это в 1 573 раза дешевле, чем у Macklin: ≈ 1 085 040 руб.')
  assert.equal(result.rows.get('r').words, 'дешевле всех')
  assert.equal(result.rows.get('l').words, 'на 33% дороже')
  assert.equal(plain(result.rows.get('l').price), '≈ 920 руб. за 1 кг')
  assert.equal(result.rows.get('s').words, 'в 32 раза дороже')
  assert.equal(result.rows.has('x'), false)
  assert.equal(priceComparison([{ key: 'a', amount: 1, currency: 'RUB', unit: 'кг' }], rates), null)
  assert.equal(dearerWords(2.5), 'в 2,5 раза дороже')
  assert.equal(dearerWords(5), 'в 5 раз дороже')
})
