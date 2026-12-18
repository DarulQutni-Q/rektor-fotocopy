import { useState } from 'react'
import { Plus, Clock, Lock, DatabaseBackup, Ban, RotateCcw } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { tglSingkat } from '../lib/format.js'
import { Pill, Modal } from '../components/ui.jsx'

const MATRIX = [
  ['Kelola akun pengguna', 'K', '-', '-'],
  ['Kelola produk dan tarif', 'K', '-', 'L'],
  ['Catat pesanan layanan', 'L', 'L', 'C'],
  ['Catat transaksi dan cetak nota', 'L', 'C', '-'],
  ['Batalkan atau koreksi transaksi', 'L', 'C', '-'],
  ['Validasi transaksi', 'K', '-', '-'],
  ['Catat barang masuk', 'L', 'C', '-'],
  ['Lihat sisa stok', 'L', 'L', 'L'],
  ['Catat pengeluaran', 'L', 'C', '-'],
  ['Input kas fisik akhir hari', 'L', 'C', '-'],
  ['Rekap harian', 'L', '-', '-'],
  ['Rekap bulanan, stok, terlaris', 'L', '-', '-'],
]

const SECURITY = [
  { icon: Clock, title: 'Sesi berakhir otomatis', note: 'Setelah 15 menit tanpa aktivitas.' },
  { icon: Lock, title: 'Kata sandi terenkripsi', note: 'Disimpan dalam bentuk hash.' },
  { icon: DatabaseBackup, title: 'Cadangan data harian', note: null },
  { icon: Ban, title: 'Transaksi tidak bisa dihapus', note: 'Pembatalan tersimpan sebagai riwayat.' },
]

export default function Pengguna() {
  const { db, mutate, user, resetDemo, showToast } = useStore()
  const [editing, setEditing] = useState(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const toggleActive = (u) => {
    mutate((d) => {
      const target = d.users.find((x) => x.id === u.id)
      target.aktif = !target.aktif
    })
    showToast(
      u.aktif
        ? `Akun ${u.nama} dinonaktifkan, tidak bisa login lagi.`
        : `Akun ${u.nama} diaktifkan lagi.`,
    )
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 16, alignItems: 'start' }}>
      <div style={{ display: 'grid', gap: 16 }}>
        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Akun pengguna</h2>
            <button className="btn primary small" onClick={() => setEditing('baru')}>
              <Plus size={15} /> Tambah akun
            </button>
          </div>
          <div style={{ padding: '6px 0 8px' }}>
            {db.users.map((u) => (
              <div
                key={u.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: 13,
                  padding: '13px 22px', borderTop: '1px solid #f3ecef',
                  opacity: u.aktif ? 1 : 0.55,
                }}
              >
                <span className="avatar soft">{u.nama[0]}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{u.nama}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                    {u.username} · {u.peran}
                  </div>
                </div>
                <Pill tone={u.aktif ? 'green' : 'gray'}>{u.aktif ? 'Aktif' : 'Nonaktif'}</Pill>
                <button className="link-btn" onClick={() => setEditing(u)}>
                  Ubah
                </button>
                {u.id !== user.id && (
                  <button
                    className="link-btn"
                    style={{ color: u.aktif ? 'var(--red)' : 'var(--green)' }}
                    onClick={() => toggleActive(u)}
                  >
                    {u.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="card card-pad">
          <h2 className="card-title" style={{ marginBottom: 14 }}>Keamanan dan cadangan</h2>
          {SECURITY.map((s) => {
            const Icon = s.icon
            return (
              <div key={s.title} style={{ display: 'flex', gap: 12, padding: '9px 0' }}>
                <Icon size={18} color="var(--raspberry)" style={{ flex: '0 0 auto', marginTop: 1 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{s.title}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                    {s.note || `Terakhir: ${tglSingkat(new Date())} · 02:00`}
                  </div>
                </div>
              </div>
            )
          })}
          <div style={{ borderTop: '1px solid #f3ecef', marginTop: 12, paddingTop: 14 }}>
            {confirmReset ? (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>
                  Kembalikan semua data ke data awal demo?
                </span>
                <button
                  className="btn primary small"
                  onClick={() => {
                    resetDemo()
                    setConfirmReset(false)
                    showToast('Data demo sudah direset ke awal.')
                  }}
                >
                  Ya, reset
                </button>
                <button className="btn ghost small" onClick={() => setConfirmReset(false)}>
                  Batal
                </button>
              </div>
            ) : (
              <button className="link-btn" style={{ color: 'var(--muted)' }} onClick={() => setConfirmReset(true)}>
                <RotateCcw size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
                Reset data demo
              </button>
            )}
          </div>
        </section>
      </div>

      <section className="card" style={{ overflow: 'hidden' }}>
        <div className="card-head">
          <h2 className="card-title">Matriks hak akses</h2>
        </div>
        <table className="tbl" style={{ marginTop: 8 }}>
          <thead>
            <tr>
              <th>Fungsi</th>
              <th style={{ textAlign: 'center' }}>Owner</th>
              <th style={{ textAlign: 'center' }}>Kasir</th>
              <th style={{ textAlign: 'center' }}>Operator</th>
            </tr>
          </thead>
          <tbody>
            {MATRIX.map((row) => (
              <tr key={row[0]}>
                <td style={{ fontWeight: 600, fontSize: 13.5 }}>{row[0]}</td>
                {row.slice(1).map((cell, i) => (
                  <td key={i} style={{ textAlign: 'center' }}>
                    {cell === '-' ? (
                      <span style={{ color: 'var(--faint)' }}>-</span>
                    ) : (
                      <Pill tone={cell === 'K' ? 'pink' : cell === 'C' ? 'amber' : 'gray'}>
                        {cell}
                      </Pill>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ padding: '13px 22px', color: 'var(--muted)', fontSize: 12.5, borderTop: '1px solid #f3ecef' }}>
          K = Kelola · C = Catat · L = Lihat · - = tanpa akses
        </div>
      </section>

      {editing && (
        <UserModal
          account={editing === 'baru' ? null : editing}
          onClose={() => setEditing(null)}
          onDone={(msg) => { setEditing(null); showToast(msg) }}
        />
      )}
    </div>
  )
}

function UserModal({ account, onClose, onDone }) {
  const { db, mutate } = useStore()
  const [nama, setNama] = useState(account?.nama || '')
  const [username, setUsername] = useState(account?.username || '')
  const [peran, setPeran] = useState(account?.peran || 'Operator')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const save = () => {
    if (!nama.trim()) return setError('Nama wajib diisi.')
    if (!username.trim()) return setError('Username wajib diisi.')
    const dupe = db.users.some(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.id !== account?.id,
    )
    if (dupe) return setError('Username sudah dipakai akun lain.')
    if (!account && password.length < 6) {
      return setError('Kata sandi minimal 6 karakter.')
    }
    if (account && password && password.length < 6) {
      return setError('Kata sandi baru minimal 6 karakter.')
    }
    mutate((d) => {
      if (account) {
        const u = d.users.find((x) => x.id === account.id)
        u.nama = nama.trim()
        u.username = username.trim()
        u.peran = peran
        if (password) u.password = password
      } else {
        d.users.push({
          id: 'u' + Date.now(),
          nama: nama.trim(),
          username: username.trim(),
          password,
          peran,
          aktif: true,
        })
      }
    })
    onDone(account ? `Akun ${nama.trim()} diperbarui.` : `Akun ${nama.trim()} ditambahkan.`)
  }

  return (
    <Modal
      title={account ? `Ubah akun ${account.nama}` : 'Tambah akun'}
      sub="Akun tidak dihapus, cukup dinonaktifkan bila sudah tidak dipakai."
      onClose={onClose}
    >
      {error && <div className="form-error">{error}</div>}
      <label className="field" style={{ marginBottom: 14 }}>
        <span>Nama</span>
        <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} autoFocus />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
        <label className="field">
          <span>Username</span>
          <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label className="field">
          <span>Peran</span>
          <select className="select" value={peran} onChange={(e) => setPeran(e.target.value)}>
            <option>Owner</option>
            <option>Kasir</option>
            <option>Operator</option>
          </select>
        </label>
      </div>
      <label className="field" style={{ marginBottom: 18 }}>
        <span>{account ? 'Kata sandi baru (kosongkan bila tidak diubah)' : 'Kata sandi'}</span>
        <input
          className="input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••"
        />
      </label>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn ghost" onClick={onClose}>Batal</button>
        <button className="btn primary" onClick={save}>
          {account ? 'Simpan perubahan' : 'Tambah akun'}
        </button>
      </div>
    </Modal>
  )
}
