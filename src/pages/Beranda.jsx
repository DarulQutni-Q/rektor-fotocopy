import { useState } from 'react'
import { AlertTriangle, ArrowUpRight } from 'lucide-react'
import { useStore, omzetOn, monthStats, stockWarnings } from '../lib/store.jsx'
import { rp, jam, dateKey } from '../lib/format.js'
import { Pill, Modal, Empty } from '../components/ui.jsx'

const TARGET_BULAN = 83300000

export default function Beranda({ setPage }) {
  const { db, mutate, user, showToast } = useStore()
  const [rejecting, setRejecting] = useState(null)
  const [note, setNote] = useState('')

  const today = omzetOn(db, 0)
  const yesterday = omzetOn(db, 1)
  const month = monthStats(db)
  const delta = yesterday.total
    ? ((today.total - yesterday.total) / yesterday.total) * 100
    : 0
  const targetPct = Math.floor((month.omzet / TARGET_BULAN) * 100)

  const waiting = db.transactions
    .filter((t) => t.statusValidasi === 'belum' && !t.dibatalkan)
    .sort((a, b) => new Date(b.waktu) - new Date(a.waktu))
  const warnings = stockWarnings(db)
  const cashToday = db.cashCounts.find((c) => dateKey(c.tanggal) === dateKey(new Date()))

  const validate = (t) => {
    mutate((d) => {
      const trx = d.transactions.find((x) => x.id === t.id)
      trx.statusValidasi = 'tervalidasi'
      trx.riwayat.push({
        waktu: new Date().toISOString(),
        oleh: user.nama,
        teks: `Divalidasi ${user.nama} ${jam(new Date())}.`,
      })
    })
    showToast(`${t.id} tervalidasi.`)
  }

  const reject = () => {
    if (!note.trim()) return
    mutate((d) => {
      const trx = d.transactions.find((x) => x.id === rejecting.id)
      trx.statusValidasi = 'ditolak'
      trx.catatanValidasi = note.trim()
      trx.riwayat.push({
        waktu: new Date().toISOString(),
        oleh: user.nama,
        teks: `Ditolak ${user.nama} ${jam(new Date())}. Catatan: ${note.trim()}`,
      })
    })
    showToast(`${rejecting.id} ditolak.`)
    setRejecting(null)
    setNote('')
  }

  const itemSummary = (t) =>
    t.items.map((x) => `${x.nama} × ${x.jumlah}`).join(', ')

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-label">Omzet hari ini</span>
            <Pill tone={delta >= 0 ? 'green' : 'red'}>
              <ArrowUpRight size={12} style={delta < 0 ? { transform: 'rotate(90deg)' } : undefined} />
              {delta >= 0 ? '+' : ''}
              {delta.toFixed(1).replace('.', ',')}%
            </Pill>
          </div>
          <div className="stat-value">{rp(today.total)}</div>
          <div className="stat-note">
            {today.count} transaksi · kemarin {rp(yesterday.total)}
          </div>
        </div>

        <div className="card card-pad">
          <span className="stat-label">Omzet bulan ini</span>
          <div className="stat-value">{rp(month.omzet)}</div>
          <div className="progress" style={{ margin: '8px 0 7px' }}>
            <div style={{ width: `${Math.min(100, targetPct)}%` }} />
          </div>
          <div className="stat-note">{targetPct}% dari target Rp83,3 jt</div>
        </div>

        <div className="card card-pad">
          <span className="stat-label">Pengeluaran bulan ini</span>
          <div className="stat-value">{rp(month.pengeluaran)}</div>
          <div className="stat-note">
            Pembelian stok {rp(month.pembelianStok)}
            <br />
            Operasional {rp(month.operasional)}
          </div>
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-label">Kas fisik hari ini</span>
            {cashToday ? (
              <Pill tone={cashToday.selisih === 0 ? 'green' : 'amber'}>
                {cashToday.selisih === 0
                  ? 'Cocok'
                  : `Selisih ${cashToday.selisih < 0 ? '-' : '+'}${rp(Math.abs(cashToday.selisih))}`}
              </Pill>
            ) : (
              <Pill tone="amber">Belum diinput</Pill>
            )}
          </div>
          <div className="stat-value">{rp(cashToday ? cashToday.fisik : today.tunai)}</div>
          <div className="stat-note">
            {cashToday
              ? `Tunai tercatat ${rp(today.tunai)}`
              : 'Tunai tercatat · menunggu input kas dari Pita'}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.9fr 1fr', gap: 16, alignItems: 'start' }}>
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Menunggu validasi</h2>
              <div className="card-sub">{waiting.length} transaksi</div>
            </div>
            <button className="link-btn" onClick={() => setPage('validasi')}>
              Lihat semua
            </button>
          </div>
          <div style={{ padding: '8px 0 6px' }}>
            {waiting.length === 0 && <Empty>Semua transaksi sudah divalidasi.</Empty>}
            {waiting.slice(0, 5).map((t) => (
              <div
                key={t.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '12px 22px', borderTop: '1px solid #f3ecef',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{t.id}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {itemSummary(t)}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800 }}>{rp(t.total)}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12 }}>
                    {t.kasir} · {jam(t.waktu)}
                  </div>
                </div>
                <button className="btn primary small" onClick={() => validate(t)}>
                  Validasi
                </button>
                <button className="btn danger-ghost small" onClick={() => setRejecting(t)}>
                  Tolak
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Peringatan stok</h2>
            <button className="link-btn" onClick={() => setPage('stok')}>
              Lihat stok
            </button>
          </div>
          <div style={{ padding: '8px 0 6px' }}>
            {warnings.length === 0 && <Empty>Stok aman semua.</Empty>}
            {warnings.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '12px 22px', borderTop: '1px solid #f3ecef',
                }}
              >
                <AlertTriangle
                  size={17}
                  color={p.stok === 0 ? 'var(--red)' : 'var(--amber)'}
                  style={{ flex: '0 0 auto' }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{p.nama}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                    {p.stok === 0 ? 'Habis' : `Sisa ${p.stok} ${p.satuan}`} · min {p.stokMin}
                  </div>
                </div>
                <Pill tone={p.stok === 0 ? 'red' : 'amber'}>
                  {p.stok === 0 ? 'Habis' : 'Menipis'}
                </Pill>
              </div>
            ))}
          </div>
        </section>
      </div>

      {rejecting && (
        <Modal
          title={`Tolak ${rejecting.id}`}
          sub="Catatan wajib diisi supaya kasir tahu alasannya."
          onClose={() => setRejecting(null)}
        >
          <label className="field" style={{ marginBottom: 18 }}>
            <span>Catatan penolakan</span>
            <textarea
              className="textarea"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tulis alasan penolakan..."
              autoFocus
            />
          </label>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn ghost" onClick={() => setRejecting(null)}>
              Batal
            </button>
            <button className="btn primary" disabled={!note.trim()} onClick={reject}>
              Tolak transaksi
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
