SnackHub Update v2.0.14
==========================

Version
-------
App version         : 2.0.14
Android versionCode : 34
iOS buildNumber     : 34
Git tag             : v2.0.14

Penting
-------
v2.0.14 ini bersifat KUMULATIF untuk perubahan brand/device selector yang
sebelumnya berada pada revisi r10 tetapi tidak ikut terbawa lengkap ke paket
v2.0.13. Anda cukup menimpa file v2.0.14 ini pada project saat ini.

Perbaikan
---------
1. Brand baru sekarang benar-benar dipakai pada:
   - Tambah Perangkat
   - Edit Perangkat
   - Filter MERK HP

2. Brand Redmi dihapus.
   Xiaomi digunakan sebagai brand untuk device Xiaomi/Redmi sesuai keputusan
   project.

3. Brand aktif (A-Z):
   Asus
   Google
   Honor
   Huawei
   Infinix
   iQOO
   itel
   Oppo
   Poco
   Realme
   Samsung
   Tecno
   Vivo
   Xiaomi

4. Dropdown Nama Brand:
   - maxHeight 300
   - scrollable
   - menggunakan satu sumber BRANDS yang sama

5. Dropdown Pilih Perangkat pada Tambah Pemasukan/Penarikan:
   - menghapus konfigurasi lama 72% tinggi layar
   - maxHeight 300
   - scrollable
   - styling container sama dengan dropdown aplikasi yang sudah ada
   - tidak mengubah desain bottom sheet utama

6. Asset device:
   - tetap memakai lookup otomatis dari assets/devices
   - contoh Samsung -> samsung.png
   - Poco -> poco.png
   - itel -> itel.png
   - jika tidak ada file yang cocok -> default.png
   Menambahkan asset brand baru tidak memerlukan perubahan source; cukup
   restart/rebundle atau rebuild APK.

Tidak ada SQL/migration baru.

Setelah overwrite:
1. Jalankan:
   npm pkg set version=2.0.14
2. Jalankan:
   npx expo-doctor
3. Jalankan:
   npm run start:dev

Catatan:
package.json tidak disertakan agar dependency Expo yang sudah Anda update tidak
tertindih oleh versi dependency dari patch lama.
