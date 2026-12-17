import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import Button from './Button'

export default function Modal({ title, onClose, busy = false, children, receipt = false }) {
  const dialog = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return createPortal(
    <dialog
      ref={dialog}
      className={`modal-dialog ${receipt ? 'receipt-dialog' : ''}`}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}
      onClick={(event) => { if (!busy && event.target === event.currentTarget) onClose() }}
    >
      <div className="modal-content">
        <div className="modal-header">
          <h2 id={titleId} className="modal-title">{title}</h2>
          <Button variant="outline" size="sm" aria-label="Tutup" onClick={onClose} disabled={busy}>×</Button>
        </div>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}
