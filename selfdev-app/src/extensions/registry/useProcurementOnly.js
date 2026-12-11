import { useEffect } from 'react'

import { useIndexContext } from '../../components/IndexContext'
import { useExtensions } from './ExtensionContext'
import { isPlatformAdmin, procurementOnly, readRememberedPlatformAccess, rememberPlatformAccess } from './buyerMode'

/** `{ procurementOnly, loading, knownBuyer }` for the person signed in; see buyerMode.js. */
export function useProcurementOnly() {
  const { user } = useIndexContext()
  const { getExtension, loading } = useExtensions()
  const procurement = getExtension('procurement')
  const capability = procurement?.capability

  useEffect(() => {
    rememberPlatformAccess(user, capability)
  }, [user, capability])

  const remembered = readRememberedPlatformAccess(user)
  return {
    procurementOnly: procurementOnly({
      user,
      activation: procurement?.activation,
      capability,
      remembered,
    }),
    loading,
    // Someone this browser has seen held to purchases: worth a moment's wait
    // before showing a platform page; nobody else waits for the extension.
    knownBuyer: remembered === false && !isPlatformAdmin(user),
  }
}
