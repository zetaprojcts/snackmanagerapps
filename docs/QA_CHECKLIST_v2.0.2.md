# SnackManager v2.0.2 — QA Checklist

## Auth
- [ ] Login dengan email aktif berhasil.
- [ ] Register memakai callback `snackmanager://auth/callback` bila confirmation aktif.
- [ ] Ganti email menunjukkan status pending sampai confirmation selesai.
- [ ] Setelah confirmation, email baru dapat digunakan login.
- [ ] Link callback invalid/expired menampilkan error yang dapat dipahami.
- [ ] Logout membersihkan data tenant/cache sebelum akun lain masuk.

## Device
- [ ] Add Device dengan e-wallet `-` berhasil dan database menyimpan kondisi belum diatur.
- [ ] Device tanpa e-wallet tetap dapat menerima Pendapatan.
- [ ] Device tanpa e-wallet tidak dapat melakukan Penarikan.
- [ ] Dropdown ShopeePay dapat dipilih dan tidak tertutup bottom navigation.
- [ ] Edit Device memperbarui nama/email/e-wallet/status tanpa stale UI.
- [ ] Search/filter menampilkan `X dari Y perangkat`.
- [ ] Search tanpa hasil menampilkan `Tidak Ada Hasil`, bukan `Belum Ada Perangkat`.

## Income
- [ ] Add, overwrite, edit, delete Income berhasil.
- [ ] Nominal 0/negatif/invalid ditolak.
- [ ] Update/delete row yang sudah hilang tidak menampilkan sukses palsu.
- [ ] Infinite scroll tidak duplicate/skip ketika ada transaksi baru.

## Payment
- [ ] Add, overwrite, edit, delete Payment berhasil.
- [ ] Gross Penarikan tampil pada menu/history/detail.
- [ ] Admin fee sesuai e-wallet.
- [ ] `net_amount = gross_amount - admin_fee`.
- [ ] Edit transaksi lama mempertahankan admin fee snapshot.
- [ ] E-wallet tak dikenal diblokir.

## Device Detail
- [ ] Saldo Saat Ini = all-time Income − all-time gross Payment.
- [ ] Pendapatan/Penarikan mengikuti filter 7 Hari/Bulan Ini/Bulan Lalu/Custom.
- [ ] Aktivitas mengikuti metric + periode yang dipilih.
- [ ] 7 Hari berarti 7 hari terakhir.
- [ ] Custom start/end terbalik tetap dinormalisasi.
- [ ] Custom >366 hari ditolak.
- [ ] ≤31 hari tampil harian; 32–120 mingguan; >120 bulanan.
- [ ] Tooltip muncul tepat di atas bar yang ditekan.
- [ ] Tooltip bar tertinggi tidak terpotong/hilang.
- [ ] Tooltip bar pertama/terakhir tidak keluar sisi chart.
- [ ] Label tanggal lintas bulan tidak ambigu.

## Dashboard
- [ ] Total Saldo = total Income − total gross Payment.
- [ ] Tab Bulan Ini benar.
- [ ] Tab Bulan Kemarin benar.
- [ ] Pie Pendapatan = Income periode.
- [ ] Pie Penarikan = `net_amount` periode.
- [ ] Pie Biaya Admin = `admin_fee` periode.
- [ ] Tidak ada teks Total di tengah donut.
- [ ] Aktivitas Terbaru menggabungkan Income + Payment dan urut terbaru berdasarkan tanggal lalu jam.
- [ ] Layout pie/legend tidak terpotong di layar sempit.

## Account / Avatar
- [ ] Profile load error mempunyai Retry.
- [ ] Upload avatar berhasil tanpa Base64 Data URL.
- [ ] Avatar tampil kembali melalui signed URL setelah restart.
- [ ] Ganti password tetap bekerja.

## UI Android
- [ ] Header tidak bertabrakan dengan status bar/notch.
- [ ] Back Android menutup modal tanggal/filter.
- [ ] Bottom sheet tidak tertutup navigation/gesture area.
- [ ] Custom splash gambar ke-3 tampil 3,5 detik setelah native splash.
- [ ] Bar putih bagian bawah splash terlihat sesuai safe area.

## Build
- [ ] `npm run verify:hotfix` PASS.
- [ ] `npm run lint` PASS atau warning ditinjau.
- [ ] DEV profile menghasilkan APK standalone.
- [ ] Production profile menghasilkan AAB.
