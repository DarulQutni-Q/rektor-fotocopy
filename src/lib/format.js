export const rp = (n) =>
  'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export const rpPlain = (n) =>
  Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export const parseRp = (s) => {
  const digits = String(s ?? '').replace(/[^\d]/g, '')
  return digits ? parseInt(digits, 10) : 0
}

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BULAN_PANJANG = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

export const tglSingkat = (d) => {
  const x = new Date(d)
  return `${x.getDate()} ${BULAN[x.getMonth()]} ${x.getFullYear()}`
}

export const tglPanjang = (d) => {
  const x = new Date(d)
  return `${HARI[x.getDay()]}, ${x.getDate()} ${BULAN[x.getMonth()]} ${x.getFullYear()}`
}

export const namaBulan = (d) => {
  const x = new Date(d)
  return `${BULAN_PANJANG[x.getMonth()]} ${x.getFullYear()}`
}

export const jam = (d) => {
  const x = new Date(d)
  return `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`
}

export const dateKey = (d) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export const isToday = (d) => dateKey(d) === dateKey(new Date())

export const greeting = () => {
  const h = new Date().getHours()
  if (h < 11) return 'Selamat pagi'
  if (h < 15) return 'Selamat siang'
  if (h < 19) return 'Selamat sore'
  return 'Selamat malam'
}
