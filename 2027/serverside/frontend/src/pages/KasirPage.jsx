import { useRef, useState } from 'react'
import Button from '../components/Button'
import Invoice, { PaymentSummary } from '../components/Invoice'
import Modal from '../components/Modal'
import QueryStatus from '../components/QueryStatus'
import { api, errorMessage } from '../services/api'
import { money } from '../services/format'
import useApiQuery from '../services/useApiQuery'

export default function KasirPage() {
  const categories = useApiQuery('/categories')
  const catalog = useApiQuery('/products')
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState({})
  const [discountInput, setDiscount] = useState('')
  const [cashInput, setCash] = useState('')
  const [method, setMethod] = useState('TUNAI')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [invoice, setInvoice] = useState(null)
  const [success, setSuccess] = useState(null)
  const lastRequest = useRef(null)

  const products = catalog.data?.data ?? []
  const byId = new Map(products.map((product) => [product.id, product]))
  const visible = products.filter((product) =>
    (!category || product.category_id === category) && product.title.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const lines = Object.values(cart).map(({ product, qty }) => ({
    product: byId.get(product.id) ?? product,
    qty,
  }))
  const subtotal = lines.reduce((sum, { product, qty }) => sum + product.unit_price * qty, 0)
  const itemCount = lines.reduce((sum, { qty }) => sum + qty, 0)
  const discount = Number(discountInput)
  const total = Math.max(0, subtotal - discount)
  const paid = method === 'QRIS' ? total : Number(cashInput)
  const change = Math.max(0, paid - total)
  const invalidStock = lines.some(({ product, qty }) => !byId.has(product.id) || qty > product.stock)
  const ready = lines.length > 0 && !catalog.loading && !catalog.error && !invalidStock
    && Number.isSafeInteger(discount) && discount >= 0 && discount <= subtotal
    && Number.isSafeInteger(paid) && paid >= total

  function changeQuantity(product, delta) {
    setCart((current) => {
      const qty = (current[product.id]?.qty ?? 0) + delta
      const next = { ...current }
      if (qty <= 0) delete next[product.id]
      else if (delta < 0 || qty <= Math.min(product.stock, 10000)) next[product.id] = { product, qty }
      return next
    })
  }

  function removeProduct(id) {
    setCart((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  async function checkout(event) {
    event.preventDefault()
    if (!ready || pending) return

    setError('')
    setSuccess(null)
    setPending(true)
    const payload = {
      items: lines.map(({ product, qty }) => ({ product_id: product.id, qty })),
      subtotal,
      discount,
      paid_amount: paid,
      payment_method: method,
    }
    const fingerprint = JSON.stringify(payload)

    try {
      if (lastRequest.current?.fingerprint !== fingerprint) {
        lastRequest.current = { fingerprint, id: window.crypto.randomUUID() }
      }
      const { data } = await api.post('/transactions', { ...payload, request_id: lastRequest.current.id })
      setCart({})
      setDiscount('')
      setCash('')
      setSuccess(data.data)
      setInvoice(data.data)
      lastRequest.current = null
      catalog.reload()
    } catch (failure) {
      setError(errorMessage(failure))
      if (failure.response?.status === 422) catalog.reload()
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transaksi Kasir Kantin</h1>
          <p className="page-subtitle">Pilih produk, atur diskon, lalu catat pembayaran.</p>
        </div>
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input type="search" placeholder="Cari nama produk…" aria-label="Cari produk" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
      </div>
      {success && (
        <div className="status status-success">
          <span role="status">Transaksi {success.invoice_code} berhasil disimpan.</span>
          <Button variant="outline" size="sm" onClick={() => setInvoice(success)}>Lihat Struk</Button>
        </div>
      )}
      <div className="pos-layout">
        <section aria-label="Daftar produk">
          <QueryStatus query={categories} loadingText="Memuat kategori…" />
          <div className="category-tabs" aria-label="Filter kategori">
            {[{ id: '', title: 'Semua' }, ...(categories.data?.data ?? [])].map(({ id, title }) => (
              <button key={id} type="button" className={`tab-btn ${id === category ? 'active' : ''}`} aria-pressed={id === category} onClick={() => setCategory(id)}>
                {title}
              </button>
            ))}
          </div>
          <QueryStatus query={catalog} loadingText="Memuat produk…" />
          {catalog.data && visible.length === 0 && <p className="empty-state">Tidak ada produk yang cocok.</p>}
          <div className="product-grid">
            {visible.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-card-heading">
                  <span className="product-icon" aria-hidden="true">{product.category_title === 'Minuman' ? '◉' : '◇'}</span>
                  <span className="product-category">{product.category_title}</span>
                </div>
                <div>
                  <h2 className="product-title">{product.title}</h2>
                  <div className="product-meta">
                    <span className="product-price">{money(product.unit_price)}</span>
                    <span className={`badge ${product.stock <= 5 ? 'badge-warning' : 'badge-success'}`}>Stok: {product.stock}</span>
                  </div>
                </div>
                <Button size="sm" block disabled={pending || catalog.loading || (cart[product.id]?.qty ?? 0) >= Math.min(product.stock, 10000)} onClick={() => changeQuantity(product, 1)}>
                  {product.stock <= 0 ? 'Stok habis' : '+ Tambah'}
                </Button>
              </article>
            ))}
          </div>
        </section>
        <form className="card checkout-card" aria-label="Keranjang pembayaran" onSubmit={checkout}>
          <div className="section-heading">
            <h2 className="section-title">Keranjang Belanja</h2>
            <span className="cart-count">{itemCount} item</span>
          </div>
          {lines.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">▱</span>
              <strong>Keranjang masih kosong</strong>
              <span>Klik + Tambah pada produk pilihan.</span>
            </div>
          ) : (
            <ul className="cart-list">
              {lines.map(({ product, qty }) => (
                <li key={product.id} className="cart-item">
                  <div><strong>{product.title}</strong><small>{money(product.unit_price)} per item</small></div>
                  <strong>{money(product.unit_price * qty)}</strong>
                  <div className="cart-controls">
                    <Button variant="outline" size="sm" aria-label={`Kurangi ${product.title}`} disabled={pending} onClick={() => changeQuantity(product, -1)}>−</Button>
                    <span>{qty}</span>
                    <Button variant="outline" size="sm" aria-label={`Tambah ${product.title}`} disabled={pending || !byId.has(product.id) || qty >= Math.min(product.stock, 10000)} onClick={() => changeQuantity(product, 1)}>+</Button>
                    <button type="button" className="text-button" disabled={pending} onClick={() => removeProduct(product.id)}>Hapus</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="form-group">
            <label htmlFor="discount" className="form-label">Diskon transaksi (Rp)</label>
            <input id="discount" type="number" className="form-control" min="0" max={subtotal} step="1" placeholder="0" disabled={pending} value={discountInput} onChange={(event) => setDiscount(event.target.value)} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="method" className="form-label">Metode</label>
              <select id="method" className="form-control" disabled={pending} value={method} onChange={(event) => setMethod(event.target.value)}>
                <option>TUNAI</option><option>QRIS</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="paid" className="form-label">Jumlah bayar</label>
              <input id="paid" type="number" min="0" step="1" className="form-control" placeholder="0" disabled={pending} readOnly={method === 'QRIS'} value={method === 'QRIS' ? total : cashInput} onChange={(event) => setCash(event.target.value)} />
            </div>
          </div>
          {method === 'QRIS' && <p className="field-note">Pastikan pembayaran QRIS sudah diterima sebelum menyimpan.</p>}
          {!catalog.loading && catalog.data && invalidStock && <p className="status status-error" role="alert">Sesuaikan jumlah keranjang dengan stok terbaru.</p>}
          {discount > subtotal && <p className="field-note">Diskon melebihi subtotal.</p>}
          {cashInput && paid < total && <p className="field-note">Jumlah pembayaran masih kurang.</p>}
          <PaymentSummary subtotal={subtotal} discount={discount} total={total} paid={paid} change={change} />
          {error && <p className="status status-error" role="alert">{error}</p>}
          <Button type="submit" variant="accent" block disabled={pending || !ready}>
            {pending ? 'Menyimpan transaksi…' : 'Simpan Transaksi'}
          </Button>
        </form>
      </div>
      {invoice && (
        <Modal title="Struk Pembayaran" receipt onClose={() => setInvoice(null)}>
          <Invoice invoice={invoice} onClose={() => setInvoice(null)} />
        </Modal>
      )}
    </>
  )
}
