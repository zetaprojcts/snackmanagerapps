-- SnackManager v2.0.1 Functional & Consistency Hotfix
-- Safe to run after the previous Device Balance hotfix. The statements below
-- are idempotent and also recreate the balance RPCs so this migration can be
-- used as a cumulative SQL hotfix.

-- ---------------------------------------------------------------------------
-- 1) Preserve the e-wallet used by each historical payment.
-- ---------------------------------------------------------------------------
ALTER TABLE public.payment
  ADD COLUMN IF NOT EXISTS ewallet text;

-- Existing rows did not store an e-wallet snapshot. Backfill from the current
-- device value as the best available historical value. New rows will store the
-- e-wallet at transaction time from the application.
UPDATE public.payment AS p
SET ewallet = d.ewallet
FROM public.devices AS d
WHERE p.device_id = d.id
  AND (p.ewallet IS NULL OR btrim(p.ewallet) = '');

-- ---------------------------------------------------------------------------
-- 2) Keep the legacy devices.status column synchronized with is_active.
-- ---------------------------------------------------------------------------
UPDATE public.devices
SET status = CASE WHEN is_active THEN 'active' ELSE 'inactive' END
WHERE status IS DISTINCT FROM CASE WHEN is_active THEN 'active' ELSE 'inactive' END;

CREATE OR REPLACE FUNCTION public.sync_device_active_status()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.status := CASE WHEN COALESCE(NEW.is_active, true) THEN 'active' ELSE 'inactive' END;
    RETURN NEW;
  END IF;

  IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    NEW.status := CASE WHEN NEW.is_active THEN 'active' ELSE 'inactive' END;
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.is_active := lower(COALESCE(NEW.status, 'inactive')) = 'active';
    NEW.status := CASE WHEN NEW.is_active THEN 'active' ELSE 'inactive' END;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_device_active_status_trigger ON public.devices;
CREATE TRIGGER sync_device_active_status_trigger
BEFORE INSERT OR UPDATE OF is_active, status ON public.devices
FOR EACH ROW
EXECUTE FUNCTION public.sync_device_active_status();

REVOKE ALL ON FUNCTION public.sync_device_active_status() FROM PUBLIC, anon, authenticated;

-- Composite indexes for device/date aggregation and filtered recent activity.
CREATE INDEX IF NOT EXISTS income_device_trx_date_idx
  ON public.income (device_id, trx_date DESC);
CREATE INDEX IF NOT EXISTS payment_device_trx_date_idx
  ON public.payment (device_id, trx_date DESC);

-- ---------------------------------------------------------------------------
-- 3) Cumulative device balance RPCs (fixes PostgREST max_rows truncation).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_devices_with_balance()
RETURNS TABLE (
  id uuid,
  code text,
  device_name text,
  phone_number text,
  email text,
  ewallet text,
  is_active boolean,
  created_at timestamptz,
  updated_at timestamptz,
  brand text,
  status text,
  user_id uuid,
  balance numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH income_totals AS (
    SELECT
      i.device_id,
      COALESCE(SUM(i.amount), 0)::numeric AS total_income
    FROM public.income AS i
    GROUP BY i.device_id
  ),
  payment_totals AS (
    SELECT
      p.device_id,
      COALESCE(SUM(p.gross_amount), 0)::numeric AS total_payment
    FROM public.payment AS p
    GROUP BY p.device_id
  )
  SELECT
    d.id,
    d.code,
    d.device_name,
    d.phone_number,
    d.email,
    d.ewallet,
    d.is_active,
    d.created_at,
    d.updated_at,
    d.brand,
    d.status,
    d.user_id,
    (COALESCE(i.total_income, 0) - COALESCE(p.total_payment, 0))::numeric AS balance
  FROM public.devices AS d
  LEFT JOIN income_totals AS i ON i.device_id = d.id
  LEFT JOIN payment_totals AS p ON p.device_id = d.id
  ORDER BY d.device_name ASC;
$$;

REVOKE ALL ON FUNCTION public.get_devices_with_balance() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_devices_with_balance() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_device_balance_summary(
  p_device_id uuid
)
RETURNS TABLE (
  total_income numeric,
  total_payment numeric,
  balance numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH income_summary AS (
    SELECT COALESCE(SUM(i.amount), 0)::numeric AS total_income
    FROM public.income AS i
    WHERE i.device_id = p_device_id
  ),
  payment_summary AS (
    SELECT COALESCE(SUM(p.gross_amount), 0)::numeric AS total_payment
    FROM public.payment AS p
    WHERE p.device_id = p_device_id
  )
  SELECT
    i.total_income,
    p.total_payment,
    (i.total_income - p.total_payment)::numeric AS balance
  FROM income_summary AS i
  CROSS JOIN payment_summary AS p;
$$;

REVOKE ALL ON FUNCTION public.get_device_balance_summary(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_device_balance_summary(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- 4) Device Detail period-aware aggregation.
--    Summary, chart and recent activity all use the same selected date range.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_device_period_summary(
  p_device_id uuid,
  p_start_date date,
  p_end_date date
)
RETURNS TABLE (
  total_income numeric,
  total_payment numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    COALESCE((
      SELECT SUM(i.amount)
      FROM public.income AS i
      WHERE i.device_id = p_device_id
        AND i.trx_date >= LEAST(p_start_date, p_end_date)
        AND i.trx_date <= GREATEST(p_start_date, p_end_date)
    ), 0)::numeric AS total_income,
    COALESCE((
      SELECT SUM(p.gross_amount)
      FROM public.payment AS p
      WHERE p.device_id = p_device_id
        AND p.trx_date >= LEAST(p_start_date, p_end_date)
        AND p.trx_date <= GREATEST(p_start_date, p_end_date)
    ), 0)::numeric AS total_payment;
$$;

REVOKE ALL ON FUNCTION public.get_device_period_summary(uuid, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_device_period_summary(uuid, date, date) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_device_daily_totals(
  p_device_id uuid,
  p_start_date date,
  p_end_date date
)
RETURNS TABLE (
  trx_date date,
  income_amount numeric,
  payment_amount numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH income_daily AS (
    SELECT
      i.trx_date,
      SUM(i.amount)::numeric AS income_amount
    FROM public.income AS i
    WHERE i.device_id = p_device_id
      AND i.trx_date >= LEAST(p_start_date, p_end_date)
      AND i.trx_date <= GREATEST(p_start_date, p_end_date)
    GROUP BY i.trx_date
  ),
  payment_daily AS (
    SELECT
      p.trx_date,
      SUM(p.gross_amount)::numeric AS payment_amount
    FROM public.payment AS p
    WHERE p.device_id = p_device_id
      AND p.trx_date >= LEAST(p_start_date, p_end_date)
      AND p.trx_date <= GREATEST(p_start_date, p_end_date)
    GROUP BY p.trx_date
  )
  SELECT
    COALESCE(i.trx_date, p.trx_date) AS trx_date,
    COALESCE(i.income_amount, 0)::numeric AS income_amount,
    COALESCE(p.payment_amount, 0)::numeric AS payment_amount
  FROM income_daily AS i
  FULL OUTER JOIN payment_daily AS p USING (trx_date)
  ORDER BY trx_date ASC;
$$;

REVOKE ALL ON FUNCTION public.get_device_daily_totals(uuid, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_device_daily_totals(uuid, date, date) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_device_recent_activity(
  p_device_id uuid,
  p_start_date date,
  p_end_date date,
  p_limit integer DEFAULT 10
)
RETURNS TABLE (
  transaction_id uuid,
  transaction_type text,
  amount numeric,
  trx_date date,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH activity AS (
    SELECT
      i.id AS transaction_id,
      'income'::text AS transaction_type,
      i.amount::numeric AS amount,
      i.trx_date,
      i.created_at,
      ROW_NUMBER() OVER (
        PARTITION BY 'income'::text
        ORDER BY i.trx_date DESC, i.created_at DESC
      ) AS type_row_number
    FROM public.income AS i
    WHERE i.device_id = p_device_id
      AND i.trx_date >= LEAST(p_start_date, p_end_date)
      AND i.trx_date <= GREATEST(p_start_date, p_end_date)

    UNION ALL

    SELECT
      p.id AS transaction_id,
      'payment'::text AS transaction_type,
      p.gross_amount::numeric AS amount,
      p.trx_date,
      p.created_at,
      ROW_NUMBER() OVER (
        PARTITION BY 'payment'::text
        ORDER BY p.trx_date DESC, p.created_at DESC
      ) AS type_row_number
    FROM public.payment AS p
    WHERE p.device_id = p_device_id
      AND p.trx_date >= LEAST(p_start_date, p_end_date)
      AND p.trx_date <= GREATEST(p_start_date, p_end_date)
  )
  SELECT
    activity.transaction_id,
    activity.transaction_type,
    activity.amount,
    activity.trx_date,
    activity.created_at
  FROM activity
  WHERE activity.type_row_number <= LEAST(GREATEST(COALESCE(p_limit, 10), 1), 50)
  ORDER BY activity.trx_date DESC, activity.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.get_device_recent_activity(uuid, date, date, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_device_recent_activity(uuid, date, date, integer) TO authenticated;

-- ---------------------------------------------------------------------------
-- 5) Dashboard summary for current and previous month.
--    "Penarikan" in the pie uses net_amount while admin_fee stays a separate
--    slice, avoiding double-counting. Total Saldo continues using gross_amount.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_balance_dashboard_summary(
  p_today date DEFAULT CURRENT_DATE
)
RETURNS TABLE(
  total_income numeric,
  total_gross_payment numeric,
  total_admin_fee numeric,
  income_this_month numeric,
  withdrawal_this_month numeric,
  admin_fee_this_month numeric,
  income_last_month numeric,
  withdrawal_last_month numeric,
  admin_fee_last_month numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH bounds AS (
    SELECT
      date_trunc('month', p_today)::date AS month_start,
      (date_trunc('month', p_today) + interval '1 month')::date AS next_month_start,
      (date_trunc('month', p_today) - interval '1 month')::date AS last_month_start
  ),
  income_stats AS (
    SELECT
      COALESCE(SUM(i.amount), 0)::numeric AS total_income,
      COALESCE(SUM(i.amount) FILTER (
        WHERE i.trx_date >= b.month_start
          AND i.trx_date < b.next_month_start
      ), 0)::numeric AS income_this_month,
      COALESCE(SUM(i.amount) FILTER (
        WHERE i.trx_date >= b.last_month_start
          AND i.trx_date < b.month_start
      ), 0)::numeric AS income_last_month
    FROM public.income AS i
    CROSS JOIN bounds AS b
  ),
  payment_stats AS (
    SELECT
      COALESCE(SUM(p.gross_amount), 0)::numeric AS total_gross_payment,
      COALESCE(SUM(p.admin_fee), 0)::numeric AS total_admin_fee,
      COALESCE(SUM(p.net_amount) FILTER (
        WHERE p.trx_date >= b.month_start
          AND p.trx_date < b.next_month_start
      ), 0)::numeric AS withdrawal_this_month,
      COALESCE(SUM(p.admin_fee) FILTER (
        WHERE p.trx_date >= b.month_start
          AND p.trx_date < b.next_month_start
      ), 0)::numeric AS admin_fee_this_month,
      COALESCE(SUM(p.net_amount) FILTER (
        WHERE p.trx_date >= b.last_month_start
          AND p.trx_date < b.month_start
      ), 0)::numeric AS withdrawal_last_month,
      COALESCE(SUM(p.admin_fee) FILTER (
        WHERE p.trx_date >= b.last_month_start
          AND p.trx_date < b.month_start
      ), 0)::numeric AS admin_fee_last_month
    FROM public.payment AS p
    CROSS JOIN bounds AS b
  )
  SELECT
    i.total_income,
    p.total_gross_payment,
    p.total_admin_fee,
    i.income_this_month,
    p.withdrawal_this_month,
    p.admin_fee_this_month,
    i.income_last_month,
    p.withdrawal_last_month,
    p.admin_fee_last_month
  FROM income_stats AS i
  CROSS JOIN payment_stats AS p;
$$;

REVOKE ALL ON FUNCTION public.get_balance_dashboard_summary(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_balance_dashboard_summary(date) TO authenticated;

-- ---------------------------------------------------------------------------
-- 6) Reassert Auth -> profile synchronization. The application now completes
--    the email confirmation deep-link before the new email is shown as active.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_user_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE
  SET
    full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
    email = EXCLUDED.email,
    avatar_url = COALESCE(EXCLUDED.avatar_url, profiles.avatar_url);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_user_profile() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
CREATE TRIGGER on_auth_user_updated
AFTER UPDATE OF email, raw_user_meta_data ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.sync_user_profile();
