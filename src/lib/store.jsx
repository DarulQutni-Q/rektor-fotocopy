import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { buildSeed } from './seed.js'
import { dateKey } from './format.js'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabaseConfig.js'

const DB_KEY = 'rektor-fotocopy-db-v2'
const SESSION_KEY = 'rektor-fotocopy-session'

// Config kosong = mode lokal, persis kayak sebelum ada database.
// Kalau terisi, seluruh state disimpan sebagai satu baris JSON di
// tabel rektor_state biar nyambung antar perangkat.
const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null

// Penanda tulisan sendiri di dalam data, biar event realtime dari
// tulisan kita tidak diterapkan balik ke state.
const CLIENT_ID = Math.random().toString(36).slice(2)

function stripMarker(data) {
  const { _client, ...clean } = data
  return clean
}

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
  // Selama ambil data pertama dari Supabase, halaman belum ditampilkan,
  // jadi tidak ada mutate yang bisa menimpa data remote sebelum termuat.
  const [loading, setLoading] = useState(!!supabase)
  const [connected, setConnected] = useState(false)
  const remoteReady = useRef(false)
  const skipUpsert = useRef(false)
  const upsertTimer = useRef(null)
  const dbRef = useRef(db)
  dbRef.current = db

  const user = db.users.find((u) => u.id === userId && u.aktif) || null

  const pushRemote = useCallback(async (data) => {
    const { error } = await supabase.from('rektor_state').upsert({
      id: 1,
      data: { ...data, _client: CLIENT_ID },
      updated_at: new Date().toISOString(),
    })
    setConnected(!error)
  }, [])

  // Cache lokal selalu ditulis. Ke Supabase cuma kalau sudah tersambung,
  // di-debounce biar ketikan beruntun tidak jadi banyak request.
  useEffect(() => {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
    if (!remoteReady.current) return
    if (skipUpsert.current) {
      skipUpsert.current = false
      return
    }
    clearTimeout(upsertTimer.current)
    upsertTimer.current = setTimeout(() => pushRemote(dbRef.current), 500)
  }, [db, pushRemote])

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    let channel = null

    const applyRemote = (data) => {
      skipUpsert.current = true
      setDb(stripMarker(data))
    }

    ;(async () => {
      try {
        // Batas 4 detik buat seluruh ambil data pertama. Lewat itu atau
        // error, jatuh ke data lokal biar demo tidak pernah nyangkut.
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 4000)
        try {
          const { data: row, error } = await supabase
            .from('rektor_state')
            .select('data')
            .eq('id', 1)
            .maybeSingle()
            .abortSignal(controller.signal)
          if (error) throw error
          if (row?.data?.users) {
            if (!cancelled) applyRemote(row.data)
          } else {
            // Baris belum ada, isi seed yang sama kayak mode lokal.
            // ignoreDuplicates: kalau perangkat lain duluan ngisi,
            // yang dipakai punya dia, makanya ambil ulang setelahnya.
            const seed = buildSeed()
            const { error: upErr } = await supabase
              .from('rektor_state')
              .upsert(
                {
                  id: 1,
                  data: { ...seed, _client: CLIENT_ID },
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'id', ignoreDuplicates: true },
              )
              .abortSignal(controller.signal)
            if (upErr) throw upErr
            const { data: row2, error: err2 } = await supabase
              .from('rektor_state')
              .select('data')
              .eq('id', 1)
              .maybeSingle()
              .abortSignal(controller.signal)
            if (err2) throw err2
            if (!cancelled) applyRemote(row2?.data?.users ? row2.data : seed)
          }
        } finally {
          clearTimeout(timer)
        }
        if (cancelled) return
        remoteReady.current = true
        setConnected(true)
        channel = supabase
          .channel('rektor-state')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'rektor_state', filter: 'id=eq.1' },
            (payload) => {
              const data = payload.new?.data
              if (!data?.users || data._client === CLIENT_ID) return
              applyRemote(data)
            },
          )
          .subscribe()
      } catch {
        // Supabase tidak terjangkau, lanjut pakai data lokal sesi ini.
        if (!cancelled) setConnected(false)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
      if (channel) supabase.removeChannel(channel)
    }
  }, [])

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

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="brand-tile">R</div>
        <p>Memuat data...</p>
      </div>
    )
  }

  return (
    <StoreContext.Provider
      value={{
        db,
        mutate,
        user,
        login,
        logout,
        resetDemo,
        toast,
        showToast,
        dbStatus: connected ? 'remote' : 'local',
      }}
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
