SnackManager v2.0.2 - Splash Fullscreen Fix r6

Baseline:
- Cumulative Patch v2.0.2 r1
- Navigation Full Files r2
- UI Chart Revision r3
- Chart Tooltip Edge Fix r4
- Splash Edge-to-Edge r5

Tujuan revisi r6:
1. Memperbaiki regression custom splash r5 yang membuat artwork splash terlihat kecil di tengah.
2. Mengembalikan mekanisme sizing yang sebelumnya terbukti full-screen:
   - Image memakai flex: 1
   - width: 100%
   - height: 100%
   - resizeMode: cover
3. Tetap mempertahankan:
   - splash edge-to-edge
   - status bar biru
   - navigation area biru
   - tanpa strip putih
   - progress bar 3,5 detik
   - Auth bootstrap tetap berjalan di belakang splash
4. Launcher Android menggunakan assets/icon.png sesuai keputusan terbaru.

File yang diubah:
- src/app/_layout.tsx
- app.json

Tidak ada SQL/database migration.

Penting:
Perubahan native splash dan launcher icon membutuhkan BUILD APK ulang.
Gunakan:
npx eas-cli@latest build -p android --profile internal-production
