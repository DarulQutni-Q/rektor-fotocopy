# rektor fotocopy

Web pencatatan transaksi dan laporan keuangan buat Rektor Fotocopy. Tugas RPL kelompok 3, Sistem Informasi UNIMAL.

Isinya ada kasir buat catat penjualan, pesanan layanan dari operator yang langsung nyambung ke kasir, stok barang, pengeluaran, validasi transaksi, sama laporan rekap harian/bulanan buat owner.

## jalanin

```
npm install
npm run dev
```

## database

Datanya disimpan di Supabase biar nyambung antar perangkat, kasir di HP dan owner di laptop lihat data yang sama. Kalau belum disetup, webnya jalan pakai data lokal di browser aja.

Setupnya sekali aja:

1. Bikin proyek baru di supabase.com
2. Buka SQL Editor, jalanin isi `supabase/setup.sql`
3. Di Project Settings > API, salin Project URL sama anon public key
4. Isi dua-duanya ke `src/lib/supabaseConfig.js`, terus deploy ulang

Di sidebar bawah ada indikatornya, titik hijau "Database tersambung" kalau sudah nyambung, "Data lokal" kalau belum.

## akun demo

- mahrujal / 123456 (owner)
- pita / 123456 (kasir)
- aan / 123456 (operator)

## kelompok 3

- Adinda Riskiani (250180093) - planning
- Ashwa Arfika Bashari (250180098) - analisis
- Yesi Claudia (250180120) - design
- Darul Qutni (250180122) - pemrograman
- Naila Safarina (250180118) - testing
