import { useEffect, useState } from 'react'
import { StoreProvider, useStore } from './lib/store.jsx'
import { greeting } from './lib/format.js'
import { Layout, MENUS } from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Beranda from './pages/Beranda.jsx'
import Kasir from './pages/Kasir.jsx'
import Nota from './pages/Nota.jsx'
import Pesanan from './pages/Pesanan.jsx'
import Validasi from './pages/Validasi.jsx'
import Stok from './pages/Stok.jsx'
import Pengeluaran from './pages/Pengeluaran.jsx'
import Produk from './pages/Produk.jsx'
import Laporan from './pages/Laporan.jsx'
import Pengguna from './pages/Pengguna.jsx'

const HEADS = {
  beranda: (user) => [`${greeting()}, ${user.nama}`, 'Ringkasan usaha hari ini'],
  validasi: () => ['Validasi transaksi', 'Periksa transaksi yang dicatat kasir hari ini'],
  laporan: () => ['Laporan', 'Rekap pemasukan dan pengeluaran per periode'],
  produk: () => ['Produk dan tarif', 'Atur harga barang dan tarif layanan sendiri'],
  pengguna: () => ['Pengguna dan hak akses', 'Atur siapa yang boleh melihat dan mengubah data'],
  kasir: () => ['Kasir', 'Catat penjualan dengan cepat · harga terisi otomatis'],
  nota: () => ['Nota transaksi', 'Transaksi sudah tersimpan'],
  pengeluaran: () => ['Pengeluaran dan kas', 'Catat biaya dan cocokkan uang di laci dengan catatan'],
  pesanan: () => ['Pesanan layanan', 'Catat pesanan pelanggan, lalu ubah statusnya sampai diambil'],
  stok: (user) =>
    user.peran === 'Kasir'
      ? ['Stok dan barang masuk', 'Pantau sisa stok, catat barang masuk dari struk pembelian']
      : ['Stok', 'Lihat sisa stok barang (hanya lihat)'],
}

function Shell() {
  const { user } = useStore()
  const [page, setPage] = useState(null)
  const [nota, setNota] = useState({ id: null, autoPrint: false })

  useEffect(() => {
    setPage(user ? MENUS[user.peran][0].key : null)
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])

  if (!user) return <Login />
  const current = page || MENUS[user.peran][0].key
  const [title, sub] = HEADS[current](user)

  const goNota = (id, autoPrint) => {
    setNota({ id, autoPrint })
    setPage('nota')
  }

  return (
    <Layout page={current === 'nota' ? 'kasir' : current} setPage={setPage} title={title} sub={sub}>
      {current === 'beranda' && <Beranda setPage={setPage} />}
      {current === 'validasi' && <Validasi />}
      {current === 'laporan' && <Laporan />}
      {current === 'produk' && <Produk />}
      {current === 'pengguna' && <Pengguna />}
      {current === 'kasir' && <Kasir goNota={goNota} />}
      {current === 'nota' && (
        <Nota trxId={nota.id} autoPrint={nota.autoPrint} setPage={setPage} />
      )}
      {current === 'pengeluaran' && <Pengeluaran />}
      {current === 'pesanan' && <Pesanan />}
      {current === 'stok' && <Stok />}
    </Layout>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
