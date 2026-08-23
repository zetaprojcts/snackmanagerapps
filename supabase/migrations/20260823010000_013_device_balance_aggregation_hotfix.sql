-- SnackManager hotfix: server-side device balance aggregation.
-- Prevents totals from being truncated by the Supabase/PostgREST max_rows limit.

DROP FUNCTION IF EXISTS public.get_devices_with_balance();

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
    (
      COALESCE(i.total_income, 0)
      - COALESCE(p.total_payment, 0)
    )::numeric AS balance
  FROM public.devices AS d
  LEFT JOIN income_totals AS i
    ON i.device_id = d.id
  LEFT JOIN payment_totals AS p
    ON p.device_id = d.id
  ORDER BY d.device_name ASC;
$$;

REVOKE ALL ON FUNCTION public.get_devices_with_balance() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_devices_with_balance() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_devices_with_balance() TO authenticated;


DROP FUNCTION IF EXISTS public.get_device_balance_summary(uuid);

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
    SELECT
      COALESCE(SUM(i.amount), 0)::numeric AS total_income
    FROM public.income AS i
    WHERE i.device_id = p_device_id
  ),
  payment_summary AS (
    SELECT
      COALESCE(SUM(p.gross_amount), 0)::numeric AS total_payment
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

REVOKE ALL ON FUNCTION public.get_device_balance_summary(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_device_balance_summary(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_device_balance_summary(uuid) TO authenticated;
