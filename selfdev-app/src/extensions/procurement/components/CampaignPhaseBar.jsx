import React from 'react'

import { PHASES } from '../lib/campaignPhases'

export { PHASES, memberPhase, memberPhases, phaseSummary } from '../lib/campaignPhases'

/** Where a purchase's substances stand, said in large words: «9 ждут
 * согласования · 1 с ошибкой». It replaced a long coloured bar a laboratory
 * pilot could not read (10.12.2026).
 *
 * Each part opens its own substances: `onSelect` makes it a button that
 * filters the table on the page (`selected` is the one shown), `onOpen` makes
 * it a press inside a row that is itself a link.
 */
export function CampaignPhaseBar({ counts, className = '', onSelect, selected, onOpen }) {
  const present = PHASES.filter(([key]) => counts?.[key] > 0)
  if (!present.length) return null
  return <p className={`pr-phase-text ${className}`}>
    {present.map(([key, label, tone], index) => {
      const content = <><i className={`is-${tone}`} aria-hidden="true" /><b>{counts[key]}</b> {label}</>
      return <React.Fragment key={key}>
        {index > 0 && <span className="pr-phase-text__sep" aria-hidden="true">·</span>}
        {onSelect
          ? <button
            type="button"
            className={selected === key ? 'pr-phase-text__part is-on' : 'pr-phase-text__part'}
            aria-pressed={selected === key}
            title={selected === key ? 'Показать все позиции' : `Показать позиции: ${label}`}
            onClick={() => onSelect(selected === key ? null : key)}
          >{content}</button>
          : onOpen
            ? <span
              role="link"
              tabIndex={0}
              className="pr-phase-text__part"
              title={`Открыть позиции: ${label}`}
              onClick={event => { event.preventDefault(); event.stopPropagation(); onOpen(key) }}
              onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); onOpen(key) } }}
            >{content}</span>
            : <span className="pr-phase-text__part">{content}</span>}
      </React.Fragment>
    })}
  </p>
}
