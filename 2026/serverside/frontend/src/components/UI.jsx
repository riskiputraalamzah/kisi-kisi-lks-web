import { errorMessage } from '../api/client'

export function PageTitle({ title, subtitle, center = false }) {
  return (
    <header className={center ? 'page-banner centered' : 'page-banner'}>
      <div className="container">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </header>
  )
}

export function Panel({ title, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      <h3 className="panel-title">{title}</h3>
      {children}
    </section>
  )
}

export function Field({ name, label, errors, children }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div>
        {children}
        {errors?.[name] && <p className="field-error" role="alert">{errors[name][0]}</p>}
      </div>
    </div>
  )
}

export function FormError({ error }) {
  if (!error || error.response?.data?.errors) return null
  return <p className="alert error" role="alert">{errorMessage(error)}</p>
}

export function QueryMessage({ query }) {
  if (query.loading) return <p className="muted" role="status">Loading…</p>
  if (!query.error) return null

  return (
    <div className="alert error" role="alert">
      {errorMessage(query.error)} <button className="text-button" onClick={query.reload}>Try again</button>
    </div>
  )
}

export function Status({ value }) {
  const label = value ? value[0].toUpperCase() + value.slice(1).replaceAll('_', ' ') : '—'
  return <span className={`status status-${value}`}>{label}</span>
}

export function Details({ rows }) {
  return (
    <dl className="details">
      {rows.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>
      ))}
    </dl>
  )
}
