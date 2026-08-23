SnackManager v2.0.2 - UI Chart Revision r3

Baseline:
- SnackManager Cumulative Patch v2.0.2 r1
- SnackManager Navigation Full Files r2

Perubahan:
1. Device Detail bar chart
   - yAxisExtraHeight: 48 -> 20
   - chartScrollContent paddingTop: 46 -> 18
   - renderTooltip + autoCenterTooltip tetap dipertahankan.
   - Tujuan: tooltip tetap aman tetapi ruang kosong di bagian atas chart jauh lebih kecil.

2. Dashboard pie chart
   - Legend tidak lagi berpindah ke bawah pada layar < 390 px.
   - Pie chart dan legend selalu horizontal.
   - Pada layar compact, pie mengecil ke radius 60 agar legend tetap muat di sisi kanan.
   - Layar normal tetap memakai radius 74.

Tidak ada perubahan SQL/database.
Versi aplikasi tetap 2.0.2 karena ini revision patch/QA pada release candidate yang sama.

Cara pasang:
1. Pastikan cumulative v2.0.2 r1 dan Navigation r2 sudah terpasang.
2. Copy folder src dari ZIP ini ke root project dan overwrite.
3. Stop Metro.
4. Jalankan: npm run start:dev
5. Uji Device Detail (Pendapatan & Penarikan) serta Dashboard Saldo pada layar sempit.
