import { useMemo, useState } from 'react'
import { useStore, omzetOn, monthStats } from '../lib/store.jsx'
import { rp, dateKey, tglSingkat } from '../lib/format.js'
import { Pill, MoneyInput, Empty } from '../components/ui.jsx'

export default function Pengeluaran() {
  const { db, mutate, user, showToast } = useStore()
  const today = omzetOn(db, 0)
  const month = monthStats(db)

  const [tanggal, setTanggal] = useState(dateKey(new Date()))
  const [kategori, setKategori] = useState('Operasional')
  const [keterangan, setKeterangan] = useState('')
  const [nominal, setNominal] = useState(0)
  const [error, setError] = useState('')

  const savedCash = db.cashCounts.find((c) => dateKey(c.tanggal) === dateKey(new Date()))
  const [fisik, setFisik] = useState(savedCash ? savedCash.fisik : 0)
  const selisih = fisik - today.tunai

  const monthExpenses = useMemo(() => {
    const now = new Date()
    return db.expenses
      .filter((e) => {
        const d = new Date(e.tanggal)
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      })
      .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
  }, [db.expenses])

  const submitExpense = (e) => {
    e.preventDefault()
    if (!keterangan.trim()) {
      setError('Keterangan wajib diisi.')
      return
    }
    if (!nominal || nominal < 1) {
      setError('Nominal wajib diisi.')
      return
    }
    mutate((d) => {
      d.counters.exp += 1
      d.expenses.unshift({
        id: 'EXP-' + String(d.counters.exp).padStart(3, '0'),
        tanggal: new Date(tanggal + 'T12:00:00').toISOString(),
        kategori,
        keterangan: keterangan.trim(),
        nominal,
        oleh: user.nama,
      })
    })
    setKeterangan('')
    setNominal(0)
    setError('')
    showToast('Pengeluaran tercatat.')
  }

  const saveCash = () => {
    mutate((d) => {
      const key = dateKey(new Date())
      const existing = d.cashCounts.find((c) => dateKey(c.tanggal) === key)
      const row = {
        id: existing ? existing.id : 'KAS-' + String(d.cashCounts.length + 1).padStart(3, '0'),
        tanggal: new Date().toISOString(),
        tercatat: today.tunai,
        fisik,
        selisih,
        oleh: user.nama,
        waktu: new Date().toISOString(),
      }
      if (existing) Object.assign(existing, row)
      else d.cashCounts.unshift(row)
    })
    showToast(
      selisih === 0
        ? 'Kas fisik cocok dengan catatan.'
        : `Kas fisik tersimpan, selisih ${selisih < 0 ? '-' : '+'}${rp(Math.abs(selisih))}.`,
    )
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16, alignItems: 'start' }}>
        <form className="card card-pad" onSubmit={submitExpense}>
          <h2 className="card-title" style={{ marginBottom: 18 }}>Catat pengeluaran</h2>
          {error && <div className="form-error">{error}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <label className="field">
              <span>Tanggal</span>
              <input className="input" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
            </label>
            <label className="field">
              <span>Kategori</span>
              <select className="select" value={kategori} onChange={(e) => setKategori(e.target.value)}>
                <option>Operasional</option>
                <option>Pembelian stok</option>
              </select>
            </label>
          </div>
          <label className="field" style={{ marginBottom: 14 }}>
            <span>Keterangan</span>
            <input
              className="input"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Tinta printer"
            />
          </label>
          <label className="field" style={{ marginBottom: 18 }}>
            <span>Nominal</span>
            <MoneyInput value={nominal} onChange={setNominal} />
          </label>
          <button className="btn primary block" type="submit">
            Simpan pengeluaran
          </button>
          <p style={{ color: 'var(--muted)', fontSize: 12.5, margin: '12px 0 0', textAlign: 'center' }}>
            Kategori: pembelian stok atau operasional.
          </p>
        </form>

        <section className="card card-pad">
          <h2 className="card-title" style={{ marginBottom: 18 }}>Kas fisik akhir hari</h2>
          <div className="nota-row" style={{ marginBottom: 14 }}>
            <span style={{ color: 'var(--muted)' }}>Tunai tercatat hari ini</span>
            <b style={{ fontSize: 16 }}>{rp(today.tunai)}</b>
          </div>
          <label className="field" style={{ marginBottom: 16 }}>
            <span>Uang tunai di laci</span>
            <MoneyInput value={fisik} onChange={setFisik} placeholder="Hitung uang di laci" />
          </label>
          <div className="nota-row" style={{ alignItems: 'center' }}>
            <span style={{ color: 'var(--muted)' }}>Selisih</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <b
                style={{
                  fontSize: 17,
                  color: fisik === 0 ? 'var(--faint)' : selisih === 0 ? 'var(--green)' : selisih < 0 ? 'var(--red)' : '#b97a14',
                }}
              >
                {fisik === 0 ? rp(0) : `${selisih < 0 ? '-' : selisih > 0 ? '+' : ''}${rp(Math.abs(selisih))}`}
              </b>
              {fisik > 0 && (
                <Pill tone={selisih === 0 ? 'green' : selisih < 0 ? 'red' : 'amber'}>
                  {selisih === 0 ? 'Cocok' : selisih < 0 ? 'Kurang' : 'Lebih'}
                </Pill>
              )}
            </span>
          </div>
          {fisik > 0 && selisih !== 0 && (
            <p style={{ color: 'var(--muted)', fontSize: 12.5, margin: '10px 0 0' }}>
              {selisih < 0
                ? 'Uang di laci kurang dari catatan penjualan. Periksa nota atau kembalian.'
                : 'Uang di laci lebih dari catatan penjualan. Mungkin ada transaksi yang belum tercatat.'}
            </p>
          )}
          {savedCash && (
            <p style={{ color: 'var(--muted)', fontSize: 12.5, margin: '10px 0 0' }}>
              Sudah diinput {savedCash.oleh} hari ini. Input ulang akan memperbarui catatan.
            </p>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 10, marginTop: 18 }}>
            <button className="btn ghost" onClick={() => setFisik(0)}>
              Ulangi
            </button>
            <button className="btn primary" disabled={fisik <= 0} onClick={saveCash}>
              Hitung dan simpan
            </button>
          </div>
        </section>
      </div>

      <section className="card" style={{ overflow: 'hidden' }}>
        <div className="card-head">
          <h2 className="card-title">Pengeluaran bulan ini</h2>
          <span style={{ fontWeight: 800 }}>Total {rp(month.pengeluaran)}</span>
        </div>
        <table className="tbl" style={{ marginTop: 8 }}>
          <thead>
            <tr>
              <th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Dicatat</th><th className="num">Nominal</th>
            </tr>
          </thead>
          <tbody>
            {monthExpenses.map((e) => (
              <tr key={e.id}>
                <td style={{ whiteSpace: 'nowrap' }}>{tglSingkat(e.tanggal)}</td>
                <td>
                  <Pill tone={e.kategori === 'Pembelian stok' ? 'pink' : 'violet'}>{e.kategori}</Pill>
                </td>
                <td>{e.keterangan}</td>
                <td style={{ color: 'var(--muted)' }}>{e.oleh}</td>
                <td className="num" style={{ fontWeight: 700 }}>{rp(e.nominal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {monthExpenses.length === 0 && <Empty>Belum ada pengeluaran bulan ini.</Empty>}
      </section>
    </div>
  )
}
