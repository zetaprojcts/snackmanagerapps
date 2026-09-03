import { supabase } from "../../lib/supabase";

export type EwalletSetting = {
  id: string;
  user_id: string;
  name: string;
  admin_fee: number;
  fee_configured: boolean;
  is_active: boolean;
  is_system: boolean;
  created_at: string;
  updated_at: string;
};

const normalizeName = (value: string) => value.trim().replace(/\s+/g, " ");

const mapSetting = (row: any): EwalletSetting => ({
  id: row.id,
  user_id: row.user_id,
  name: row.name,
  admin_fee: Number(row.admin_fee ?? 0),
  fee_configured: Boolean(row.fee_configured),
  is_active: Boolean(row.is_active),
  is_system: Boolean(row.is_system),
  created_at: row.created_at,
  updated_at: row.updated_at,
});

export const getEwalletSettings = async () => {
  const { data, error } = await supabase
    .from("user_ewallets")
    .select(
      "id, user_id, name, admin_fee, fee_configured, is_active, is_system, created_at, updated_at",
    )
    .order("is_active", { ascending: false })
    .order("name", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(mapSetting);
};

export const getActiveEwalletSettings = async () => {
  const settings = await getEwalletSettings();
  return settings.filter((item) => item.is_active);
};

export const findEwalletSetting = (
  settings: EwalletSetting[] | undefined,
  walletName: string | null | undefined,
) => {
  const normalized = normalizeName(String(walletName ?? "")).toLocaleLowerCase(
    "id-ID",
  );

  if (!normalized) {
    return undefined;
  }

  return settings?.find(
    (item) =>
      normalizeName(item.name).toLocaleLowerCase("id-ID") === normalized,
  );
};

export const createEwalletSetting = async ({
  name,
  adminFee,
  isActive,
}: {
  name: string;
  adminFee: number;
  isActive: boolean;
}) => {
  const cleanName = normalizeName(name);

  const { data, error } = await supabase
    .from("user_ewallets")
    .insert({
      name: cleanName,
      admin_fee: adminFee,
      fee_configured: true,
      is_active: isActive,
    })
    .select(
      "id, user_id, name, admin_fee, fee_configured, is_active, is_system, created_at, updated_at",
    )
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Nama E-Wallet sudah tersedia.");
    }
    throw new Error(error.message);
  }

  return mapSetting(data);
};

export const updateEwalletSetting = async ({
  id,
  name,
  adminFee,
  isActive,
}: {
  id: string;
  name: string;
  adminFee: number;
  isActive: boolean;
}) => {
  const cleanName = normalizeName(name);

  const { data, error } = await supabase.rpc("update_user_ewallet_setting", {
    p_id: id,
    p_name: cleanName,
    p_admin_fee: adminFee,
    p_is_active: isActive,
  });

  if (error) {
    if (error.code === "23505") {
      throw new Error("Nama E-Wallet sudah tersedia.");
    }
    throw new Error(error.message);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new Error("E-Wallet tidak ditemukan.");
  }

  return mapSetting(row);
};
