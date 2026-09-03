# SnackHub v2.2.0

## Dynamic E-Wallet & Admin Fee Settings

- Moved withdrawal admin fees from hardcoded client values to per-user database settings.
- Added **Profile → Biaya Admin & E-Wallet** management.
- Existing DANA, OVO, GoPay, and ShopeePay settings start at Rp 0 with **Belum diatur** status until the user explicitly saves them.
- Rp 0 is a valid configured admin fee after it is saved.
- Added support for adding new E-Wallet methods without changing application source code.
- Added active/nonactive status for E-Wallet methods.
- Device add/edit forms now load E-Wallet choices dynamically from the user's active settings.
- Withdrawal creation now reads the configured admin fee for the device E-Wallet.
- If the selected E-Wallet fee has not been configured, the app blocks the withdrawal and shows **Batal** / **Atur Biaya Admin** actions.
- The settings action opens the matching E-Wallet configuration when possible.
- Renaming an E-Wallet updates current device references while historical payment rows keep their original E-Wallet/admin-fee snapshot.
- Existing transaction admin fees remain unchanged when settings are edited later.

## Database

- Added `public.user_ewallets` with tenant RLS.
- Added per-user case-insensitive unique E-Wallet names.
- Added automatic default E-Wallet seeding for existing and future users.
- Removed hardcoded E-Wallet CHECK constraints from `devices` and `payment` so future methods can be stored.

## Version

- Application version: 2.2.0
- Android versionCode: 37
- iOS buildNumber: 37
