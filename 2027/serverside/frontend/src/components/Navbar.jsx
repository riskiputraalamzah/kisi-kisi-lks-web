import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import logo from '../assets/kantinku-logo.png'
import { errorMessage } from '../services/api'
import Button from './Button'

const links = [
  ['/kasir', 'Kasir POS'],
  ['/stok', 'Produk & Stok'],
  ['/riwayat', 'Riwayat Pembayaran'],
]

export default function Navbar({ user, onLogout }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleLogout() {
    setError('')
    setPending(true)
    try {
      await onLogout()
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-brand"><img src={logo} alt="KANTINKU" className="topbar-logo" /></div>
        <nav className="topbar-nav" aria-label="Navigasi utama">
          {links.map(([path, label]) => (
            <NavLink key={path} to={path} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="topbar-user">
          <span>Kasir <strong>{user.username}</strong></span>
          <Button variant="outline" size="sm" disabled={pending} onClick={handleLogout}>
            {pending ? 'Keluar…' : 'Keluar'}
          </Button>
        </div>
      </header>
      {error && <p className="status status-error global-status" role="alert">{error}</p>}
    </>
  )
}
