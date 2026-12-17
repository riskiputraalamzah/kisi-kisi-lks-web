import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api, prepareSession } from '../api/client'
import { useQuery } from '../api/useQuery'
import { Field, FormError, PageTitle, Panel, QueryMessage } from '../components/UI'

export function Login({ onLogin }) {
  const { state } = useLocation()
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const errors = error?.response?.data?.errors

  async function submit(event) {
    event.preventDefault()
    const credentials = Object.fromEntries(new FormData(event.currentTarget))
    setError(null)
    setBusy(true)
    try {
      await prepareSession()
      const { data } = await api.post('/login', credentials)
      onLogin(data.user)
    } catch (problem) {
      setError(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageTitle title="Vaccination Platform" center />
      <div className="container page-content">
        <Panel title="Login" className="auth-panel login-panel">
          <form className="panel-body" onSubmit={submit}>
            {state?.registered && <p className="alert success" role="status">Registration complete. You can now log in.</p>}
            <FormError error={error} />
            <Field name="login_id" label="ID Card Number / Username" errors={errors}>
              <input id="login_id" name="login_id" autoComplete="username" maxLength={64} required />
            </Field>
            <Field name="password" label="Password" errors={errors}>
              <input id="password" name="password" type="password" autoComplete="current-password" maxLength={72} required />
            </Field>
            <div className="actions"><button disabled={busy}>{busy ? 'Logging in…' : 'Login'}</button></div>
          </form>
        </Panel>
      </div>
    </>
  )
}

export function Register() {
  const regions = useQuery('/regionals')
  const navigate = useNavigate()
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const errors = error?.response?.data?.errors

  async function submit(event) {
    event.preventDefault()
    const registration = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError(null)
    try {
      await prepareSession()
      await api.post('/register', registration)
      navigate('/login', { replace: true, state: { registered: true } })
    } catch (problem) {
      setError(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageTitle title="Society Registration" center />
      <div className="container page-content">
        <Panel title="Register Form" className="auth-panel">
          <form className="panel-body" onSubmit={submit}>
            <FormError error={error} />
            <Field name="id_card_number" label="ID Card Number" errors={errors}>
              <input id="id_card_number" name="id_card_number" autoComplete="username" inputMode="numeric" pattern="[0-9]{8}" title="Enter 8 digits" maxLength={8} required />
            </Field>
            <Field name="name" label="Name" errors={errors}>
              <input id="name" name="name" autoComplete="name" maxLength={120} required />
            </Field>
            <Field name="password" label="Password" errors={errors}>
              <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
              <small className="muted">At least 8 characters</small>
            </Field>
            <Field name="born_date" label="Born Date" errors={errors}>
              <input id="born_date" name="born_date" type="date" required />
            </Field>
            <Field name="gender" label="Gender" errors={errors}>
              <select id="gender" name="gender" defaultValue="" required>
                <option value="" disabled>Choose gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </Field>
            <Field name="address" label="Address" errors={errors}>
              <textarea id="address" name="address" autoComplete="street-address" rows={2} maxLength={500} required />
            </Field>
            <Field name="regional_id" label="Regional" errors={errors}>
              <select id="regional_id" name="regional_id" defaultValue="" disabled={!regions.data?.length} required>
                <option value="" disabled>Choose regional</option>
                {regions.data?.map((region) => (
                  <option value={region.id} key={region.id}>{region.district}, {region.province}</option>
                ))}
              </select>
            </Field>
            <QueryMessage query={regions} />
            {regions.data?.length === 0 && <p className="muted">No regions are available.</p>}
            <div className="actions">
              <button className="button-success" disabled={busy || !regions.data?.length}>{busy ? 'Registering…' : 'Register'}</button>
              <Link className="button button-secondary" to="/login">Back</Link>
            </div>
          </form>
        </Panel>
      </div>
    </>
  )
}
