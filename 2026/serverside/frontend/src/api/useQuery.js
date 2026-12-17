import { useEffect, useState } from 'react'
import { api } from './client'

export function useQuery(path, refreshOnFocus = false) {
  const [result, setResult] = useState({})
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    api.get(path, { signal: controller.signal })
      .then(({ data }) => setResult({ path, revision, data }))
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ path, revision, error })
      })

    return () => controller.abort()
  }, [path, revision])

  useEffect(() => {
    if (!refreshOnFocus) return
    const refresh = () => setRevision((value) => value + 1)
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [refreshOnFocus])

  const current = result.path === path && result.revision === revision ? result : {}
  return {
    ...current,
    loading: !current.data && !current.error,
    reload: () => setRevision((value) => value + 1),
  }
}
