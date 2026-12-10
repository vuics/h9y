import { useQuery } from '@tanstack/react-query'

import { useDevFixtures } from '../api/devMode'
import { setRubRates } from '../lib/offers'

// The Bank of Russia's official daily rates, as JSON with CORS: cbr.ru's own
// XML cannot be read from a browser. Nothing about the user is sent.
const RATES_URL = 'https://www.cbr-xml-daily.ru/daily_json.js'

// Demonstration mode never leaves the machine: fixed, round rates.
const FIXTURE_RATES = { CNY: 11, USD: 80, EUR: 93, INR: 0.95, GBP: 105, JPY: 0.55 }

async function fetchRates(signal) {
  const response = await fetch(RATES_URL, { signal })
  if (!response.ok) throw new Error(`rates ${response.status}`)
  const data = await response.json()
  return Object.fromEntries(Object.entries(data?.Valute || {})
    .filter(([, item]) => Number(item?.Value) > 0 && Number(item?.Nominal) > 0)
    .map(([code, item]) => [code, Number(item.Value) / Number(item.Nominal)]))
}

/** Loads the rates the prices are approximated in rubles with. Without them a
 * price is shown in its own currency only: «≈» from a guess would mislead. */
export function useRubRates() {
  const query = useQuery({
    queryKey: ['procurement', 'rub-rates'],
    queryFn: ({ signal }) => (useDevFixtures ? FIXTURE_RATES : fetchRates(signal)),
    staleTime: 6 * 60 * 60 * 1000,
    retry: 1,
  })
  // Set before the page reads it, on the render the rates arrive in.
  setRubRates(query.data || null)
  return query.data || null
}
