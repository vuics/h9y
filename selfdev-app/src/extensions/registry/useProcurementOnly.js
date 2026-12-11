import { useIndexContext } from '../../components/IndexContext'
import { useExtensions } from './ExtensionContext'
import { procurementOnly } from './buyerMode'

/** `{ procurementOnly, loading }` for the person signed in; see buyerMode.js. */
export function useProcurementOnly() {
  const { user } = useIndexContext()
  const { getExtension, loading } = useExtensions()
  const procurement = getExtension('procurement')
  return {
    procurementOnly: procurementOnly({ user, activation: procurement?.activation, capability: procurement?.capability }),
    loading,
  }
}
