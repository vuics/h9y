import React from 'react'

import { FONT_SCALES } from '../hooks/useFontScale'

/** Three «А» of growing size: обычный, крупный, очень крупный. */
export function FontScaleSwitch({ value, onChange }) {
  return <div className="pr-font-switch" role="group" aria-label="Размер шрифта">
    <span className="pr-font-switch__label">Шрифт</span>
    {FONT_SCALES.map(([id, label, letter]) => <button
      key={id}
      type="button"
      className={`pr-font-switch__${id}${value === id ? ' is-on' : ''}`}
      aria-pressed={value === id}
      title={label}
      aria-label={label}
      onClick={() => onChange(id)}
    >{letter}</button>)}
  </div>
}
