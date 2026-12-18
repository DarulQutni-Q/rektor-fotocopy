import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { rp } from '../lib/format.js'
import { Empty } from '../components/ui.jsx'

const COLUMNS = [
  { status: 'diterima', label: 'Diterima', action: 'Mulai kerjakan', next: 'dikerjakan' },
  { status: 'dikerjakan', label: 'Dikerjakan', action: 'Tandai selesai', next: 'selesai' },
  { status: 'selesai', label: 'Selesai', action: 'Tandai diambil', next: 'diambil' },
  { status: 'diambil', label: 'Diambil', action: null, next: null },
]

export default function Pesanan() {
  const { db, mutate, user, showToast } = useStore()
  const layanan = db.products.filter((p) => p.kategori === 'Layanan' && p.aktif)
  const [pelanggan, setPelanggan] = useState('')
  const [layananId, setLayananId] = useState('print-warna')
  const [jumlah, setJumlah] = useState(40)
  const [instruksi, setInstruksi] = useState('')
  const [error, setError] = useState('')

  const selected = layanan.find((p) => p.id === layananId) || layanan[0]
  const biaya = selected ? selected.harga * (jumlah || 0) : 0

  const byStatus = useMemo(() => {
    const map = {}
    COLUMNS.forEach((c) => (map[c.status] = []))
    ;[...db.orders]
      .sort((a, b) => new Date(b.waktu) - new Date(a.waktu))
      .forEach((o) => map[o.status]?.push(o))
    return map
  }, [db.orders])

  const submit = (e) => {
    e.preventDefault()
    if (!selected || !jumlah || jumlah < 1) {
      setError('Jumlah halaman atau salinan minimal 1.')
      return
    }
    let newId
    mutate((d) => {
      d.counters.psn += 1
      newId = 'PSN-' + String(d.counters.psn).padStart(4, '0')
      d.orders.unshift({
        id: newId,
        pelanggan: pelanggan.trim(),
        namaLayanan: selected.nama,
        layananId: selected.id,
        jumlah,
        satuan: selected.satuan,
        tarif: selected.harga,
        biaya,
        instruksi: instruksi.trim(),
        status: 'diterima',
        waktu: new Date().toISOString(),
        oleh: user.nama,
      })
    })
    setPelanggan('')
    setInstruksi('')
    setError('')
    showToast(`Pesanan ${newId} tercatat.`)
  }

  const advance = (order, next) => {
    mutate((d) => {
      const o = d.orders.find((x) => x.id === order.id)
      o.status = next
    })
    showToast(
      next === 'selesai'
        ? `${order.id} selesai, sekarang muncul di kasir.`
        : `${order.id} sekarang berstatus ${next}.`,
    )
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 16, alignItems: 'start' }}>
      <form className="card card-pad" onSubmit={submit}>
        <h2 className="card-title" style={{ marginBottom: 18 }}>Pesanan baru</h2>
        {error && <div className="form-error">{error}</div>}
        <label className="field" style={{ marginBottom: 14 }}>
          <span>Nama pelanggan (opsional)</span>
          <input
            className="input"
            value={pelanggan}
            onChange={(e) => setPelanggan(e.target.value)}
            placeholder="Dewi"
          />
        </label>
        <label className="field" style={{ marginBottom: 14 }}>
          <span>Jenis layanan</span>
          <select
            className="select"
            value={layananId}
            onChange={(e) => setLayananId(e.target.value)}
          >
            {layanan.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama} · {rp(p.harga)}/{p.satuan}
              </option>
            ))}
          </select>
        </label>
        <label className="field" style={{ marginBottom: 14 }}>
          <span>Jumlah halaman atau salinan</span>
          <input
            className="input"
            type="number"
            min="1"
            value={jumlah}
            onChange={(e) => setJumlah(parseInt(e.target.value || '0', 10))}
          />
        </label>
        <label className="field" style={{ marginBottom: 16 }}>
          <span>Instruksi pengerjaan</span>
          <textarea
            className="textarea"
            value={instruksi}
            onChange={(e) => setInstruksi(e.target.value)}
            placeholder="Warna penuh, kertas HVS 80 gr, jilid lakban di sisi kiri."
          />
        </label>

        <div
          style={{
            background: 'var(--pink-tint)', borderRadius: 10,
            padding: '14px 16px', marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--raspberry-dark)' }}>
              Biaya pesanan
            </span>
            <span style={{ fontSize: 11.5, color: 'var(--raspberry-dark)' }}>otomatis</span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, margin: '2px 0' }}>{rp(biaya)}</div>
          <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
            Tarif {rp(selected?.harga || 0)} × {jumlah || 0} {selected?.satuan}
          </div>
        </div>

        <button className="btn primary block" type="submit">
          Catat pesanan
        </button>
        <p style={{ color: 'var(--muted)', fontSize: 12.5, margin: '14px 0 0', textAlign: 'center' }}>
          Pesanan langsung muncul di kasir saat berstatus selesai.
        </p>
      </form>

      <div className="board">
        {COLUMNS.map((col) => (
          <div key={col.status}>
            <div className="board-col-head">
              {col.label}
              <span className="board-count">{byStatus[col.status].length}</span>
            </div>
            {byStatus[col.status].length === 0 && (
              <div className="card"><Empty>Kosong</Empty></div>
            )}
            {byStatus[col.status].map((o) => (
              <article key={o.id} className="order-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--faint)', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                    {o.id}
                  </span>
                  <b style={{ fontSize: 13.5 }}>{rp(o.biaya)}</b>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, margin: '5px 0 2px', lineHeight: 1.3 }}>
                  {o.namaLayanan} × {o.jumlah}
                </div>
                <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                  {o.pelanggan || 'Tanpa nama'} · dicatat {o.oleh}
                </div>
                {o.instruksi && (
                  <div style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 6 }}>
                    {o.instruksi}
                  </div>
                )}
                {col.action && (
                  <button
                    className="btn soft small block"
                    style={{ marginTop: 12, whiteSpace: 'nowrap', fontSize: 12.5, padding: '7px 8px' }}
                    onClick={() => advance(o, col.next)}
                  >
                    {col.action} <ArrowRight size={14} />
                  </button>
                )}
              </article>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
