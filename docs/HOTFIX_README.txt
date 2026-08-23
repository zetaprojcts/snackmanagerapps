SNACKMANAGER CUMULATIVE PATCH v2.0.2
===================================
Tanggal: 23 Agustus 2026

PENTING
-------
Patch ini sudah menggabungkan hotfix v2.0.1 + revisi v2.0.2.
Anda TIDAK perlu memasang ZIP v2.0.1 terlebih dahulu.
Jika Device Balance hotfix lama sudah pernah diterapkan, SQL kumulatif tetap aman
untuk dijalankan karena RPC/index/trigger terkait dibuat ulang secara idempotent.

VERSI
-----
App version         : 2.0.2
Android versionCode : 22
iOS buildNumber     : 22
DEV build           : APK standalone/internal
PUB build           : AAB

URUTAN INSTALASI
----------------
1. Commit/backup project SnackManager saat ini.
2. Buka Supabase Dashboard -> SQL Editor.
3. Jalankan SELURUH isi file:
      RUN_IN_SUPABASE_SQL_EDITOR.sql
   File ini kumulatif: migration 014 (v2.0.1) + 015 (v2.0.2).
4. Perhatikan NOTICE dari SQL. Script tidak menghapus/mengoreksi transaksi historis.
   Bila ada row historis invalid, jalankan:
      DATA_AUDIT_v2.0.2.sql
   File audit hanya SELECT/read-only.
5. Extract isi ZIP ke ROOT project SnackManager dan pilih overwrite/replace.
6. Asset gambar sengaja TIDAK dibundel. Pertahankan nama berikut:
      assets/splash.png          -> native/Expo splash
      assets/splash-screen.png   -> custom splash gambar ke-3 (3,5 detik)
      assets/icon.png            -> icon/logo gambar ke-4
      assets/adaptive-icon.png   -> Android adaptive icon gambar ke-4
      assets/favicon.png         -> optional favicon
7. Supabase Dashboard -> Authentication -> URL Configuration -> Redirect URLs:
      snackmanager://auth/callback
   Ini diperlukan untuk registrasi/perubahan email dan tidak dapat diatur lewat SQL.
8. Jalankan static smoke check:
      npm run verify:hotfix
9. Install dependency seperti workflow project biasa bila belum tersedia:
      npm install
10. Jalankan DEV:
      npm run start:dev
11. Lakukan QA menggunakan QA_CHECKLIST_v2.0.2.md.

BUILD
-----
APK DEV standalone/internal:
  eas build --platform android --profile development

AAB production/PUB:
  eas build --platform android --profile production

Patch ini tidak menambahkan expo-dev-client karena profile DEV memang ditujukan
sebagai APK standalone/internal, sesuai workflow project saat ini.

E-WALLET
--------
UI '-' / database NULL = e-wallet belum diatur.
Device tersebut masih dapat menerima Pendapatan, tetapi tidak dapat melakukan Penarikan.
Penarikan hanya diizinkan untuk: Dana, OVO, GoPay, ShopeePay.

TOOLTIP DEVICE DETAIL
---------------------
Tooltip chart v2.0.2 menggunakan renderTooltip + autoCenterTooltip dan menambah
headroom internal chart. Tooltip tidak lagi memakai absolute topLabelComponent yang
menyebabkan nilai melayang atau terpotong di bagian atas chart.

SQL HISTORIS
------------
Migration menggunakan constraint NOT VALID agar row historis bermasalah tidak tiba-tiba
membuat migration gagal. Jika data lama bersih, constraint divalidasi otomatis. Jika tidak,
SQL hanya mengeluarkan NOTICE. Koreksi data historis harus ditinjau manual terlebih dahulu.

CATATAN VERIFIKASI
------------------
- 42 file TS/TSX telah melewati TypeScript transpile syntax check: 0 syntax error.
- npm run verify:hotfix: 19 static checks passed pada paket pembentukan.
- Full Expo lint/build tidak diklaim selesai di environment pembentukan patch karena
  dependency npm tidak tersedia lengkap. Jalankan npm install/npm run lint di workstation.

Revision r1: corrected the read-only DATA_AUDIT constraint-status ORDER BY query.
