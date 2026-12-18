import { useMemo, useState } from 'react'
import { Search, Plus } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { rp, dateKey, tglSingkat } from '../lib/format.js'
import { Pill, Modal, MoneyInput, Empty } from '../components/ui.jsx'

const CATEGORIES = ['Semua', 'Layanan', 'ATK', 'Minuman']

export default function Produk() {
  const { db, mutate, user, showToast } = useStore()
  const [category, setCategory] = useState('Semua')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState('fotokopi')
  const [newPrice, setNewPrice] = useState(0)
  const [effective, setEffective] = useState(dateKey(new Date()))
  const [editing, setEditing] = useState(null) // null | 'baru' | product
  const [error, setError] = useState('')

  const products = useMemo(
    () =>
      db.products.filter((p) => {
        if (category !== 'Semua' && p.kategori !== category) return false
        const q = query.trim().toLowerCase()
        return !q || `${p.nama} ${p.kategori}`.toLowerCase().includes(q)
      }),
    [db.products, category, query],
  )
  const selected = db.products.find((p) => p.id === selectedId) || db.products[0]

  const savePrice = () => {
    if (!newPrice || newPrice < 1) {
      setError('Harga baru wajib diisi.')
      return
    }
    if (newPrice === selected.harga) {
      setError('Harga baru sama dengan harga lama.')
      return
    }
    mutate((d) => {
      const p = d.products.find((x) => x.id === selected.id)
      d.priceHistory.unshift({
        id: 'PH-' + Date.now(),
        produkId: p.id,
        nama: p.nama,
        hargaLama: p.harga,
        hargaBaru: newPrice,
        tanggal: new Date(effective + 'T12:00:00').toISOString(),
        oleh: user.nama,
      })
      p.harga = newPrice
    })
    setNewPrice(0)
    setError('')
    showToast(`Harga ${selected.nama} berubah jadi ${rp(newPrice)}, tercatat di riwayat.`)
  }

  const toggleActive = (p) => {
    mutate((d) => {
      const prod = d.products.find((x) => x.id === p.id)
      prod.aktif = !prod.aktif
    })
    showToast(p.aktif ? `${p.nama} dinonaktifkan.` : `${p.nama} diaktifkan lagi.`)
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
        <div className="tabs">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={`tab ${category === c ? 'active' : ''}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="input-wrap" style={{ flex: 1, maxWidth: 380 }}>
          <Search size={17} />
          <input
            className="input"
            placeholder="Cari nama atau kategori"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button className="btn primary" style={{ marginLeft: 'auto' }} onClick={() => setEditing('baru')}>
          <Plus size={16} /> Tambah produk
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 364px', gap: 16, alignItems: 'start' }}>
        <section className="card" style={{ overflow: 'hidden' }}>
          <div className="tbl-wrap">
            <table className="tbl" style={{ tableLayout: 'fixed' }}>
            <colgroup>
              <col /><col style={{ width: 84 }} /><col style={{ width: 68 }} />
              <col style={{ width: 96 }} /><col style={{ width: 88 }} /><col style={{ width: 168 }} />
            </colgroup>
            <thead>
              <tr>
                <th>Nama</th><th>Kategori</th><th>Satuan</th>
                <th className="num">Harga</th><th>Status</th><th />
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr
                  key={p.id}
                  className={`clickable ${selected?.id === p.id ? 'selected' : ''}`}
                  onClick={() => { setSelectedId(p.id); setNewPrice(0); setError('') }}
                >
                  <td style={{ fontWeight: 600 }}>{p.nama}</td>
                  <td style={{ color: 'var(--muted)' }}>{p.kategori}</td>
                  <td style={{ color: 'var(--muted)' }}>{p.satuan}</td>
                  <td className="num" style={{ fontWeight: 700 }}>{rp(p.harga)}</td>
                  <td>
                    <Pill tone={p.aktif ? 'green' : 'gray'}>{p.aktif ? 'Aktif' : 'Nonaktif'}</Pill>
                  </td>
                  <td className="num" style={{ whiteSpace: 'nowrap' }}>
                    <button
                      className="link-btn"
                      onClick={(e) => { e.stopPropagation(); setEditing(p) }}
                    >
                      Ubah
                    </button>
                    <button
                      className="link-btn"
                      style={{ color: p.aktif ? 'var(--red)' : 'var(--green)', marginLeft: 14 }}
                      onClick={(e) => { e.stopPropagation(); toggleActive(p) }}
                    >
                      {p.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
          {products.length === 0 && <Empty>Tidak ada produk yang cocok.</Empty>}
        </section>

        <div style={{ display: 'grid', gap: 16 }}>
          <section className="card card-pad">
            <h2 className="card-title">Ubah harga</h2>
            <div className="card-sub" style={{ marginBottom: 16 }}>
              {selected.nama} · {selected.kategori}
            </div>
            {error && <div className="form-error">{error}</div>}
            <div className="nota-row" style={{ marginBottom: 14 }}>
              <span style={{ color: 'var(--muted)' }}>Harga lama</span>
              <b>{rp(selected.harga)}</b>
            </div>
            <label className="field" style={{ marginBottom: 14 }}>
              <span>Harga baru</span>
              <MoneyInput value={newPrice} onChange={setNewPrice} placeholder={rp(selected.harga)} />
            </label>
            <label className="field" style={{ marginBottom: 18 }}>
              <span>Berlaku mulai</span>
              <input className="input" type="date" value={effective} onChange={(e) => setEffective(e.target.value)} />
            </label>
            <button className="btn primary block" onClick={savePrice}>
              Simpan perubahan harga
            </button>
            <p style={{ color: 'var(--muted)', fontSize: 12.5, margin: '12px 0 0', textAlign: 'center' }}>
              Perubahan tercatat di riwayat.
            </p>
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Riwayat perubahan harga</h2>
            </div>
            <div style={{ padding: '6px 0 8px' }}>
              {db.priceHistory.slice(0, 6).map((h) => (
                <div
                  key={h.id}
                  style={{
                    display: 'flex', justifyContent: 'space-between', gap: 12,
                    padding: '11px 22px', borderTop: '1px solid #f3ecef',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{h.nama}</div>
                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>
                      {tglSingkat(h.tanggal)} · {h.oleh}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap' }}>
                    {rp(h.hargaLama)} → {rp(h.hargaBaru)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {editing && (
        <ProductModal
          product={editing === 'baru' ? null : editing}
          onClose={() => setEditing(null)}
          onDone={(msg) => { setEditing(null); showToast(msg) }}
        />
      )}
    </div>
  )
}

function ProductModal({ product, onClose, onDone }) {
  const { mutate, user } = useStore()
  const [nama, setNama] = useState(product?.nama || '')
  const [kategori, setKategori] = useState(product?.kategori || 'Layanan')
  const [satuan, setSatuan] = useState(product?.satuan || 'lembar')
  const [harga, setHarga] = useState(product?.harga || 0)
  const [stok, setStok] = useState(product?.stok ?? 0)
  const [stokMin, setStokMin] = useState(product?.stokMin ?? 5)
  const [error, setError] = useState('')
  const isBarang = kategori !== 'Layanan'

  const save = () => {
    if (!nama.trim()) return setError('Nama wajib diisi.')
    if (!satuan.trim()) return setError('Satuan wajib diisi.')
    if (!harga || harga < 1) return setError('Harga wajib diisi.')
    mutate((d) => {
      if (product) {
        const p = d.products.find((x) => x.id === product.id)
        if (p.harga !== harga) {
          d.priceHistory.unshift({
            id: 'PH-' + Date.now(),
            produkId: p.id,
            nama: nama.trim(),
            hargaLama: p.harga,
            hargaBaru: harga,
            tanggal: new Date().toISOString(),
            oleh: user.nama,
          })
        }
        Object.assign(p, {
          nama: nama.trim(), kategori, satuan: satuan.trim(), harga,
          stok: isBarang ? stok : null,
          stokMin: isBarang ? stokMin : null,
        })
      } else {
        d.products.push({
          id: 'produk-' + Date.now(),
          nama: nama.trim(), kategori, satuan: satuan.trim(), harga,
          aktif: true,
          stok: isBarang ? stok : null,
          stokMin: isBarang ? stokMin : null,
        })
      }
    })
    onDone(product ? `${nama.trim()} diperbarui.` : `${nama.trim()} ditambahkan ke katalog.`)
  }

  return (
    <Modal
      title={product ? `Ubah ${product.nama}` : 'Tambah produk'}
      sub="Produk dan layanan tidak dihapus, cukup dinonaktifkan bila sudah tidak dijual."
      onClose={onClose}
    >
      {error && <div className="form-error">{error}</div>}
      <label className="field" style={{ marginBottom: 14 }}>
        <span>Nama</span>
        <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} autoFocus />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
        <label className="field">
          <span>Kategori</span>
          <select className="select" value={kategori} onChange={(e) => setKategori(e.target.value)}>
            <option>Layanan</option>
            <option>ATK</option>
            <option>Minuman</option>
          </select>
        </label>
        <label className="field">
          <span>Satuan</span>
          <input className="input" value={satuan} onChange={(e) => setSatuan(e.target.value)} placeholder="lembar, pcs, botol" />
        </label>
      </div>
      <label className="field" style={{ marginBottom: 14 }}>
        <span>Harga jual</span>
        <MoneyInput value={harga} onChange={setHarga} />
      </label>
      {isBarang && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <label className="field">
            <span>Stok saat ini</span>
            <input className="input" type="number" min="0" value={stok} onChange={(e) => setStok(parseInt(e.target.value || '0', 10))} />
          </label>
          <label className="field">
            <span>Stok minimum</span>
            <input className="input" type="number" min="0" value={stokMin} onChange={(e) => setStokMin(parseInt(e.target.value || '0', 10))} />
          </label>
        </div>
      )}
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
        <button className="btn ghost" onClick={onClose}>Batal</button>
        <button className="btn primary" onClick={save}>
          {product ? 'Simpan perubahan' : 'Tambah produk'}
        </button>
      </div>
    </Modal>
  )
}
