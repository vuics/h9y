import React from 'react'

import { supplierOrigin } from '../lib/offers'
import { ShoppingCart } from './icons'

const HINT = {
  russia: 'Российский поставщик',
  friendly: 'Можно заказать напрямую',
  unfriendly: 'Страна из перечня недружественных (распоряжение Правительства РФ № 430-р): купить можно только через посредника',
  unknown: 'Страна поставщика не определена',
}

/** 🇨🇳 Китай · дружественная страна — beside a supplier's name. */
export function OriginMark({ country, website = null, origin: given = null }) {
  const origin = given || supplierOrigin(country, website)
  return <span className={`pr-origin pr-origin--${origin.kind}`} title={HINT[origin.kind]}>
    {origin.flag && <span className="pr-origin__flag" aria-hidden="true">{origin.flag}</span>}
    {origin.kind === 'russia'
      ? <span>Россия</span>
      : <span>{origin.name ? `${origin.name} · ` : ''}{origin.label}</span>}
  </span>
}

/** «Ozon» on an offer listed on a marketplace: a simple reagent bought quickly. */
export function MarketplaceMark({ name }) {
  if (!name) return null
  return <span className="pr-market-badge" title={`Продаётся на маркетплейсе ${name}`}><ShoppingCart size={13} />маркетплейс {name}</span>
}

/** A supplier's name with where it is from, on two lines. */
export function SupplierName({ name, country, website, marketplace, children }) {
  return <span className="pr-supplier-name">
    <span className="pr-supplier-name__title">{children || name}</span>
    <span className="pr-supplier-name__meta"><OriginMark country={country} website={website} /><MarketplaceMark name={marketplace} /></span>
  </span>
}
