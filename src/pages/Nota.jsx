import { useEffect } from 'react'
import { Printer, Plus, CheckCircle2 } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { rp, rpPlain, tglSingkat, jam } from '../lib/format.js'

export default function Nota({ trxId, autoPrint, setPage }) {
  const { db } = useStore()
  const trx = db.transactions.find((t) => t.id === trxId) || db.transactions.at(-1)

  useEffect(() => {
    if (autoPrint) {
      const timer = setTimeout(() => window.print(), 350)
      return () => clearTimeout(timer)
    }
  }, [autoPrint])

  if (!trx) return null
  const adaBarang = trx.items.some((x) => {
    const p = db.products.find((y) => y.id === x.produkId)
    return p && p.stok != null
  })

  return (
    <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start', justifyContent: 'center', paddingTop: 8 }}>
      <div className="nota-paper">
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>Rektor Fotocopy</div>
          <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>Nota internal</div>
        </div>
        <div className="dash" />
        <div className="nota-row">
          <span style={{ color: 'var(--muted)' }}>No.</span>
          <b>{trx.id}</b>
        </div>
        <div className="nota-row">
          <span style={{ color: 'var(--muted)' }}>Tanggal</span>
          <span>{tglSingkat(trx.waktu)} · {jam(trx.waktu)}</span>
        </div>
        <div className="nota-row">
          <span style={{ color: 'var(--muted)' }}>Kasir</span>
          <span>{trx.kasir}</span>
        </div>
        <div className="dash" />
        {trx.items.map((x, i) => (
          <div key={i} style={{ padding: '4px 0' }}>
            <div className="nota-row">
              <span style={{ fontWeight: 600 }}>{x.nama}</span>
              <span>{rpPlain(x.subtotal)}</span>
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>
              {x.jumlah} × {rp(x.harga)}
            </div>
          </div>
        ))}
        <div className="dash" />
        <div className="nota-row" style={{ fontWeight: 800, fontSize: 16 }}>
          <span>Total</span>
          <span>{rp(trx.total)}</span>
        </div>
        <div className="nota-row">
          <span style={{ color: 'var(--muted)' }}>{trx.metode}</span>
          <span>{rp(trx.uangDiterima)}</span>
        </div>
        {trx.metode === 'Tunai' && (
          <div className="nota-row">
            <span style={{ color: 'var(--muted)' }}>Kembalian</span>
            <span>{rp(trx.kembalian)}</span>
          </div>
        )}
        <div className="dash" />
        <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 12.5 }}>
          Terima kasih sudah mampir
          <br />
          Simpan nota ini sebagai bukti
        </div>
      </div>

      <div className="no-print" style={{ width: 300, paddingTop: 6 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 22 }}>
          <CheckCircle2 size={22} color="var(--green)" style={{ flex: '0 0 auto', marginTop: 1 }} />
          <div>
            <b style={{ fontSize: 15 }}>Transaksi tersimpan</b>
            <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>
              {adaBarang
                ? 'Stok barang sudah berkurang otomatis.'
                : 'Menunggu validasi Owner.'}
            </div>
          </div>
        </div>
        <div style={{ display: 'grid', gap: 10 }}>
          <button className="btn primary block" onClick={() => window.print()}>
            <Printer size={16} /> Cetak nota
          </button>
          <button className="btn ghost block" onClick={() => setPage('kasir')}>
            <Plus size={16} /> Transaksi baru
          </button>
        </div>
      </div>
    </div>
  )
}
