import { useEffect } from 'react'
import { X } from 'lucide-react'
import { rp } from '../lib/format.js'

export function Pill({ tone = 'gray', children }) {
  return <span className={`pill ${tone}`}>{children}</span>
}

export function statusPill(status) {
  switch (status) {
    case 'belum':
      return <Pill tone="amber">Belum divalidasi</Pill>
    case 'tervalidasi':
      return <Pill tone="green">Tervalidasi</Pill>
    case 'ditolak':
      return <Pill tone="red">Ditolak</Pill>
    case 'dibatalkan':
      return <Pill tone="gray">Dibatalkan</Pill>
    default:
      return <Pill>{status}</Pill>
  }
}

export function stockPill(p) {
  if (p.stok === 0) return <Pill tone="red">Habis</Pill>
  if (p.stok <= p.stokMin) return <Pill tone="amber">Menipis</Pill>
  return <Pill tone="green">Aman</Pill>
}

export function Modal({ title, sub, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h2>{title}</h2>
            {sub && <div className="sub">{sub}</div>}
          </div>
          <button className="link-btn" onClick={onClose} aria-label="Tutup" style={{ color: 'var(--muted)' }}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function MoneyInput({ value, onChange, placeholder }) {
  return (
    <input
      className="input"
      inputMode="numeric"
      placeholder={placeholder || 'Rp0'}
      value={value ? rp(value) : ''}
      onChange={(e) => onChange(parseInt(e.target.value.replace(/[^\d]/g, '') || '0', 10))}
    />
  )
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>
}
