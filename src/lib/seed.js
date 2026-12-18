// Data awal demo. Tanggalnya relatif terhadap hari ini biar omzet hari ini
// selalu hidup kapan pun didemokan. Angka headline mengikuti design:
// hari ini 47 transaksi Rp1.865.500, kemarin Rp1.612.000,
// bulan ini Rp27.940.000, pengeluaran bulan ini Rp6.185.000.

function rng(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DAY = 86400000

function at(dayOffset, hour, minute) {
  const d = new Date()
  d.setHours(hour, minute, 0, 0)
  return new Date(d.getTime() - dayOffset * DAY).toISOString()
}

function dateOnly(dayOffset) {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  return new Date(d.getTime() - dayOffset * DAY).toISOString()
}

export const PRODUCTS = [
  // layanan
  { id: 'print-hp', nama: 'Print hitam putih A4', kategori: 'Layanan', satuan: 'lembar', harga: 500 },
  { id: 'print-warna', nama: 'Print warna A4', kategori: 'Layanan', satuan: 'lembar', harga: 2000 },
  { id: 'fotokopi', nama: 'Fotokopi A4', kategori: 'Layanan', satuan: 'lembar', harga: 300 },
  { id: 'scan', nama: 'Scan dokumen', kategori: 'Layanan', satuan: 'lembar', harga: 3000 },
  { id: 'jilid', nama: 'Jilid spiral', kategori: 'Layanan', satuan: 'buku', harga: 8000 },
  { id: 'skripsi', nama: 'Cetak dan jilid skripsi', kategori: 'Layanan', satuan: 'set', harga: 65000 },
  { id: 'pengetikan', nama: 'Pengetikan', kategori: 'Layanan', satuan: 'halaman', harga: 6000 },
  { id: 'desain', nama: 'Desain', kategori: 'Layanan', satuan: 'item', harga: 50000 },
  // atk + stok
  { id: 'pulpen', nama: 'Pulpen', kategori: 'ATK', satuan: 'pcs', harga: 3000, stok: 48, stokMin: 20 },
  { id: 'kertas-a4', nama: 'Kertas A4 70 gr', kategori: 'ATK', satuan: 'rim', harga: 55000, stok: 12, stokMin: 5 },
  { id: 'map-plastik', nama: 'Map plastik', kategori: 'ATK', satuan: 'pcs', harga: 2500, stok: 6, stokMin: 15 },
  { id: 'kertas-a3', nama: 'Kertas A3', kategori: 'ATK', satuan: 'rim', harga: 75000, stok: 0, stokMin: 3 },
  { id: 'tinta-hitam', nama: 'Tinta hitam', kategori: 'ATK', satuan: 'botol', harga: 85000, stok: 2, stokMin: 4 },
  { id: 'tinta-warna', nama: 'Tinta warna', kategori: 'ATK', satuan: 'botol', harga: 90000, stok: 6, stokMin: 3 },
  { id: 'materai', nama: 'Materai 10.000', kategori: 'ATK', satuan: 'pcs', harga: 12000, stok: 3, stokMin: 5 },
  { id: 'kertas-f4', nama: 'Kertas F4 70 gr', kategori: 'ATK', satuan: 'rim', harga: 58000, stok: 9, stokMin: 4 },
  { id: 'kertas-foto', nama: 'Kertas foto A4', kategori: 'ATK', satuan: 'pack', harga: 45000, stok: 15, stokMin: 5 },
  { id: 'lakban', nama: 'Lakban', kategori: 'ATK', satuan: 'pcs', harga: 8000, stok: 18, stokMin: 6 },
  { id: 'staples', nama: 'Staples', kategori: 'ATK', satuan: 'pcs', harga: 15000, stok: 25, stokMin: 10 },
  { id: 'isi-staples', nama: 'Isi staples', kategori: 'ATK', satuan: 'kotak', harga: 5000, stok: 30, stokMin: 10 },
  { id: 'amplop', nama: 'Amplop cokelat', kategori: 'ATK', satuan: 'pcs', harga: 2000, stok: 40, stokMin: 15 },
  { id: 'buku-tulis', nama: 'Buku tulis', kategori: 'ATK', satuan: 'pcs', harga: 6000, stok: 32, stokMin: 12 },
  { id: 'pensil', nama: 'Pensil 2B', kategori: 'ATK', satuan: 'pcs', harga: 2500, stok: 50, stokMin: 20 },
  { id: 'penghapus', nama: 'Penghapus', kategori: 'ATK', satuan: 'pcs', harga: 2000, stok: 28, stokMin: 10 },
  { id: 'penggaris', nama: 'Penggaris 30 cm', kategori: 'ATK', satuan: 'pcs', harga: 4000, stok: 22, stokMin: 8 },
  { id: 'lem', nama: 'Lem kertas', kategori: 'ATK', satuan: 'pcs', harga: 5000, stok: 14, stokMin: 6 },
  { id: 'gunting', nama: 'Gunting', kategori: 'ATK', satuan: 'pcs', harga: 10000, stok: 9, stokMin: 4 },
  { id: 'spidol', nama: 'Spidol hitam', kategori: 'ATK', satuan: 'pcs', harga: 7000, stok: 16, stokMin: 6 },
  { id: 'kertas-buffalo', nama: 'Kertas buffalo', kategori: 'ATK', satuan: 'pack', harga: 25000, stok: 20, stokMin: 8 },
  // minuman
  { id: 'air-mineral', nama: 'Air mineral 600 ml', kategori: 'Minuman', satuan: 'botol', harga: 4000, stok: 36, stokMin: 12 },
  { id: 'teh-botol', nama: 'Teh botol', kategori: 'Minuman', satuan: 'botol', harga: 5000, stok: 24, stokMin: 10, aktif: false },
  { id: 'kopi-sachet', nama: 'Kopi sachet', kategori: 'Minuman', satuan: 'sachet', harga: 3000, stok: 40, stokMin: 15 },
]

const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]))

function item(id, jumlah) {
  const p = byId[id]
  return {
    produkId: id,
    nama: p.nama,
    kategori: p.kategori,
    satuan: p.satuan,
    harga: p.harga,
    jumlah,
    subtotal: p.harga * jumlah,
  }
}

// item acak yang wajar buat satu transaksi walk-in
const WALKIN = [
  ['fotokopi', 11, () => 5 * (2 + Math.floor(rand() * 16))],
  ['print-hp', 12, () => 3 + Math.floor(rand() * 45)],
  ['print-warna', 9, () => 2 + Math.floor(rand() * 25)],
  ['scan', 5, () => 1 + Math.floor(rand() * 8)],
  ['jilid', 5, () => 1 + Math.floor(rand() * 2)],
  ['skripsi', 3, () => 1],
  ['pengetikan', 3, () => 2 + Math.floor(rand() * 9)],
  ['desain', 1.5, () => 1],
  ['pulpen', 4, () => 1 + Math.floor(rand() * 4)],
  ['air-mineral', 4, () => 1 + Math.floor(rand() * 3)],
  ['kopi-sachet', 2.5, () => 1 + Math.floor(rand() * 3)],
  ['map-plastik', 3, () => 1 + Math.floor(rand() * 4)],
  ['buku-tulis', 2, () => 1 + Math.floor(rand() * 3)],
  ['pensil', 2, () => 1 + Math.floor(rand() * 4)],
  ['amplop', 2, () => 2 + Math.floor(rand() * 6)],
  ['materai', 1.5, () => 1 + Math.floor(rand() * 2)],
  ['kertas-a4', 1.5, () => 1],
]
let rand = rng(20261215)
const WALKIN_TOTAL = WALKIN.reduce((s, w) => s + w[1], 0)

function randomItems() {
  const count = rand() < 0.55 ? 1 : rand() < 0.8 ? 2 : 3
  const picked = new Map()
  for (let i = 0; i < count; i++) {
    let r = rand() * WALKIN_TOTAL
    for (const [id, w, qty] of WALKIN) {
      r -= w
      if (r <= 0) {
        picked.set(id, (picked.get(id) || 0) + qty())
        break
      }
    }
  }
  return [...picked.entries()].map(([id, q]) => item(id, q))
}

// susun item supaya totalnya persis `amount` (kelipatan 100)
function composeItems(amount) {
  // transaksi besar dipecah per item mengikuti porsi penjualan yang wajar,
  // biar laporan produk terlaris tidak didominasi satu item
  const shares = [
    ['fotokopi', 0.16], ['print-warna', 0.15], ['skripsi', 0.11],
    ['print-hp', 0.1], ['pengetikan', 0.08], ['jilid', 0.07],
    ['scan', 0.07], ['desain', 0.06], ['kertas-a4', 0.05],
    ['pulpen', 0.04], ['air-mineral', 0.04], ['map-plastik', 0.03],
    ['kopi-sachet', 0.02], ['buku-tulis', 0.02],
  ]
  const jittered = shares.map(([id, sh]) => [id, sh * (0.65 + rand() * 0.7)])
  const totalShare = jittered.reduce((s, x) => s + x[1], 0)
  const picked = new Map()
  let rest = amount
  for (const [id, sh] of jittered) {
    const price = byId[id].harga
    const qty = Math.floor((amount * (sh / totalShare)) / price)
    if (qty > 0 && qty * price < rest) {
      picked.set(id, qty)
      rest -= qty * price
    }
  }
  // sisa: 300a + 500b = rest
  let solved = false
  for (let b = 0; b * 500 <= rest; b++) {
    if ((rest - b * 500) % 300 === 0) {
      const a = (rest - b * 500) / 300
      if (a > 0) picked.set('fotokopi', (picked.get('fotokopi') || 0) + a)
      if (b > 0) picked.set('print-hp', (picked.get('print-hp') || 0) + b)
      solved = true
      break
    }
  }
  if (!solved && rest > 0) picked.set('fotokopi', (picked.get('fotokopi') || 0) + Math.round(rest / 300))
  return [...picked.entries()].map(([id, q]) => item(id, q))
}

// n transaksi dengan total persis `target`
function genDay(n, target) {
  const trxs = []
  let sum = 0
  const avg = target / n
  for (let i = 0; i < n - 1; i++) {
    let items = randomItems()
    let total = items.reduce((s, x) => s + x.subtotal, 0)
    // jaga supaya sisa buat transaksi terakhir tetap masuk akal
    let guard = 0
    while ((total > avg * 2.6 || sum + total > target - avg * 0.5) && guard++ < 12) {
      items = randomItems()
      total = items.reduce((s, x) => s + x.subtotal, 0)
    }
    if (sum + total > target - 5000) {
      items = [item('fotokopi', 10)]
      total = 3000
    }
    sum += total
    trxs.push(items)
  }
  trxs.push(composeItems(target - sum))
  return trxs
}

export function buildSeed() {
  rand = rng(20261215)
  const now = new Date()
  const dayOfMonth = now.getDate()

  const users = [
    { id: 'u1', nama: 'Mahrujal', username: 'mahrujal', password: '123456', peran: 'Owner', aktif: true },
    { id: 'u2', nama: 'Pita', username: 'pita', password: '123456', peran: 'Kasir', aktif: true },
    { id: 'u3', nama: 'Aan', username: 'aan', password: '123456', peran: 'Operator', aktif: true },
    { id: 'u4', nama: 'Kia', username: 'kia', password: '123456', peran: 'Operator', aktif: true },
  ]

  const products = PRODUCTS.map((p) => ({
    stok: null,
    stokMin: null,
    aktif: true,
    ...p,
  }))

  const transactions = []
  let trxSeq = 0
  const pushTrx = ({ offset, hour, minute, items, metode, status, catatan, dibatalkan, riwayat }) => {
    trxSeq += 1
    const total = items.reduce((s, x) => s + x.subtotal, 0)
    const uang = metode === 'Tunai' ? Math.ceil(total / 5000) * 5000 : total
    transactions.push({
      id: 'TRX-' + String(trxSeq).padStart(4, '0'),
      waktu: at(offset, hour, minute),
      kasir: 'Pita',
      items,
      total,
      metode,
      uangDiterima: uang,
      kembalian: uang - total,
      statusValidasi: status || 'tervalidasi',
      catatanValidasi: catatan || '',
      dibatalkan: !!dibatalkan,
      riwayat: riwayat || [],
      pesananId: null,
    })
  }

  // ---- hari-hari sebelum kemarin (total persis seperti design) ----
  const knownDays = [
    { offset: 6, n: 8, total: 1310000 },
    { offset: 5, n: 9, total: 1719000 },
    { offset: 4, n: 9, total: 1482500 },
    { offset: 3, n: 10, total: 1540000 },
    { offset: 2, n: 10, total: 734000 },
  ]
  const knownSum = knownDays.reduce((s, d) => s + d.total, 0)
  const monthTarget = 27940000
  const todayTotal = 1865500
  const yesterdayTotal = 1612000
  let olderTotal = monthTarget - todayTotal - yesterdayTotal - knownSum // 17.677.000
  const olderOffsets = []
  for (let o = 7; o < dayOfMonth; o++) olderOffsets.push(o)
  // hari yang jatuh di bulan lalu tidak dihitung omzet bulan ini;
  // kalau bulan ini masih awal, sisa target dititipkan ke hari-hari terdekat
  const olderDays = []
  if (olderOffsets.length > 0) {
    // jatah transaksi historis 16, biar nomor hari ini pas TRX-0102..0148
    const chosen = olderOffsets.slice(0, 16)
    const base = Math.floor(16 / chosen.length)
    let extra = 16 - base * chosen.length
    // total harian divariasikan pakai bobot, biar rekap tidak menampilkan
    // angka yang sama persis berhari-hari. Jumlahnya tetap olderTotal persis,
    // hari terakhir menampung sisa pembulatan.
    const weights = [
      0.91, 1.05, 0.96, 1.08, 0.86, 1.01, 0.93, 1.06,
      0.99, 1.03, 0.88, 1.0, 0.9, 1.07, 0.94, 1.02,
    ].slice(0, chosen.length)
    const weightSum = weights.reduce((s, w) => s + w, 0)
    let left = olderTotal
    chosen.forEach((offset, i) => {
      const total =
        i === chosen.length - 1
          ? left
          : Math.round((olderTotal * weights[i]) / weightSum / 500) * 500
      left -= total
      olderDays.push({ offset, n: base + (extra-- > 0 ? 1 : 0), total })
    })
  } else {
    knownDays.forEach((d, i) => {
      const add = i === knownDays.length - 1 ? olderTotal : Math.floor(olderTotal / knownDays.length / 500) * 500
      olderTotal -= add
      d.total += add
    })
  }

  // urutan kronologis: yang paling lama duluan biar nomor TRX urut.
  // Total transaksi sebelum hari ini pas 101, jadi hari ini mulai TRX-0102
  // dan yang terbaru TRX-0148 seperti di design.
  const history = [...olderDays, ...knownDays].sort((a, b) => b.offset - a.offset)
  for (const day of history) {
    const batches = genDay(day.n, day.total)
    batches.forEach((items, i) => {
      const minuteOfDay = 450 + Math.floor((i / Math.max(1, day.n)) * 660 + rand() * 25)
      pushTrx({
        offset: day.offset,
        hour: Math.floor(minuteOfDay / 60),
        minute: minuteOfDay % 60,
        items,
        metode: rand() < 0.62 ? 'Tunai' : 'Transfer',
      })
    })
  }

  // ---- kemarin: 39 transaksi, Rp1.612.000 ----
  genDay(39, yesterdayTotal).forEach((items, i) => {
    const minuteOfDay = 450 + Math.floor((i / 39) * 720 + rand() * 12)
    pushTrx({
      offset: 1,
      hour: Math.floor(minuteOfDay / 60),
      minute: minuteOfDay % 60,
      items,
      metode: rand() < 0.62 ? 'Tunai' : 'Transfer',
    })
  })

  // ---- hari ini: 47 transaksi, omzet Rp1.865.500, tunai tercatat Rp1.104.500 ----
  // 5 transaksi terbaru persis design (TRX-0144..0148), sisanya pagi hari.
  const specified = [
    { hour: 8, minute: 40, items: [item('print-warna', 8), item('scan', 2)] },
    { hour: 8, minute: 55, items: [item('air-mineral', 3)] },
    {
      hour: 9, minute: 12, items: [item('skripsi', 1)],
      riwayat: [{ waktu: at(0, 9, 20), oleh: 'Pita', teks: 'Dikoreksi Pita 09:20. Alasan: jumlah salah ketik.' }],
    },
    { hour: 9, minute: 31, items: [item('fotokopi', 14)] }, // Fotokopi F4 x12 di design, tarif sama Rp300
    { hour: 9, minute: 42, items: [item('print-hp', 30), item('jilid', 1)] },
  ]
  // label F4 biar sama persis design
  specified[3].items[0] = { ...specified[3].items[0], nama: 'Fotokopi F4', jumlah: 12, subtotal: 4200 }

  const specifiedSum = specified.reduce(
    (s, t) => s + t.items.reduce((a, x) => a + x.subtotal, 0), 0,
  ) // 126.200, semuanya tunai
  const tunaiTarget = 1104500
  const generatedCounted = todayTotal - specifiedSum // 1.739.300 dari 40 transaksi
  const tunaiGenerated = tunaiTarget - specifiedSum // 978.300
  const transferGenerated = generatedCounted - tunaiGenerated // 761.000

  const todayGen = []
  genDay(26, tunaiGenerated).forEach((items) => todayGen.push({ items, metode: 'Tunai' }))
  genDay(14, transferGenerated).forEach((items) => todayGen.push({ items, metode: 'Transfer' }))
  // acak urutan pagi, lalu sisipkan yang ditolak + dibatalkan
  todayGen.sort(() => rand() - 0.5)
  const rejected = { items: [item('pulpen', 4)], metode: 'Tunai', status: 'ditolak', catatan: 'Jumlah pulpen tidak cocok dengan stok keluar.' }
  const cancelled = {
    items: [item('kertas-a4', 1)], metode: 'Tunai', status: 'belum', dibatalkan: true,
    riwayat: [{ waktu: at(0, 8, 3), oleh: 'Pita', teks: 'Dibatalkan Pita. Alasan: pelanggan batal beli.' }],
  }
  todayGen.splice(40, 0, rejected) // jadi TRX-0143
  todayGen.splice(38, 0, cancelled) // jadi TRX-0141

  todayGen.forEach((t, i) => {
    const minuteOfDay = 440 + Math.floor((i / todayGen.length) * 78 + rand() * 3) // 07:20 - 08:38
    // 12 menunggu validasi: TRX-0135..0148 selain yang ditolak/dibatalkan
    const seq = 102 + i
    const status = t.status || (seq >= 135 ? 'belum' : 'tervalidasi')
    pushTrx({
      offset: 0,
      hour: Math.floor(minuteOfDay / 60),
      minute: minuteOfDay % 60,
      items: t.items,
      metode: t.metode,
      status,
      catatan: t.catatan,
      dibatalkan: t.dibatalkan,
      riwayat: t.riwayat,
    })
  })
  specified.forEach((t) =>
    pushTrx({ offset: 0, hour: t.hour, minute: t.minute, items: t.items, metode: 'Tunai', status: 'belum', riwayat: t.riwayat }),
  )

  // ---- pesanan ----
  const orders = [
    { id: 'PSN-0212', pelanggan: 'Rina', namaLayanan: 'Cetak poster A3', layananId: null, jumlah: 2, satuan: 'lembar', tarif: 35000, biaya: 70000, instruksi: 'Poster acara kampus, warna penuh.', status: 'diterima', waktu: at(0, 9, 5), oleh: 'Aan' },
    { id: 'PSN-0211', pelanggan: 'Dewi', namaLayanan: 'Jilid spiral', layananId: 'jilid', jumlah: 2, satuan: 'buku', tarif: 8000, biaya: 16000, instruksi: 'Sampul mika bening.', status: 'selesai', waktu: at(0, 8, 30), oleh: 'Aan' },
    { id: 'PSN-0210', pelanggan: 'Bayu', namaLayanan: 'Cetak dan jilid skripsi', layananId: 'skripsi', jumlah: 1, satuan: 'set', tarif: 65000, biaya: 65000, instruksi: 'Hard cover warna biru.', status: 'dikerjakan', waktu: at(0, 8, 12), oleh: 'Kia' },
    { id: 'PSN-0209', pelanggan: 'Fani', namaLayanan: 'Print warna A4', layananId: 'print-warna', jumlah: 40, satuan: 'lembar', tarif: 2000, biaya: 80000, instruksi: 'Warna penuh, kertas HVS 80 gr.', status: 'selesai', waktu: at(0, 7, 58), oleh: 'Aan' },
    { id: 'PSN-0208', pelanggan: 'Sari', namaLayanan: 'Fotokopi A4', layananId: 'fotokopi', jumlah: 150, satuan: 'lembar', tarif: 300, biaya: 45000, instruksi: 'Bolak-balik, distaples per bab.', status: 'dikerjakan', waktu: at(1, 16, 20), oleh: 'Kia' },
    { id: 'PSN-0207', pelanggan: 'Anto', namaLayanan: 'Scan dokumen', layananId: 'scan', jumlah: 20, satuan: 'lembar', tarif: 3000, biaya: 60000, instruksi: 'Jadikan satu file PDF.', status: 'diterima', waktu: at(1, 15, 44), oleh: 'Aan' },
    { id: 'PSN-0206', pelanggan: 'Mira', namaLayanan: 'Pengetikan', layananId: 'pengetikan', jumlah: 6, satuan: 'halaman', tarif: 6000, biaya: 36000, instruksi: 'Makalah, format kampus.', status: 'diambil', waktu: at(1, 10, 15), oleh: 'Aan' },
  ]

  // ---- pengeluaran bulan ini: total Rp6.185.000 ----
  // pembelian stok Rp4.250.000, operasional Rp1.935.000
  const clampOffset = (o) => Math.min(o, Math.max(1, dayOfMonth - 1))
  const expenses = [
    { offset: 1, kategori: 'Pembelian stok', keterangan: 'Map plastik 24 pcs (S-2214)', nominal: 43200 },
    { offset: 3, kategori: 'Operasional', keterangan: 'Internet bulan ini', nominal: 350000 },
    { offset: 5, kategori: 'Pembelian stok', keterangan: 'Kertas A4 70 gr 10 rim', nominal: 520000 },
    { offset: 8, kategori: 'Operasional', keterangan: 'Listrik', nominal: 1200000 },
    { offset: 12, kategori: 'Pembelian stok', keterangan: 'Tinta hitam dan warna', nominal: 385000 },
    { offset: 2, kategori: 'Pembelian stok', keterangan: 'Minuman: air mineral, teh botol, kopi sachet', nominal: 486000 },
    { offset: 4, kategori: 'Pembelian stok', keterangan: 'ATK: pulpen, pensil, buku tulis, amplop', nominal: 612800 },
    { offset: 6, kategori: 'Pembelian stok', keterangan: 'Kertas F4 70 gr 8 rim', nominal: 424000 },
    { offset: 9, kategori: 'Pembelian stok', keterangan: 'Kertas foto dan kertas buffalo', nominal: 538000 },
    { offset: 11, kategori: 'Pembelian stok', keterangan: 'Materai 10.000 isi 50 pcs', nominal: 520000 },
    { offset: 13, kategori: 'Pembelian stok', keterangan: 'Lakban, staples, isi staples, lem, gunting', nominal: 721000 },
    { offset: 7, kategori: 'Operasional', keterangan: 'Transport belanja stok', nominal: 85000 },
    { offset: 10, kategori: 'Operasional', keterangan: 'Kantong plastik dan kemasan', nominal: 120000 },
    { offset: 14, kategori: 'Operasional', keterangan: 'Servis printer', nominal: 180000 },
  ].map((e, i) => ({
    id: 'EXP-' + String(i + 1).padStart(3, '0'),
    tanggal: dateOnly(clampOffset(e.offset)),
    kategori: e.kategori,
    keterangan: e.keterangan,
    nominal: e.nominal,
    oleh: 'Pita',
  }))

  // ---- barang masuk + mutasi ----
  const stockIns = [
    { offset: 1, produkId: 'map-plastik', jumlah: 24, hargaSatuan: 1800, struk: 'S-2214' },
    { offset: 5, produkId: 'kertas-a4', jumlah: 10, hargaSatuan: 52000, struk: 'S-2198' },
    { offset: 12, produkId: 'tinta-hitam', jumlah: 5, hargaSatuan: 45000, struk: '' },
    { offset: 12, produkId: 'tinta-warna', jumlah: 4, hargaSatuan: 40000, struk: '' },
    { offset: 2, produkId: 'air-mineral', jumlah: 48, hargaSatuan: 2500, struk: 'S-2207' },
    { offset: 6, produkId: 'kertas-f4', jumlah: 8, hargaSatuan: 53000, struk: 'S-2185' },
  ].map((s, i) => ({
    id: 'IN-' + String(i + 1).padStart(3, '0'),
    tanggal: dateOnly(clampOffset(s.offset)),
    produkId: s.produkId,
    nama: byId[s.produkId].nama,
    jumlah: s.jumlah,
    hargaSatuan: s.hargaSatuan,
    total: s.jumlah * s.hargaSatuan,
    struk: s.struk,
    oleh: 'Pita',
    jenis: 'masuk',
  }))

  const mutations = stockIns.map((s, i) => ({
    id: 'MUT-IN-' + i,
    tanggal: s.tanggal,
    produkId: s.produkId,
    nama: s.nama,
    jenis: 'masuk',
    jumlah: s.jumlah,
    keterangan: s.struk ? `Barang masuk dari struk ${s.struk}` : 'Barang masuk',
  }))
  // stok keluar dari penjualan 7 hari terakhir
  const weekAgo = Date.now() - 7 * DAY
  transactions
    .filter((t) => new Date(t.waktu).getTime() >= weekAgo && !t.dibatalkan)
    .forEach((t) => {
      t.items
        .filter((x) => byId[x.produkId] && byId[x.produkId].stok != null)
        .forEach((x, i) => {
          mutations.push({
            id: `MUT-${t.id}-${i}`,
            tanggal: t.waktu,
            produkId: x.produkId,
            nama: x.nama,
            jenis: 'keluar',
            jumlah: x.jumlah,
            keterangan: `Terjual di ${t.id}`,
          })
        })
    })

  const priceHistory = [
    { id: 'PH-4', produkId: 'fotokopi', nama: 'Fotokopi A4', hargaLama: 250, hargaBaru: 300, tanggal: dateOnly(5), oleh: 'Mahrujal' },
    { id: 'PH-3', produkId: 'jilid', nama: 'Jilid spiral', hargaLama: 7000, hargaBaru: 8000, tanggal: dateOnly(Math.min(14, dayOfMonth - 1) || 1), oleh: 'Mahrujal' },
    { id: 'PH-2', produkId: 'print-warna', nama: 'Print warna A4', hargaLama: 1500, hargaBaru: 2000, tanggal: dateOnly(25), oleh: 'Mahrujal' },
    { id: 'PH-1', produkId: 'kertas-a4', nama: 'Kertas A4 70 gr', hargaLama: 52000, hargaBaru: 55000, tanggal: dateOnly(33), oleh: 'Mahrujal' },
  ]

  const yesterdayTunai = transactions
    .filter((t) => {
      const d = new Date(t.waktu)
      const y = new Date(Date.now() - DAY)
      return d.getDate() === y.getDate() && d.getMonth() === y.getMonth() && t.metode === 'Tunai' && !t.dibatalkan && t.statusValidasi !== 'ditolak'
    })
    .reduce((s, t) => s + t.total, 0)

  const cashCounts = [
    {
      id: 'KAS-001',
      tanggal: dateOnly(1),
      tercatat: yesterdayTunai,
      fisik: yesterdayTunai - 5000,
      selisih: -5000,
      oleh: 'Pita',
      waktu: at(1, 20, 45),
    },
  ]

  return {
    users,
    products,
    priceHistory,
    orders,
    transactions,
    expenses,
    stockIns,
    mutations,
    cashCounts,
    counters: { trx: trxSeq, psn: 212, exp: expenses.length, stockIn: stockIns.length },
  }
}
