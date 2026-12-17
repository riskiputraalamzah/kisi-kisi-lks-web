import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { api, errorMessage, prepareSession } from './api/client'
import { Login, Register } from './pages/AuthPages'
import SocietyDashboard from './pages/SocietyDashboard'
import RequestConsultation from './pages/RequestConsultation'
import OfficerDashboard from './pages/OfficerDashboard'

function dashboardFor(user) {
  return user?.role === 'officer' ? '/officer/dashboard' : '/dashboard'
}

export default function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [sessionError, setSessionError] = useState(null)
  const [sessionAttempt, setSessionAttempt] = useState(0)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/me', { signal: controller.signal })
      .then(({ data }) => {
        setUser(data.user)
        setSessionError(null)
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.response?.status === 401) {
          setUser(null)
          setSessionError(null)
        } else {
          setSessionError(error)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false)
      })
    return () => controller.abort()
  }, [sessionAttempt])

  async function logout() {
    setLoggingOut(true)
    setSessionError(null)
    try {
      await prepareSession()
      await api.post('/logout')
      setUser(null)
    } catch (error) {
      if (error.response?.status === 401) setUser(null)
      else setSessionError(error)
    } finally {
      setLoggingOut(false)
    }
  }

  function protect(role, page) {
    if (!user) return <Navigate to="/login" replace />
    return user.role === role ? page : <Navigate to={dashboardFor(user)} replace />
  }

  return (
    <>
      <nav className="topbar" aria-label="Main navigation">
        <div className="container nav-content">
          <Link to={user ? dashboardFor(user) : '/login'} className="brand">
            {user?.role === 'officer' ? 'Vaccination Platform — Officer' : 'Vaccination Platform'}
          </Link>
          <div className="nav-links">
            {user ? (
              <>
                <Link to={dashboardFor(user)}>Dashboard</Link>
                <span className="nav-name">{user.name}</span>
                <button className="nav-button" disabled={loggingOut} onClick={logout}>
                  {loggingOut ? 'Logging out…' : 'Logout'}
                </button>
              </>
            ) : (
              <><Link to="/login">Login</Link><Link to="/register">Register</Link></>
            )}
          </div>
        </div>
      </nav>

      <main>
        {sessionError && (
          <div className="container">
            <p className="alert error" role="alert">
              {errorMessage(sessionError)}{' '}
              <button className="text-button" onClick={() => {
                setChecking(true)
                setSessionAttempt((value) => value + 1)
              }}>Try again</button>
            </p>
          </div>
        )}
        {checking ? <p className="container page-content muted" role="status">Checking session…</p> : (
          <Routes>
            <Route path="/login" element={user ? <Navigate to={dashboardFor(user)} replace /> : <Login onLogin={setUser} />} />
            <Route path="/register" element={user ? <Navigate to={dashboardFor(user)} replace /> : <Register />} />
            <Route path="/dashboard" element={protect('society', <SocietyDashboard />)} />
            <Route path="/consultation/create" element={protect('society', <RequestConsultation />)} />
            <Route path="/officer/dashboard" element={protect('officer', <OfficerDashboard />)} />
            <Route path="*" element={<Navigate to={user ? dashboardFor(user) : '/login'} replace />} />
          </Routes>
        )}
      </main>
    </>
  )
}
