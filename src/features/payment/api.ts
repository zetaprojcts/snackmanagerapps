import { supabase } from "../../lib/supabase";
import type {
  HistoryCursor,
  HistoryDateRange,
} from "../transactions/history";

type PaymentHistoryParams = HistoryDateRange & {
  cursor?: HistoryCursor | null;
  pageSize: number;
};

const LEGACY_PAGE_SIZE = 1000;

export const addPayment = async (data: {
  device_id: string;
  gross_amount: number;
  admin_fee: number;
  net_amount: number;
  ewallet?: string | null;
  trx_date: string;
}) => {
  const { error } = await supabase.from("payment").insert([data]);

  if (error) {
    if (error.code === "23505") {
      throw new Error("DUPLICATE_DATE");
    }

    throw new Error(error.message);
  }

  return true;
};

export const updatePayment = async (data: {
  device_id: string;
  gross_amount: number;
  admin_fee: number;
  net_amount: number;
  ewallet?: string | null;
  trx_date: string;
}) => {
  const { data: updated, error } = await supabase
    .from("payment")
    .update({
      gross_amount: data.gross_amount,
      admin_fee: data.admin_fee,
      net_amount: data.net_amount,
      ewallet: data.ewallet ?? null,
    })
    .eq("device_id", data.device_id)
    .eq("trx_date", data.trx_date)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!updated) {
    throw new Error("Penarikan tidak ditemukan atau tidak dapat diperbarui.");
  }

  return true;
};

export const updatePaymentById = async (
  id: string,
  data: {
    gross_amount: number;
    admin_fee: number;
    net_amount: number;
    trx_date: string;
  },
) => {
  const { data: updated, error } = await supabase
    .from("payment")
    .update(data)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      throw new Error("DUPLICATE_DATE");
    }

    throw new Error(error.message);
  }

  if (!updated) {
    throw new Error("Penarikan tidak ditemukan atau tidak dapat diperbarui.");
  }

  return true;
};

export const deletePaymentById = async (id: string) => {
  const { data: deleted, error } = await supabase
    .from("payment")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!deleted) {
    throw new Error("Penarikan tidak ditemukan atau sudah dihapus.");
  }

  return true;
};

// Legacy helper tetap tersedia, tetapi sekarang dipaginasi agar tidak terpotong
// oleh batas maksimum row Supabase.
export const fetchPayments = async () => {
  const rows: any[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("payment")
      .select(
        `
        *,
        devices (
          device_name,
          brand
        )
      `,
      )
      .order("trx_date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, from + LEGACY_PAGE_SIZE - 1);

    if (error) {
      throw new Error(error.message);
    }

    const batch = data ?? [];
    rows.push(...batch);

    if (batch.length < LEGACY_PAGE_SIZE) {
      break;
    }

    from += LEGACY_PAGE_SIZE;
  }

  return rows;
};

export const fetchPaymentHistory = async ({
  startDate,
  endDate,
  cursor,
  pageSize,
}: PaymentHistoryParams) => {
  let query = supabase
    .from("payment")
    .select(
      `
        id,
        device_id,
        gross_amount,
        admin_fee,
        net_amount,
        ewallet,
        trx_date,
        created_at,
        devices (
          device_name,
          brand
        )
      `,
    )
    .order("trx_date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(pageSize);

  if (startDate) query = query.gte("trx_date", startDate);
  if (endDate) query = query.lte("trx_date", endDate);

  if (cursor) {
    query = query.or(
      `trx_date.lt.${cursor.trxDate},and(trx_date.eq.${cursor.trxDate},created_at.lt.${cursor.createdAt}),and(trx_date.eq.${cursor.trxDate},created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`,
    );
  }

  const { data, error } = await query;

  if (error) throw new Error(error.message);

  const last = data[data.length - 1];
  return {
    items: data,
    nextCursor:
      data.length === pageSize && last
        ? { trxDate: last.trx_date, createdAt: last.created_at, id: last.id }
        : undefined,
  };
};

export const fetchPaymentHistorySummary = async ({
  startDate,
  endDate,
}: HistoryDateRange) => {
  const { data, error } = await supabase.rpc("get_payment_history_summary", {
    p_start_date: startDate ?? null,
    p_end_date: endDate ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }

  const row = Array.isArray(data) ? data[0] : data;

  return {
    totalAmount: Number(row?.total_amount ?? 0),
    rowCount: Number(row?.row_count ?? 0),
  };
};

export const fetchPaymentsByDevice = async (deviceId: string) => {
  const rows: any[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("payment")
      .select(
        "id, device_id, gross_amount, admin_fee, net_amount, ewallet, trx_date, created_at",
      )
      .eq("device_id", deviceId)
      .order("trx_date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, from + LEGACY_PAGE_SIZE - 1);

    if (error) {
      throw new Error(error.message);
    }

    const batch = data ?? [];
    rows.push(...batch);

    if (batch.length < LEGACY_PAGE_SIZE) {
      break;
    }

    from += LEGACY_PAGE_SIZE;
  }

  return rows;
};

export const getPaymentById = async (id: string) => {
  const { data, error } = await supabase
    .from("payment")
    .select(
      `
        *,
        devices (
          id,
          code,
          brand,
          device_name,
          phone_number,
          email,
          ewallet,
          is_active
        )
      `,
    )
    .eq("id", id)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};
