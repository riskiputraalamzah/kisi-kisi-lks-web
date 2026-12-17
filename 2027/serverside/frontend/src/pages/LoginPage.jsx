import { useState } from 'react'
import logo from '../assets/kantinku-logo.png'
import Button from '../components/Button'
import { errorMessage } from '../services/api'

export default function LoginPage({ onLogin, notice }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    setPending(true)
    try {
      await onLogin({ username: String(form.get('username')).trim(), password: form.get('password') })
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="auth-wrapper">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-banner">
          <img src={logo} alt="KANTINKU" />
          <p>Sistem Kasir Kantin Sekolah</p>
        </div>
        <div className="auth-body">
          <h1 id="login-title" className="page-title">Masuk Kasir</h1>
          <p className="page-subtitle auth-subtitle">Gunakan akun kasir yang terdaftar.</p>
          {notice && !error && <p className="status" role="status">{notice}</p>}
          {error && <p className="status status-error" role="alert">{error}</p>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="username" className="form-label">Username</label>
              <input id="username" name="username" className="form-control" autoComplete="username" required maxLength={100} />
            </div>
            <div className="form-group">
              <label htmlFor="password" className="form-label">Password</label>
              <input id="password" name="password" className="form-control" type="password" autoComplete="current-password" required maxLength={255} />
            </div>
            <Button type="submit" block disabled={pending}>{pending ? 'Memeriksa akun…' : 'Masuk ke Kasir'}</Button>
          </form>
        </div>
      </section>
    </main>
  )
}
