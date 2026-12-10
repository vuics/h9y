/** The campaign's substance table: one row's state, numbers and next press.
 *
 * The page opens on this table, so a row has to answer three questions without
 * being read twice: where the substance stands, what came in, and what this
 * person is expected to do about it.
 */

/** Which filter chip a substance belongs to. */
export function memberGroup(member) {
  if (member.errorCode || member.stage === 'FAILED') return 'failed'
  if (member.marketplaceStatus === 'NEEDS_REVIEW') return 'waiting'
  if (member.waitingFor || member.stage === 'AWAITING_REVIEW') return 'waiting'
  if (member.stage === 'DONE' || member.stage === 'SKIPPED') return 'done'
  return 'working'
}

export const FILTERS = [
  ['all', 'Все'],
  ['waiting', 'Ждут вас'],
  ['working', 'В работе'],
  ['done', 'Готово'],
  ['failed', 'Сбои'],
]

export function filterCounts(members) {
  const counts = { all: members.length, waiting: 0, working: 0, done: 0, failed: 0 }
  for (const member of members) counts[memberGroup(member)] += 1
  return counts
}

export const filterMembers = (members, filter) =>
  filter === 'all' ? members : members.filter(member => memberGroup(member) === filter)

/** The presses this row is waiting for: the substance's own decision first,
 * then the marketplace check, quietly — it is the same batch job on every
 * substance of the campaign, and as the only button it hid the rows that
 * really were waiting for a decision.
 */
export function nextActions(member, campaignId, { talking = false } = {}) {
  const actions = []
  // A substance can be two things at once: a card that failed and a request
  // the platform never confirmed. Both are offered, in that order.
  const own = ownAction(member, campaignId, { talking })
  if (own) actions.push(own)
  if (member.marketplaceStatus === 'NEEDS_REVIEW') {
    actions.push({ label: 'Закончить заявку', to: `/procurement/requests/${member.cardId}/echemi`, tone: 'muted' })
  }
  return actions
}

// `review` marks the presses the purchase page answers in place, by opening
// the position's approval; `to` stays the page that answers it elsewhere.
// A supplier to find or a contact to add is no question once letters are out:
// the answers in the row are the way on.
function ownAction(member, campaignId, { talking = false } = {}) {
  if (member.errorCode) {
    return { label: 'Открыть карточку', to: `/procurement/requests/${member.cardId}`, tone: 'danger' }
  }
  if (talking && ['SUPPLIER_EVIDENCE', 'SUPPLIER_CONTACT'].includes(member.waitingFor)) return null
  switch (member.waitingFor) {
    case 'CANDIDATE_REVIEW':
      return { label: 'Согласовать', to: `/procurement/campaigns/${campaignId}?view=review`, tone: 'warning', review: true }
    case 'RFQ_APPROVAL':
      return { label: 'Согласовать текст запроса', to: `/procurement/requests/${member.cardId}/rfq`, tone: 'warning', review: true }
    case 'SUPPLIER_EVIDENCE':
      return { label: 'Найти поставщика', to: `/procurement/requests/${member.cardId}/sourcing`, tone: 'warning' }
    case 'SUPPLIER_CONTACT':
      return { label: 'Добавить контакт', to: `/procurement/requests/${member.cardId}`, tone: 'warning' }
    case 'MESSAGE_APPROVAL':
      return { label: 'Отправить письма', to: `/procurement/negotiations?cardId=${member.cardId}`, tone: 'warning' }
    default:
      break
  }
  if (member.stage === 'AWAITING_REVIEW') {
    return { label: 'Согласовать', to: `/procurement/campaigns/${campaignId}?view=review`, tone: 'warning', review: true }
  }
  return null
}

/** Whether the platform is holding this substance and needs a person. */
export const needsMarketplaceAction = member =>
  ['NEEDS_REVIEW', 'HUMAN_ACTION_REQUIRED', 'FAILED', 'STALE'].includes(member.marketplaceStatus)

/** Whether a position's Echemi request waits for a person: held by the
 * platform, or ready for the next press — its form to fill, or to be sent.
 */
export const marketplaceWaits = (member, item) => needsMarketplaceAction(member)
  || ['PREPARED', 'AWAITING_APPROVAL'].includes(item?.status)

/** "9 · 7 · 1": candidates found, of them with contacts, verified suppliers. */
export function foundSummary(member) {
  if (!member.candidateCount) return '—'
  // Said in words on the screen, not only in a tooltip: «9 · 7 · 0» read as
  // a code to a person new to the page.
  return `${member.candidateCount} найдено, ${member.contactCount || 0} с адресом, ${member.verifiedCount || 0} подтверждено`
}

/** The same counts as icons with a number each; the words go to the tooltip
 * and to screen readers. Filipp asked for icons here: three short numbers
 * with a picture read faster than a sentence in every row. */
export function foundCounts(member) {
  if (!member.candidateCount) return null
  return [
    { key: 'found', value: member.candidateCount, label: 'найдено поставщиков' },
    { key: 'contacts', value: member.contactCount || 0, label: 'с адресом для запроса' },
    { key: 'verified', value: member.verifiedCount || 0, label: 'подтверждено вами' },
  ]
}

export function requestCounts(member) {
  if (!member.requestCount) return null
  return [
    { key: 'sent', value: member.requestCount, label: 'запросов цен отправлено' },
    { key: 'answered', value: member.responseCount || 0, label: 'поставщиков ответили' },
  ]
}

/** "6 → 2": requests that went out, answers that came back. */
export function requestsSummary(member) {
  if (!member.requestCount) return '—'
  return member.responseCount ? `${member.requestCount} отправлено, ${member.responseCount} ответили` : `${member.requestCount} отправлено`
}

/** Offers in hand across the campaign, counted from the offers themselves.
 *
 * Not from the members' `responseCount`: that counts answers to letters with
 * an addressee, so a substance answered through the marketplace — where the
 * request has no addressee at all — reads as "0 ответов" with prices already
 * on the page.
 */
export function offerTotals(offersByCard) {
  let offers = 0
  let priced = 0
  for (const group of offersByCard.values()) {
    offers += group.offers.length
    priced += group.priced
  }
  return { offers, priced }
}
