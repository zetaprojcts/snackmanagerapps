# SnackHub — Panduan Migrasi Database DEV dan PUB

Dokumen ini menjelaskan workflow resmi migrasi database SnackHub menggunakan Supabase CLI. Urutan yang digunakan adalah:

**DEV → verifikasi → test aplikasi → PUB → verifikasi → kembalikan link CLI ke DEV**

Dokumen ini juga mencatat kasus khusus history migration lama yang pernah diterapkan melalui Supabase SQL Editor sehingga schema sudah ada, tetapi `supabase migration list` belum mencatatnya di kolom Remote.

---

## 1. Identitas Environment

### Snack-Dev

- Nama project: `Snack-Dev`
- Project Ref: `zjpofklsfmomroblivzl`
- Local runtime:

```powershell
npm run start:dev
```

- Environment file lokal:

```text
.env.snack-dev
```

- `EXPO_PUBLIC_APP_ENV`:

```text
snack-dev
```

### Snack-Pub

- Nama project: `Snack-Pub`
- Project Ref: `ezotuwmvpzoulmyvyaqg`
- Local runtime production:

```powershell
npm run start:pub
```

- Environment file lokal:

```text
.env.snack-pub
```

- `EXPO_PUBLIC_APP_ENV`:

```text
snack-pub
```

- EAS production menggunakan environment `production`.

> Jangan commit database password, Supabase access token, anon key, service-role key, atau isi `.env` ke repository.

---

## 2. Aturan Utama Migrasi

1. **Selalu migrasikan DEV terlebih dahulu.**
2. **Jangan migrasikan PUB sebelum aplikasi lulus test di DEV.**
3. Selalu jalankan `supabase migration list` sebelum `db push`.
4. Selalu jalankan `supabase db push --dry-run` sebelum push sebenarnya.
5. Dry-run harus hanya menampilkan migration yang memang ingin diterapkan.
6. Jika dry-run menampilkan migration lama yang tidak diharapkan, **jangan lanjutkan**.
7. `supabase migration repair --status applied` hanya boleh dipakai jika schema sudah diverifikasi benar-benar sudah terpasang, tetapi history migration belum mencatatnya.
8. Jangan pernah menandai migration baru sebagai `applied` hanya untuk melewati error.
9. Setelah selesai mengubah database PUB, **selalu link kembali Supabase CLI ke DEV**.
10. Folder `supabase/.temp/` dan state link Supabase lain adalah state lokal; jangan dijadikan sumber kebenaran environment production dan jangan sengaja dimasukkan ke release source.

---

## 3. Persiapan Sebelum Migrasi

Buka PowerShell dari root project:

```powershell
cd C:\Projects\snackhub
```

### 3.1 Pastikan versi source benar

```powershell
Get-Content .\package.json | Select-String '"version"'
```

### 3.2 Pastikan file migration baru tersedia

Contoh untuk v2.2.0:

```powershell
Get-ChildItem .\supabase\migrations\*017*
```

Migration v2.2.0:

```text
supabase/migrations/20260903133000_017_dynamic_ewallet_admin_fee.sql
```

### 3.3 Login Supabase CLI

```powershell
supabase login
```

### 3.4 Lihat semua project

```powershell
supabase projects list
```

Pastikan tersedia:

```text
Snack-Dev  zjpofklsfmomroblivzl
Snack-Pub  ezotuwmvpzoulmyvyaqg
```

---

# BAGIAN A — MIGRASI DEV

## 4. Link CLI ke Snack-Dev

```powershell
supabase link --project-ref zjpofklsfmomroblivzl
```

Jika diminta password, masukkan database password milik **Snack-Dev**.

Cek kembali:

```powershell
supabase projects list
```

Pastikan tanda `LINKED` berada di `Snack-Dev`.

---

## 5. Periksa Migration History DEV

```powershell
supabase migration list
```

Kondisi normal sebelum migration baru:

```text
Local                         Remote
migration_lama                migration_lama
migration_baru                [kosong]
```

Contoh v2.2.0 setelah history lama sudah sinkron:

```text
20260823010000                20260823010000
20260823020000                20260823020000
20260823103000                20260823103000
20260830023000                20260830023000
20260903133000
```

---

## 6. Kasus Khusus: Schema Sudah Ada tetapi Remote History Kosong

Bagian ini **bukan langkah wajib setiap migrasi**. Gunakan hanya jika `migration list` menunjukkan migration lama ada di Local tetapi kosong di Remote, sementara migration tersebut sebelumnya pernah dijalankan langsung melalui SQL Editor.

Pada rollout v2.2.0, migration berikut sebelumnya sudah ada di schema DEV dan PUB tetapi belum tercatat dalam migration history:

```text
20260823010000
20260823020000
20260823103000
20260830023000
```

### 6.1 Verifikasi schema terlebih dahulu

Jalankan read-only query melalui Supabase SQL Editor:

```sql
SELECT
  EXISTS (
    SELECT 1
    FROM pg_proc
    WHERE proname = 'get_devices_with_balance'
  ) AS migration_013_balance_function,

  EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'payment'
      AND column_name = 'ewallet'
  ) AS migration_014_payment_ewallet,

  EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'income_history_cursor_idx'
  ) AS migration_015_income_history_index,

  EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'payment_history_cursor_idx'
  ) AS migration_015_payment_history_index,

  EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'devices'
      AND column_name = 'login_via'
  ) AS migration_016_login_via,

  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'devices_login_via_valid'
  ) AS migration_016_login_constraint;
```

Semua harus `true` sebelum history diperbaiki.

### 6.2 Repair history setelah schema terverifikasi

```powershell
supabase migration repair 20260823010000 --status applied
supabase migration repair 20260823020000 --status applied
supabase migration repair 20260823103000 --status applied
supabase migration repair 20260830023000 --status applied
```

Lalu cek:

```powershell
supabase migration list
```

> Jangan repair migration baru yang memang belum dijalankan. Untuk v2.2.0, migration `20260903133000` tidak boleh di-repair sebelum benar-benar di-push.

---

## 7. Dry Run DEV

Sebelum push sebenarnya:

```powershell
supabase db push --dry-run
```

Untuk v2.2.0 hasil yang benar hanya:

```text
20260903133000_017_dynamic_ewallet_admin_fee.sql
```

Jika ada migration lain yang tidak diharapkan, hentikan proses dan audit history terlebih dahulu.

---

## 8. Push Migration ke DEV

Jika dry-run benar:

```powershell
supabase db push
```

Jika diminta konfirmasi, pastikan daftar migration benar lalu jawab `Y`.

Setelah selesai:

```powershell
supabase migration list
```

Migration baru harus muncul sama di Local dan Remote.

Contoh v2.2.0:

```text
20260903133000 | 20260903133000
```

---

## 9. Verifikasi Schema DEV setelah v2.2.0

Jalankan melalui SQL Editor Snack-Dev:

```sql
SELECT
  to_regclass('public.user_ewallets') IS NOT NULL
    AS user_ewallets_exists,

  EXISTS (
    SELECT 1
    FROM pg_class
    WHERE oid = 'public.user_ewallets'::regclass
      AND relrowsecurity = true
  ) AS rls_enabled,

  to_regprocedure(
    'public.update_user_ewallet_setting(uuid,text,numeric,boolean)'
  ) IS NOT NULL AS update_rpc_exists,

  EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'seed_default_user_ewallets_on_profile'
      AND NOT tgisinternal
  ) AS default_seed_trigger_exists;
```

Semua hasil harus `true`.

Cek default E-Wallet:

```sql
SELECT
  name,
  admin_fee,
  fee_configured,
  is_active,
  is_system,
  COUNT(*) AS jumlah
FROM public.user_ewallets
GROUP BY
  name,
  admin_fee,
  fee_configured,
  is_active,
  is_system
ORDER BY name;
```

Default bawaan:

```text
Dana
GoPay
OVO
ShopeePay
```

Pada akun yang belum pernah mengatur fee, kondisi awal adalah:

```text
admin_fee      = 0
fee_configured = false
is_active      = true
is_system      = true
```

`admin_fee = 0` dan `fee_configured = false` berarti **belum pernah dikonfigurasi**. Setelah user menyimpan `Rp 0`, nilainya tetap `0` tetapi `fee_configured` berubah menjadi `true`.

---

## 10. Test Aplikasi DEV

Jalankan:

```powershell
npm run start:dev
```

Checklist minimum untuk v2.2.0:

- Profile → Biaya Admin & E-Wallet dapat dibuka.
- Dana, GoPay, OVO, ShopeePay tampil.
- Biaya admin dapat diubah dan disimpan.
- `Rp 0` dapat disimpan sebagai fee valid.
- E-Wallet baru dapat ditambahkan.
- E-Wallet baru muncul di Add/Edit Perangkat.
- E-Wallet nonaktif tidak muncul sebagai pilihan untuk perangkat baru/perubahan baru.
- Penarikan membaca fee dari setting database, bukan hardcoded source.
- E-Wallet dengan `fee_configured = false` memunculkan popup **Biaya Admin Belum Diatur**.
- Popup memiliki tombol **Batal** dan **Atur Biaya Admin**.
- Tombol **Atur Biaya Admin** membuka E-Wallet yang sesuai.
- Setelah fee disimpan, transaksi dapat dilanjutkan.

### 10.1 Membuat kondisi test `fee_configured = false`

Gunakan hanya pada database DEV.

Cari E-Wallet test:

```sql
SELECT
  ue.id,
  au.email,
  ue.name,
  ue.admin_fee,
  ue.fee_configured,
  ue.is_active
FROM public.user_ewallets ue
JOIN auth.users au ON au.id = ue.user_id
ORDER BY au.email, ue.name;
```

Set satu record menjadi belum dikonfigurasi:

```sql
UPDATE public.user_ewallets
SET fee_configured = false
WHERE id = 'UUID_EWALLET_TEST';
```

Jangan mengubah `is_active` jika yang ingin diuji adalah popup biaya admin belum diatur.

Setelah test, simpan fee melalui UI agar `fee_configured` kembali menjadi `true`.

> Jangan lakukan modifikasi data test seperti ini di PUB.

---

# BAGIAN B — MIGRASI PUB

## 11. Link CLI ke Snack-Pub

Hanya lakukan setelah DEV sudah PASS.

```powershell
supabase link --project-ref ezotuwmvpzoulmyvyaqg
```

Cek:

```powershell
supabase projects list
```

Pastikan `LINKED` berada di `Snack-Pub`.

---

## 12. Periksa Migration History PUB

```powershell
supabase migration list
```

Jika migration lama sudah sinkron, hanya migration baru yang boleh kosong di Remote.

Jika migration 013–016 kosong di Remote tetapi schema PUB sudah diverifikasi memiliki semua objeknya, gunakan repair history yang sama seperti di DEV:

```powershell
supabase migration repair 20260823010000 --status applied
supabase migration repair 20260823020000 --status applied
supabase migration repair 20260823103000 --status applied
supabase migration repair 20260830023000 --status applied
```

Lalu:

```powershell
supabase migration list
```

> Repair hanya history. Jangan gunakan repair tanpa verifikasi schema terlebih dahulu.

---

## 13. Dry Run PUB

```powershell
supabase db push --dry-run
```

Untuk v2.2.0 yang boleh muncul hanya:

```text
20260903133000_017_dynamic_ewallet_admin_fee.sql
```

Jika muncul migration lama lain, **jangan push**.

---

## 14. Push Migration ke PUB

Jika dry-run benar:

```powershell
supabase db push
```

Pastikan migration yang ditawarkan sesuai, lalu konfirmasi.

Verifikasi:

```powershell
supabase migration list
```

Target v2.2.0:

```text
20260903133000 | 20260903133000
```

---

## 15. Verifikasi PUB

Gunakan query read-only yang sama seperti DEV untuk memastikan:

- `public.user_ewallets` ada.
- RLS aktif.
- RPC `update_user_ewallet_setting(...)` ada.
- trigger `seed_default_user_ewallets_on_profile` ada.
- default E-Wallet tersedia untuk user yang relevan.

Jangan membuat data test atau mengubah `fee_configured` secara manual di PUB kecuali memang ada prosedur maintenance yang terencana.

---

# BAGIAN C — KEMBALIKAN CLI KE DEV

## 16. Link Kembali ke Snack-Dev

Setelah migration PUB selesai:

```powershell
supabase link --project-ref zjpofklsfmomroblivzl
```

Cek:

```powershell
supabase projects list
```

Pastikan tanda `LINKED` kembali ke:

```text
Snack-Dev
zjpofklsfmomroblivzl
```

Opsional verifikasi akhir:

```powershell
supabase migration list
```

Tujuannya agar command migration berikutnya secara default tidak diarahkan ke production.

---

# BAGIAN D — SETELAH MIGRASI

## 17. Test Production Environment

Untuk menjalankan source menggunakan konfigurasi PUB secara lokal:

```powershell
npm run start:pub
```

Pastikan `.env.snack-pub` memang menunjuk ke Snack-Pub.

Jangan menyalin atau commit isi `.env.snack-pub` ke repository.

---

## 18. Build APK Production

Setelah DEV dan PUB sudah sinkron dan terverifikasi:

```powershell
npx eas-cli@latest build -p android --profile internal-production
```

Profile `internal-production` menggunakan EAS environment `production` dan menghasilkan APK internal-production sesuai konfigurasi project.

---

# BAGIAN E — WORKFLOW MIGRASI UNTUK UPDATE BERIKUTNYA

Untuk migration berikutnya, misalnya `018`, gunakan pola yang sama tanpa mengulang repair 013–016 jika history Local/Remote sudah sinkron.

### DEV

```powershell
cd C:\Projects\snackhub
supabase link --project-ref zjpofklsfmomroblivzl
supabase migration list
supabase db push --dry-run
supabase db push
supabase migration list
npm run start:dev
```

Lakukan test fitur sampai PASS.

### PUB

```powershell
supabase link --project-ref ezotuwmvpzoulmyvyaqg
supabase migration list
supabase db push --dry-run
supabase db push
supabase migration list
```

### Kembalikan ke DEV

```powershell
supabase link --project-ref zjpofklsfmomroblivzl
supabase projects list
```

---

# 19. Kondisi yang Mengharuskan STOP

Hentikan proses dan audit sebelum melanjutkan jika salah satu kondisi berikut terjadi:

- `supabase projects list` menunjukkan CLI linked ke project yang salah.
- `migration list` memiliki gap yang tidak dipahami.
- Dry-run menawarkan banyak migration lama yang seharusnya sudah ada.
- Migration baru sudah muncul di Remote padahal belum pernah sengaja di-push.
- Schema verification tidak sesuai dengan migration history.
- Ada error SQL saat push.
- Aplikasi DEV gagal setelah migration.
- Perubahan menyentuh data historis/financial tetapi belum ada audit atau backup yang sesuai.

Jangan menyelesaikan kondisi tersebut dengan sembarang `migration repair`.

---

# 20. Ringkasan Singkat

```text
SOURCE BARU + MIGRATION BARU
        ↓
LINK → Snack-Dev
        ↓
MIGRATION LIST
        ↓
REPAIR HISTORY hanya jika schema lama sudah diverifikasi
        ↓
DB PUSH --DRY-RUN
        ↓
DB PUSH DEV
        ↓
VERIFY SCHEMA + TEST APP DEV
        ↓
PASS
        ↓
LINK → Snack-Pub
        ↓
MIGRATION LIST
        ↓
DB PUSH --DRY-RUN
        ↓
DB PUSH PUB
        ↓
VERIFY PUB
        ↓
LINK KEMBALI → Snack-Dev
        ↓
BUILD PRODUCTION
```

---

## Catatan v2.2.0

Migration yang digunakan:

```text
20260903133000_017_dynamic_ewallet_admin_fee.sql
```

Status rollout v2.2.0 yang telah dilakukan:

- Snack-Dev: migration 017 berhasil diterapkan dan diuji.
- Snack-Pub: migration 017 berhasil diterapkan.
- History migration 013–016 diselaraskan setelah schema DEV dan PUB diverifikasi sudah memiliki perubahan tersebut.
- Supabase CLI lokal dikembalikan ke Snack-Dev setelah migration production selesai.
