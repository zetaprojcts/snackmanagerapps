-- SnackManager v2.0.2 Stability & UX Hardening
-- Safe to run after v2.0.1. This migration contains only additive / validation
-- hardening required by the v2.0.2 client.

-- ---------------------------------------------------------------------------
-- 1) Cursor-pagination indexes.
-- History pages sort by trx_date DESC, created_at DESC, id DESC so new rows
-- inserted while scrolling do not shift offset pages.
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS income_history_cursor_idx
  ON public.income (trx_date DESC, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS payment_history_cursor_idx
  ON public.payment (trx_date DESC, created_at DESC, id DESC);

-- ---------------------------------------------------------------------------
-- 2) Restrict new device/payment e-wallet values to the canonical values.
-- NULL intentionally means "belum diatur" and remains valid.
-- NOT VALID keeps historical non-canonical rows readable until audited.
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conname = 'devices_ewallet_valid'
      AND conrelid = 'public.devices'::regclass
  ) THEN
    ALTER TABLE public.devices
      ADD CONSTRAINT devices_ewallet_valid
      CHECK (ewallet IS NULL OR ewallet IN ('Dana', 'OVO', 'GoPay', 'ShopeePay'))
      NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conname = 'payment_ewallet_valid'
      AND conrelid = 'public.payment'::regclass
  ) THEN
    ALTER TABLE public.payment
      ADD CONSTRAINT payment_ewallet_valid
      CHECK (ewallet IS NULL OR ewallet IN ('Dana', 'OVO', 'GoPay', 'ShopeePay'))
      NOT VALID;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3) Validate historical financial constraints only when existing data is
-- already clean. Nothing is deleted or rewritten automatically. Existing
-- constraints are checked first so the direct-run SQL remains safe on a
-- database whose older hardening migration was applied in a different order.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  invalid_income bigint;
  invalid_payment bigint;
  invalid_device_wallet bigint;
  invalid_payment_wallet bigint;
BEGIN
  SELECT COUNT(*) INTO invalid_income
  FROM public.income
  WHERE amount IS NULL OR amount <= 0;

  SELECT COUNT(*) INTO invalid_payment
  FROM public.payment
  WHERE gross_amount IS NULL
     OR gross_amount <= 0
     OR admin_fee IS NULL
     OR admin_fee < 0
     OR net_amount IS NULL
     OR net_amount < 0
     OR net_amount <> gross_amount - admin_fee;

  SELECT COUNT(*) INTO invalid_device_wallet
  FROM public.devices
  WHERE ewallet IS NOT NULL
    AND ewallet NOT IN ('Dana', 'OVO', 'GoPay', 'ShopeePay');

  SELECT COUNT(*) INTO invalid_payment_wallet
  FROM public.payment
  WHERE ewallet IS NOT NULL
    AND ewallet NOT IN ('Dana', 'OVO', 'GoPay', 'ShopeePay');

  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conname = 'income_amount_positive'
      AND conrelid = 'public.income'::regclass
  ) THEN
    IF invalid_income = 0 THEN
      ALTER TABLE public.income VALIDATE CONSTRAINT income_amount_positive;
    ELSE
      RAISE NOTICE 'income_amount_positive belum divalidasi: % row historis invalid. Jalankan DATA_AUDIT_v2.0.2.sql.', invalid_income;
    END IF;
  ELSE
    RAISE NOTICE 'Constraint income_amount_positive belum ada; migration hardening schema lama perlu diverifikasi.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conname = 'payment_amounts_valid'
      AND conrelid = 'public.payment'::regclass
  ) THEN
    IF invalid_payment = 0 THEN
      ALTER TABLE public.payment VALIDATE CONSTRAINT payment_amounts_valid;
    ELSE
      RAISE NOTICE 'payment_amounts_valid belum divalidasi: % row historis invalid. Jalankan DATA_AUDIT_v2.0.2.sql.', invalid_payment;
    END IF;
  ELSE
    RAISE NOTICE 'Constraint payment_amounts_valid belum ada; migration hardening schema lama perlu diverifikasi.';
  END IF;

  IF invalid_device_wallet = 0 THEN
    ALTER TABLE public.devices VALIDATE CONSTRAINT devices_ewallet_valid;
  ELSE
    RAISE NOTICE 'devices_ewallet_valid belum divalidasi: % device memakai nilai e-wallet non-kanonik.', invalid_device_wallet;
  END IF;

  IF invalid_payment_wallet = 0 THEN
    ALTER TABLE public.payment VALIDATE CONSTRAINT payment_ewallet_valid;
  ELSE
    RAISE NOTICE 'payment_ewallet_valid belum divalidasi: % payment historis memakai nilai e-wallet non-kanonik.', invalid_payment_wallet;
  END IF;
END;
$$;
