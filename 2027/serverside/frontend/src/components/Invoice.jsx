import Button from './Button'
import { money, timeLabel } from '../services/format'

export function PaymentSummary({ subtotal, discount, total, paid, change }) {
  return (
    <div className="summary-box">
      <div className="summary-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
      <div className="summary-row"><span>Diskon</span><strong>{discount ? '− ' : ''}{money(discount)}</strong></div>
      <div className="summary-row summary-total"><span>Total bayar</span><span>{money(total)}</span></div>
      <div className="summary-row"><span>Dibayar</span><strong>{money(paid)}</strong></div>
      <div className="summary-row"><span>Kembalian</span><strong>{money(change)}</strong></div>
    </div>
  )
}

export default function Invoice({ invoice, onClose }) {
  return (
    <>
      <div className="receipt">
        <div className="receipt-brand">
          <strong>KANTINKU</strong>
          <span>{invoice.invoice_code}</span>
          <span>{timeLabel(invoice.transaction_date)} · {invoice.cashier.username} · {invoice.payment_method}</span>
        </div>
        <div className="table-responsive">
          <table className="data-table receipt-table">
            <thead><tr><th>Produk</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr></thead>
            <tbody>
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.product.title}</td><td>{item.qty}</td>
                  <td>{money(item.unit_price)}</td><td>{money(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaymentSummary
          subtotal={invoice.subtotal}
          discount={invoice.discount}
          total={invoice.total_amount}
          paid={invoice.paid_amount}
          change={invoice.change_amount}
        />
      </div>
      <div className="modal-footer">
        <Button variant="outline" onClick={onClose}>Tutup</Button>
        <Button onClick={() => window.print()}>Cetak Struk</Button>
      </div>
    </>
  )
}
