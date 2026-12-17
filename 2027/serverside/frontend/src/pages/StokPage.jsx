import { useState } from 'react'
import Button from '../components/Button'
import Modal from '../components/Modal'
import QueryStatus from '../components/QueryStatus'
import { api, errorMessage } from '../services/api'
import { dateLabel, money, today } from '../services/format'
import useApiQuery from '../services/useApiQuery'

export default function StokPage() {
  const stock = useApiQuery('/stock')
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const products = stock.data?.data ?? []

  async function addStock(event) {
    event.preventDefault()
    if (pending) return
    const values = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    setSuccess('')
    try {
      const { data } = await api.post('/stock', {
        product_id: Number(values.get('product_id')),
        stock: Number(values.get('stock')),
        date: values.get('date'),
      })
      setSuccess(data.message)
      setOpen(false)
      stock.reload()
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Master Produk & Stok Kantin</h1>
          <p className="page-subtitle">Pantau stok terkini dan catat stok masuk.</p>
        </div>
        <Button disabled={products.length === 0} onClick={() => { setError(''); setOpen(true) }}>+ Tambah Stok Masuk</Button>
      </div>
      {success && <p className="status status-success" role="status">{success}</p>}
      <QueryStatus query={stock} loadingText="Memuat stok produk…" />
      {stock.data && (
        <section className="card table-card" aria-label="Daftar stok produk">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>{['ID', 'Nama Produk', 'Kategori', 'Harga Satuan', 'Stok', 'Tanggal Update', 'Status'].map((label) => <th key={label}>{label}</th>)}</tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>#{product.id}</td>
                    <td><strong>{product.title}</strong></td>
                    <td>{product.category_title}</td>
                    <td>{money(product.unit_price)}</td>
                    <td>{product.stock}</td>
                    <td>{dateLabel(product.stock_date)}</td>
                    <td>
                      <span className={`badge ${product.stock <= 5 ? 'badge-warning' : 'badge-success'}`}>
                        {product.stock <= 0 ? 'Habis' : product.stock <= 5 ? 'Menipis' : 'Tersedia'}
                      </span>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && <tr><td colSpan="7">Belum ada produk aktif.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {open && (
        <Modal title="Tambah Stok Masuk" busy={pending} onClose={() => setOpen(false)}>
          <form onSubmit={addStock}>
            <div className="form-group">
              <label htmlFor="stock-product" className="form-label">Produk</label>
              <select id="stock-product" name="product_id" className="form-control" defaultValue="" required disabled={pending}>
                <option value="" disabled>Pilih produk</option>
                {products.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="stock-qty" className="form-label">Jumlah Stok Masuk</label>
              <input id="stock-qty" name="stock" className="form-control" type="number" min="1" max="2147483647" step="1" required disabled={pending} />
            </div>
            <div className="form-group">
              <label htmlFor="stock-date" className="form-label">Tanggal</label>
              <input id="stock-date" name="date" className="form-control" type="date" defaultValue={today()} max={today()} required disabled={pending} />
            </div>
            {error && <p className="status status-error" role="alert">{error}</p>}
            <div className="modal-footer">
              <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>Batal</Button>
              <Button type="submit" disabled={pending}>{pending ? 'Menyimpan…' : 'Simpan Stok'}</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
