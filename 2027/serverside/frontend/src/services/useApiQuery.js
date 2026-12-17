import { useEffect, useState } from 'react'
import { api, errorMessage } from './api'

export default function useApiQuery(url) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    api.get(url, { signal: controller.signal }).then(
      ({ data }) => {
        if (!controller.signal.aborted) setResult({ url, revision, data })
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ url, revision, error: errorMessage(error) })
      },
    )
    return () => controller.abort()
  }, [url, revision])

  const current = result?.url === url && result?.revision === revision ? result : null
  return {
    data: current?.data,
    error: current?.error,
    loading: Boolean(url && !current),
    reload: () => setRevision((value) => value + 1),
  }
}
