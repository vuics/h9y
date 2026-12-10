import { useState } from 'react'

import { useIndexContext } from '../../../components/IndexContext'

/** The text size of the procurement section, chosen by the person and kept
 * for them on this device: «всё очень мелко» for an older scientist was the
 * pilot's second complaint, after the platform's tabs. */
export const FONT_SCALES = [
  ['normal', 'Обычный шрифт', 'А'],
  ['large', 'Крупный шрифт', 'А'],
  ['xlarge', 'Очень крупный шрифт', 'А'],
]

const keyOf = email => `procurement.fontScale:${email || 'anonymous'}`

const read = email => {
  try {
    const value = window.localStorage.getItem(keyOf(email))
    return FONT_SCALES.some(([id]) => id === value) ? value : 'normal'
  } catch { return 'normal' }
}

export function useFontScale() {
  const { user } = useIndexContext()
  const email = user?.email
  const [scale, setScale] = useState(() => read(email))
  const change = value => {
    setScale(value)
    try { window.localStorage.setItem(keyOf(email), value) } catch { /* lasts this visit */ }
  }
  return [scale, change]
}
