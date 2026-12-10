import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { procurementApi } from '../api/client'
import { procurementKeys } from '../api/queryKeys'
import { bulkSellers, priceStrip, unpricedSellers, webOfferRows } from '../lib/memberSteps'
import { deliveryWords, groupPacksBySeller, humanPrice, moneyWords, packsWord, priceComparison } from '../lib/offers'
import { ComparedWords, PriceComparisonNote } from './PriceComparison'
import { ChevronDown, ChevronRight, ExternalLink, Refresh } from './icons'
import { SupplierName } from './SupplierOrigin'

/** "6 480 рублей (≈ …)" for the pack as published. */
export const webOfferPrice = offer => (offer.amount != null ? humanPrice({ amount: offer.amount, currency: offer.currency }) : 'цена не указана')

/** "64,8 рубля за 1 г". */
export const webOfferUnitPrice = offer =>
  (offer.unitPrice != null ? humanPrice({ amount: offer.unitPrice, currency: offer.currency, unit: offer.unit }) : null)

/** "в наличии, срок не указан". */
export const webOfferStock = offer => (offer.availability && offer.availability !== 'UNKNOWN' ? deliveryWords(offer) : null)

/** Each price a point on one log scale: an odd one is seen before it is believed.
 * The table below holds the same prices for whoever does not read the strip. */
function PriceStrip({ rows }) {
  const strip = priceStrip(rows)
  if (!strip) return null
  const perUnit = value => `${moneyWords(value, strip.currency)} за 1 ${strip.unit}`
  return <figure className="pr-price-strip" aria-label={`Распределение цен: от ${perUnit(strip.min)} до ${perUnit(strip.max)}, медиана ${perUnit(strip.median)}`}>
    <span className="pr-price-strip__end">{perUnit(strip.min)}</span>
    <div className="pr-price-strip__track">
      <i className="pr-price-strip__median" style={{ left: `${strip.medianAt}%` }}><span>медиана {perUnit(strip.median)}</span></i>
      {strip.points.map(point => <a
        key={`${point.candidateId}-${point.id}`}
        className="pr-price-strip__point"
        style={{ left: `${point.at}%` }}
        href={point.url || undefined}
        target="_blank"
        rel="noreferrer"
        title={`${point.seller}: ${perUnit(point.unitPrice)}${point.pack ? `, ${webOfferPrice(point)} за ${point.pack}` : ''}`}
        aria-label={`${point.seller}: ${perUnit(point.unitPrice)}`}
      />)}
    </div>
    <span className="pr-price-strip__end">{perUnit(strip.max)}</span>
  </figure>
}

/** One cell of a pack: its price as a link to the page it was read on. */
function PackPrice({ offer }) {
  return offer.url
    ? <a href={offer.url} target="_blank" rel="noreferrer" title={offer.quote}>{webOfferPrice(offer)} <ExternalLink size={12} /></a>
    : webOfferPrice(offer)
}

/** One row per seller: «Sigma-Aldrich ×4» was four rows of one company.
 * Its cheapest pack per gram stands in the row; the others unfold under
 * «4 фасовки». Russian sellers first, unfriendly countries last. */
function SellerTable({ rows }) {
  const [open, setOpen] = useState(() => new Set())
  const toggle = key => setOpen(current => {
    const next = new Set(current)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    return next
  })
  const sellers = groupPacksBySeller(rows)
  const comparison = priceComparison(sellers.map(seller => ({ key: seller.key, name: seller.seller, amount: seller.best.unitPrice, currency: seller.best.currency, unit: seller.best.unit })))
  return <><PriceComparisonNote comparison={comparison} /><div className="pr-table-wrap"><table className="pr-table pr-member-offers__table pr-web-sellers">
    <thead><tr><th>Продавец</th><th>Цена</th><th>Фасовка</th><th>Цена за 1 г или 1 мл</th><th>Чистота</th><th>Наличие и срок</th></tr></thead>
    <tbody>{sellers.map(seller => {
      const unfolded = open.has(seller.key)
      const rest = seller.packs.slice(1)
      return <React.Fragment key={seller.key}>
        <tr className={unfolded ? 'is-open' : undefined}>
          <td><SupplierName name={seller.seller} country={seller.country} website={seller.website || seller.best.url} marketplace={seller.marketplace} /></td>
          <td className="pr-member-offers__price"><PackPrice offer={seller.best} /></td>
          <td>
            {seller.best.pack || '—'}
            {rest.length > 0 && <button type="button" className="pr-packs-toggle" aria-expanded={unfolded} onClick={() => toggle(seller.key)}>
              {unfolded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}{unfolded ? 'свернуть' : `ещё ${rest.length}, всего ${packsWord(seller.count)}`}
            </button>}
          </td>
          <td>{webOfferUnitPrice(seller.best) || '—'}{comparison && <ComparedWords row={comparison.rows.get(seller.key)} />}</td>
          <td>{seller.best.purity || '—'}</td>
          <td>{webOfferStock(seller.best) || 'срок не указан'}</td>
        </tr>
        {unfolded && rest.map(offer => <tr key={`${offer.candidateId}-${offer.id}`} className="pr-web-sellers__pack">
          <td><span className="pr-muted">та же компания</span></td>
          <td className="pr-member-offers__price"><PackPrice offer={offer} /></td>
          <td>{offer.pack || '—'}</td>
          <td>{webOfferUnitPrice(offer) || '—'}</td>
          <td>{offer.purity || '—'}</td>
          <td>{webOfferStock(offer) || 'срок не указан'}</td>
        </tr>)}
      </React.Fragment>
    })}</tbody>
  </table></div></>
}

/** Prices a position's candidates publish on their sites. Read when opened: the
 * search it comes from is the heaviest thing a position has.
 *
 * From `runId`, the search the campaign counts them in, when there is one: the
 * card's latest is a search started again and still running, and it showed
 * "Цены с сайтов (9)" over an empty list until it finished. */
export function WebOffers({ cardId, runId = null }) {
  const query = useQuery({
    queryKey: runId ? procurementKeys.sourcingRun(runId) : procurementKeys.sourcing(cardId),
    queryFn: ({ signal }) => (runId
      ? procurementApi.sourcingRun(runId, signal)
      : procurementApi.sourcing(cardId, signal)),
  })
  const rows = webOfferRows(query.data)
  // Only asked when there is nothing to list: whether a search is still under
  // way is what tells "not yet" from "none".
  const latest = useQuery({
    queryKey: procurementKeys.sourcing(cardId),
    queryFn: ({ signal }) => procurementApi.sourcing(cardId, signal),
    enabled: !query.isLoading && !rows.length,
    // React Query 4 hands this the data itself, not the query.
    refetchInterval: data => (data?.status === 'RUNNING' ? 30000 : false),
  })
  if (query.isLoading) return <p className="pr-note">Загружаем цены с сайтов…</p>
  if (!rows.length) {
    if (latest.isLoading) return <p className="pr-note">Загружаем цены с сайтов…</p>
    return latest.data?.status === 'RUNNING'
      ? <p className="pr-note pr-web-offers__pending"><Refresh size={14} className="pr-spin" />Поиск ещё идёт — цены с сайтов появятся, когда он закончится.</p>
      : <p className="pr-note">Цен для показа нет: страницы продавцов не загрузились или в них нет цены этого вещества.</p>
  }
  const priced = rows.filter(offer => offer.amount != null && !offer.bulk)
  const unpriced = unpricedSellers(rows.filter(offer => !offer.bulk))
  const bulk = bulkSellers(rows)
  return <div className="pr-member-offers pr-web-offers">
    <p className="pr-note">Как опубликовано на странице; это не коммерческое предложение, наличие и цену подтвердит поставщик.</p>
    <PriceStrip rows={priced} />
    {priced.length > 0 && <SellerTable rows={priced} />}
    {unpriced.length > 0 && <p className="pr-note pr-web-offers__unpriced">
      Без цены на сайте: {unpriced.map((item, index) => <React.Fragment key={item.candidateId}>
        {index > 0 && ', '}
        {item.url ? <a href={item.url} target="_blank" rel="noreferrer">{item.seller}</a> : item.seller}
        {[item.packs > 1 && packsWord(item.packs), webOfferStock(item)].filter(Boolean).length > 0 && ` (${[item.packs > 1 && packsWord(item.packs), webOfferStock(item)].filter(Boolean).join(', ')})`}
      </React.Fragment>)}
    </p>}
    {bulk.length > 0 && <p className="pr-note pr-web-offers__unpriced">
      Крупная фасовка, не под нужный объём: {bulk.map((item, index) => <React.Fragment key={item.candidateId}>
        {index > 0 && ', '}
        {item.url ? <a href={item.url} target="_blank" rel="noreferrer">{item.seller}</a> : item.seller}
        {` (${item.offers.map(offer => [offer.pack, offer.amount != null && webOfferPrice(offer)].filter(Boolean).join(', ')).join('; ')})`}
      </React.Fragment>)}
    </p>}
  </div>
}
