import { useMemo, useState } from 'react'
import { FileDown, FileSpreadsheet, Printer } from 'lucide-react'
import { useStore, counted } from '../lib/store.jsx'
import { rp, dateKey, tglSingkat, namaBulan } from '../lib/format.js'
import { Pill, Empty, stockPill } from '../components/ui.jsx'

const TABS = [
  { key: 'harian', label: 'Rekap harian' },
  { key: 'bulanan', label: 'Rekap bulanan' },
  { key: 'stok', label: 'Laporan stok' },
  { key: 'terlaris', label: 'Produk terlaris' },
]

function downloadCsv(filename, rows) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
    .join('\r\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function Laporan() {
  const { db, showToast } = useStore()
  const now = new Date()
  const [tab, setTab] = useState('harian')
  const [from, setFrom] = useState(dateKey(new Date(now.getFullYear(), now.getMonth(), 1)))
  const [to, setTo] = useState(dateKey(now))
  const [applied, setApplied] = useState({ from, to })

  const inPeriod = (iso) => {
    const key = dateKey(iso)
    return key >= applied.from && key <= applied.to
  }

  const data = useMemo(() => {
    const trxs = db.transactions.filter((t) => inPeriod(t.waktu))
    const exps = db.expenses.filter((e) => inPeriod(e.tanggal))
    const pemasukan = trxs.filter(counted).reduce((s, t) => s + t.total, 0)
    const pengeluaran = exps.reduce((s, e) => s + e.nominal, 0)

    // rekap per hari
    const byDay = new Map()
    trxs.forEach((t) => {
      const key = dateKey(t.waktu)
      const row = byDay.get(key) || { key, count: 0, masuk: 0, keluar: 0 }
      row.count += 1
      if (counted(t)) row.masuk += t.total
      byDay.set(key, row)
    })
    exps.forEach((e) => {
      const key = dateKey(e.tanggal)
      const row = byDay.get(key) || { key, count: 0, masuk: 0, keluar: 0 }
      row.keluar += e.nominal
      byDay.set(key, row)
    })
    const daily = [...byDay.values()].sort((a, b) => b.key.localeCompare(a.key))

    // rekap per bulan
    const byMonth = new Map()
    trxs.forEach((t) => {
      const key = dateKey(t.waktu).slice(0, 7)
      const row = byMonth.get(key) || { key, count: 0, masuk: 0, keluar: 0 }
      row.count += 1
      if (counted(t)) row.masuk += t.total
      byMonth.set(key, row)
    })
    exps.forEach((e) => {
      const key = dateKey(e.tanggal).slice(0, 7)
      const row = byMonth.get(key) || { key, count: 0, masuk: 0, keluar: 0 }
      row.keluar += e.nominal
      byMonth.set(key, row)
    })
    const monthly = [...byMonth.values()].sort((a, b) => b.key.localeCompare(a.key))

    // terlaris
    const byProduct = new Map()
    trxs.filter(counted).forEach((t) =>
      t.items.forEach((x) => {
        const row = byProduct.get(x.nama) || { nama: x.nama, jumlah: 0, satuan: x.satuan, total: 0 }
        row.jumlah += x.jumlah
        row.total += x.subtotal
        byProduct.set(x.nama, row)
      }),
    )
    const best = [...byProduct.values()].sort((a, b) => b.total - a.total)

    const mutations = db.mutations
      .filter((m) => inPeriod(m.tanggal))
      .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))

    return { pemasukan, pengeluaran, daily, monthly, best, mutations }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, applied])

  const apply = () => {
    if (from > to) {
      showToast('Tanggal awal tidak boleh lewat tanggal akhir.')
      return
    }
    setApplied({ from, to })
    showToast('Periode laporan diterapkan.')
  }

  const exportCsv = () => {
    const label = `${applied.from}_sampai_${applied.to}`
    if (tab === 'harian') {
      downloadCsv(`rekap-harian-${label}.csv`, [
        ['Tanggal', 'Transaksi', 'Pemasukan', 'Pengeluaran', 'Selisih'],
        ...data.daily.map((r) => [tglSingkat(r.key), r.count, r.masuk, r.keluar, r.masuk - r.keluar]),
      ])
    } else if (tab === 'bulanan') {
      downloadCsv(`rekap-bulanan-${label}.csv`, [
        ['Bulan', 'Transaksi', 'Pemasukan', 'Pengeluaran', 'Selisih'],
        ...data.monthly.map((r) => [namaBulan(r.key + '-01'), r.count, r.masuk, r.keluar, r.masuk - r.keluar]),
      ])
    } else if (tab === 'stok') {
      downloadCsv(`laporan-stok-${label}.csv`, [
        ['Barang', 'Satuan', 'Sisa', 'Stok minimum', 'Status'],
        ...db.products
          .filter((p) => p.stok != null)
          .map((p) => [p.nama, p.satuan, p.stok, p.stokMin, p.stok === 0 ? 'Habis' : p.stok <= p.stokMin ? 'Menipis' : 'Aman']),
        [],
        ['Tanggal', 'Barang', 'Jenis', 'Jumlah', 'Keterangan'],
        ...data.mutations.map((m) => [tglSingkat(m.tanggal), m.nama, m.jenis, m.jumlah, m.keterangan]),
      ])
    } else {
      downloadCsv(`produk-terlaris-${label}.csv`, [
        ['Produk atau layanan', 'Jumlah terjual', 'Satuan', 'Total penjualan'],
        ...data.best.map((r) => [r.nama, r.jumlah, r.satuan, r.total]),
      ])
    }
    showToast('File Excel (CSV) terunduh.')
  }

  const chartDays = [...data.daily].slice(0, 14).reverse()
  const chartMax = Math.max(1, ...chartDays.map((r) => Math.max(r.masuk, r.keluar)))
  const bestMax = Math.max(1, ...data.best.map((r) => r.total))

  return (
    <div>
      <div className="no-print" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginLeft: 'auto' }}>
          <span style={{ color: 'var(--muted)', fontSize: 13, fontWeight: 600 }}>Periode</span>
          <input className="input" type="date" style={{ width: 160 }} value={from} onChange={(e) => setFrom(e.target.value)} />
          <span style={{ color: 'var(--muted)', fontSize: 13 }}>sampai</span>
          <input className="input" type="date" style={{ width: 160 }} value={to} onChange={(e) => setTo(e.target.value)} />
          <button className="btn soft" onClick={apply}>Terapkan</button>
        </div>
      </div>

      <div className="no-print" style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <button className="btn ghost small" onClick={() => window.print()}>
          <FileDown size={15} /> Ekspor PDF
        </button>
        <button className="btn ghost small" onClick={exportCsv}>
          <FileSpreadsheet size={15} /> Ekspor Excel
        </button>
        <button className="btn ghost small" onClick={() => window.print()}>
          <Printer size={15} /> Cetak
        </button>
        <span style={{ color: 'var(--muted)', fontSize: 12.5, alignSelf: 'center' }}>
          Periode {tglSingkat(applied.from)} sampai {tglSingkat(applied.to)}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 16 }}>
        <div className="card card-pad">
          <span className="stat-label">Pemasukan</span>
          <div className="stat-value">{rp(data.pemasukan)}</div>
        </div>
        <div className="card card-pad">
          <span className="stat-label">Pengeluaran</span>
          <div className="stat-value">{rp(data.pengeluaran)}</div>
        </div>
        <div className="card card-pad">
          <span className="stat-label">Selisih</span>
          <div className="stat-value" style={{ color: data.pemasukan - data.pengeluaran >= 0 ? 'var(--green)' : 'var(--red)' }}>
            {rp(data.pemasukan - data.pengeluaran)}
          </div>
        </div>
      </div>

      {tab === 'harian' && (
        <>
          <section className="card" style={{ overflow: 'hidden', marginBottom: 16 }}>
            <div className="card-head"><h2 className="card-title">Rekap harian</h2></div>
            <table className="tbl" style={{ marginTop: 8 }}>
              <thead>
                <tr><th>Tanggal</th><th className="num">Transaksi</th><th className="num">Pemasukan</th><th className="num">Pengeluaran</th><th className="num">Selisih</th></tr>
              </thead>
              <tbody>
                {data.daily.slice(0, 10).map((r) => (
                  <tr key={r.key}>
                    <td style={{ fontWeight: 600 }}>{tglSingkat(r.key)}</td>
                    <td className="num">{r.count}</td>
                    <td className="num" style={{ fontWeight: 700 }}>{rp(r.masuk)}</td>
                    <td className="num">{rp(r.keluar)}</td>
                    <td className="num" style={{ fontWeight: 700, color: r.masuk - r.keluar >= 0 ? 'var(--green)' : 'var(--red)' }}>
                      {rp(r.masuk - r.keluar)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.daily.length === 0 && <Empty>Tidak ada data di periode ini.</Empty>}
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16, alignItems: 'start' }}>
            <section className="card card-pad">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="card-title">Pemasukan dan pengeluaran</h2>
                <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                  <span className="legend-dot" style={{ background: 'var(--raspberry)' }} />Pemasukan
                  <span className="legend-dot" style={{ background: 'var(--amber)', marginLeft: 14 }} />Pengeluaran
                </div>
              </div>
              <div className="bars">
                {chartDays.map((r, i) => (
                  <div className="bar-col" key={r.key}>
                    <div className="bar-pair">
                      <div
                        className={`bar ${i === chartDays.length - 1 ? 'hot' : ''}`}
                        style={{ height: `${Math.max(2, (r.masuk / chartMax) * 100)}%` }}
                        title={`Pemasukan ${rp(r.masuk)}`}
                      />
                      <div
                        className="bar exp"
                        style={{ height: `${Math.max(2, (r.keluar / chartMax) * 100)}%` }}
                        title={`Pengeluaran ${rp(r.keluar)}`}
                      />
                    </div>
                    <span className="bar-label">{new Date(r.key).getDate()}</span>
                  </div>
                ))}
              </div>
            </section>

            <BestList best={data.best.slice(0, 4)} max={bestMax} />
          </div>
        </>
      )}

      {tab === 'bulanan' && (
        <section className="card" style={{ overflow: 'hidden' }}>
          <div className="card-head"><h2 className="card-title">Rekap bulanan</h2></div>
          <table className="tbl" style={{ marginTop: 8 }}>
            <thead>
              <tr><th>Bulan</th><th className="num">Transaksi</th><th className="num">Pemasukan</th><th className="num">Pengeluaran</th><th className="num">Selisih</th></tr>
            </thead>
            <tbody>
              {data.monthly.map((r) => (
                <tr key={r.key}>
                  <td style={{ fontWeight: 600 }}>{namaBulan(r.key + '-01')}</td>
                  <td className="num">{r.count}</td>
                  <td className="num" style={{ fontWeight: 700 }}>{rp(r.masuk)}</td>
                  <td className="num">{rp(r.keluar)}</td>
                  <td className="num" style={{ fontWeight: 700, color: r.masuk - r.keluar >= 0 ? 'var(--green)' : 'var(--red)' }}>
                    {rp(r.masuk - r.keluar)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.monthly.length === 0 && <Empty>Tidak ada data di periode ini.</Empty>}
        </section>
      )}

      {tab === 'stok' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <section className="card" style={{ overflow: 'hidden' }}>
            <div className="card-head"><h2 className="card-title">Sisa stok</h2></div>
            <table className="tbl" style={{ marginTop: 8 }}>
              <thead>
                <tr><th>Barang</th><th>Satuan</th><th className="num">Sisa</th><th className="num">Min</th><th>Status</th></tr>
              </thead>
              <tbody>
                {db.products.filter((p) => p.stok != null).map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.nama}</td>
                    <td style={{ color: 'var(--muted)', textTransform: 'capitalize' }}>{p.satuan}</td>
                    <td className="num" style={{ fontWeight: 800 }}>{p.stok}</td>
                    <td className="num" style={{ color: 'var(--muted)' }}>{p.stokMin}</td>
                    <td>{stockPill(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card" style={{ overflow: 'hidden' }}>
            <div className="card-head">
              <div>
                <h2 className="card-title">Mutasi stok</h2>
                <div className="card-sub">Barang masuk dan keluar di periode terpilih</div>
              </div>
            </div>
            <table className="tbl" style={{ marginTop: 8 }}>
              <thead>
                <tr><th>Tanggal</th><th>Barang</th><th>Jenis</th><th className="num">Jumlah</th><th>Keterangan</th></tr>
              </thead>
              <tbody>
                {data.mutations.slice(0, 15).map((m) => (
                  <tr key={m.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{tglSingkat(m.tanggal)}</td>
                    <td style={{ fontWeight: 600 }}>{m.nama}</td>
                    <td>
                      <Pill tone={m.jenis === 'masuk' ? 'green' : 'amber'}>
                        {m.jenis === 'masuk' ? 'Masuk' : 'Keluar'}
                      </Pill>
                    </td>
                    <td className="num" style={{ fontWeight: 700 }}>
                      {m.jenis === 'masuk' ? '+' : '-'}{m.jumlah}
                    </td>
                    <td style={{ color: 'var(--muted)' }}>{m.keterangan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.mutations.length === 0 && <Empty>Tidak ada mutasi di periode ini.</Empty>}
            {data.mutations.length > 15 && (
              <div style={{ padding: '12px 22px', color: 'var(--muted)', fontSize: 12.5, borderTop: '1px solid #f3ecef' }}>
                Menampilkan 15 terbaru dari {data.mutations.length} mutasi. Ekspor Excel untuk semuanya.
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'terlaris' && <BestList best={data.best.slice(0, 10)} max={bestMax} full />}
    </div>
  )
}

function BestList({ best, max, full }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">Produk dan layanan terlaris</h2>
      </div>
      <div style={{ padding: '10px 22px 18px' }}>
        {best.length === 0 && <Empty>Tidak ada penjualan di periode ini.</Empty>}
        {best.map((r, i) => (
          <div key={r.nama} style={{ padding: '9px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 6 }}>
              <span style={{ fontWeight: 600, fontSize: 13.5 }}>
                {full && <span style={{ color: 'var(--faint)', marginRight: 8 }}>{i + 1}.</span>}
                {r.nama}
                {full && (
                  <span style={{ color: 'var(--muted)', fontWeight: 400 }}>
                    {' '}· {r.jumlah} {r.satuan} terjual
                  </span>
                )}
              </span>
              <b style={{ fontSize: 13.5 }}>{rp(r.total)}</b>
            </div>
            <div className="progress">
              <div
                style={{
                  width: `${Math.round((r.total / max) * 100)}%`,
                  background: i === 0 ? 'var(--raspberry)' : 'var(--pink-tint-2)',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
