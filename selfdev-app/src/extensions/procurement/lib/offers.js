/** Offers read per substance: how many, how many with a price, and the prices.
 *
 * The prices are given as a range, not as a "best" offer: the comparison does
 * not rank suppliers, and a cheaper price with no documents or the wrong grade
 * is not the better offer. Which one is, the specialist decides.
 */

const present = value => value != null && String(value).trim() !== '' && String(value).toLowerCase() !== 'null'

export const hasComparablePrice = offer =>
  present(offer.price) && present(offer.currency) && present(offer.priceUnit)

const amount = value => {
  const number = Number(String(value).replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(number) ? number : null
}


/** "831.51–1200 USD/KG", one span per currency and unit, most offers first. */
/** What a position's section header says about its prices. A price that cannot be
 * compared is still a price: "цены нет" beside 1630 RMB in the table contradicts
 * the table, so such a price is named, with what it lacks. */
export function priceSummary(offers) {
  const comparable = priceRanges(offers)
  const rest = offers
    .filter(offer => !hasComparablePrice(offer) && present(offer.price))
    .map(offer => {
      const known = present(offer.currency)
      const price = known ? moneyWords(offer.price, offer.currency) : formatAmount(offer.price)
      const lacks = known ? '' : ', валюта не указана'
      // "2250 юаней за 5 г": a pack price, said with its pack.
      if (present(offer.priceUnit)) return `${price} за 1 ${unitWord(offer.priceUnit)}${lacks}`
      return present(offer.quantity) ? `${price} за ${quantityWords(offer.quantity)}${lacks}` : `${price}, ${known ? 'единица' : 'валюта и единица'} не указаны`.replace('единица не указаны', 'единица не указана')
    })
  return [...comparable, ...rest]
}

/** Offers that name any price, comparable or not. */
export const pricedCount = offers => offers.filter(offer => present(offer.price)).length

export function priceRanges(offers) {
  const spans = new Map()
  for (const offer of offers) {
    if (!hasComparablePrice(offer)) continue
    const value = amount(offer.price)
    if (value == null) continue
    const key = `${offer.currency} ${offer.priceUnit}`.toUpperCase()
    const span = spans.get(key) || { currency: offer.currency, unit: offer.priceUnit, min: value, max: value, count: 0 }
    span.min = Math.min(span.min, value)
    span.max = Math.max(span.max, value)
    span.count += 1
    spans.set(key, span)
  }
  return [...spans.values()]
    .sort((left, right) => right.count - left.count)
    .map(span => humanRange(span))
}

/** "831,51–1 200 долларов за 1 кг (≈ 66 000–95 300 руб.)". */
export function humanRange({ min, max, currency, unit }, rates = rubRates) {
  if (min === max) return humanPrice({ amount: min, currency, unit }, rates)
  const per = unitWord(unit)
  const words = moneyWords(max, currency).replace(formatAmount(max), `${formatAmount(min)}–${formatAmount(max)}`)
  const [low, high] = [inRubles(min, currency, rates), inRubles(max, currency, rates)]
  const rub = low == null ? '' : ` (≈ ${Math.round(low).toLocaleString('ru-RU')}–${Math.round(high).toLocaleString('ru-RU')} руб.)`
  return `${words}${per ? ` за 1 ${per}` : ''}${rub}`
}

export function groupOffersBySubstance(offers = []) {
  const groups = new Map()
  for (const offer of offers) {
    // Set aside by a specialist: on its own page, not among the offers.
    if (offer.excluded) continue
    const cardId = offer.cardId || 0
    const group = groups.get(cardId) || {
      cardId,
      title: offer.cardTitle || (cardId ? `Карточка #${cardId}` : 'Без карточки'),
      cas: offer.cardCas || '',
      offers: [],
    }
    group.offers.push(offer)
    groups.set(cardId, group)
  }
  return [...groups.values()]
    .map(group => ({
      ...group,
      priced: group.offers.filter(hasComparablePrice).length,
      complete: group.offers.filter(offer => offer.completeness === 'COMPLETE').length,
      prices: priceRanges(group.offers),
      latest: group.offers.reduce((latest, offer) => (offer.updatedAt > latest ? offer.updatedAt : latest), ''),
    }))
    .sort((left, right) => (right.priced - left.priced) || String(right.latest).localeCompare(String(left.latest)))
}

const priceOrder = offer => {
  if (!hasComparablePrice(offer)) return [1, '', 0]
  const value = amount(offer.price)
  return value == null ? [1, '', 0] : [0, `${offer.currency} ${offer.priceUnit}`.toUpperCase(), value]
}

/** Priced offers first, cheapest first within one currency and unit.
 *
 * Within a currency only: 140 CNY is not cheaper than 20 USD, and sorting
 * across currencies would rank them as if it were.
 */
export function sortByPrice(offers = []) {
  return [...offers].sort((left, right) => {
    const [a, b] = [priceOrder(left), priceOrder(right)]
    return (a[0] - b[0]) || a[1].localeCompare(b[1]) || (a[2] - b[2])
  })
}

/** "CIP Москва": the Incoterm and its place, as the supplier wrote them. */
export const offerBasis = offer => [offer.incoterm, offer.namedPlace].filter(present).join(' ')

/** What the columns have no room for: the minimum order and the payment. */
export const offerNote = offer => [
  present(offer.moq) && `MOQ ${offer.moq}`,
  present(offer.paymentTerms) && offer.paymentTerms,
].filter(Boolean).join('; ')

const answersThread = (offer, thread) =>
  (offer.negotiationId && offer.negotiationId === thread.assignmentId)
  || (offer.supplierId && offer.supplierId === thread.supplierId)

/** One substance's suppliers: who sent an offer, and who has not yet.
 *
 * An offer keeps the conversation it came from, so its row can open it; a
 * conversation without an offer is listed once, those waiting for a person
 * first — they are the only ones somebody has to act on.
 */
export function splitSuppliers(offers = [], threads = []) {
  const offered = sortByPrice(offers).map(offer => ({
    offer,
    thread: threads.find(thread => answersThread(offer, thread)) || null,
  }))
  const silent = threads
    .filter(thread => !offers.some(offer => answersThread(offer, thread)))
    .sort((left, right) => Number(Boolean(right.awaitingPerson)) - Number(Boolean(left.awaitingPerson)))
  return { offered, silent }
}

/** "18 ждём поставщика · 4 в очереди": how the silent ones stand, largest first. */
export function statusTally(threads = [], labelOf) {
  const counts = new Map()
  for (const thread of threads) {
    const label = labelOf(thread)
    counts.set(label, (counts.get(label) || 0) + 1)
  }
  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .map(([label, count]) => `${count} ${label}`)
    .join(' · ')
}

/** Every conversation of a substance with the offer it brought, if any:
 * those waiting for a person first, then those with an offer.
 */
export function threadsWithOffers(offers = [], threads = []) {
  return threads
    .map(thread => ({ thread, offer: sortByPrice(offers).find(offer => answersThread(offer, thread)) || null }))
    .sort((left, right) => (Number(Boolean(right.thread.awaitingPerson)) - Number(Boolean(left.thread.awaitingPerson)))
      || (Number(Boolean(right.offer)) - Number(Boolean(left.offer))))
}

/* ------------------------------------------------------------------------
 * Read by a person, not a machine: where a supplier is from, prices in words,
 * delivery times, marketplaces and the packs of one seller.
 *
 * Asked for by a laboratory pilot on 10.12.2026: «98,640 ¥/г» means nothing
 * to a scientist, a seller with four packs reads as four sellers, and a
 * supplier from a country that will not sell to a Russian institute should
 * not stand among the first.
 * ---------------------------------------------------------------------- */

/** Countries and territories that commit unfriendly acts against Russia.
 *
 * Source: распоряжение Правительства РФ от 05.03.2022 № 430-р «Об утверждении
 * перечня иностранных государств и территорий, совершающих недружественные
 * действия в отношении Российской Федерации, российских юридических и
 * физических лиц» (в ред. распоряжения от 29.10.2022 № 3216-р и последующих).
 * Сверить с актуальной редакцией на publication.pravo.gov.ru при изменении.
 * Every member state of the European Union is on the list as such.
 */
const EUROPEAN_UNION = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
]
export const UNFRIENDLY_COUNTRIES = new Set([
  ...EUROPEAN_UNION,
  'AU', // Австралия
  'AL', // Албания
  'AD', // Андорра
  'GB', // Великобритания, включая Джерси, Ангилью, Британские Виргинские острова, Гибралтар
  'JE', 'AI', 'VG', 'GI',
  'IS', // Исландия
  'CA', // Канада
  'LI', // Лихтенштейн
  'FM', // Микронезия
  'MC', // Монако
  'NZ', // Новая Зеландия
  'NO', // Норвегия
  'KR', // Республика Корея
  'SM', // Сан-Марино
  'MK', // Северная Македония
  'SG', // Сингапур
  'US', // США
  'TW', // Тайвань (Китай)
  'UA', // Украина
  'ME', // Черногория
  'CH', // Швейцария
  'JP', // Япония
  'BS', // Багамские Острова — добавлены распоряжением от 29.10.2022 № 3216-р
])

const COUNTRY_NAMES = {
  RU: 'Россия', BY: 'Беларусь', KZ: 'Казахстан', AM: 'Армения', KG: 'Киргизия', UZ: 'Узбекистан',
  CN: 'Китай', HK: 'Гонконг', IN: 'Индия', TR: 'Турция', AE: 'ОАЭ', IR: 'Иран', VN: 'Вьетнам',
  TH: 'Таиланд', MY: 'Малайзия', ID: 'Индонезия', BR: 'Бразилия', ZA: 'ЮАР', EG: 'Египет',
  SA: 'Саудовская Аравия', IL: 'Израиль', RS: 'Сербия', MX: 'Мексика', AR: 'Аргентина', PK: 'Пакистан',
  US: 'США', GB: 'Великобритания', DE: 'Германия', FR: 'Франция', IT: 'Италия', ES: 'Испания',
  NL: 'Нидерланды', BE: 'Бельгия', CH: 'Швейцария', AT: 'Австрия', PL: 'Польша', CZ: 'Чехия',
  SE: 'Швеция', FI: 'Финляндия', DK: 'Дания', NO: 'Норвегия', IE: 'Ирландия', EE: 'Эстония',
  LV: 'Латвия', LT: 'Литва', JP: 'Япония', KR: 'Южная Корея', TW: 'Тайвань', SG: 'Сингапур',
  CA: 'Канада', AU: 'Австралия', NZ: 'Новая Зеландия', UA: 'Украина', HU: 'Венгрия', SK: 'Словакия',
  SI: 'Словения', HR: 'Хорватия', RO: 'Румыния', BG: 'Болгария', GR: 'Греция', PT: 'Португалия',
  LU: 'Люксембург', CY: 'Кипр', MT: 'Мальта', IS: 'Исландия',
}

const COUNTRY_ALIASES = {
  russia: 'RU', 'russian federation': 'RU', 'россия': 'RU', 'рф': 'RU', 'российская федерация': 'RU',
  china: 'CN', "people's republic of china": 'CN', prc: 'CN', 'китай': 'CN', 'кнр': 'CN',
  india: 'IN', 'индия': 'IN', usa: 'US', 'united states': 'US', 'united states of america': 'US', 'сша': 'US',
  uk: 'GB', 'united kingdom': 'GB', 'great britain': 'GB', england: 'GB', 'великобритания': 'GB',
  germany: 'DE', 'германия': 'DE', estonia: 'EE', 'эстония': 'EE', japan: 'JP', 'япония': 'JP',
  'south korea': 'KR', korea: 'KR', 'республика корея': 'KR', 'южная корея': 'KR', taiwan: 'TW',
  switzerland: 'CH', 'швейцария': 'CH', turkey: 'TR', 'türkiye': 'TR', 'турция': 'TR',
  belarus: 'BY', 'беларусь': 'BY', kazakhstan: 'KZ', 'казахстан': 'KZ', france: 'FR', 'франция': 'FR',
  italy: 'IT', 'италия': 'IT', spain: 'ES', 'испания': 'ES', netherlands: 'NL', 'нидерланды': 'NL',
  'hong kong': 'HK', iran: 'IR', 'иран': 'IR', uae: 'AE', 'united arab emirates': 'AE', 'оаэ': 'AE',
}

const DOMAIN_COUNTRY = { ru: 'RU', 'xn--p1ai': 'RU', by: 'BY', kz: 'KZ', cn: 'CN', in: 'IN', de: 'DE', ee: 'EE', jp: 'JP', uk: 'GB', tr: 'TR' }

/** "CN", "China", "Китай" → "CN"; anything unrecognised → null. */
export function countryCode(value) {
  if (!present(value)) return null
  const text = String(value).trim()
  if (/^[A-Za-z]{2}$/.test(text)) return text.toUpperCase() === 'UK' ? 'GB' : text.toUpperCase()
  return COUNTRY_ALIASES[text.toLocaleLowerCase('ru')] || null
}

/** A site's country by its domain, for a supplier whose card names none:
 * a .ru shop is a Russian seller, whatever brand it carries. */
export function countryOfWebsite(url) {
  if (!present(url)) return null
  try {
    const host = new URL(/^https?:\/\//.test(url) ? url : `https://${url}`).hostname
    return DOMAIN_COUNTRY[host.split('.').pop()] || null
  } catch { return null }
}

/** 🇨🇳 from "CN": two regional indicator letters. */
export function countryFlag(code) {
  const iso = countryCode(code)
  if (!iso) return ''
  return String.fromCodePoint(...[...iso].map(letter => 0x1f1e6 + letter.charCodeAt(0) - 65))
}

export const countryName = code => COUNTRY_NAMES[countryCode(code)] || countryCode(code) || null

const ORIGINS = {
  russia: { label: 'Россия', rank: 0 },
  friendly: { label: 'дружественная страна', rank: 1 },
  unknown: { label: 'страна не указана', rank: 2 },
  unfriendly: { label: 'недружественная страна', rank: 3 },
}

/** Where a supplier is from, as the buyer has to weigh it: a Russian supplier,
 * one from a friendly country (Китай, Индия — можно заказать напрямую), or one
 * from an unfriendly country (только через посредника). */
export function supplierOrigin(country, website = null) {
  const code = countryCode(country) || countryOfWebsite(website)
  const kind = !code ? 'unknown' : code === 'RU' ? 'russia' : UNFRIENDLY_COUNTRIES.has(code) ? 'unfriendly' : 'friendly'
  return { code, flag: countryFlag(code), name: countryName(code), kind, label: ORIGINS[kind].label, rank: ORIGINS[kind].rank }
}

/** Russian suppliers first, unfriendly ones last; the order within each kept. */
export function sortByOrigin(items = [], originOf) {
  return items
    .map((item, index) => ({ item, index, rank: originOf(item).rank }))
    .sort((left, right) => (left.rank - right.rank) || (left.index - right.index))
    .map(entry => entry.item)
}

/* Currencies, in words. */

const CURRENCY_FORMS = {
  RUB: ['рубль', 'рубля', 'рублей'],
  CNY: ['юань', 'юаня', 'юаней'],
  USD: ['доллар', 'доллара', 'долларов'],
  EUR: ['евро', 'евро', 'евро'],
  INR: ['рупия', 'рупии', 'рупий'],
  GBP: ['фунт стерлингов', 'фунта стерлингов', 'фунтов стерлингов'],
  JPY: ['иена', 'иены', 'иен'],
  CHF: ['швейцарский франк', 'швейцарского франка', 'швейцарских франков'],
  KRW: ['вона', 'воны', 'вон'],
  TRY: ['турецкая лира', 'турецкой лиры', 'турецких лир'],
  AED: ['дирхам', 'дирхама', 'дирхамов'],
  KZT: ['тенге', 'тенге', 'тенге'],
  BYN: ['белорусский рубль', 'белорусского рубля', 'белорусских рублей'],
}

const CURRENCY_ALIASES = {
  '₽': 'RUB', 'РУБ': 'RUB', 'РУБ.': 'RUB', 'Р.': 'RUB', RUR: 'RUB', 'РУБЛЬ': 'RUB', 'РУБЛЕЙ': 'RUB',
  '¥': 'CNY', '￥': 'CNY', RMB: 'CNY', 'CN¥': 'CNY', '元': 'CNY', 'ЮАНЬ': 'CNY',
  $: 'USD', US$: 'USD', 'ДОЛЛ.': 'USD', '€': 'EUR', 'ЕВРО': 'EUR', '₹': 'INR', RS: 'INR', 'RS.': 'INR',
  '£': 'GBP', '₩': 'KRW', '₺': 'TRY', '₸': 'KZT',
}

export function currencyCode(value) {
  if (!present(value)) return null
  const text = String(value).trim().toUpperCase()
  if (CURRENCY_FORMS[text]) return text
  return CURRENCY_ALIASES[text] || null
}

/** Russian plural: 1 юань, 2 юаня, 5 юаней; a fraction takes the genitive
 * singular — 98,64 юаня. */
export function pluralForm(value, [one, few, many]) {
  if (!Number.isInteger(value)) return few
  const mod10 = Math.abs(value) % 10
  const mod100 = Math.abs(value) % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

const numberOf = value => (typeof value === 'number' ? value : amount(value))

export const formatAmount = value => {
  const number = numberOf(value)
  if (number == null) return String(value ?? '')
  return number.toLocaleString('ru-RU', { maximumFractionDigits: number !== 0 && Math.abs(number) < 0.1 ? 4 : 2 })
}

/** "98,64 юаня", "1 200 долларов"; a currency we do not know stays as written. */
export function moneyWords(value, currency) {
  const number = numberOf(value)
  const code = currencyCode(currency)
  const text = number == null ? String(value) : formatAmount(number)
  if (!code) return present(currency) ? `${text} ${currency}` : `${text}, валюта не указана`
  const rounded = number == null ? null : Number(number.toFixed(2))
  return `${text} ${pluralForm(rounded ?? 5, CURRENCY_FORMS[code])}`
}

const UNIT_WORDS = {
  G: 'г', 'Г': 'г', GR: 'г', GRAM: 'г', 'ГР': 'г', KG: 'кг', 'КГ': 'кг', MG: 'мг', 'МГ': 'мг',
  L: 'л', 'Л': 'л', LTR: 'л', LITRE: 'л', LITER: 'л', ML: 'мл', 'МЛ': 'мл',
  MT: 'тонну', T: 'тонну', TON: 'тонну', TONNE: 'тонну', 'Т': 'тонну', 'ТН': 'тонну',
  PC: 'штуку', PCS: 'штуку', 'ШТ': 'штуку', 'ШТ.': 'штуку', LB: 'фунт', OZ: 'унцию',
}

/** "KG" → "кг", "MT" → "тонну"; written in Russian already, it stays. */
export const unitWord = unit => (present(unit) ? UNIT_WORDS[String(unit).trim().toUpperCase()] || String(unit).trim() : null)

/** "1000 KG" → "1000 кг", "20 MT" → "20 т". */
export function quantityWords(value) {
  if (!present(value)) return null
  return String(value).replace(/([\d.,\s]+)\s*([A-Za-zА-Яа-я.]+)\b/g, (match, number, unit) => {
    const word = UNIT_WORDS[unit.toUpperCase()]
    if (!word) return match
    return `${number.trim()} ${word === 'тонну' ? 'т' : word === 'штуку' ? 'шт.' : word}`
  })
}

/* Approximate rubles. Rates come from outside (the page loads the Bank of
 * Russia's daily rates); without them a price is not converted at all rather
 * than converted by a guess. */
let rubRates = null

/** `rates`: { CNY: 11.2, USD: 79.4, … } — rubles for one unit of each. */
export function setRubRates(rates) { rubRates = rates && Object.keys(rates).length ? rates : null }

export function inRubles(value, currency, rates = rubRates) {
  const number = numberOf(value)
  const code = currencyCode(currency)
  if (number == null || !code || code === 'RUB' || !rates?.[code]) return null
  return number * rates[code]
}

const rubWords = value => `≈ ${Math.round(value) >= 10 ? Math.round(value).toLocaleString('ru-RU') : formatAmount(value)} руб.`

/** "98,64 юаня за 1 кг (≈ 1 085 руб.)": a price in words, per unit when it
 * has one, with its rubles approximated when it is in another currency. */
export function humanPrice({ amount: value, currency, unit } = {}, rates = rubRates) {
  if (!present(value)) return null
  const per = unitWord(unit)
  const text = `${moneyWords(value, currency)}${per ? ` за 1 ${per}` : ''}`
  const rubles = inRubles(value, currency, rates)
  return rubles == null ? text : `${text} (${rubWords(rubles)})`
}

/** A supplier's price as the buyer should read it: the old "831.51 USD/KG". */
export const offerPriceWords = offer =>
  humanPrice({ amount: offer?.price, currency: offer?.currency, unit: offer?.priceUnit })

/* Delivery times. */

const PERIOD = [
  [/^(working |business |calendar )?days?$|^дн/i, ['день', 'дня', 'дней'], 'рабочих '],
  [/^weeks?$|^нед/i, ['неделя', 'недели', 'недель']],
  [/^months?$|^мес/i, ['месяц', 'месяца', 'месяцев']],
]

/** "28–35 days" → "28–35 дней", "4-5 weeks after deposit" → "4–5 недель после
 * предоплаты"; already in Russian, it stays. */
export function leadTimeWords(value) {
  if (!present(value)) return null
  const text = String(value).trim()
  const match = text.match(/^(?:about |approx\.? |~)?(\d+)(?:\s*[-–to]+\s*(\d+))?\s*((?:working |business |calendar )?[A-Za-zА-Яа-я]+)(.*)$/i)
  if (!match) return text
  const [, from, to, word, rest] = match
  const period = PERIOD.find(([pattern]) => pattern.test(word))
  if (!period) return text
  const last = Number(to || from)
  const working = /working|business/i.test(word) ? 'рабочих ' : ''
  const forms = period[1]
  const noun = working ? pluralForm(last, ['рабочий день', 'рабочих дня', 'рабочих дней']) : pluralForm(last, forms)
  const tail = rest.trim()
    .replace(/^after (deposit|advance|prepayment|payment)/i, 'после предоплаты')
    .replace(/^after (order|po)/i, 'после заказа')
  const approx = /^(about|approx|~)/i.test(text) ? '~' : ''
  return `${approx}${to ? `${from}–${to}` : from} ${noun}${tail ? ` ${tail}` : ''}`
}

const STOCK = { IN_STOCK: 'в наличии', ON_ORDER: 'под заказ', OUT_OF_STOCK: 'нет в наличии' }

/** "в наличии, срок не указан": stock without a delivery time does not say
 * how long the reagent travels. */
export function deliveryWords({ availability, leadTime } = {}) {
  const stock = STOCK[availability] || null
  const time = leadTimeWords(leadTime)
  if (time) return [stock, `доставка ${time}`].filter(Boolean).join(', ')
  if (availability === 'OUT_OF_STOCK') return stock
  return stock ? `${stock}, срок не указан` : 'срок не указан'
}

/* Marketplaces. */

const MARKETPLACES = [
  [/(^|\.)ozon\.(ru|com|by|kz)$/, 'Ozon'],
  [/(^|\.)(wildberries\.(ru|by|kz)|wb\.ru)$/, 'Wildberries'],
  [/(^|\.)market\.yandex\.(ru|by|kz)$/, 'Яндекс Маркет'],
]

/** "Ozon" for a listing on ozon.ru: a simple reagent bought quickly. */
export function marketplaceOf(...urls) {
  for (const url of urls) {
    if (!present(url)) continue
    let host
    try { host = new URL(/^https?:\/\//.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, '') } catch { continue }
    const found = MARKETPLACES.find(([pattern]) => pattern.test(host))
    if (found) return found[1]
  }
  return null
}

/* Incoterms, with what they mean for the buyer. */

const INCOTERMS = {
  EXW: 'забрать со склада продавца',
  FCA: 'продавец передаёт груз перевозчику, дальше везём сами',
  FAS: 'продавец доставляет к борту судна, дальше везём сами',
  FOB: 'продавец грузит на судно, дальше везём сами',
  CFR: 'продавец оплачивает морскую перевозку до порта',
  CIF: 'продавец оплачивает морскую перевозку и страховку до порта',
  CPT: 'продавец оплачивает доставку до места',
  CIP: 'продавец оплачивает доставку и страховку до места',
  DAP: 'продавец доставляет до места, без растаможки',
  DPU: 'продавец доставляет и выгружает на месте',
  DDP: 'продавец доставляет до двери с растаможкой',
}

const PLACES = { moscow: 'Москва', 'saint petersburg': 'Санкт-Петербург', 'st. petersburg': 'Санкт-Петербург', shanghai: 'Шанхай', novorossiysk: 'Новороссийск', ningbo: 'Нинбо', qingdao: 'Циндао', mumbai: 'Мумбаи', tianjin: 'Тяньцзинь', vladivostok: 'Владивосток' }

/** "CIP Москва — продавец оплачивает доставку и страховку до места". */
export function offerBasisWords(offer) {
  const term = present(offer?.incoterm) ? String(offer.incoterm).trim().toUpperCase() : null
  const place = present(offer?.namedPlace) ? PLACES[String(offer.namedPlace).trim().toLowerCase()] || offer.namedPlace : null
  if (!term && !place) return null
  const meaning = term && INCOTERMS[term]
  return [[term, place].filter(Boolean).join(' '), meaning].filter(Boolean).join(' — ')
}

/** What the columns have no room for, in words: the minimum order and the payment. */
export const offerNoteWords = offer => [
  present(offer.moq) && `минимальный заказ ${quantityWords(offer.moq)}`,
  present(offer.paymentTerms) && offer.paymentTerms,
].filter(Boolean).join('; ')

/* Packs of one seller. */

const packOrder = row => [row.unitPrice == null ? 1 : 0, row.unitPrice ?? 0, row.amount ?? 0]

/** One row per seller: its cheapest pack in front, the others folded under
 * "4 фасовки". Russian sellers first, unfriendly ones last; within a kind,
 * the cheaper per gram or millilitre first. */
export function groupPacksBySeller(rows = []) {
  const sellers = new Map()
  for (const row of rows) {
    const key = row.candidateId ?? row.seller
    const seller = sellers.get(key) || { key, seller: row.seller, country: row.country ?? null, website: row.website ?? null, packs: [] }
    seller.packs.push(row)
    sellers.set(key, seller)
  }
  const grouped = [...sellers.values()].map(seller => {
    const packs = [...seller.packs].sort((left, right) => {
      const [a, b] = [packOrder(left), packOrder(right)]
      return (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2])
    })
    const origin = supplierOrigin(seller.country, seller.website || packs[0]?.url)
    return {
      ...seller,
      packs,
      best: packs[0],
      count: packs.length,
      origin,
      marketplace: marketplaceOf(seller.website, ...packs.map(pack => pack.url)),
    }
  })
  return grouped.sort((left, right) => {
    const [a, b] = [packOrder(left.best), packOrder(right.best)]
    return (left.origin.rank - right.origin.rank) || (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2])
  })
}

/** "4 фасовки". */
export const packsWord = count => `${count} ${pluralForm(count, ['фасовка', 'фасовки', 'фасовок'])}`

/* Comparison in rubles. Filipp: the habit «we buy from the same Russian firm
 * for 30 years» breaks only when the benefit is shown plainly. Prices in
 * different currencies and units are brought to rubles per one unit of the
 * same measure (mass or volume) and set against the cheapest. Delivery, duty
 * and pack size are not in it, and the screen says so. */

// unitWord() result → [measure, how many base units (g or ml) it holds].
const MEASURE = {
  'мг': ['mass', 0.001], 'г': ['mass', 1], 'кг': ['mass', 1000], 'тонну': ['mass', 1e6],
  'мл': ['volume', 1], 'л': ['volume', 1000],
}

/** Rubles per one base unit (g or ml), or null when the price cannot be
 * brought to rubles or the unit is not a mass or a volume. */
export function rublesPerBase({ amount: value, currency, unit } = {}, rates = rubRates) {
  const measure = MEASURE[unitWord(unit)]
  const number = numberOf(value)
  if (!measure || number == null) return null
  const exact = currencyCode(currency) === 'RUB'
  const rubles = exact ? number : inRubles(number, currency, rates)
  if (rubles == null) return null
  return { measure: measure[0], perBase: rubles / measure[1], exact }
}

const timesWords = ratio => {
  const shown = ratio < 10 ? Number(ratio.toFixed(1)) : Math.round(ratio)
  const forms = Number.isInteger(shown) ? pluralForm(shown, ['раз', 'раза', 'раз']) : 'раза'
  return `в ${formatAmount(shown)} ${forms}`
}

/** How much dearer than the cheapest, in words a buyer says: «на 15% дороже»,
 * «в 3,2 раза дороже». */
export function dearerWords(ratio) {
  if (ratio == null) return null
  if (ratio < 1.005) return 'дешевле всех'
  if (ratio < 2) return `на ${Math.max(1, Math.round((ratio - 1) * 100))}% дороже`
  return `${timesWords(ratio)} дороже`
}

const rublesShown = (value, exact = false) => `${exact ? '' : '≈ '}${value >= 10 ? Math.round(value).toLocaleString('ru-RU') : formatAmount(value)} руб.`

/** Set prices side by side in rubles.
 *
 * `entries`: [{ key, name, amount, currency, unit }]. Returns null with fewer
 * than two comparable prices; otherwise `rows` (key → { rubles, unit, ratio,
 * words }) and a `summary` sentence: the cheapest against the dearest. Only
 * prices of the commonest measure are compared — grams are not set against
 * millilitres. The unit shown is the cheapest offer's own. */
export function priceComparison(entries = [], rates = rubRates) {
  const priced = entries
    .map(entry => ({ entry, value: rublesPerBase(entry, rates) }))
    .filter(({ value }) => value && value.perBase > 0)
  if (priced.length < 2) return null
  const counts = {}
  for (const { value } of priced) counts[value.measure] = (counts[value.measure] || 0) + 1
  const measure = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0]
  const same = priced.filter(({ value }) => value.measure === measure).sort((a, b) => a.value.perBase - b.value.perBase)
  if (same.length < 2) return null
  const cheapest = same[0]
  const dearest = same[same.length - 1]
  const shownUnit = unitWord(cheapest.entry.unit)
  const factor = MEASURE[shownUnit][1]
  const rows = new Map(same.map(({ entry, value }) => {
    const ratio = value.perBase / cheapest.value.perBase
    return [entry.key, { rubles: value.perBase * factor, unit: shownUnit, ratio, words: dearerWords(ratio), price: `${rublesShown(value.perBase * factor, value.exact)} за 1 ${shownUnit}` }]
  }))
  const ratio = dearest.value.perBase / cheapest.value.perBase
  const summary = ratio < 1.005
    ? `Цены за 1 ${shownUnit} у всех почти одинаковые: ${rublesShown(cheapest.value.perBase * factor, cheapest.value.exact)}`
    : `Дешевле всех — ${cheapest.entry.name}: ${rublesShown(cheapest.value.perBase * factor, cheapest.value.exact)} за 1 ${shownUnit}. `
      + `Это ${ratio < 2 ? `на ${Math.round((1 - 1 / ratio) * 100)}% дешевле` : `${timesWords(ratio)} дешевле`}, чем у ${dearest.entry.name}: ${rublesShown(dearest.value.perBase * factor, dearest.value.exact)}`
  return { rows, summary, cheapestKey: cheapest.entry.key, compared: same.length }
}
