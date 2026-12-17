import { useState } from 'react'
import Button from '../components/Button'
import Invoice from '../components/Invoice'
import Modal from '../components/Modal'
import QueryStatus from '../components/QueryStatus'
import { money, timeLabel } from '../services/format'
import useApiQuery from '../services/useApiQuery'

export default function RiwayatPage() {
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const invalidRange = start && end && end < start
  const params = new URLSearchParams({ page })
  if (start) params.set('start_date', start)
  if (end) params.set('end_date', end)

  const history = useApiQuery(invalidRange ? null : `/transactions?${params}`)
  const detail = useApiQuery(selected ? `/transactions/${selected.id}` : null)
  const rows = history.data?.data ?? []

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Riwayat Pembayaran Kasir</h1>
          <p className="page-subtitle">Lihat transaksi yang tercatat dan buka detail invoice.</p>
        </div>
        <div className="date-range">
          <label className="form-label">
            Dari tanggal
            <input type="date" className="form-control" value={start} max={end || undefined} onChange={(event) => { setStart(event.target.value); setPage(1) }} />
          </label>
          <label className="form-label">
            Sampai tanggal
            <input type="date" className="form-control" value={end} min={start || undefined} onChange={(event) => { setEnd(event.target.value); setPage(1) }} />
          </label>
          <Button size="sm" variant="outline" disabled={!start && !end} onClick={() => { setStart(''); setEnd(''); setPage(1) }}>
            Reset
          </Button>
        </div>
      </div>
      {invalidRange && <p className="status status-error" role="alert">Tanggal akhir harus sama atau setelah tanggal awal.</p>}
      <QueryStatus query={history} loadingText="Memuat riwayat pembayaran…" />
      {history.data && (
        <section className="card table-card" aria-label="Daftar invoice">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>{['Kode Invoice', 'Tanggal', 'Kasir', 'Subtotal', 'Diskon', 'Total', 'Bayar', 'Metode', 'Aksi'].map((label) => <th key={label}>{label}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.invoice_code}</strong></td>
                    <td>{timeLabel(row.transaction_date)}</td>
                    <td>{row.cashier.username}</td>
                    <td>{money(row.subtotal)}</td>
                    <td>{money(row.discount)}</td>
                    <td><strong>{money(row.total_amount)}</strong></td>
                    <td>{money(row.paid_amount)}</td>
                    <td><span className={`badge ${row.payment_method === 'QRIS' ? 'badge-warning' : 'badge-success'}`}>{row.payment_method}</span></td>
                    <td><Button variant="outline" size="sm" aria-label={`Detail ${row.invoice_code}`} onClick={() => setSelected(row)}>Detail</Button></td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan="9">{start || end ? 'Tidak ada transaksi pada rentang tanggal ini.' : 'Belum ada transaksi.'}</td></tr>}
              </tbody>
            </table>
          </div>
          {history.data.last_page > 1 && (
            <nav className="pagination" aria-label="Halaman riwayat">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</Button>
              <span>Halaman {page} dari {history.data.last_page}</span>
              <Button size="sm" variant="outline" disabled={page >= history.data.last_page} onClick={() => setPage(page + 1)}>Berikutnya</Button>
            </nav>
          )}
        </section>
      )}
      {selected && (
        <Modal title="Detail Invoice" receipt onClose={() => setSelected(null)}>
          <QueryStatus query={detail} loadingText="Memuat detail invoice…" />
          {detail.data && <Invoice invoice={detail.data.data} onClose={() => setSelected(null)} />}
        </Modal>
      )}
    </>
  )
}
