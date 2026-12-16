import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import axios from 'axios'

import conf from '../../conf'
import { useIndexContext } from '../../components/IndexContext'
import { evaluateExtensionActivation } from './activation'
import { loadExtensionState } from './loadState'
import { organizationHeaders } from './organization'
import procurementManifest from './procurementManifest'

// The procurement workspace is its own app (conf.procurementApp, prc.h9y.ai);
// the platform only links to it, and knows the section only where that app is
// configured. Without it the platform has no procurement section at all.
const manifestLoaders = conf.procurementApp.url
  ? { procurement: async () => ({ default: procurementManifest }) }
  : {}

const ExtensionContext = createContext({
  loading: true,
  navigation: [],
  getExtension: () => null,
  refresh: () => {},
})

export const useExtensions = () => useContext(ExtensionContext)

export function ExtensionProvider({ children }) {
  const { user, authChecked } = useIndexContext()
  const [capabilities, setCapabilities] = useState(null)
  const [manifests, setManifests] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  // Bumped to ask again; `quiet` keeps the page as it is while asking, so a
  // retry every few seconds does not flash «Проверяем доступ…».
  const [attempt, setAttempt] = useState({ count: 0, quiet: false })
  const refresh = useCallback(({ quiet = true } = {}) => {
    setAttempt(current => ({ count: current.count + 1, quiet }))
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!authChecked || !user?.email) {
        setCapabilities(null)
        setManifests({})
        setLoading(!authChecked)
        return
      }
      if (!attempt.quiet) setLoading(true)
      try {
        const state = await loadExtensionState({
          manifestLoaders,
          fetchCapabilities: async () => (await axios.get(`${conf.api.url}/extensions`, {
              // The permissions reported depend on the organization a person
              // works in, so the capability check must ask about the same one
              // the procurement requests will use.
              headers: organizationHeaders(),
              withCredentials: true,
              // Past this the platform carries on without the section and asks
              // again later (refresh).
              timeout: 20000,
            })).data,
        })
        if (!cancelled) {
          setManifests(state.manifests)
          setCapabilities(state.capabilities)
          setError(state.error)
        }
      } catch (loadError) {
        // Only a manifest that failed to load lands here: a broken build.
        if (!cancelled) {
          setCapabilities(null)
          setError(loadError)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [authChecked, user?.email, attempt])

  const extensions = useMemo(() => {
    const capabilityMap = new Map(
      (capabilities?.extensions || []).map(item => [item.id, item]),
    )
    const ids = new Set([...Object.keys(manifests), ...capabilityMap.keys(), 'procurement'])
    return Object.fromEntries([...ids].map(id => {
      const manifest = manifests[id]
      const capability = capabilityMap.get(id)
      return [id, {
        id,
        manifest,
        capability,
        activation: evaluateExtensionActivation({
          buildAvailable: Boolean(manifest),
          capability,
          requiredPermissions: manifest?.requiredPermissions,
        }),
        capabilitiesError: error,
      }]
    }))
  }, [capabilities, manifests, error])

  const navigation = useMemo(() => Object.values(extensions)
    .filter(extension => extension.activation.active)
    .flatMap(extension => extension.manifest?.navigation || []), [extensions])
  const value = useMemo(() => ({
    loading,
    navigation,
    getExtension: id => extensions[id] || null,
    refresh,
  }), [extensions, loading, navigation, refresh])

  return <ExtensionContext.Provider value={value}>{children}</ExtensionContext.Provider>
}
