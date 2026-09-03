-- SnackHub v2.2.0
-- Dynamic per-user E-Wallet configuration and editable admin fees.

-- Previous client versions restricted E-Wallet names to four hardcoded values.
-- Remove those constraints so new withdrawal methods can be configured without
-- requiring a client/schema release. Historical payment.ewallet remains a text
-- snapshot and is intentionally not rewritten when a wallet is renamed.
ALTER TABLE public.devices
  DROP CONSTRAINT IF EXISTS devices_ewallet_valid;

ALTER TABLE public.payment
  DROP CONSTRAINT IF EXISTS payment_ewallet_valid;

CREATE TABLE IF NOT EXISTS public.user_ewallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid()
    REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  admin_fee numeric(14, 0) NOT NULL DEFAULT 0,
  fee_configured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT user_ewallets_name_not_blank CHECK (btrim(name) <> ''),
  CONSTRAINT user_ewallets_admin_fee_nonnegative CHECK (admin_fee >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS user_ewallets_user_name_ci_key
  ON public.user_ewallets (user_id, lower(btrim(name)));

CREATE INDEX IF NOT EXISTS user_ewallets_user_active_idx
  ON public.user_ewallets (user_id, is_active, name);

DROP TRIGGER IF EXISTS set_user_ewallets_updated_at ON public.user_ewallets;
CREATE TRIGGER set_user_ewallets_updated_at
BEFORE UPDATE ON public.user_ewallets
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.user_ewallets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own ewallets" ON public.user_ewallets;
CREATE POLICY "Users manage own ewallets"
ON public.user_ewallets
FOR ALL
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

REVOKE ALL ON TABLE public.user_ewallets FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_ewallets TO authenticated;

-- Rename/configuration updates run in one database transaction so current
-- device references cannot be left pointing at the old name. Payment rows are
-- intentionally excluded because they are historical snapshots.
CREATE OR REPLACE FUNCTION public.update_user_ewallet_setting(
  p_id uuid,
  p_name text,
  p_admin_fee numeric,
  p_is_active boolean
)
RETURNS SETOF public.user_ewallets
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  current_wallet public.user_ewallets%ROWTYPE;
  normalized_name text := pg_catalog.btrim(
    pg_catalog.regexp_replace(p_name, '\s+', ' ', 'g')
  );
BEGIN
  IF normalized_name IS NULL OR normalized_name = '' THEN
    RAISE EXCEPTION 'Nama E-Wallet wajib diisi.' USING ERRCODE = '22023';
  END IF;

  IF p_admin_fee IS NULL OR p_admin_fee < 0 OR p_admin_fee <> pg_catalog.trunc(p_admin_fee) THEN
    RAISE EXCEPTION 'Biaya admin harus berupa angka bulat mulai dari Rp 0.' USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO current_wallet
  FROM public.user_ewallets
  WHERE id = p_id
    AND user_id = (SELECT auth.uid())
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'E-Wallet tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.user_ewallets
  SET
    name = normalized_name,
    admin_fee = p_admin_fee,
    fee_configured = true,
    is_active = p_is_active
  WHERE id = p_id
    AND user_id = (SELECT auth.uid());

  IF current_wallet.name IS DISTINCT FROM normalized_name THEN
    UPDATE public.devices
    SET ewallet = normalized_name
    WHERE user_id = (SELECT auth.uid())
      AND ewallet = current_wallet.name;
  END IF;

  RETURN QUERY
  SELECT settings.*
  FROM public.user_ewallets AS settings
  WHERE settings.id = p_id
    AND settings.user_id = (SELECT auth.uid());
END;
$$;

REVOKE ALL ON FUNCTION public.update_user_ewallet_setting(uuid, text, numeric, boolean)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_user_ewallet_setting(uuid, text, numeric, boolean)
TO authenticated;

-- Built-in methods are configuration records only. Their fee starts at Rp 0,
-- but fee_configured=false means the user must explicitly save the fee before
-- the method can be used for a new withdrawal.
INSERT INTO public.user_ewallets (
  user_id, name, admin_fee, fee_configured, is_active, is_system
)
SELECT profiles.id, defaults.name, 0, false, true, true
FROM public.profiles AS profiles
CROSS JOIN (
  VALUES ('Dana'), ('OVO'), ('GoPay'), ('ShopeePay')
) AS defaults(name)
ON CONFLICT DO NOTHING;

-- Preserve any non-standard wallet names already referenced by a device. This
-- is useful for databases that contain legacy/custom values from before the
-- hardening constraint was validated.
INSERT INTO public.user_ewallets (
  user_id, name, admin_fee, fee_configured, is_active, is_system
)
SELECT DISTINCT
  devices.user_id,
  btrim(devices.ewallet),
  0,
  false,
  true,
  false
FROM public.devices AS devices
WHERE devices.ewallet IS NOT NULL
  AND btrim(devices.ewallet) <> ''
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.seed_default_user_ewallets()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.user_ewallets (
    user_id, name, admin_fee, fee_configured, is_active, is_system
  )
  VALUES
    (NEW.id, 'Dana', 0, false, true, true),
    (NEW.id, 'OVO', 0, false, true, true),
    (NEW.id, 'GoPay', 0, false, true, true),
    (NEW.id, 'ShopeePay', 0, false, true, true)
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.seed_default_user_ewallets() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS seed_default_user_ewallets_on_profile ON public.profiles;
CREATE TRIGGER seed_default_user_ewallets_on_profile
AFTER INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.seed_default_user_ewallets();
