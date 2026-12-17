import { Link, useLocation } from 'react-router-dom'
import { useQuery } from '../api/useQuery'
import { Details, PageTitle, Panel, QueryMessage, Status } from '../components/UI'

function DosePanel({ title, request, children }) {
  return (
    <Panel title={title}>
      {request ? (
        <Details rows={[
          ['Status', <Status key="dose-status" value={request.status} />],
          ['Spot', request.spot.name],
          ['Scheduled Date', request.date],
          ['Vaccinated On', request.vaccinated_on],
        ]} />
      ) : <p className="panel-body muted">No request yet.</p>}
      {children}
    </Panel>
  )
}

export default function SocietyDashboard() {
  const dashboard = useQuery('/society/dashboard', true)
  const { state } = useLocation()
  const data = dashboard.data
  const latest = data?.requests[0]
  const first = data?.requests.find(({ dose }) => dose === 1)
  const second = data?.requests.find(({ dose }) => dose === 2)
  const canRequestSecond = first?.status === 'vaccinated' && !second

  return (
    <>
      <PageTitle title="Dashboard" subtitle="Society Vaccination Status" />
      <div className="container page-content">
        {state?.requested && <p className="alert success" role="status">Your consultation and vaccination request was submitted.</p>}
        <QueryMessage query={dashboard} />
        {data && (
          <>
            <section aria-labelledby="consultation-title">
              <h2 id="consultation-title">Consultation &amp; Vaccination Request</h2>
              <div className="dashboard-grid">
                <Panel title="New Request">
                  <div className="panel-body">
                    {!first || canRequestSecond ? (
                      <Link to={canRequestSecond ? '/consultation/create?dose=2' : '/consultation/create'}>
                        + Request consultation &amp; vaccination
                      </Link>
                    ) : (
                      <p className="muted">{second ? 'Both dose requests have been submitted.' : 'Wait until your first dose is recorded.'}</p>
                    )}
                  </div>
                </Panel>
                <Panel title="Last Request Status">
                  {latest ? (
                    <Details rows={[
                      ['Status', <Status key="request-status" value={latest.status} />],
                      ['Consultation Status', <Status key="consultation-status" value={latest.consultation.status} />],
                      ['Disease History', latest.consultation.disease_history],
                      ['Current Symptoms', latest.consultation.current_symptoms],
                      ['Spot', latest.spot.name],
                      ['Date', latest.date],
                      ['Doctor Name', latest.consultation.doctor_name],
                      ['Officer Notes', latest.consultation.doctor_notes],
                    ]} />
                  ) : <p className="panel-body muted">You have not submitted a consultation yet.</p>}
                </Panel>
              </div>
            </section>

            <section className="content-section" aria-labelledby="vaccinations-title">
              <h2 id="vaccinations-title">My Vaccinations</h2>
              <div className="dose-grid">
                <DosePanel title="First Dose" request={first} />
                <DosePanel title="Second Dose" request={second}>
                  {canRequestSecond && (
                    <div className="panel-body">
                      <Link to="/consultation/create?dose=2">+ Request second dose</Link>
                      <p className="muted">Earliest date: {data.earliest_second_date}</p>
                    </div>
                  )}
                </DosePanel>
              </div>
            </section>
          </>
        )}
      </div>
    </>
  )
}
