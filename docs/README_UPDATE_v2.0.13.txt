SnackHub Update v2.0.13
==========================

Version:
- App version: 2.0.13
- Android versionCode: 33
- iOS buildNumber: 33
- Git tag untuk release: v2.0.13

Perubahan:
1. Menghapus pilihan brand:
   - Advan
   - Apple
   - Motorola
   - Nubia
   - ZTE

2. Daftar brand aktif, otomatis A-Z:
   - Asus
   - Google
   - Honor
   - Huawei
   - Infinix
   - iQOO
   - itel
   - Oppo
   - Poco
   - Realme
   - Redmi
   - Samsung
   - Tecno
   - Vivo
   - Xiaomi

3. Filter MERK HP otomatis menggunakan daftar brand yang sama.

4. Asset gambar device tidak lagi memakai hard-coded source map.
   Source membaca seluruh image yang ada di assets/devices saat Metro membundle.
   Aturan lookup:
   - nama brand "Samsung" -> mencari samsung.png / samsung.jpg / samsung.webp
   - nama brand "Poco" -> mencari poco.png / poco.jpg / poco.webp
   - pencocokan tidak sensitif huruf besar/kecil dan tanda baca
   - jika file brand tidak ada -> default.png

   Dengan demikian jika kelak menambahkan assets/devices/poco.png,
   assets/devices/itel.png, dan seterusnya, source code tidak perlu diubah.
   Aplikasi tetap perlu restart/rebundle atau rebuild APK agar asset baru masuk
   ke bundle aplikasi.

5. Version display splash ikut menggunakan 2.0.13.

Tidak ada perubahan SQL/database.

PENTING - package.json:
Patch ini sengaja tidak menimpa package.json agar dependency Expo yang sudah
Anda update tidak kembali ke versi lama. Setelah overwrite patch, jalankan:

  npm pkg set version=2.0.13

Perintah tersebut hanya menyinkronkan field version di package.json dan tidak
mengubah dependency.

Versioning mulai sekarang:
- PATCH: bug fix, revisi UI/UX kecil, opsi/data, refactor kompatibel.
- MINOR: fitur baru yang backward-compatible.
- MAJOR: perubahan yang tidak backward-compatible / perubahan arsitektur besar.

Tidak lagi menggunakan nama r10, r11, dan seterusnya.
