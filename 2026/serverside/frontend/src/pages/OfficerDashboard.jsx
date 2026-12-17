import { useState } from 'react'
import { api, errorMessage } from '../api/client'
import { useQuery } from '../api/useQuery'
import { Details, PageTitle, Panel, QueryMessage, Status } from '../components/UI'

export default function OfficerDashboard() {
  const [page, setPage] = useState(1)
  const [reviewId, setReviewId] = useState(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState(null)
  const requests = useQuery(`/officer/requests?page=${page}`, true)
  const review = requests.data?.data.find((item) => item.id === reviewId)

  function reviewRequest(request) {
    setReviewId(request.id === reviewId ? null : request.id)
    setNotes(request.consultation.doctor_notes || '')
  }

  async function update(request, status) {
    setSaving(request.id)
    setNotice('')
    setError(null)
    const payload = { status }
    if (request.id === reviewId) payload.notes = notes.trim()
    try {
      await api.patch(`/officer/requests/${request.id}`, payload)
      setNotice(status === 'approved' ? 'Request approved.' : 'Vaccination recorded.')
      requests.reload()
    } catch (problem) {
      setError(problem)
      if (problem.response?.status === 409) requests.reload()
    } finally {
      setSaving(null)
    }
  }

  return (
    <>
      <PageTitle title="Officer Dashboard" subtitle="Vaccination Registration Requests" />
      <div className="container page-content">
        {notice && <p className="alert success" role="status">{notice}</p>}
        {error && <p className="alert error" role="alert">{errorMessage(error)}</p>}
        <Panel title="List Request Vaccination">
          {(requests.loading || requests.error) && <div className="panel-body"><QueryMessage query={requests} /></div>}
          {requests.data && (
            <div className="table-scroll" role="region" aria-label="Vaccination requests" tabIndex={0}>
              <table>
                <thead>
                  <tr>{['#', 'ID Card', 'Name', 'Dose', 'Date', 'Spot', 'Status', 'Action'].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr>
                </thead>
                <tbody>
                  {requests.data.data.map((request, index) => (
                    <tr key={request.id}>
                      <td>{requests.data.meta.from + index}</td>
                      <td>{request.society.id_card_number}</td>
                      <td><button className="text-button" onClick={() => reviewRequest(request)} aria-expanded={request.id === reviewId}>
                        {request.society.name}
                      </button></td>
                      <td>Dose {request.dose}</td>
                      <td>{request.date}</td>
                      <td>{request.spot.name}</td>
                      <td><Status value={request.status} /></td>
                      <td>
                        <div className="table-actions">
                          <button className="button-success" disabled={saving !== null || request.status !== 'pending'} onClick={() => update(request, 'approved')}>Approve</button>
                          <button disabled={saving !== null || request.status !== 'approved' || request.date > requests.data.today}
                            title={request.date > requests.data.today ? 'Available on the scheduled date' : undefined}
                            onClick={() => update(request, 'vaccinated')}>Vaccinated</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!requests.data.data.length && <tr><td colSpan={8} className="muted">No vaccination requests yet.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        {requests.data?.meta.last_page > 1 && (
          <div className="pagination" aria-label="Request pages">
            <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {requests.data.meta.last_page}</span>
            <button type="button" disabled={page >= requests.data.meta.last_page} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}

        {review && (
          <Panel title={`Consultation · ${review.society.name}`} className="content-section">
            <Details rows={[
              ['Status', <Status key="consultation-status" value={review.consultation.status} />],
              ['Disease History', review.consultation.disease_history],
              ['Current Symptoms', review.consultation.current_symptoms],
            ]} />
            {review.status === 'vaccinated' ? (
              <Details rows={[['Officer Notes', review.consultation.doctor_notes]]} />
            ) : (
              <div className="panel-body field">
                <label htmlFor="officer-notes">Officer Notes</label>
                <textarea id="officer-notes" value={notes} maxLength={2000} rows={3} onChange={(event) => setNotes(event.target.value)} />
                <small className="muted">Notes are saved when you update the request’s status.</small>
              </div>
            )}
          </Panel>
        )}
        <footer>Officer Panel — Vaccination Platform</footer>
      </div>
    </>
  )
}
