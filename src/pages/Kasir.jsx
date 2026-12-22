import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, Plus, Minus, Banknote, Landmark, Trash2, ClipboardCheck } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { rp, jam, dateKey } from '../lib/format.js'
import { Pill, Modal, MoneyInput, Empty, statusPill } from '../components/ui.jsx'

const CATEGORIES = ['Semua', 'Layanan', 'ATK', 'Minuman']

export default function Kasir({ goNota }) {
  const { db, mutate, user, showToast } = useStore()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Semua')
  const [cart, setCart] = useState([])
  const [pesananId, setPesananId] = useState(null)
  const [metode, setMetode] = useState('Tunai')
  const [uang, setUang] = useState(0)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(null)
  const [correcting, setCorrecting] = useState(null)
  const [reason, setReason] = useState('')
  const searchRef = useRef(null)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F2') {
        e.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const readyOrders = db.orders.filter((o) => o.status === 'selesai')
  const nextId = 'TRX-' + String(db.counters.trx + 1).padStart(4, '0')
  const total = cart.reduce((s, x) => s + x.harga * x.jumlah, 0)
  const kembalian = metode === 'Tunai' ? uang - total : 0

  const products = useMemo(
    () =>
      db.products.filter((p) => {
        if (category !== 'Semua' && p.kategori !== category) return false
        const q = query.trim().toLowerCase()
        if (q && !`${p.nama} ${p.kategori}`.toLowerCase().includes(q)) return false
        return true
      }),
    [db.products, category, query],
  )

  const addToCart = (p) => {
    setError('')
    setCart((prev) => {
      const found = prev.find((x) => x.produkId === p.id)
      if (found) {
        return prev.map((x) =>
          x.produkId === p.id ? { ...x, jumlah: x.jumlah + 1 } : x,
        )
      }
      return [
        ...prev,
        {
          produkId: p.id, nama: p.nama, kategori: p.kategori,
          satuan: p.satuan, harga: p.harga, jumlah: 1,
        },
      ]
    })
  }

  const setQty = (produkId, jumlah) => {
    setCart((prev) =>
      jumlah <= 0
        ? prev.filter((x) => x.produkId !== produkId)
        : prev.map((x) => (x.produkId === produkId ? { ...x, jumlah } : x)),
    )
  }

  const useOrder = (order) => {
    setPesananId(order.id)
    setCart([
      {
        produkId: order.layananId || `pesanan-${order.id}`,
        nama: order.namaLayanan,
        kategori: 'Layanan',
        satuan: order.satuan,
        harga: order.tarif,
        jumlah: order.jumlah,
      },
    ])
    setError('')
    showToast(`Pesanan ${order.id} masuk keranjang.`)
  }

  const clearCart = () => {
    setCart([])
    setPesananId(null)
    setUang(0)
    setError('')
  }

  const save = (print) => {
    if (cart.length === 0) {
      setError('Keranjang masih kosong. Pilih produk atau layanan dulu.')
      return
    }
    // peringatan stok kurang sebelum simpan (spesifikasi proses 4.0)
    for (const x of cart) {
      const p = db.products.find((y) => y.id === x.produkId)
      if (p && p.stok != null && x.jumlah > p.stok) {
        setError(`Stok ${p.nama} tinggal ${p.stok} ${p.satuan}, tidak cukup untuk ${x.jumlah}.`)
        return
      }
    }
    if (metode === 'Tunai' && uang < total) {
      setError('Uang diterima kurang dari total. Periksa lagi nominalnya.')
      return
    }
    let savedId = null
    mutate((d) => {
      d.counters.trx += 1
      savedId = 'TRX-' + String(d.counters.trx).padStart(4, '0')
      const items = cart.map((x) => ({ ...x, subtotal: x.harga * x.jumlah }))
      d.transactions.push({
        id: savedId,
        waktu: new Date().toISOString(),
        kasir: user.nama,
        items,
        total,
        metode,
        uangDiterima: metode === 'Tunai' ? uang : total,
        kembalian: metode === 'Tunai' ? uang - total : 0,
        statusValidasi: 'belum',
        catatanValidasi: '',
        dibatalkan: false,
        riwayat: [],
        pesananId,
      })
      items.forEach((x, i) => {
        const p = d.products.find((y) => y.id === x.produkId)
        if (p && p.stok != null) {
          p.stok -= x.jumlah
          d.mutations.push({
            id: `MUT-${savedId}-${i}`,
            tanggal: new Date().toISOString(),
            produkId: p.id,
            nama: p.nama,
            jenis: 'keluar',
            jumlah: x.jumlah,
            keterangan: `Terjual di ${savedId}`,
          })
        }
      })
      if (pesananId) {
        const order = d.orders.find((o) => o.id === pesananId)
        if (order) {
          order.status = 'diambil'
          order.transaksiId = savedId
        }
      }
    })
    clearCart()
    goNota(savedId, print)
  }

  const todayTrx = db.transactions
    .filter((t) => dateKey(t.waktu) === dateKey(new Date()))
    .sort((a, b) => new Date(b.waktu) - new Date(a.waktu))

  const doCancel = () => {
    if (!reason.trim()) return
    mutate((d) => {
      const t = d.transactions.find((x) => x.id === cancelling.id)
      t.dibatalkan = true
      t.riwayat.push({
        waktu: new Date().toISOString(),
        oleh: user.nama,
        teks: `Dibatalkan ${user.nama} ${jam(new Date())}. Alasan: ${reason.trim()}`,
      })
      // stok barang dikembalikan dan mutasinya tercatat
      t.items.forEach((x, i) => {
        const p = d.products.find((y) => y.id === x.produkId)
        if (p && p.stok != null) {
          p.stok += x.jumlah
          d.mutations.unshift({
            id: `MUT-BATAL-${t.id}-${i}-${Date.now()}`,
            tanggal: new Date().toISOString(),
            produkId: p.id,
            nama: p.nama,
            jenis: 'masuk',
            jumlah: x.jumlah,
            keterangan: `Pembatalan ${t.id}`,
          })
        }
      })
      if (t.pesananId) {
        const order = d.orders.find((o) => o.id === t.pesananId)
        if (order && order.transaksiId === t.id) {
          order.status = 'selesai'
          delete order.transaksiId
        }
      }
    })
    showToast(`${cancelling.id} dibatalkan, stok dikembalikan.`)
    setCancelling(null)
    setReason('')
  }

  const doCorrect = (newItems) => {
    if (!reason.trim()) return
    const newTotal = newItems.reduce((sum, x) => sum + x.harga * x.jumlah, 0)
    if (correcting.metode === 'Tunai' && newTotal > correcting.uangDiterima) {
      showToast('Total baru lewat uang diterima. Batalkan lalu catat transaksi baru saja.')
      return
    }
    // hitung selisih dari gabungan item lama dan baru, termasuk item yang
    // dihapus dari koreksi (jumlah barunya 0), supaya stoknya kembali
    const ids = [...new Set([
      ...correcting.items.map((x) => x.produkId),
      ...newItems.map((x) => x.produkId),
    ])]
    const diffs = ids.map((produkId) => {
      const old = correcting.items.find((x) => x.produkId === produkId)
      const next = newItems.find((x) => x.produkId === produkId)
      return { produkId, diff: (next?.jumlah || 0) - (old?.jumlah || 0) }
    })
    for (const { produkId, diff } of diffs) {
      const p = db.products.find((y) => y.id === produkId)
      if (p && p.stok != null && diff > p.stok) {
        showToast(`Stok ${p.nama} tinggal ${p.stok} ${p.satuan}, koreksi tidak bisa disimpan.`)
        return
      }
    }
    mutate((d) => {
      const t = d.transactions.find((x) => x.id === correcting.id)
      diffs.forEach(({ produkId, diff }, i) => {
        const p = d.products.find((y) => y.id === produkId)
        if (p && p.stok != null && diff !== 0) {
          p.stok -= diff
          d.mutations.unshift({
            id: `MUT-KOREKSI-${t.id}-${i}-${Date.now()}`,
            tanggal: new Date().toISOString(),
            produkId: p.id,
            nama: p.nama,
            jenis: diff > 0 ? 'keluar' : 'masuk',
            jumlah: Math.abs(diff),
            keterangan: `Koreksi ${t.id}`,
          })
        }
      })
      t.items = newItems.map((x) => ({ ...x, subtotal: x.harga * x.jumlah }))
      t.total = t.items.reduce((s, x) => s + x.subtotal, 0)
      if (t.metode === 'Tunai') t.kembalian = t.uangDiterima - t.total
      else t.uangDiterima = t.total
      t.riwayat.push({
        waktu: new Date().toISOString(),
        oleh: user.nama,
        teks: `Dikoreksi ${user.nama} ${jam(new Date())}. Alasan: ${reason.trim()}`,
      })
    })
    showToast(`${correcting.id} sudah dikoreksi.`)
    setCorrecting(null)
    setReason('')
  }

  return (
    <div>
      <div className="main-side">
        <div>
          {readyOrders.length > 0 && (
            <section className="card" style={{ marginBottom: 16 }}>
              <div className="card-head" style={{ paddingBottom: 4 }}>
                <h2 className="card-title">Pesanan selesai dari operator</h2>
                <Pill tone="pink">{readyOrders.length} siap</Pill>
              </div>
              <div style={{ padding: '6px 0 8px' }}>
                {readyOrders.map((o) => (
                  <div
                    key={o.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      padding: '11px 22px', borderTop: '1px solid #f3ecef',
                    }}
                  >
                    <ClipboardCheck size={18} color="var(--raspberry)" />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                        {o.namaLayanan} × {o.jumlah}
                        {o.pelanggan ? ` · ${o.pelanggan}` : ''}
                      </div>
                      <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                        {o.id} · {rp(o.biaya)}
                      </div>
                    </div>
                    <button className="btn soft small" onClick={() => useOrder(o)}>
                      Pakai
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="kasir-tools">
            <div className="input-wrap">
              <Search size={17} />
              <input
                ref={searchRef}
                className="input"
                placeholder="Cari produk atau layanan (tekan F2)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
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
          </div>

          {products.length === 0 ? (
            <div className="card"><Empty>Tidak ada produk yang cocok dengan pencarian.</Empty></div>
          ) : (
            <div className="product-grid">
              {products.map((p) => {
                const habis = p.stok != null && p.stok === 0
                const disabled = !p.aktif || habis
                return (
                  <button
                    key={p.id}
                    className={`product-tile ${p.kategori.toLowerCase()}`}
                    disabled={disabled}
                    onClick={() => addToCart(p)}
                  >
                    <div className="cat">{p.kategori}</div>
                    <div className="name">{p.nama}</div>
                    <div className="price">
                      {rp(p.harga)} / {p.satuan}
                      {p.stok != null && ` · ${p.stok} ${p.satuan === 'botol' ? 'btl' : p.satuan}`}
                      {!p.aktif && ' · Nonaktif'}
                      {habis && p.aktif && ' · Habis'}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <section className="card card-pad sticky-side">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
            <h2 className="card-title">Transaksi baru</h2>
            <span style={{ color: 'var(--muted)', fontSize: 12.5, fontWeight: 600 }}>{nextId}</span>
          </div>

          {pesananId && (
            <div style={{ marginBottom: 12 }}>
              <Pill tone="pink">Dari pesanan {pesananId}</Pill>
            </div>
          )}

          {cart.length === 0 ? (
            <div style={{ color: 'var(--muted)', fontSize: 13, padding: '10px 0 16px' }}>
              Keranjang kosong. Klik produk atau layanan di sebelah kiri, atau pakai pesanan selesai dari operator.
            </div>
          ) : (
            <div>
              {cart.map((x) => (
                <div key={x.produkId} style={{ padding: '10px 0', borderBottom: '1px solid #f3ecef' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <b style={{ fontSize: 13.5 }}>{x.nama}</b>
                    <b style={{ fontSize: 13.5 }}>{rp(x.harga * x.jumlah)}</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                    <span style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                      {x.jumlah} × {rp(x.harga)}
                    </span>
                    <span className="qty-ctrl">
                      <button onClick={() => setQty(x.produkId, x.jumlah - 1)} aria-label="Kurangi">
                        <Minus size={14} />
                      </button>
                      <input
                        value={x.jumlah}
                        inputMode="numeric"
                        onChange={(e) => setQty(x.produkId, parseInt(e.target.value || '0', 10))}
                        aria-label={`Jumlah ${x.nama}`}
                      />
                      <button onClick={() => setQty(x.produkId, x.jumlah + 1)} aria-label="Tambah">
                        <Plus size={14} />
                      </button>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: 14 }}>
            <div className="nota-row" style={{ color: 'var(--muted)', fontSize: 13 }}>
              <span>Subtotal</span>
              <span>{rp(total)}</span>
            </div>
            <div className="nota-row" style={{ fontWeight: 800, fontSize: 17 }}>
              <span>Total</span>
              <span>{rp(total)}</span>
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <div className="stat-label" style={{ marginBottom: 8 }}>Metode pembayaran</div>
            <div className="method-toggle">
              <button className={metode === 'Tunai' ? 'active' : ''} onClick={() => setMetode('Tunai')}>
                <Banknote size={16} /> Tunai
              </button>
              <button className={metode === 'Transfer' ? 'active' : ''} onClick={() => setMetode('Transfer')}>
                <Landmark size={16} /> Transfer
              </button>
            </div>
          </div>

          {metode === 'Tunai' && (
            <>
              <label className="field" style={{ marginTop: 16 }}>
                <span>Uang diterima</span>
                <MoneyInput value={uang} onChange={setUang} placeholder="Rp100.000" />
              </label>
              <div className="nota-row" style={{ marginTop: 10, fontWeight: 700 }}>
                <span>Kembalian</span>
                <span style={{ color: kembalian < 0 ? 'var(--red)' : 'var(--green)' }}>
                  {rp(Math.max(0, kembalian))}
                </span>
              </div>
            </>
          )}

          {error && <div className="form-error" style={{ marginTop: 16, marginBottom: 0 }}>{error}</div>}

          <div style={{ display: 'grid', gap: 9, marginTop: 18 }}>
            <button className="btn primary block" onClick={() => save(true)}>
              Simpan dan cetak nota
            </button>
            <button className="btn ghost block" onClick={() => save(false)}>
              Simpan
            </button>
            <button
              className="link-btn"
              style={{ color: 'var(--muted)', justifySelf: 'center' }}
              onClick={clearCart}
            >
              <Trash2 size={13} />
              Kosongkan keranjang
            </button>
          </div>
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h2 className="card-title">Transaksi hari ini</h2>
            <div className="card-sub">Batalkan atau koreksi wajib pakai alasan, transaksi tidak pernah terhapus.</div>
          </div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl" style={{ marginTop: 8 }}>
          <thead>
            <tr>
              <th>No</th><th>Jam</th><th>Item</th><th className="num">Total</th><th>Status</th><th />
            </tr>
          </thead>
          <tbody>
            {todayTrx.slice(0, 8).map((t) => (
              <tr key={t.id}>
                <td style={{ fontWeight: 700 }}>{t.id}</td>
                <td>{jam(t.waktu)}</td>
                <td style={{ color: 'var(--muted)' }}>
                  {t.items.map((x) => `${x.nama} × ${x.jumlah}`).join(', ')}
                </td>
                <td className="num" style={{ fontWeight: 700 }}>{rp(t.total)}</td>
                <td>{statusPill(t.dibatalkan ? 'dibatalkan' : t.statusValidasi)}</td>
                <td className="num" style={{ whiteSpace: 'nowrap' }}>
                  {!t.dibatalkan && (
                    <>
                      <button className="link-btn" onClick={() => { setCorrecting(t); setReason('') }}>
                        Koreksi
                      </button>
                      <button
                        className="link-btn"
                        style={{ color: 'var(--red)', marginLeft: 14 }}
                        onClick={() => { setCancelling(t); setReason('') }}
                      >
                        Batalkan
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          </table>
        </div>
      </section>

      {cancelling && (
        <Modal
          title={`Batalkan ${cancelling.id}`}
          sub="Transaksi tetap tersimpan sebagai riwayat, stok barang dikembalikan."
          onClose={() => setCancelling(null)}
        >
          <label className="field" style={{ marginBottom: 18 }}>
            <span>Alasan pembatalan (wajib)</span>
            <textarea
              className="textarea"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: pelanggan batal beli"
              autoFocus
            />
          </label>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn ghost" onClick={() => setCancelling(null)}>Kembali</button>
            <button className="btn primary" disabled={!reason.trim()} onClick={doCancel}>
              Batalkan transaksi
            </button>
          </div>
        </Modal>
      )}

      {correcting && (
        <CorrectModal
          trx={correcting}
          reason={reason}
          setReason={setReason}
          onClose={() => setCorrecting(null)}
          onSave={doCorrect}
        />
      )}
    </div>
  )
}

function CorrectModal({ trx, reason, setReason, onClose, onSave }) {
  const [items, setItems] = useState(() => trx.items.map((x) => ({ ...x })))
  const total = items.reduce((s, x) => s + x.harga * x.jumlah, 0)
  return (
    <Modal
      title={`Koreksi ${trx.id}`}
      sub="Ubah jumlah item, lalu isi alasan. Perubahan tercatat siapa dan kapan."
      onClose={onClose}
    >
      {items.map((x, i) => (
        <div
          key={x.produkId}
          style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderBottom: '1px solid #f3ecef' }}
        >
          <div style={{ flex: 1 }}>
            <b style={{ fontSize: 13.5 }}>{x.nama}</b>
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>{rp(x.harga)} / {x.satuan}</div>
          </div>
          <span className="qty-ctrl">
            <button
              onClick={() => setItems(items.map((y, j) => (j === i ? { ...y, jumlah: Math.max(0, y.jumlah - 1) } : y)))}
              aria-label="Kurangi"
            >
              <Minus size={14} />
            </button>
            <input
              value={x.jumlah}
              inputMode="numeric"
              onChange={(e) =>
                setItems(items.map((y, j) => (j === i ? { ...y, jumlah: parseInt(e.target.value || '0', 10) } : y)))
              }
              aria-label={`Jumlah ${x.nama}`}
            />
            <button
              onClick={() => setItems(items.map((y, j) => (j === i ? { ...y, jumlah: y.jumlah + 1 } : y)))}
              aria-label="Tambah"
            >
              <Plus size={14} />
            </button>
          </span>
          <b style={{ width: 86, textAlign: 'right', fontSize: 13.5 }}>{rp(x.harga * x.jumlah)}</b>
        </div>
      ))}
      <div className="nota-row" style={{ fontWeight: 800, margin: '12px 0 16px' }}>
        <span>Total baru</span>
        <span>{rp(total)}</span>
      </div>
      <label className="field" style={{ marginBottom: 18 }}>
        <span>Alasan koreksi (wajib)</span>
        <textarea
          className="textarea"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Contoh: jumlah salah ketik"
        />
      </label>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn ghost" onClick={onClose}>Kembali</button>
        <button
          className="btn primary"
          disabled={!reason.trim() || items.every((x) => x.jumlah === 0)}
          onClick={() => onSave(items.filter((x) => x.jumlah > 0))}
        >
          Simpan koreksi
        </button>
      </div>
    </Modal>
  )
}
