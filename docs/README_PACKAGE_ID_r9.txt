SnackHub v2.0.2 r9 - Android Package ID Update

Perubahan:
- Android package/application ID:
  dari  : com.app.snackdevicemanager
  menjadi: com.difaworks.snackhub

Tidak ada perubahan database atau SQL.

PENTING:
- Android menganggap package ID baru sebagai aplikasi yang berbeda.
- APK dengan package baru tidak akan menimpa instalasi lama yang memakai
  com.app.snackdevicemanager.
- Jika aplikasi lama masih terpasang, keduanya bisa tampil sebagai dua aplikasi
  terpisah selama signature/OS mengizinkan.
- Untuk distribusi Google Play, package ID adalah identitas listing aplikasi.
  Jika listing lama sudah dibuat dengan package ID sebelumnya, package ID tidak
  dapat diganti pada listing yang sama.

Build APK internal:
npx eas-cli@latest build -p android --profile internal-production
