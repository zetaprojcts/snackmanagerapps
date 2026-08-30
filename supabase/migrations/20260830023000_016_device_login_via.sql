-- SnackHub - Device login method
-- Adds an optional login method for each managed device.

ALTER TABLE public.devices
  ADD COLUMN IF NOT EXISTS login_via text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.devices'::regclass
      AND conname = 'devices_login_via_valid'
  ) THEN
    ALTER TABLE public.devices
      ADD CONSTRAINT devices_login_via_valid
      CHECK (login_via IS NULL OR login_via IN ('email', 'phone'));
  END IF;
END
$$;

ALTER TABLE public.devices
  VALIDATE CONSTRAINT devices_login_via_valid;

COMMENT ON COLUMN public.devices.login_via IS
  'Optional device login method: email or phone.';
