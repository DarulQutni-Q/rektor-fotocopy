import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { rp, dateKey } from '../lib/format.js'
import { stockPill, MoneyInput, Empty } from '../components/ui.jsx'

export default function Stok() {
  const { db, mutate, user, showToast } = useStore()
  const isKasir = user.peran === 'Kasir'
  const [query, setQuery] = useState('')

  const items = useMemo(
    () =>
      db.products
        .filter((p) => p.stok != null)
        .filter((p) => p.nama.toLowerCase().includes(query.trim().toLowerCase())),
    [db.products, query],
  )
  const all = db.products.filter((p) => p.stok != null)
  const menipis = all.filter((p) => p.stok > 0 && p.stok <= p.stokMin).length
  const habis = all.filter((p) => p.stok === 0).length

  // form barang masuk
  const [tanggal, setTanggal] = useState(dateKey(new Date()))
  const [produkId, setProdukId] = useState('map-plastik')
  const [jumlah, setJumlah] = useState(24)
  const [hargaSatuan, setHargaSatuan] = useState(1800)
  const [struk, setStruk] = useState('')
  const [jenis, setJenis] = useState('masuk')
  const [error, setError] = useState('')
  const totalBeli = (jumlah || 0) * (hargaSatuan || 0)

  const submit = (e) => {
    e.preventDefault()
    const product = db.products.find((p) => p.id === produkId)
    if (!product || !jumlah || jumlah < 1) {
      setError('Jumlah barang minimal 1.')
      return
    }
    if (jenis === 'masuk' && (!hargaSatuan || hargaSatuan < 1)) {
      setError('Harga satuan beli wajib diisi.')
      return
    }
    mutate((d) => {
      const p = d.products.find((x) => x.id === produkId)
      p.stok += jumlah
      d.counters.stockIn += 1
      const when = new Date(tanggal + 'T12:00:00').toISOString()
      d.stockIns.unshift({
        id: 'IN-' + String(d.counters.stockIn).padStart(3, '0'),
        tanggal: when,
        produkId,
        nama: p.nama,
        jumlah,
        hargaSatuan: jenis === 'awal' ? 0 : hargaSatuan,
        total: jenis === 'awal' ? 0 : totalBeli,
        struk: struk.trim(),
        oleh: user.nama,
        jenis,
      })
      d.mutations.unshift({
        id: `MUT-IN-${Date.now()}`,
        tanggal: when,
        produkId,
        nama: p.nama,
        jenis: 'masuk',
        jumlah,
        keterangan:
          jenis === 'awal'
            ? 'Stok awal'
            : struk.trim()
              ? `Barang masuk dari struk ${struk.trim()}`
              : 'Barang masuk',
      })
      if (jenis === 'masuk') {
        d.counters.exp += 1
        d.expenses.unshift({
          id: 'EXP-' + String(d.counters.exp).padStart(3, '0'),
          tanggal: when,
          kategori: 'Pembelian stok',
          keterangan: `${p.nama} ${jumlah} ${p.satuan}${struk.trim() ? ` (${struk.trim()})` : ''}`,
          nominal: totalBeli,
          oleh: user.nama,
        })
      }
    })
    setStruk('')
    setError('')
    showToast(
      jenis === 'awal'
        ? `Stok awal ${product.nama} tercatat.`
        : `Stok ${product.nama} bertambah, pengeluaran tercatat otomatis.`,
    )
  }

  const table = (
    <section className="card" style={{ overflow: 'hidden' }}>
      <table className="tbl">
        <thead>
          <tr>
            <th>Barang</th><th>Satuan</th><th className="num">Sisa</th>
            <th className="num">Min</th><th>Status</th><th style={{ width: 150 }}>Level</th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => {
            const pct = Math.min(100, Math.round((p.stok / Math.max(1, p.stokMin * 3)) * 100))
            const tone = p.stok === 0 ? 'red' : p.stok <= p.stokMin ? 'amber' : 'green'
            return (
              <tr key={p.id}>
                <td style={{ fontWeight: 600 }}>{p.nama}</td>
                <td style={{ color: 'var(--muted)', textTransform: 'capitalize' }}>{p.satuan}</td>
                <td className="num" style={{ fontWeight: 800 }}>{p.stok}</td>
                <td className="num" style={{ color: 'var(--muted)' }}>{p.stokMin}</td>
                <td>{stockPill(p)}</td>
                <td>
                  <div className={`progress ${tone}`}>
                    <div style={{ width: `${pct}%` }} />
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {items.length === 0 && <Empty>Tidak ada barang yang cocok.</Empty>}
    </section>
  )

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 16 }}>
        <div className="card card-pad">
          <span className="stat-label">Total item</span>
          <div className="stat-value">{all.length}</div>
        </div>
        <div className="card card-pad">
          <span className="stat-label">Menipis</span>
          <div className="stat-value" style={{ color: '#b97a14' }}>{menipis}</div>
        </div>
        <div className="card card-pad">
          <span className="stat-label">Habis</span>
          <div className="stat-value" style={{ color: 'var(--red)' }}>{habis}</div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isKasir ? '1fr 364px' : '1fr',
          gap: 16,
          alignItems: 'start',
        }}
      >
        <div>
          <div className="input-wrap" style={{ marginBottom: 14, maxWidth: 420 }}>
            <Search size={17} />
            <input
              className="input"
              placeholder="Cari barang"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {table}
        </div>

        {isKasir && (
          <form className="card card-pad" onSubmit={submit} style={{ position: 'sticky', top: 24 }}>
            <h2 className="card-title" style={{ marginBottom: 4 }}>Barang masuk dari struk</h2>
            <div className="card-sub" style={{ marginBottom: 16 }}>
              Stok bertambah dan pengeluaran tercatat otomatis.
            </div>
            {error && <div className="form-error">{error}</div>}

            <div className="tabs" style={{ marginBottom: 16 }}>
              <button type="button" className={`tab ${jenis === 'masuk' ? 'active' : ''}`} onClick={() => setJenis('masuk')}>
                Barang masuk
              </button>
              <button type="button" className={`tab ${jenis === 'awal' ? 'active' : ''}`} onClick={() => setJenis('awal')}>
                Stok awal
              </button>
            </div>

            <label className="field" style={{ marginBottom: 14 }}>
              <span>Tanggal</span>
              <input className="input" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
            </label>
            <label className="field" style={{ marginBottom: 14 }}>
              <span>Barang</span>
              <select className="select" value={produkId} onChange={(e) => setProdukId(e.target.value)}>
                {all.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} (sisa {p.stok} {p.satuan})
                  </option>
                ))}
              </select>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <label className="field">
                <span>Jumlah</span>
                <input
                  className="input"
                  type="number"
                  min="1"
                  value={jumlah}
                  onChange={(e) => setJumlah(parseInt(e.target.value || '0', 10))}
                />
              </label>
              {jenis === 'masuk' && (
                <label className="field">
                  <span>Harga satuan</span>
                  <MoneyInput value={hargaSatuan} onChange={setHargaSatuan} placeholder="Rp1.800" />
                </label>
              )}
            </div>
            {jenis === 'masuk' && (
              <label className="field" style={{ marginBottom: 16 }}>
                <span>Nomor struk (opsional)</span>
                <input
                  className="input"
                  value={struk}
                  onChange={(e) => setStruk(e.target.value)}
                  placeholder="S-2214"
                />
              </label>
            )}

            {jenis === 'masuk' && (
              <div className="nota-row" style={{ fontWeight: 800, fontSize: 16, marginBottom: 16 }}>
                <span>Total pembelian</span>
                <span>{rp(totalBeli)}</span>
              </div>
            )}

            <button className="btn primary block" type="submit">
              {jenis === 'awal' ? 'Simpan stok awal' : 'Simpan barang masuk'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
