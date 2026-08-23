SnackManager v2.0.2 - Navigation Full Files r2

TUJUAN
Memperbaiki warning/error development:
"The action 'GO_BACK' was not handled by any navigator."

BERBASIS
SnackManager Cumulative Patch v2.0.2 r1.

ISI
- src/app/index.tsx (baru): root anchor/auth-aware redirect
- src/app/_layout.tsx: initialRouteName=index + root Stack.Screen index
- src/app/device-detail.tsx: safe back fallback ke Devices
- src/app/edit-device.tsx: safe back fallback ke Devices
- src/app/income-detail.tsx: safe back fallback ke Income
- src/app/payment-detail.tsx: safe back fallback ke Payment
- src/app/account.tsx: safe back fallback ke Devices
- src/app/action-sheet-modal.tsx: safe close/back fallback ke Devices

CARA PASANG
1. Pastikan Cumulative Patch v2.0.2 r1 sudah menjadi baseline project.
2. Salin isi folder src dari paket ini ke root project dan overwrite file yang sama.
3. File src/app/index.tsx adalah file baru.
4. Stop Metro lalu jalankan kembali:
   npm run start:dev
5. Tutup aplikasi sepenuhnya di Android lalu buka ulang.
6. Uji login, logout, deep-link auth callback, detail device, edit device,
   detail income/payment, Account, dan modal tambah.

CATATAN
Tidak ada perubahan SQL/database pada revisi navigation ini.
Warning setLayoutAnimationEnabledExperimental adalah warning New Architecture
dan tidak ditangani oleh patch ini karena bukan penyebab GO_BACK.
