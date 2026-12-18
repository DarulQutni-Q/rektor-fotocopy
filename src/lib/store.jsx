import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { buildSeed } from './seed.js'
import { dateKey } from './format.js'

const DB_KEY = 'rektor-fotocopy-db-v2'
const SESSION_KEY = 'rektor-fotocopy-session'

const StoreContext = createContext(null)

function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // data rusak, mulai dari seed lagi
  }
  const seed = buildSeed()
  localStorage.setItem(DB_KEY, JSON.stringify(seed))
  return seed
}

export function StoreProvider({ children }) {
  const [db, setDb] = useState(loadDb)
  const [userId, setUserId] = useState(() => localStorage.getItem(SESSION_KEY))
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  const user = db.users.find((u) => u.id === userId && u.aktif) || null

  useEffect(() => {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  }, [db])

  // sesi berakhir setelah 15 menit tanpa aktivitas (DR-03)
  useEffect(() => {
    if (!user) return
    let timer
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        setUserId(null)
        localStorage.removeItem(SESSION_KEY)
      }, 15 * 60 * 1000)
    }
    const events = ['pointerdown', 'keydown']
    events.forEach((e) => window.addEventListener(e, reset))
    reset()
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [user])

  const mutate = useCallback((fn) => {
    setDb((prev) => {
      const draft = structuredClone(prev)
      fn(draft)
      return draft
    })
  }, [])

  const showToast = useCallback((msg) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 3400)
  }, [])

  const login = useCallback(
    (username, password) => {
      const found = db.users.find(
        (u) => u.username.toLowerCase() === username.trim().toLowerCase(),
      )
      if (!found || found.password !== password) {
        return 'Username atau kata sandi salah. Coba periksa lagi.'
      }
      if (!found.aktif) {
        return 'Akun ini sudah dinonaktifkan. Hubungi Owner.'
      }
      setUserId(found.id)
      localStorage.setItem(SESSION_KEY, found.id)
      return null
    },
    [db.users],
  )

  const logout = useCallback(() => {
    setUserId(null)
    localStorage.removeItem(SESSION_KEY)
  }, [])

  const resetDemo = useCallback(() => {
    const seed = buildSeed()
    setDb(seed)
    localStorage.setItem(DB_KEY, JSON.stringify(seed))
  }, [])

  return (
    <StoreContext.Provider
      value={{ db, mutate, user, login, logout, resetDemo, toast, showToast }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export const useStore = () => useContext(StoreContext)

// ---- turunan data yang dipakai banyak halaman ----

export const counted = (t) => !t.dibatalkan && t.statusValidasi !== 'ditolak'

export function omzetOn(db, dayOffset) {
  const target = new Date()
  target.setDate(target.getDate() - dayOffset)
  const key = dateKey(target)
  const rows = db.transactions.filter((t) => dateKey(t.waktu) === key)
  return {
    count: rows.length,
    total: rows.filter(counted).reduce((s, t) => s + t.total, 0),
    tunai: rows
      .filter((t) => counted(t) && t.metode === 'Tunai')
      .reduce((s, t) => s + t.total, 0),
  }
}

export function monthStats(db) {
  const now = new Date()
  const inMonth = (iso) => {
    const d = new Date(iso)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }
  const omzet = db.transactions
    .filter((t) => counted(t) && inMonth(t.waktu))
    .reduce((s, t) => s + t.total, 0)
  const expenses = db.expenses.filter((e) => inMonth(e.tanggal))
  return {
    omzet,
    pengeluaran: expenses.reduce((s, e) => s + e.nominal, 0),
    pembelianStok: expenses
      .filter((e) => e.kategori === 'Pembelian stok')
      .reduce((s, e) => s + e.nominal, 0),
    operasional: expenses
      .filter((e) => e.kategori === 'Operasional')
      .reduce((s, e) => s + e.nominal, 0),
  }
}

export function stockWarnings(db) {
  return db.products
    .filter((p) => p.stok != null && p.stok <= p.stokMin)
    .sort((a, b) => a.stok - b.stok)
}
