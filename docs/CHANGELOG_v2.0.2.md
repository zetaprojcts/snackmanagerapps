# SnackManager v2.0.2 — Stability & UX Hardening

Tanggal: 23 Agustus 2026

Paket ini **kumulatif**: seluruh perubahan v2.0.1 sudah digabungkan, termasuk Device Balance hotfix. Paket dapat diterapkan pada source SnackManager sebelum v2.0.1. SQL juga dibuat idempotent untuk bagian yang sudah pernah diterapkan sebelumnya.

## Perbaikan kumulatif v2.0.1

- Saldo per-device dihitung oleh PostgreSQL/RPC sehingga tidak terpotong batas 1000 row PostgREST.
- Device Detail memakai agregasi periode untuk Pendapatan/Penarikan/chart/activity.
- Dashboard Saldo di-refresh setelah add/edit/delete transaksi.
- Dashboard donut memiliki tab Bulan Ini/Bulan Kemarin; label Pengeluaran menjadi Penarikan dan nilai Penarikan menggunakan `net_amount`, sedangkan Biaya Admin terpisah.
- Snapshot e-wallet ditambahkan pada payment baru; biaya admin historis tidak dihitung ulang ketika device berubah e-wallet.
- Dropdown e-wallet/device di bottom sheet memakai modal agar pilihan bawah tidak tertutup navigation bar.
- Flow perubahan email menggunakan deep-link callback dan UI tidak menganggap email pending sebagai email login aktif.
- `devices.status` disinkronkan dengan `is_active`.
- Custom splash `assets/splash-screen.png` tampil 3,5 detik setelah native splash dengan bar putih di bawah.

## Perbaikan v2.0.2

### Device Detail & chart
- Tooltip bar dipindahkan dari `topLabelComponent` custom ke `renderTooltip`.
- `autoCenterTooltip` dan `yAxisExtraHeight` mencegah tooltip bergeser/terpotong pada bar tinggi dan bar tepi.
- Custom range otomatis memakai agregasi harian (≤31 hari), mingguan (32–120 hari), atau bulanan (>120 hari).
- Label custom range lintas bulan memakai tanggal + bulan agar tidak ambigu.
- Chart dapat horizontal-scroll untuk bucket yang banyak.
- Ringkasan Pendapatan/Penarikan diberi label periode; Saldo Saat Ini tetap all-time.

### Integritas transaksi
- Update/delete Income dan Payment memverifikasi bahwa row benar-benar berubah/terhapus sebelum menampilkan sukses.
- Edit Transaction memiliki state loading/error/retry dan tombol action tidak aktif sebelum data siap.
- Riwayat Income/Payment memakai cursor pagination (`trx_date`, `created_at`, `id`) agar insert baru saat scrolling tidak menggeser offset page.
- Nominal transaksi wajib finite dan > 0.
- E-wallet `null`/`-` tetap berarti belum diatur dan device tersebut tidak dapat melakukan Penarikan.
- Nilai e-wallet non-kanonik selain kondisi belum diatur diblokir sebelum Penarikan.

### Dashboard
- Aktivitas Terbaru menggabungkan Income + Payment dan diurutkan berdasarkan `trx_date`, lalu jam `created_at` terbaru.
- Layout pie + legend dibuat lebih responsif pada layar sempit.
- Warna teks nominal Income/Payment menggunakan varian lebih gelap untuk kontras yang lebih baik.

### Auth & Account
- Registrasi menggunakan redirect `snackmanager://auth/callback`, sama seperti perubahan email.
- Callback menampilkan feedback gagal/expired dan tetap dapat menyelesaikan session callback native.
- Profile query memiliki state error/retry.
- Avatar tidak lagi dibaca sebagai Base64 Data URL; aplikasi memakai signed URL Storage.
- `profiles.avatar_url` menjadi source-of-truth avatar; Auth metadata hanya mirror best-effort.

### UI/UX & form
- Hard-coded top padding 50/55/60 pada layar utama diganti safe-area inset.
- React Native Modal memiliki `onRequestClose` untuk tombol Back Android.
- Device list membedakan `Belum Ada Perangkat` vs `Tidak Ada Hasil`, menyediakan reset filter, dan menampilkan `X dari Y perangkat` saat filter/search aktif.
- Add Device/Income/Payment membuang draft ketika sheet benar-benar ditutup.
- Device name/phone/email dinormalisasi; email device di-trim, lowercase, dan divalidasi jika diisi.
- State gagal mengambil daftar device dibedakan dari daftar kosong pada form transaksi.
- Touch target dan accessibility label ditingkatkan pada sejumlah action utama.

### Build & maintenance
- App version: **2.0.2**.
- Android `versionCode`: **22**.
- iOS `buildNumber`: **22**.
- EAS `development` menghasilkan APK standalone/internal (bukan development client).
- EAS `production` menghasilkan AAB.
- Script npm mati `reset-project` dihapus.
- `npm run verify:hotfix` ditambahkan sebagai static smoke verification tanpa dependency tambahan.

### Database
- Migration v2.0.1 (`014`) disertakan secara kumulatif.
- Migration v2.0.2 (`015`) menambah index cursor pagination dan constraint e-wallet canonical `NOT VALID`.
- Constraint historis hanya divalidasi otomatis bila row lama sudah bersih; **tidak ada transaksi yang dihapus/dikoreksi otomatis**.
- `DATA_AUDIT_v2.0.2.sql` disertakan sebagai audit read-only.

## Catatan business rule yang dikunci

- Saldo = Total Income − Total `gross_amount` Payment.
- Menu/riwayat/detail Penarikan menampilkan `gross_amount`.
- Dashboard pie `Penarikan` = `net_amount`.
- Dashboard pie `Biaya Admin` = `admin_fee`.
- E-wallet belum diatur = `NULL` di database dan `-` di UI; Income tetap boleh, Penarikan diblokir.
