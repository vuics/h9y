import React from 'react'

/** One sentence over a table of prices: the cheapest set against the
 * dearest, in rubles per the same unit. The benefit has to be seen at a
 * glance — that is what moves a buyer off a habitual supplier. */
export function PriceComparisonNote({ comparison }) {
  if (!comparison) return null
  return <p className="pr-price-compare">
    <strong>{comparison.summary}{comparison.summary.endsWith('.') ? '' : '.'}</strong>
    <small>Сравнение по цене за единицу в рублях по курсу ЦБ, без доставки, пошлин и разницы в фасовке.</small>
  </p>
}

/** A price in rubles per the common unit and how it stands against the cheapest. */
export function ComparedPrice({ row }) {
  if (!row) return <span className="pr-muted">нельзя сравнить</span>
  const tone = row.ratio < 1.005 ? 'best' : row.ratio < 2 ? 'near' : 'far'
  return <span className={`pr-compared pr-compared--${tone}`}>
    <span>{row.price}</span>
    <b>{row.words}</b>
  </span>
}

/** Only the words, under a price the row already shows: «в 3 раза дороже». */
export function ComparedWords({ row }) {
  if (!row) return null
  const tone = row.ratio < 1.005 ? 'best' : row.ratio < 2 ? 'near' : 'far'
  return <b className={`pr-compared-words pr-compared--${tone}`}>{row.words}</b>
}
