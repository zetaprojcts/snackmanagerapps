SnackManager v2.0.2 - Splash Edge-to-Edge r5

TUJUAN
- Menghilangkan strip/area putih pada splash.
- Splash custom menutup seluruh layar termasuk safe-area.
- Native splash dan custom splash memakai asset yang sama:
  assets/splash-screen.png
  sehingga ukuran/posisi logo tidak lagi meloncat karena dua gambar berbeda.
- Menambahkan progress bar nyata selama 3,5 detik.
- Status bar dan Android navigation area menggunakan warna splash, bukan putih.

FILE YANG DIUBAH
1. app.json
2. src/app/_layout.tsx

ASSET
Tidak ada asset yang disertakan atau dibuat ulang.
Pastikan:
assets/splash-screen.png
adalah gambar splash biru final yang ingin digunakan.

PERUBAHAN NATIVE SPLASH
app.json:
- splash.image -> ./assets/splash-screen.png
- resizeMode -> cover
- backgroundColor -> #0141F8
- androidStatusBar -> light-content / #0141F8
- androidNavigationBar -> light-content / #0141F8

PERUBAHAN CUSTOM SPLASH
- Menghapus customSplashBottomBar putih.
- Gambar memakai absoluteFillObject + cover.
- Safe-area tetap berisi gambar/background splash.
- Progress bar diposisikan di atas gesture/navigation indicator menggunakan
  safe-area inset, tetapi tidak membuat area putih.
- Progress bergerak 0% -> 100% selama 3500 ms.
- Waktu 3,5 detik dimulai setelah native splash selesai disembunyikan.
- Jika Auth masih loading setelah splash, background bootstrap tetap biru
  sehingga tidak ada flash putih.

URUTAN PATCH
Baseline yang direkomendasikan:
1. Cumulative Patch v2.0.2 r1
2. Navigation Full Files r2
3. UI Chart Revision r3
4. Chart Tooltip Edge Fix r4
5. Splash Edge-to-Edge r5 (paket ini)

SQL
Tidak ada perubahan SQL/database.

PENTING
Perubahan native splash/app.json hanya terlihat pada APK hasil BUILD ULANG.
Metro reload saja tidak mengubah native launch screen.

Build APK PUB/internal:
npx eas-cli@latest build -p android --profile internal-production
