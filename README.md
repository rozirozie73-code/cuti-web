# cuti-web

Tampilan web aplikasi pengajuan cuti pegawai. **React + TypeScript + Vite.**
API ada di repository terpisah: `cuti-api` (jalankan lebih dulu).

## Menjalankan
1. Salin `.env.example` menjadi `.env`
2. `npm install`
3. `npm run dev` → http://localhost:5173

## Halaman
Login, Dashboard, Ajukan Cuti, Riwayat, Detail (alur, lampiran, surat PDF), Persetujuan, Kalender, Laporan (ekspor CSV/Excel/PDF), Profil, dan Kelola Data (khusus HR). Notifikasi ada di ikon lonceng.

Logo ada di `public/logo.svg` dan `public/logo.png` (dipakai di hasil ekspor).

Akun contoh ada di README `cuti-api`.

## Membuka dari HP
Jalankan `npm run dev -- --host`, lalu buka alamat **Network** yang tampil di terminal dari HP pada Wi-Fi yang sama.
