import { useMemo, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { rp, jam, tglSingkat } from '../lib/format.js'
import { statusPill, Empty } from '../components/ui.jsx'

const TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'belum', label: 'Belum divalidasi' },
  { key: 'tervalidasi', label: 'Tervalidasi' },
  { key: 'ditolak', label: 'Ditolak' },
  { key: 'dibatalkan', label: 'Dibatalkan' },
]

export default function Validasi() {
  const { db, mutate, user, showToast } = useStore()
  const [tab, setTab] = useState('semua')
  const [selectedId, setSelectedId] = useState(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const rows = useMemo(() => {
    const all = [...db.transactions].sort(
      (a, b) => new Date(b.waktu) - new Date(a.waktu) || b.id.localeCompare(a.id),
    )
    if (tab === 'semua') return all
    if (tab === 'dibatalkan') return all.filter((t) => t.dibatalkan)
    return all.filter((t) => !t.dibatalkan && t.statusValidasi === tab)
  }, [db.transactions, tab])

  const selected =
    db.transactions.find((t) => t.id === selectedId) ||
    rows.find((t) => t.statusValidasi === 'belum' && !t.dibatalkan) ||
    rows[0]

  const decide = (status) => {
    if (!selected) return
    if (status === 'ditolak' && !note.trim()) {
      setError('Catatan wajib diisi bila transaksi ditolak.')
      return
    }
    mutate((d) => {
      const t = d.transactions.find((x) => x.id === selected.id)
      t.statusValidasi = status
      t.catatanValidasi = status === 'ditolak' ? note.trim() : ''
      t.riwayat.push({
        waktu: new Date().toISOString(),
        oleh: user.nama,
        teks:
          status === 'tervalidasi'
            ? `Divalidasi ${user.nama} ${jam(new Date())}.`
            : `Ditolak ${user.nama} ${jam(new Date())}. Catatan: ${note.trim()}`,
      })
    })
    showToast(
      status === 'tervalidasi'
        ? `${selected.id} tervalidasi.`
        : `${selected.id} ditolak.`,
    )
    setNote('')
    setError('')
  }

  return (
    <div>
      <div className="tabs" style={{ marginBottom: 16 }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`tab ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 364px', gap: 16, alignItems: 'start' }}>
        <section className="card" style={{ overflow: 'hidden' }}>
          <table className="tbl" style={{ tableLayout: 'fixed' }}>
            <colgroup>
              <col style={{ width: 96 }} /><col style={{ width: 62 }} /><col />
              <col style={{ width: 104 }} /><col style={{ width: 148 }} />
            </colgroup>
            <thead>
              <tr>
                <th>No</th><th>Jam</th><th>Item</th><th className="num">Total</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 14).map((t) => (
                <tr
                  key={t.id}
                  className={`clickable ${selected?.id === t.id ? 'selected' : ''}`}
                  onClick={() => { setSelectedId(t.id); setNote(''); setError('') }}
                >
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{t.id}</td>
                  <td>{jam(t.waktu)}</td>
                  <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.items.map((x) => `${x.nama} × ${x.jumlah}`).join(', ')}
                  </td>
                  <td className="num" style={{ fontWeight: 700 }}>{rp(t.total)}</td>
                  <td>{statusPill(t.dibatalkan ? 'dibatalkan' : t.statusValidasi)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty>Tidak ada transaksi di kategori ini.</Empty>}
          {rows.length > 14 && (
            <div style={{ padding: '12px 22px', color: 'var(--muted)', fontSize: 12.5, borderTop: '1px solid #f3ecef' }}>
              Menampilkan 14 terbaru dari {rows.length} transaksi.
            </div>
          )}
        </section>

        {selected && (
          <section className="card card-pad" style={{ position: 'sticky', top: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="card-title">{selected.id}</h2>
              {statusPill(selected.dibatalkan ? 'dibatalkan' : selected.statusValidasi)}
            </div>
            <div className="card-sub" style={{ marginBottom: 16 }}>
              Dicatat {selected.kasir} · {tglSingkat(selected.waktu)} · {jam(selected.waktu)}
            </div>

            {selected.items.map((x, i) => (
              <div key={i} style={{ padding: '7px 0', borderBottom: '1px solid #f3ecef' }}>
                <div className="nota-row">
                  <b style={{ fontSize: 13.5 }}>{x.nama}</b>
                  <b style={{ fontSize: 13.5 }}>{rp(x.subtotal)}</b>
                </div>
                <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                  {x.jumlah} × {rp(x.harga)}
                </div>
              </div>
            ))}

            <div className="nota-row" style={{ marginTop: 12, color: 'var(--muted)', fontSize: 13 }}>
              <span>Metode</span>
              <span>{selected.metode}</span>
            </div>
            <div className="nota-row" style={{ fontWeight: 800, fontSize: 16 }}>
              <span>Total</span>
              <span>{rp(selected.total)}</span>
            </div>

            {selected.catatanValidasi && (
              <div className="form-error" style={{ marginTop: 14, marginBottom: 0 }}>
                Catatan penolakan: {selected.catatanValidasi}
              </div>
            )}

            {selected.riwayat.length > 0 && (
              <div style={{ marginTop: 18 }}>
                <div className="stat-label" style={{ marginBottom: 8 }}>Riwayat perubahan</div>
                {selected.riwayat.map((r, i) => (
                  <div key={i} style={{ fontSize: 13, color: 'var(--muted)', padding: '3px 0' }}>
                    {r.teks}
                  </div>
                ))}
              </div>
            )}

            {!selected.dibatalkan && (
              <div style={{ marginTop: 20 }}>
                <div className="stat-label" style={{ marginBottom: 8 }}>Keputusan Owner</div>
                <label className="field" style={{ marginBottom: 12 }}>
                  <span>Catatan (wajib bila ditolak)</span>
                  <textarea
                    className="textarea"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Tulis alasan penolakan..."
                  />
                </label>
                {error && <div className="form-error">{error}</div>}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10 }}>
                  <button className="btn primary" onClick={() => decide('tervalidasi')}>
                    Validasi transaksi
                  </button>
                  <button className="btn danger-ghost" onClick={() => decide('ditolak')}>
                    Tolak
                  </button>
                </div>
              </div>
            )}

            <p style={{ color: 'var(--muted)', fontSize: 12.5, margin: '18px 0 0' }}>
              Transaksi tidak dihapus permanen. Pembatalan dan koreksi tersimpan
              sebagai riwayat beserta pengguna dan waktu.
            </p>
          </section>
        )}
      </div>
    </div>
  )
}
