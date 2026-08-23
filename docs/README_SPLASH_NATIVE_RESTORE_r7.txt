SnackManager v2.0.2 - Splash Native Restore + Version r7

TUJUAN
1. Native splash Expo kembali seperti versi lama:
   - assets/splash.png
   - background putih
   - resizeMode cover
2. Custom splash aplikasi tetap seperti r6:
   - assets/splash-screen.png
   - full-screen edge-to-edge biru
   - progress bar 3,5 detik
3. Tambahkan versi aplikasi di bawah progress bar:
   - dibaca otomatis dari expo.version
   - contoh: v2.0.2
4. Launcher Android tetap memakai assets/icon.png.

FILE YANG DIUBAH
- app.json
- src/app/_layout.tsx

CATATAN SYSTEM BAR
Konfigurasi warna statis androidStatusBar/androidNavigationBar dari r5/r6
dihapus agar native splash tidak dipaksa biru. Saat custom splash aktif,
StatusBar React Native tetap menggunakan icon putih dan background transparan,
sementara gambar custom splash tetap edge-to-edge.

SQL
Tidak ada perubahan SQL/database.

PENTING
Perubahan native splash/app.json hanya terlihat setelah APK dibuild ulang.

Build APK:
npx eas-cli@latest build -p android --profile internal-production
