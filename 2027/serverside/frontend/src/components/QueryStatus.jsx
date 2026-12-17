import Button from './Button'

export default function QueryStatus({ query, loadingText = 'Memuat data…' }) {
  if (query.loading) return <p className="status" role="status">{loadingText}</p>
  if (!query.error) return null
  return (
    <div className="status status-error">
      <span role="alert">{query.error}</span>
      <Button variant="outline" size="sm" onClick={query.reload}>Coba lagi</Button>
    </div>
  )
}
