import {
  LayoutDashboard,
  BadgeCheck,
  FileBarChart,
  Tags,
  Boxes,
  Users,
  ShoppingCart,
  PackagePlus,
  Wallet,
  ClipboardList,
  LogOut,
  CheckCircle2,
} from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { tglPanjang } from '../lib/format.js'

export const MENUS = {
  Owner: [
    { key: 'beranda', label: 'Beranda', icon: LayoutDashboard },
    { key: 'validasi', label: 'Validasi transaksi', icon: BadgeCheck },
    { key: 'laporan', label: 'Laporan', icon: FileBarChart },
    { key: 'produk', label: 'Produk dan tarif', icon: Tags },
    { key: 'stok', label: 'Stok', icon: Boxes },
    { key: 'pengguna', label: 'Pengguna', icon: Users },
  ],
  Kasir: [
    { key: 'kasir', label: 'Kasir', icon: ShoppingCart },
    { key: 'stok', label: 'Stok dan barang masuk', icon: PackagePlus },
    { key: 'pengeluaran', label: 'Pengeluaran dan kas', icon: Wallet },
  ],
  Operator: [
    { key: 'pesanan', label: 'Pesanan layanan', icon: ClipboardList },
    { key: 'stok', label: 'Stok', icon: Boxes },
  ],
}

export function Layout({ page, setPage, title, sub, children }) {
  const { db, user, logout, toast } = useStore()
  const menu = MENUS[user.peran]
  const waiting = db.transactions.filter(
    (t) => t.statusValidasi === 'belum' && !t.dibatalkan,
  ).length

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-tile">R</div>
          <div>
            <div className="brand-name">Rektor Fotocopy</div>
            <div className="brand-sub">Pencatatan dan laporan</div>
          </div>
        </div>

        <div className="menu-label">Menu {user.peran}</div>
        <nav>
          {menu.map((m) => {
            const Icon = m.icon
            return (
              <button
                key={m.key}
                className={`menu-item ${page === m.key ? 'active' : ''}`}
                onClick={() => setPage(m.key)}
              >
                <Icon size={18} />
                {m.label}
                {m.key === 'validasi' && waiting > 0 && (
                  <span className="menu-badge">{waiting}</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-foot">
          <div className="avatar">{user.nama[0]}</div>
          <div className="who">
            <b>{user.nama}</b>
            <span>{user.peran}</span>
          </div>
          <button className="logout-btn" onClick={logout} title="Keluar" aria-label="Keluar">
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <main className="content">
        <div className="content-inner">
          <div className="page-head">
            <div>
              <h1>{title}</h1>
              {sub && <div className="sub">{sub}</div>}
            </div>
            <div className="head-meta">
              {tglPanjang(new Date())}
              <br />
              <b>
                {user.nama} · {user.peran}
              </b>
            </div>
          </div>
          {children}
        </div>
      </main>

      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </div>
  )
}
