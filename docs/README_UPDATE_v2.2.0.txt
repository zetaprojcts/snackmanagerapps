SnackHub Update v2.2.0

App version         : 2.2.0
Android versionCode : 37
iOS buildNumber     : 37
Suggested Git tag   : v2.2.0

IMPORTANT DATABASE STEP
=======================
This release requires the new Supabase migration before testing the new
E-Wallet/admin-fee flow:

  supabase/migrations/20260903133000_017_dynamic_ewallet_admin_fee.sql

Apply with your normal Supabase migration workflow (for example `supabase db push`)
against the correct environment before running the updated client.

Behavior after migration:
- Existing default E-Wallet methods are created with Rp 0 but are marked as
  "Belum diatur" until the user explicitly saves each fee.
- Saving Rp 0 is valid and marks that E-Wallet as configured.
- New E-Wallet methods can be added from Profile → Biaya Admin & E-Wallet.
- Active E-Wallet methods automatically appear in Add/Edit Device.
- A withdrawal cannot be saved if its device E-Wallet has no configured fee.
