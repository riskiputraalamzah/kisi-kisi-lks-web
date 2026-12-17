import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { useQuery } from '../api/useQuery'
import { Field, FormError, PageTitle, QueryMessage } from '../components/UI'

function HealthField({ name, label, placeholder, errors }) {
  const [hasCondition, setHasCondition] = useState(false)

  return (
    <div className="health-field">
      <label htmlFor={`${name}_choice`}>{label}</label>
      <select id={`${name}_choice`} value={hasCondition ? 'yes' : 'no'}
        onChange={(event) => setHasCondition(event.target.value === 'yes')}>
        <option value="no">No, I do not</option>
        <option value="yes">Yes, I have</option>
      </select>
      {hasCondition && (
        <textarea name={name} aria-label={placeholder} placeholder={placeholder} rows={4} maxLength={2000} required />
      )}
      {errors?.[name] && <p className="field-error" role="alert">{errors[name][0]}</p>}
    </div>
  )
}

export default function RequestConsultation() {
  const [search] = useSearchParams()
  const [dose, setDose] = useState(search.get('dose') === '2' ? 2 : 1)
  const [spotId, setSpotId] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const dashboard = useQuery('/society/dashboard')
  const spots = useQuery('/society/spots')
  const navigate = useNavigate()
  const data = dashboard.data
  const first = data?.requests.find((request) => request.dose === 1)
  const second = data?.requests.find((request) => request.dose === 2)
  const allowed = { 1: !first, 2: first?.status === 'vaccinated' && !second }
  const activeDose = allowed[dose] ? dose : allowed[2] ? 2 : 1
  const canSubmit = data && allowed[activeDose] && spots.data?.some((spot) => [activeDose, 3].includes(spot.serve))
  const minDate = activeDose === 2 && data?.earliest_second_date > data?.today
    ? data.earliest_second_date : data?.today
  const selected = spots.data?.find((spot) => String(spot.id) === spotId)
  const errors = error?.response?.data?.errors

  async function submit(event) {
    event.preventDefault()
    const payload = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError(null)
    try {
      await api.post('/society/requests', payload)
      navigate('/dashboard', { replace: true, state: { requested: true } })
    } catch (problem) {
      setError(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageTitle title="Request Consultation" subtitle="Fill in your health data and choose a vaccination spot." />
      <div className="container page-content">
        <QueryMessage query={dashboard} />
        <QueryMessage query={spots} />
        {data && spots.data && (
          !canSubmit ? (
            <div>
              <p className="alert">
                {allowed[activeDose] ? 'No vaccination spots serve this dose.' : 'There is no dose available to request at this time.'}
              </p>
              <Link to="/dashboard">Back to Dashboard</Link>
            </div>
          ) : (
            <form className="consultation-form" onSubmit={submit}>
              <FormError error={error} />
              <HealthField name="disease_history" label="Do you have a disease history?" placeholder="Describe your disease history" errors={errors} />
              <HealthField name="current_symptoms" label="Do you have symptoms now?" placeholder="Describe your current symptoms" errors={errors} />
              <Field name="dose" label="Vaccination Request Dose" errors={errors}>
                <select id="dose" name="dose" value={activeDose} onChange={(event) => {
                  setDose(Number(event.target.value))
                  setSpotId('')
                  setDate('')
                }}>
                  <option value="1" disabled={!allowed[1]}>Dose 1</option>
                  <option value="2" disabled={!allowed[2]}>Dose 2</option>
                </select>
              </Field>
              <Field name="spot_id" label="Vaccination Spot" errors={errors}>
                <select id="spot_id" name="spot_id" value={spotId} onChange={(event) => setSpotId(event.target.value)} required>
                  <option value="" disabled>Choose a vaccination spot</option>
                  {spots.data.map((spot) => (
                    <option value={spot.id} key={spot.id} disabled={![activeDose, 3].includes(spot.serve)}>
                      {spot.name} · {spot.regional.district}
                    </option>
                  ))}
                </select>
                {selected && <small className="muted">{selected.address}</small>}
              </Field>
              <Field name="date" label="Vaccination Date" errors={errors}>
                <input id="date" name="date" type="date" min={minDate} value={date} onChange={(event) => setDate(event.target.value)} required />
                {activeDose === 2 && <small className="muted">Choose a date at least 30 days after your first dose.</small>}
              </Field>
              <div className="actions">
                <button disabled={busy}>{busy ? 'Sending…' : 'Request'}</button>
                <Link className="button button-secondary" to="/dashboard">Cancel</Link>
              </div>
            </form>
          )
        )}
      </div>
    </>
  )
}
