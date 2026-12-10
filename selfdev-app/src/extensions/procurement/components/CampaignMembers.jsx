import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { StatusBadge } from './StatusBadge'
import { CampaignMemberProgress } from './CampaignMemberProgress'
import { WebOffers } from './WebOffers'
import { NormalizedMark } from './NormalizedMark'
import { Check, ChevronDown, ChevronRight, Inbox, Mail, Search, Send } from './icons'
import { ComparedPrice, PriceComparisonNote } from './PriceComparison'
import { RowMenu } from './RowMenu'
import { readableAgentError } from '../lib/agentText'
import { memberPhase, phaseLabel, phaseOfFilter } from '../lib/campaignPhases'
import { memberStep, stepLabel, stepOfFilter, webPriceLine, webPriceSummary } from '../lib/memberSteps'
import { formatPrice } from '../lib/price'
import { channelLabel } from '../lib/thread'
import { leadTimeWords, marketplaceOf, priceComparison, offerBasisWords, offerNoteWords, priceSummary, pricedCount, quantityWords, sortByOrigin, splitSuppliers, statusTally, supplierOrigin, threadsWithOffers } from '../lib/offers'
import { SupplierName } from './SupplierOrigin'
import { contentOf, memberAwaitsReview, memberStuck, resolveOpen, rowOpenByMode, sectionOpenByMode, waitingOf } from '../lib/memberSections'
import { reviewBadges, reviewOpen } from '../lib/campaignReview'
import { ReviewItem } from './CampaignReview'
import { RouterLinkButton } from '../../../components/RouterLinkButton'
import { escalationKind } from '../lib/escalation'
import { EscalationQuick } from './EscalationQuick'
import { ThreadRibbon } from './ThreadRibbon'
import { ChannelPanel, ClosePanel, LineControls, LineOutcome, SendPreview, useConversationActions } from './ThreadLineControls'
import { endedNote, liveCount, primaryAction } from '../lib/threadActions'
import { useProcurementPermissions } from '../hooks/useProcurementPermissions'
import { longestSilence } from '../lib/threadRibbon'
import {
  filterMembers, foundSummary, marketplaceWaits, memberGroup, needsMarketplaceAction,
  nextActions, requestsSummary, foundCounts, requestCounts,
} from '../lib/campaignView'
import { plural } from './SourcingSettings'

/** The panel key for the position as a whole, apart from any one conversation. */
const ALL = '__position__'

/** What a person is to do on a conversation, when it waits for them. */
const WAITING_FOR = {
  SEND: 'ждёт отправки',
  PAUSED: 'агент остановлен',
  WEB_FORM: 'заполнить веб-форму',
  REPLY: 'ответ ждёт решения',
  UNDELIVERED: 'не доставлено',
}

/** What a person says about a conversation's state, in the row's own words. */
const threadLabel = (thread, labels) => (thread.awaitingPerson
  ? WAITING_FOR[thread.waitingFor] || (thread.automationPaused ? 'агент остановлен' : 'ждёт отправки')
  : labels[thread.status] || thread.status)

/** One conversation on one line: who, through what, where it stands, and how it got there.
 *
 * Laid out on the list's shared columns, so the marks of every supplier start
 * at the same place and the lines can be compared by eye.
 */
function SupplierLine({ thread, offer, labels, decidable, onDecide, controls }) {
  const ended = endedNote(thread)
  return <li className={thread.awaitingPerson ? 'pr-supplier-line is-waiting' : 'pr-supplier-line'}>
    <Link to={`/procurement/negotiations/${thread.assignmentId}`} title={thread.supplierName || thread.assignmentId}>{thread.supplierName || thread.assignmentId}</Link>
    <span className="pr-supplier-line__channel">{channelLabel(thread.channel)}</span>
    {thread.awaitingPerson
      ? <StatusBadge status="NEEDS_REVIEW" label={threadLabel(thread, labels)} compact />
      : <StatusBadge status={thread.status} label={threadLabel(thread, labels)} compact />}
    <span className="pr-supplier-line__history">
      <ThreadRibbon thread={thread} decidable={decidable} onDecide={onDecide} />
      {ended && <span className="pr-primary-meta" title={ended.title}>{ended.text}</span>}
      {offer
        ? <Link className="pr-supplier-line__offer" to={`/procurement/proposals/${offer.id}`}>есть предложение{formatPrice(offer) ? ` · ${formatPrice(offer)}` : ''}</Link>
        : thread.answered && <span className="pr-primary-meta">есть ответ</span>}
    </span>
    {controls || <span />}
  </li>
}

/** One foldable part of an opened position: a header that always says what
 * is inside, and the content only when unfolded. */
function Section({ title, meta, open, onToggle, empty, children }) {
  if (empty) {
    return <div className="pr-member-section is-empty">
      <span className="pr-member-section__head"><span className="pr-member-section__chevron" /><b>{title}</b><span className="pr-member-section__meta">{meta}</span></span>
    </div>
  }
  return <section className={open ? 'pr-member-section is-open' : 'pr-member-section'}>
    <button type="button" className="pr-member-section__head" aria-expanded={open} onClick={onToggle}>
      <span className="pr-member-section__chevron">{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</span>
      <b>{title}</b>
      <span className="pr-member-section__meta">{meta}</span>
    </button>
    {open && <div className="pr-member-section__body">{children}</div>}
  </section>
}

/** A position opened: its offers, its conversations, its Echemi request.
 *
 * Each is folded or unfolded by the mode above the table, and by hand after
 * that; the headers say enough to decide whether to open one.
 */
function MemberSections({
  member, offers, threads, marketplace, marketplaceLabels, threadStatusLabels, offersLoading,
  isOpen, onToggle, renderMarketplaceActions, renderMarketplaceDetails, renderMarketplaceStatus, browserAccess,
  review, reviewItem, reviewLoading, escalations = [], campaignId, unreachable = [],
}) {
  // Which escalations are unfolded to decide them here.
  const [deciding, setDeciding] = useState(() => new Set())
  const toggleDeciding = id => setDeciding(current => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  // Russian suppliers first, unfriendly countries last; by price within each.
  const offered = sortByOrigin(splitSuppliers(offers, threads).offered, ({ offer }) => supplierOrigin(offer.supplierCountry, offer.supplierWebsite))
  const comparison = priceComparison(offered.map(({ offer }) => ({ key: offer.id, name: offer.supplierName, amount: offer.price, currency: offer.currency, unit: offer.priceUnit })))
  const lines = threadsWithOffers(offers, threads)
  const prices = priceSummary(offers)
  const webPrices = member.webPriceCount || 0
  // An open case marked on a supplier's line is decided under that line, as in
  // «Эскалации» below; only the ones this position holds can be.
  const openCases = new Map(escalations.map(item => [item.id, item]))
  const decidable = new Set(openCases.keys())
  const quiet = longestSilence(threads)
  // The line's controls: whoever may queue conversations may also steer them.
  const { canQueueNegotiations: canAct } = useProcurementPermissions()
  const actions = useConversationActions(campaignId)
  // One panel open at a time under the lines: a letter to read before it goes,
  // or a close to give a reason for.
  const [panel, setPanel] = useState(null)
  const live = liveCount(threads)
  const act = (thread, action) => {
    const key = thread.assignmentId
    actions.forget(key)
    switch (action.kind) {
      case 'send':
      case 'close':
      case 'channel':
        setPanel(current => (current?.key === key && current.kind === action.kind ? null : { key, kind: action.kind }))
        break
      case 'decide':
        toggleDeciding(`line:${action.escalationId}`)
        break
      case 'resume':
        actions.automation.mutate({ key, assignmentId: key, paused: false })
        break
      case 'pause':
        actions.automation.mutate({ key, assignmentId: key, paused: true })
        break
      case 'remind':
        actions.remind.mutate({ key, assignmentId: key })
        break
      default:
    }
  }
  return <div className="pr-member-suppliers">
    <Section
      title={`Предложения${offered.length ? ` (${offered.length})` : ''}`}
      meta={offered.length
        ? (prices.length ? prices.join(' · ') : 'цены нет')
        : (offersLoading ? 'загружаем…' : 'пока нет')}
      empty={!offered.length}
      open={isOpen('offers')}
      onToggle={() => onToggle('offers')}
    >
      {offered.length > 0 && <div className="pr-member-offers">
        <PriceComparisonNote comparison={comparison} />
        <div className="pr-table-wrap"><table className="pr-table pr-member-offers__table">
          <thead><tr>
            <th>Поставщик</th><th>Цена</th>{comparison && <th>В рублях</th>}<th>Условия доставки</th><th>Количество</th><th>Чистота</th><th>Срок поставки</th><th>Примечание</th>
          </tr></thead>
          <tbody>{offered.map(({ offer, thread }) => <tr key={offer.id}>
            <td>
              <SupplierName name={offer.supplierName} country={offer.supplierCountry} website={offer.supplierWebsite} marketplace={marketplaceOf(offer.supplierWebsite)}>
                {thread
                  ? <Link to={`/procurement/negotiations/${thread.assignmentId}`}>{offer.supplierName}</Link>
                  : <span>{offer.supplierName}</span>}
                {thread && <span className="pr-supplier-line__channel">{channelLabel(thread.channel)}</span>}
              </SupplierName>
            </td>
            <td className="pr-member-offers__price">
              <Link to={`/procurement/proposals/${offer.id}`} title="Открыть предложение">{formatPrice(offer) || 'цены нет'}</Link>
            </td>
            {comparison && <td><ComparedPrice row={comparison.rows.get(offer.id)} /></td>}
            <td className="pr-member-offers__basis">{(() => {
              const [basis, meaning] = (offerBasisWords(offer) || 'не указаны').split(' — ')
              return <>{basis}{meaning && <small>{meaning}</small>}</>
            })()}</td>
            <td>{quantityWords(offer.quantity) || '—'}</td>
            <td>{[offer.purity || offer.grade, offer.coa === 'PROVIDED' && 'паспорт качества'].filter(Boolean).join(', ') || '—'}</td>
            <td>{leadTimeWords(offer.leadTime) || 'не указан'}</td>
            <td className="pr-member-offers__note">{offerNoteWords(offer)}</td>
          </tr>)}</tbody>
        </table></div>
        <Link className="pr-member-offers__compare" to={`/procurement/proposals/compare?cardId=${member.cardId}`}>Сравнить все {offered.length} →</Link>
      </div>}
    </Section>

    {/* Apart from the offers: what a site publishes, not what a supplier offered. */}
    <Section
      title={`Цены с сайтов${webPrices ? ` (${webPrices})` : ''}`}
      meta={webPrices ? webPriceSummary(member) : 'пока нет'}
      empty={!webPrices}
      open={isOpen('webPrices')}
      onToggle={() => onToggle('webPrices')}
    >
      <WebOffers cardId={member.cardId} runId={member.sourcingRunId} />
    </Section>

    <Section
      title={`Переписки${threads.length ? ` (${threads.length})` : ''}`}
      meta={threads.length || unreachable.length
        ? [
          threads.length ? statusTally(threads, thread => threadLabel(thread, threadStatusLabels)) : '',
          unreachable.length ? `${unreachable.length} без адреса` : '',
          // The one name worth reading while folded: who has been silent too long.
          quiet?.late ? `${quiet.supplierName} молчит ${quiet.label}` : '',
        ].filter(Boolean).join(' · ')
        : 'пока нет'}
      empty={!threads.length && !unreachable.length}
      open={isOpen('threads')}
      onToggle={() => onToggle('threads')}
    >
      {lines.length > 0 && <ul className="pr-supplier-lines pr-supplier-lines--history">
        {lines.map(({ thread, offer }) => {
          const key = thread.assignmentId
          const cases = (thread.events || [])
            .filter(event => event.kind === 'escalation' && deciding.has(`line:${event.id}`) && openCases.has(event.id))
          const outcome = actions.outcomes.get(key)
          return <React.Fragment key={key}>
            <SupplierLine
              thread={thread}
              offer={offer}
              labels={threadStatusLabels}
              decidable={decidable}
              onDecide={id => toggleDeciding(`line:${id}`)}
              controls={canAct && <LineControls
                thread={thread}
                primary={primaryAction(thread, { decidable })}
                disabled={actions.pending}
                onPrimary={action => act(thread, action)}
                onMenu={action => act(thread, action)}
              />}
            />
            {cases.map(event => <li key={event.id} className="pr-supplier-line__panel">
              <EscalationQuick escalation={openCases.get(event.id)} campaignId={campaignId} />
            </li>)}
            {panel?.key === key && panel.kind === 'send' && <li className="pr-supplier-line__panel">
              <SendPreview
                thread={thread}
                cardId={member.cardId}
                pending={actions.send.isPending}
                onCancel={() => setPanel(null)}
                onSend={() => actions.send.mutate({ key, assignmentId: key }, { onSettled: () => setPanel(null) })}
              />
            </li>}
            {panel?.key === key && panel.kind === 'channel' && <li className="pr-supplier-line__panel">
              <ChannelPanel
                thread={thread}
                pending={actions.channel.isPending}
                onCancel={() => setPanel(null)}
                onChange={({ contactId, resend }) => actions.channel.mutate(
                  { key, assignmentId: key, contactId, resend },
                  { onSuccess: () => setPanel(null) },
                )}
              />
            </li>}
            {panel?.key === key && panel.kind === 'close' && <li className="pr-supplier-line__panel">
              <ClosePanel
                subject={thread.supplierName || key}
                pending={actions.close.isPending}
                onCancel={() => setPanel(null)}
                onClose={({ reason, note }) => actions.close.mutate(
                  { key, assignmentId: key, reason, note },
                  { onSuccess: () => setPanel(null) },
                )}
              />
            </li>}
            {outcome && <li className="pr-supplier-line__note">
              <LineOutcome outcome={outcome} onDismiss={() => actions.forget(key)} />
            </li>}
          </React.Fragment>
        })}
        {canAct && live > 1 && <li className="pr-supplier-line__all">
          <button type="button" className="pr-link-button" onClick={() => setPanel({ key: ALL, kind: 'close' })}>
            Закрыть все переписки по позиции ({live})…
          </button>
        </li>}
        {panel?.key === ALL && <li className="pr-supplier-line__panel">
          <ClosePanel
            subject={member.title}
            count={live}
            pending={actions.closeAll.isPending}
            onCancel={() => setPanel(null)}
            onClose={({ reason, note }) => actions.closeAll.mutate(
              { key: ALL, cardId: member.cardId, reason, note },
              { onSuccess: () => setPanel(null) },
            )}
          />
        </li>}
        {actions.outcomes.get(ALL) && <li className="pr-supplier-line__note">
          <LineOutcome outcome={actions.outcomes.get(ALL)} onDismiss={() => actions.forget(ALL)} />
        </li>}
      </ul>}
      {unreachable.length > 0 && <ul className="pr-supplier-lines">
        {/* Confirmed, and nowhere to write to in the allowed channels: the one
            thing to do is give them an address, on the supplier's card. */}
        {unreachable.map(supplier => <li key={supplier.supplierId} className="pr-supplier-line is-waiting">
          <Link to={`/procurement/suppliers/${supplier.supplierId}`} title={supplier.name}>{supplier.name}</Link>
          <StatusBadge status="warning" tone="warning" label="нет адреса" compact />
          <span className="pr-primary-meta">{supplier.otherChannels?.length ? `отвечает в других каналах: ${supplier.otherChannels.join(', ')}` : 'контактов нет вовсе'}</span>
          <RouterLinkButton className="pr-supplier-line__press" size="sm" variant="ghost" to={`/procurement/suppliers/${supplier.supplierId}`}>Добавить контакт</RouterLinkButton>
        </li>)}
      </ul>}
    </Section>

    {marketplace && <Section
      title="Echemi"
      meta={<>
        {renderMarketplaceStatus
          ? renderMarketplaceStatus(marketplace)
          : <StatusBadge status={marketplace.status} label={marketplaceLabels[marketplace.status] || marketplace.status} compact />}
        {marketplace.platformInquiryId && <span>№ {marketplace.platformInquiryId}</span>}
      </>}
      open={isOpen('echemi')}
      onToggle={() => onToggle('echemi')}
    >
      <div className="pr-member-echemi">
        {/* The actions carry their own way in, so the link is not repeated
            beside them. */}
        {marketplace.status !== 'NEEDS_REVIEW' && <p><Link to={`/procurement/requests/${member.cardId}/echemi`}>Открыть заявку</Link></p>}
        {renderMarketplaceActions?.(marketplace)}
        {renderMarketplaceDetails
          ? <div className="pr-member-echemi__details">{renderMarketplaceDetails(marketplace)}</div>
          : marketplace.error && <p className="pr-import-missing">{readableAgentError(marketplace.error)}</p>}
        {needsMarketplaceAction(member) && browserAccess}
      </div>
    </Section>}

    {/* What only a person may decide on this position: amber, like
        everything else that waits for you — red here means something broke. */}
    <Section
      title={`Нужно ваше решение${escalations.length ? ` (${escalations.length})` : ''}`}
      meta={escalations.length
        ? <StatusBadge status="warning" tone="warning" label={`${escalations.length} ${plural(escalations.length, 'ждёт', 'ждут', 'ждут')} решения`} compact />
        : 'открытых нет'}
      empty={!escalations.length}
      open={isOpen('escalations')}
      onToggle={() => onToggle('escalations')}
    >
      <ul className="pr-supplier-lines">{escalations.map(item => <React.Fragment key={item.id}>
        <li className="pr-supplier-line">
          {/* What is to be decided: the substance is the position itself. */}
          <Link to={`/procurement/escalations/${item.id}`} title={escalationKind(item)}>{escalationKind(item)}</Link>
          {/* The supplier leads to the conversation the case came from. */}
          {item.supplierName && (item.negotiationId
            ? <Link className="pr-supplier-line__channel" to={`/procurement/negotiations/${item.negotiationId}`} title="Открыть переписку">{item.supplierName}</Link>
            : <span className="pr-supplier-line__channel">{item.supplierName}</span>)}
          <StatusBadge status={item.status} compact />
          <button type="button" className="pr-supplier-line__toggle" aria-expanded={deciding.has(item.id)} onClick={() => toggleDeciding(item.id)}>
            {deciding.has(item.id) ? <ChevronDown size={13} /> : <ChevronRight size={13} />}Решить
          </button>
          {item.negotiationId && <RouterLinkButton className="pr-supplier-line__press" size="sm" variant="ghost" to={`/procurement/negotiations/${item.negotiationId}`}>Переписка</RouterLinkButton>}
        </li>
        {deciding.has(item.id) && <li className="pr-supplier-line__panel"><EscalationQuick escalation={item} campaignId={campaignId} /></li>}
      </React.Fragment>)}</ul>
    </Section>

    {/* Last: approved once at the start, while the offers above are what the
        purchase is opened for. Its header still says when it waits. */}
    <Section
      title="Согласование"
      // A summary while folded; open, the parts below say it themselves.
      meta={isOpen('review') ? null : reviewItem
        ? reviewBadges(reviewItem).map(badge => <StatusBadge key={badge.label} status={badge.tone} label={badge.label} tone={badge.tone} compact />)
        : reviewLoading ? 'загружаем…' : (memberAwaitsReview(member) ? 'ждёт согласования' : 'поставщики и текст запроса')}
      open={isOpen('review')}
      onToggle={() => onToggle('review')}
    >
      <div className="pr-member-review">
        {reviewItem
          ? <ReviewItem review={review} item={reviewItem} />
          : <p className="pr-note">{reviewLoading
            ? 'Загружаем согласование…'
            : <>Согласование по этой позиции не найдено. <Link to={`/procurement/requests/${member.cardId}/sourcing`}>Поиск и кандидаты</Link> · <Link to={`/procurement/requests/${member.cardId}/rfq`}>Текст запроса</Link></>}</p>}
      </div>
    </Section>
  </div>
}

/** The campaign's substances, and everything about one of them on demand.
 *
 * This table is why the page is opened, so it comes first and carries what
 * used to be two long blocks below it: a substance's conversations and its
 * marketplace request now live inside its own row.
 */
const COUNT_ICONS = { found: Search, contacts: Mail, verified: Check, sent: Send, answered: Inbox }

/** A row's counts as icon + number; the words are in the tooltip. */
function CountIcons({ counts, summary }) {
  if (!counts) return '—'
  return <span className="pr-count-icons" role="img" aria-label={summary} title={summary}>
    {counts.map(({ key, value, label }) => {
      const Glyph = COUNT_ICONS[key]
      return <span key={key} className={`pr-count-icons__item pr-count-icons__item--${key}${value ? '' : ' is-zero'}`} title={`${value} — ${label}`}>
        <Glyph size={14} aria-hidden="true" />{value}
      </span>
    })}
  </span>
}

export function CampaignMembers({
  campaign, members, stageLabels, marketplaceLabels, threadStatusLabels,
  conversationsByCard, marketplaceByCard, offersByCard, offersLoading,
  canRemove, removable, onRemove, removePending, filter, onFilterChange,
  // The marketplace actions and the browser access are owned by the page,
  // which holds their mutations; the row only says where they belong.
  renderMarketplaceActions, renderMarketplaceDetails, renderMarketplaceStatus, browserAccess,
  // How the table is read: which positions and sections a mode unfolds.
  mode = 'members',
  // The approval, loaded once someone asks for it; asking is `onReviewWanted`.
  review = null, reviewLoading = false, onReviewWanted,
  // The positions whose approval is open in the table, reported as they change.
  onReviewOpen,
  // Open escalations of this purchase, per position.
  escalationsByCard = new Map(),
  // Confirmed companies with no address in the allowed channels, per position.
  unreachableByCard = new Map(),
  // Where the empty «Ждут вас» points next.
  onModeChange,
  // Searching chosen substances again: the page owns the mutation.
  canResearch, onResearch, researchPending,
  // Normalizing and taking out several at once; also the page's mutations.
  canNormalize, onNormalize, normalizePending, normalizeNote,
  onRemoveMany, removeManyPending,
  canPrepareRfq, onPrepareRfq, prepareRfqPending, prepareRfqNote,
  canPostToMarketplace, onPostToMarketplace, postToMarketplacePending,
}) {
  // What a person opened or folded by hand; a new mode starts from its own rules.
  const [manual, setManual] = useState(() => ({ mode, rows: new Map(), sections: new Map() }))
  // Forgotten on every change of mode, so coming back to one starts clean.
  useEffect(() => { setManual({ mode, rows: new Map(), sections: new Map() }) }, [mode])
  const current = manual.mode === mode ? manual : { mode, rows: new Map(), sections: new Map() }
  const setByHand = (kind, key, value) => setManual(() => {
    const next = { ...current, [kind]: new Map(current[kind]) }
    next[kind].set(key, value)
    return next
  })
  const [selected, setSelected] = useState(() => new Set())
  // A step or a phase above the table picks the positions standing on it.
  const step = stepOfFilter(filter)
  const phase = phaseOfFilter(filter)
  const stepRows = step
    ? members.filter(member => memberStep(member, offersByCard.get(member.cardId), campaign?.plan) === step)
    : phase
      ? members.filter(member => memberPhase(member, offersByCard) === phase)
      : filterMembers(members, filter)

  // What each position has for each section, and whether any shown position
  // has something for the mode at all.
  const contentFor = member => {
    const reviewItem = review?.items.find(item => item.cardId === member.cardId)
    const threads = conversationsByCard.get(member.cardId)?.conversations || []
    const unreachable = unreachableByCard.get(member.cardId) || []
    const escalations = escalationsByCard.get(member.cardId) || []
    const reviewWaits = reviewItem ? reviewOpen(reviewItem) : memberAwaitsReview(member)
    return contentOf({
      offers: offersByCard.get(member.cardId)?.offers,
      webPrices: member.webPriceCount,
      threads,
      unreachable,
      marketplace: marketplaceByCard.get(member.cardId),
      review: reviewWaits,
      escalations,
      waiting: waitingOf({
        threads, unreachable, escalations,
        echemi: marketplaceWaits(member, marketplaceByCard.get(member.cardId)),
        review: reviewWaits,
        error: Boolean(member.errorCode),
        stuck: memberStuck(member, threads),
      }),
    })
  }
  // Waiting for you is the positions where a person is needed, and no others.
  // Prices from sites likewise: a position without them has nothing to read here.
  const rows = mode === 'waiting'
    ? stepRows.filter(member => contentFor(member).waiting.waits)
    : mode === 'webPrices'
      ? stepRows.filter(member => contentFor(member).webPrices > 0)
      : stepRows
  const anyHas = rows.some(member => contentFor(member)[mode] > 0)
  // The approvals open in the table: what the page's «Согласовать» acts on
  // when pressed from here, and nothing else.
  const openReviews = rows
    .filter(member => {
      const content = contentFor(member)
      const rowOpen = resolveOpen(current.rows, member.cardId, rowOpenByMode(mode, content, { anyHas }))
      return rowOpen && resolveOpen(current.sections, `${member.cardId}:review`, sectionOpenByMode(mode, 'review', content))
    })
    .map(member => member.cardId)
  const openReviewsKey = openReviews.join(',')
  useEffect(() => {
    onReviewOpen?.(openReviewsKey ? openReviewsKey.split(',').map(Number) : [])
  }, [openReviewsKey, onReviewOpen])
  const visible = rows.map(member => member.cardId)
  const allVisible = visible.length > 0 && visible.every(cardId => selected.has(cardId))
  const pick = cardId => setSelected(current => {
    const next = new Set(current)
    if (next.has(cardId)) next.delete(cardId)
    else next.add(cardId)
    return next
  })
  const pickVisible = () => setSelected(current => {
    const next = new Set(current)
    for (const cardId of visible) {
      if (allVisible) next.delete(cardId)
      else next.add(cardId)
    }
    return next
  })
  const columns = canResearch ? 9 : 8
  const removableSelected = canRemove
    ? members.filter(member => selected.has(member.cardId) && removable(member)).map(member => member.cardId)
    : []

  return <section className="pr-members">
    {/* The one filter left: a step or a phase picked above, said here with
        the way back. Everything else is a mode of the switch. */}
    {(step || phase) && <div className="pr-members__filters" role="group" aria-label="Показать вещества">
      <button
        type="button"
        className="pr-chip is-on"
        data-filter={filter}
        aria-pressed="true"
        title="Показать все"
        onClick={() => onFilterChange('all')}
      >{step ? stepLabel(step) : phaseLabel(phase)} <b>{rows.length}</b> ✕</button>
    </div>}

    {mode === 'waiting' && !rows.length && <div className="pr-waiting-empty">
      <b>Сейчас ничего не ждёт вас.</b>
      <span>Агент ведёт переписку сам; как только понадобится решение, позиция появится здесь.</span>
      {onModeChange && <Button size="sm" variant="outline" onPress={() => onModeChange('offers')}>Смотреть предложения</Button>}
    </div>}

    {mode === 'webPrices' && !rows.length && <div className="pr-waiting-empty">
      <b>Цен с сайтов здесь пока нет.</b>
      <span>Они появятся, когда поиск найдёт страницы продавцов с ценой на это вещество.</span>
    </div>}

    {canResearch && selected.size > 0 && <div className="pr-members__bulk" role="region" aria-label="Выбранные вещества">
      <span>Выбрано: <b>{selected.size}</b></span>
      <Button
        size="sm"
        isDisabled={researchPending}
        onPress={() => onResearch([...selected], () => setSelected(new Set()))}
      >{researchPending ? 'Запускаем…' : `Искать заново (${selected.size})`}</Button>
      {canNormalize && <Button
        size="sm"
        variant="outline"
        isDisabled={normalizePending}
        onPress={() => onNormalize([...selected])}
      >{normalizePending ? 'Проверяем в PubChem…' : `Нормализовать (${selected.size})`}</Button>}
      {canPrepareRfq && <Button
        size="sm"
        variant="outline"
        isDisabled={prepareRfqPending}
        onPress={() => onPrepareRfq([...selected])}
      >{prepareRfqPending ? 'Готовим текст запроса…' : `Подготовить текст запроса (${selected.size})`}</Button>}
      {canPostToMarketplace && <Button
        size="sm"
        variant="outline"
        isDisabled={postToMarketplacePending}
        onPress={() => onPostToMarketplace([...selected])}
      >{postToMarketplacePending ? 'Выставляем на Echemi…' : `Выставить на Echemi (${selected.size})`}</Button>}
      {canRemove && removableSelected.length > 0 && <Button
        size="sm"
        variant="outline"
        className="pr-row-menu__danger"
        isDisabled={removeManyPending}
        onPress={() => onRemoveMany(removableSelected, () => setSelected(new Set()))}
      >{removeManyPending ? 'Убираем…' : `Убрать из закупки (${removableSelected.length})`}</Button>}
      <Button size="sm" variant="ghost" onPress={() => setSelected(new Set())}>Снять выбор</Button>
      <span className="pr-muted">Искать заново — с текущими настройками закупки: глубина, движки, запросы; ненормализованные вещества сначала нормализуются. Найденное сольётся с прежним поиском; решения по кандидатам сохранятся. Вещества, где поиск уже идёт, пропускаются.{canPrepareRfq && ' Подготовить текст запроса — только черновики, ничего не согласуется; у кого RFQ уже есть, те не трогаются.'}{canPostToMarketplace && ' Выставить на Echemi — только позиции с согласованным RFQ; заявки уходят по одной через общий браузер.'}{canRemove && removableSelected.length < selected.size && ' Убрать можно только позиции, по которым ещё ничего не отправлено.'}</span>
      {normalizeNote && <span className="pr-members__bulk-note" role="status">{normalizeNote}</span>}
      {prepareRfqNote && <span className="pr-members__bulk-note" role="status">{prepareRfqNote}</span>}
    </div>}

    {(rows.length > 0 || !['waiting', 'webPrices'].includes(mode)) && <div className="pr-table-wrap"><table className="pr-table pr-members__table">
      <thead><tr>
        {canResearch && <th className="pr-members__pick">
          <input type="checkbox" checked={allVisible} aria-label="Выбрать все показанные вещества" onChange={pickVisible} />
        </th>}
        <th aria-label="Развернуть" />
        <th>Вещество</th>
        <th>Этап</th>
        <th title="Найдено компаний · из них с адресом для запроса · подтверждено вами. Подтвердить можно и компанию без адреса, поэтому третье число бывает больше второго">Поставщики</th>
        <th title="Запросов отправлено, ответов получено">Запросы цен</th>
        <th>Предложения</th>
        <th>Что дальше</th>
        <th aria-label="Действия" />
      </tr></thead>
      <tbody>{rows.map(member => {
        const actions = nextActions(member, campaign.campaignId, {
          talking: Boolean(conversationsByCard.get(member.cardId)?.conversations?.length),
        })
        const offers = offersByCard.get(member.cardId)
        const threads = conversationsByCard.get(member.cardId)
        const marketplace = marketplaceByCard.get(member.cardId)
        const reviewItem = review?.items.find(item => item.cardId === member.cardId)
        const content = contentFor(member)
        const expanded = resolveOpen(current.rows, member.cardId, rowOpenByMode(mode, content, { anyHas }))
        const toggle = () => setByHand('rows', member.cardId, !expanded)
        const sectionKey = section => `${member.cardId}:${section}`
        const isOpen = section => resolveOpen(current.sections, sectionKey(section), sectionOpenByMode(mode, section, content))
        const toggleSection = section => {
          if (section === 'review' && !isOpen(section)) onReviewWanted?.()
          setByHand('sections', sectionKey(section), !isOpen(section))
        }
        // «Согласовать» in the row answers here: the position opens on its approval.
        const openReview = () => {
          onReviewWanted?.()
          setManual(() => {
            const rows = new Map(current.rows).set(member.cardId, true)
            const sections = new Map(current.sections).set(sectionKey('review'), true)
            return { ...current, rows, sections }
          })
        }
        return <React.Fragment key={member.cardId}>
          <tr id={`member-${member.cardId}`} className={expanded ? 'pr-members__row is-open' : 'pr-members__row'} data-group={memberGroup(member)}>
            {canResearch && <td className="pr-members__pick">
              <input type="checkbox" checked={selected.has(member.cardId)} aria-label={`Выбрать: ${member.title}`} onChange={() => pick(member.cardId)} />
            </td>}
            <td className="pr-members__toggle">
              <Button
                variant="ghost"
                size="icon"
                aria-expanded={expanded}
                aria-label={`Подробнее: ${member.title}`}
                onPress={toggle}
              >{expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</Button>
            </td>
            <td>
              <button type="button" className="pr-members__name" onClick={toggle}>
                {member.title}
              </button>
              <div className="pr-primary-meta">
                <span>CAS {member.casNumber || 'не указан'}</span>
                <NormalizedMark normalized={member.normalized} />
                {needsMarketplaceAction(member) && <span className="pr-members__flag" title="Заявка на площадке ждёт человека — раскройте строку">Echemi</span>}
              </div>
            </td>
            <td><div className="pr-member-stage-cell">
              <StatusBadge status={member.stage} label={member.stage === 'FAILED' ? stageLabels[member.stage] : stepLabel(memberStep(member, offers, campaign.plan))} />
              <CampaignMemberProgress
                stage={member.stage}
                stepProgress={member.stepProgress}
                waitingFor={member.waitingFor}
                errorCode={member.errorCode}
                paused={campaign.status === 'PAUSED'}
              />
            </div></td>
            <td className="pr-members__found"><CountIcons counts={foundCounts(member)} summary={foundSummary(member)} /></td>
            <td><CountIcons counts={requestCounts(member)} summary={requestsSummary(member)} /></td>
            <td className="pr-members__offers">
              {/* The prices open the comparison they came from: that table is
                  the result the whole purchase is run for. */}
              {offers
                ? <Link to={`/procurement/proposals/compare?cardId=${member.cardId}`} title="Открыть сравнение предложений">
                  {/* Every price, a pack price with its pack: the first one alone hid
                      Chemdad's 1700 CNY behind Gentaur's 140 EUR. */}
                  {(() => {
                    const summary = priceSummary(offers.offers)
                    if (!summary.length) {
                      return <span className="pr-primary-meta">{offers.offers.length} {plural(offers.offers.length, 'ответ', 'ответа', 'ответов')}, цены нет · сравнить</span>
                    }
                    return <>
                      <strong>{summary.slice(0, 2).join(' · ')}{summary.length > 2 ? ` · ещё ${summary.length - 2}` : ''}</strong>
                      <span className="pr-primary-meta">{pricedCount(offers.offers)} с ценой из {offers.offers.length} · сравнить</span>
                    </>
                  })()}
                </Link>
                : !webPriceLine(member) && <span className="pr-muted">{offersLoading ? '…' : '—'}</span>}
              {webPriceLine(member) && <button
                type="button"
                className="pr-members__web-prices"
                title="Цены, опубликованные на сайтах продавцов. Показать таблицу"
                onClick={() => {
                  setManual(() => ({
                    ...current,
                    rows: new Map(current.rows).set(member.cardId, true),
                    sections: new Map(current.sections).set(sectionKey('webPrices'), true),
                  }))
                }}
              >{webPriceLine(member)}</button>}
            </td>
            <td>
              {/* The flex box is inside the cell, not the cell itself: a
                  `display: flex` on a <td> takes it out of the table layout,
                  and the column stops lining up with its own row. */}
              <div className="pr-members__actions">
                {actions.length
                  ? actions.map(item => (item.review && onReviewWanted
                    ? <button key={item.label} type="button" className="pr-members__action" data-tone={item.tone} onClick={openReview}>{item.label}</button>
                    : <Link key={item.label} className="pr-members__action" data-tone={item.tone} to={item.to}>{item.label}</Link>))
                  : <span className="pr-muted">—</span>}
              </div>
            </td>
            <td className="pr-members__menu">
              <RowMenu label={`Ещё по веществу: ${member.title}`}>
                <Link to={`/procurement/requests/${member.cardId}`} role="menuitem">Карточка позиции</Link>
                <Link to={`/procurement/requests/${member.cardId}/sourcing`} role="menuitem">Поиск поставщиков</Link>
                <Link to={`/procurement/requests/${member.cardId}/rfq`} role="menuitem">Текст запроса поставщикам</Link>
                {offers?.offers.length > 0 && <Link to={`/procurement/proposals/compare?cardId=${member.cardId}`} role="menuitem">Сравнить предложения ({offers.offers.length})</Link>}
                {member.escalationCount > 0 && <Link to={`/procurement/escalations?cardId=${member.cardId}`} role="menuitem">Нужно ваше решение ({member.escalationCount})</Link>}
                {canRemove && removable(member) && <button
                  type="button"
                  role="menuitem"
                  className="pr-row-menu__danger"
                  disabled={removePending}
                  onClick={() => onRemove(member.cardId)}
                >Убрать из закупки</button>}
              </RowMenu>
            </td>
          </tr>
          {expanded && <tr className="pr-members__details" data-group={memberGroup(member)}><td colSpan={columns}>
            <MemberSections
              member={member}
              offers={offers?.offers || []}
              threads={threads?.conversations || []}
              marketplace={marketplace}
              marketplaceLabels={marketplaceLabels}
              threadStatusLabels={threadStatusLabels}
              offersLoading={offersLoading}
              isOpen={isOpen}
              onToggle={toggleSection}
              renderMarketplaceActions={renderMarketplaceActions}
              renderMarketplaceDetails={renderMarketplaceDetails}
              renderMarketplaceStatus={renderMarketplaceStatus}
              browserAccess={browserAccess}
              review={review}
              reviewItem={reviewItem}
              reviewLoading={reviewLoading}
              escalations={escalationsByCard.get(member.cardId) || []}
              unreachable={unreachableByCard.get(member.cardId) || []}
              campaignId={campaign.campaignId}
            />
          </td></tr>}
        </React.Fragment>
      })}</tbody>
    </table></div>}
    {!rows.length && !['waiting', 'webPrices'].includes(mode) && <p className="pr-note">Под этот фильтр веществ нет.</p>}
  </section>
}
