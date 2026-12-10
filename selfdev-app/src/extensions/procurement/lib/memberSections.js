/** How the purchase table is read: one list of positions, folded differently.
 *
 * A mode does not swap the table for another one. It decides which positions
 * are opened and which of their sections — offers, site prices, conversations,
 * Echemi — start unfolded. Whatever a person opens or folds by hand afterwards
 * stays as they left it until the mode changes.
 */

export const SECTIONS = ['offers', 'webPrices', 'threads', 'echemi', 'escalations', 'review']

export const MODES = [
  // Left to right from the most folded to the most open, and the first is the
  // default: a calm list, with Ждут вас counted beside it. The customer asked
  // for three buttons; these are the three — what we are buying, what is mine
  // to do, what came in.
  ['members', 'Позиции'],
  // Only the positions where a person is needed, each open on what waits.
  ['waiting', 'Ждут вас'],
  ['offers', 'Предложения'],
  // The rest, one press away: each unfolds one kind of section everywhere.
  // Site prices are no offers: nothing can be ordered on them until a supplier
  // confirms, and only the positions that have them are listed.
  ['webPrices', 'Цены с сайтов'],
  ['threads', 'Переписки'],
  ['echemi', 'Echemi'],
  ['escalations', 'Нужно ваше решение'],
  // Last, like its section: a step done once at the start, while the offers
  // are what the purchase is opened for. When it waits, its badge says so.
  ['review', 'Согласование'],
  ['all', 'Всё'],
]

export const PRIMARY_MODES = ['members', 'waiting', 'offers']

const MODE_IDS = MODES.map(([id]) => id)

/** The mode in the address; links from before the switch said "marketplace". */
export function modeOf(value) {
  if (value === 'marketplace') return 'echemi'
  return MODE_IDS.includes(value) ? value : 'members'
}

/** Whether a position waits for its approval, read from the purchase alone:
 * the approval itself is loaded only when someone asks for it.
 *
 * An RFQ regenerated after the letters went out waits too: the position has
 * moved on, but its queued letters are held until the new text is approved.
 */
export const memberAwaitsReview = member => (member.stage === 'AWAITING_REVIEW' && !DEAD_END_WAITS.includes(member.waitingFor))
  || ['CANDIDATE_REVIEW', 'RFQ_APPROVAL'].includes(member.waitingFor)
  || member.rfqAwaitingApproval === true

/** Waiting for a person, for work no approval can do: a supplier found or
 * proven, a contact added. The server counts them out of the approval too. */
export const DEAD_END_WAITS = ['SUPPLIER_EVIDENCE', 'SUPPLIER_CONTACT']

/** Whether a position stands at such a dead end. One already talking to
 * suppliers does not: on CMP-B24A6FE2EB Тебуконазол had three answers, two
 * of them priced, and still offered «Найти поставщика». */
export const memberStuck = (member, threads = []) => DEAD_END_WAITS.includes(member.waitingFor) && !threads.length

/** Which sections of a position wait for a person, and whether it waits at all.
 *
 * A letter prepared and unsent, a stopped agent, a confirmed company with
 * nowhere to write to, an open escalation, an Echemi request held for a
 * person, an approval — each opens its own section. A card in error waits too,
 * though no section holds it: its row says what to do; so does a position with
 * no supplier to write to.
 */
export function waitingOf({ threads = [], unreachable = [], escalations = [], echemi = false, review = false, error = false, stuck = false } = {}) {
  const sections = new Set()
  if (threads.some(thread => thread.awaitingPerson) || unreachable.length) sections.add('threads')
  if (escalations.length) sections.add('escalations')
  if (echemi) sections.add('echemi')
  if (review) sections.add('review')
  return { sections, waits: sections.size > 0 || Boolean(error) || Boolean(stuck) }
}

/** What one position has to show in each section. */
export const contentOf = ({ offers = [], webPrices = 0, threads = [], marketplace = null, review = false, escalations = [], unreachable = [], waiting = null } = {}) => ({
  review: review ? 1 : 0,
  escalations: escalations.length,
  offers: offers.length,
  webPrices: webPrices || 0,
  threads: threads.length + unreachable.length,
  echemi: marketplace ? 1 : 0,
  waiting: waiting || { sections: new Set(), waits: false },
})

/** Whether a mode opens a position: only when it has something for that mode.
 *
 * Opening all twenty-eight rows for offers would put twelve "no offers yet"
 * between the ones that have them. When no position has anything for the mode
 * — a purchase whose approval is long done — every position opens instead, so
 * the mode shows its section everywhere rather than an unchanged table.
 */
export function rowOpenByMode(mode, content, { anyHas = true } = {}) {
  if (mode === 'all') return true
  if (mode === 'waiting') return content.waiting.sections.size > 0
  if (SECTIONS.includes(mode)) return !anyHas || content[mode] > 0
  return false
}

/** Whether a section of an opened position starts unfolded: only the one
 * the mode is about — or, waiting for you, each one that waits. A conversation waiting for a person says so in its
 * folded header and on the Переписки button, so it does not open itself. A position
 * opened from the plain list opens on its prices: they are what it is opened for,
 * the offers when there are any, the prices from sites until then.
 */
export const sectionOpenByMode = (mode, section, content) => mode === 'all' || mode === section
  || (mode === 'members' && section === 'offers' && (content?.offers || 0) > 0)
  || (mode === 'members' && section === 'webPrices' && !content?.offers && (content?.webPrices || 0) > 0)
  || (mode === 'waiting' && Boolean(content?.waiting.sections.has(section)))

/** A person's choice wins over the mode's, until the mode changes. */
export const resolveOpen = (overrides, key, byMode) => (overrides.has(key) ? overrides.get(key) : byMode)
