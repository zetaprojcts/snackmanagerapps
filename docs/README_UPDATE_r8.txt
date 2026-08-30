SnackHub v2.0.2 - Feature & Rebrand Update r8
Date: 2026-08-30

BASELINE
Apply this update on top of the latest SnackManager/SnackHub v2.0.2 source that already includes:
- Cumulative v2.0.2 r1
- Navigation r2
- UI Chart r3
- Tooltip Edge Fix r4
- Splash Native Restore + Version r7

UPDATES INCLUDED
1. Device Detail
   - Phone number moved from the device header into the detail rows.
   - Detail rows now show Email, Phone Number, E-Wallet, and Login Via.
   - Login Via uses a lock icon and displays Email / Nomor Telepon / -.

2. Add/Edit Device
   - Adds Login Via dropdown.
   - Options: Email / Nomor Telepon.
   - Default is empty.
   - Selecting Email requires an email value.
   - Selecting Nomor Telepon requires a phone number value.

3. Device selector in Add Income / Add Payment
   - Modal list is centered.
   - Height is approximately 72% of screen height.
   - List remains vertically scrollable.

4. App dialogs
   - Existing Alert.alert calls are rendered by a global SnackHub themed dialog host.
   - White dialog surface.
   - Primary blue buttons.
   - Cancel button uses white surface with blue outline/text.
   - Existing success/error/confirmation behavior is preserved.

5. E-Wallet admin fee
   - GoPay admin fee changed from Rp 2.500 to Rp 1.000 for new/recalculated transactions.
   - Historical payment records keep their stored admin_fee.

6. Device search
   - Search now matches device name, email, phone number, and e-wallet.

7. Rebrand
   - Expo display name: SnackHub.
   - Expo slug: snackhub.
   - Deep-link scheme: snackhub.
   - Auth redirect in source: snackhub://auth/callback.
   - Login screen and relevant project docs updated to SnackHub.
   - Android package ID intentionally remains com.difaworks.snackhub so installed-app/update compatibility is not broken.

DATABASE
Run RUN_IN_SUPABASE_SQL_EDITOR.sql once before using the new Login Via field.
It adds public.devices.login_via and validates allowed values: email / phone / NULL.

SUPABASE AUTH IMPORTANT
Add this Redirect URL in Supabase Authentication -> URL Configuration:
  snackhub://auth/callback
During transition, you may keep the old snackmanager://auth/callback until older APKs are no longer used.

ASSET NOTE
No image asset was modified in this package. This is intentional to preserve the current UI/artwork.
If splash.png or splash-screen.png still contains the old "Snack Device Manager" wording, replace only those image assets later with the same design using the SnackHub wordmark.

INSTALL
1. Backup/commit the current project.
2. Run RUN_IN_SUPABASE_SQL_EDITOR.sql in Supabase SQL Editor.
3. Copy the ZIP contents to the project root and overwrite matching files.
4. Add snackhub://auth/callback to Supabase Redirect URLs.
5. Run:
   npm run start:dev
6. QA add/edit device, device detail, device search, add income/payment selectors, dialogs, and GoPay admin fee.
7. Rebuild APK after QA when ready.

VERSION
App version remains 2.0.2. This package is an r8 source revision, not a release-version bump.
