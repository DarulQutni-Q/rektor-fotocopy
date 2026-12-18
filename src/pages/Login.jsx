import { useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'

const QUICK = [
  { nama: 'Mahrujal', peran: 'Owner', username: 'mahrujal' },
  { nama: 'Pita', peran: 'Kasir', username: 'pita' },
  { nama: 'Aan', peran: 'Operator', username: 'aan' },
]

function Sheet({ className, head, headColor, lineColor, widths }) {
  return (
    <div className={`sheet ${className}`}>
      <div className="sheet-head" style={{ color: headColor }}>{head}</div>
      <div className="lines">
        {widths.map((w, i) => (
          <div key={i} style={{ width: `${w}%`, background: lineColor }} />
        ))}
      </div>
    </div>
  )
}

export default function Login() {
  const { login } = useStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const passwordRef = useRef(null)

  const submit = (e) => {
    e.preventDefault()
    const err = login(username, password)
    if (err) setError(err)
  }

  const pickQuick = (u) => {
    setUsername(u)
    setError('')
    passwordRef.current?.focus()
  }

  return (
    <div className="login-shell">
      <section className="login-brand">
        <div className="brand" style={{ padding: 0 }}>
          <div className="brand-tile">R</div>
          <div className="brand-name">Rektor Fotocopy</div>
        </div>

        <div className="login-sheets" aria-hidden="true">
          <Sheet
            className="a"
            head="Pesanan"
            headColor="#9c2750"
            lineColor="#e3b7c6"
            widths={[82, 64, 74, 48, 70, 56]}
          />
          <Sheet
            className="b"
            head="Nota"
            headColor="#b8325f"
            lineColor="#eadfe4"
            widths={[88, 70, 78, 52, 84, 60, 72]}
          />
          <Sheet
            className="c"
            head="Stok"
            headColor="#96660f"
            lineColor="#ecc9a8"
            widths={[76, 58, 84, 64, 46, 68]}
          />
        </div>

        <div className="login-hero">
          <h1>
            Catat tiap lembar,
            <br />
            <span className="amber">hitung tiap rupiah.</span>
          </h1>
          <p>
            Penjualan, pesanan, stok, dan pengeluaran tercatat satu per satu.
            Rekap harian dan bulanan terbentuk otomatis.
          </p>
        </div>
      </section>

      <section className="login-side">
        <div style={{ width: '100%', maxWidth: 420 }}>
          <form className="login-card" onSubmit={submit}>
            <h1>Masuk</h1>
            {error && <div className="form-error">{error}</div>}
            <label className="field" style={{ marginBottom: 16 }}>
              <span>Username</span>
              <input
                className="input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="mahrujal"
                autoComplete="username"
                autoFocus
              />
            </label>
            <label className="field" style={{ marginBottom: 22 }}>
              <span>Kata sandi</span>
              <input
                ref={passwordRef}
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                autoComplete="current-password"
              />
            </label>
            <button className="btn primary block" type="submit">
              Masuk
            </button>

            <div className="quick-accounts">
              {QUICK.map((q) => (
                <button
                  key={q.username}
                  type="button"
                  className="quick-account"
                  onClick={() => pickQuick(q.username)}
                >
                  <span className="avatar soft">{q.nama[0]}</span>
                  <b>{q.nama}</b>
                  <span>{q.peran}</span>
                </button>
              ))}
            </div>
          </form>
          <div className="login-foot">
            Sesi berakhir otomatis setelah 15 menit tanpa aktivitas.
          </div>
        </div>
      </section>
    </div>
  )
}
