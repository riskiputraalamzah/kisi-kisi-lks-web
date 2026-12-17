import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import LoginPage from './pages/LoginPage'
import KasirPage from './pages/KasirPage'
import StokPage from './pages/StokPage'
import RiwayatPage from './pages/RiwayatPage'
import { api, clearToken, errorMessage, getToken, saveToken, sessionExpiredEvent } from './services/api'

export default function App() {
  const [token, setToken] = useState(getToken)
  const [user, setUser] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    function expireSession() {
      setToken(null)
      setUser(null)
      setNotice('Sesi berakhir. Silakan masuk kembali.')
    }
    window.addEventListener(sessionExpiredEvent, expireSession)
    return () => window.removeEventListener(sessionExpiredEvent, expireSession)
  }, [])

  useEffect(() => {
    if (!token || user) return
    const controller = new AbortController()
    api.get('/me', { signal: controller.signal })
      .then(({ data }) => setUser(data.user))
      .catch((error) => {
        if (!controller.signal.aborted && error.response?.status !== 401) {
          setProfileError(errorMessage(error))
        }
      })
    return () => controller.abort()
  }, [token, user, attempt])

  async function login(credentials) {
    const { data } = await api.post('/login', credentials, { skipAuth: true })
    saveToken(data.token)
    setNotice('')
    setProfileError('')
    setUser(data.user)
    setToken(data.token)
  }

  async function logout() {
    await api.post('/logout')
    clearToken()
    setUser(null)
    setToken(null)
    setNotice('Berhasil keluar.')
  }

  if (token && !user) {
    return (
      <main className="auth-wrapper">
        <section className="card">
          {profileError ? (
            <>
              <p role="alert">{profileError}</p>
              <button className="btn btn-primary" onClick={() => { setProfileError(''); setAttempt(attempt + 1) }}>
                Coba lagi
              </button>
            </>
          ) : <p role="status">Memeriksa sesi kasir…</p>}
        </section>
      </main>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/kasir" replace /> : <LoginPage onLogin={login} notice={notice} />} />
        <Route element={user ? (
          <div className="app-shell">
            <Navbar user={user} onLogout={logout} />
            <main className="container"><Outlet /></main>
          </div>
        ) : <Navigate to="/login" replace />}>
          <Route path="/kasir" element={<KasirPage />} />
          <Route path="/stok" element={<StokPage />} />
          <Route path="/riwayat" element={<RiwayatPage />} />
          <Route path="/products" element={<Navigate to="/stok" replace />} />
          <Route path="/history" element={<Navigate to="/riwayat" replace />} />
        </Route>
        <Route path="*" element={<Navigate to={user ? '/kasir' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  )
}
