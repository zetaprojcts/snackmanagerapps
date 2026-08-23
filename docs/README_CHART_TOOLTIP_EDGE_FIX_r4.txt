SnackManager v2.0.2 - Chart Tooltip Edge Fix r4

Masalah yang diperbaiki
- Tooltip bar pertama masih terpotong di sisi kiri.
- Tooltip bar terakhir masih terpotong di sisi kanan.
- Vertical headroom dari r3 tetap dipertahankan (yAxisExtraHeight=20).

Akar masalah
renderTooltip milik react-native-gifted-charts tetap dirender di dalam batas
horizontal chart. autoCenterTooltip membantu centering, tetapi tidak selalu
cukup untuk first/last bar ketika chart berada di horizontal ScrollView.

Perbaikan
- initialSpacing = 58
- endSpacing = 58
- chartWidth ikut memasukkan edge gutter
- first bar: leftShiftForTooltip = -34 (geser ke kanan)
- last bar: leftShiftForLastIndexTooltip = 34 (geser ke kiri)
- autoCenterTooltip tetap aktif untuk bar di tengah
- tooltip min/max width dibuat lebih konsisten
- top spacing tetap kecil dari r3:
  yAxisExtraHeight = 20
  chartScrollContent paddingTop = 18

Cara pasang
1. Baseline harus sudah menggunakan:
   - Cumulative Patch v2.0.2 r1
   - Navigation Full Files r2
   - UI Chart Revision r3
2. Copy src/app/device-detail.tsx dari paket ini dan overwrite file project.
3. Stop Metro lalu jalankan:
   npm run start:dev
4. Uji:
   - bar pertama
   - bar terakhir
   - bar tertinggi
   - Pendapatan
   - Penarikan
   - 7 Hari / Bulan Ini / Bulan Lalu / custom range

Tidak ada perubahan SQL.
Versi aplikasi tetap 2.0.2.
