import { supabase } from "../../lib/supabase";

export type Device = {
  id: string;
  code?: string;
  brand: string | null;
  device_name: string;
  phone_number: string | null;
  email: string | null;
  ewallet: string | null;
  login_via: "email" | "phone" | null;
  is_active: boolean;
  created_at: string;
};

export type DeviceDailyTotal = {
  trx_date: string;
  income_amount: number;
  payment_amount: number;
};

export type DeviceActivity = {
  id: string;
  type: "income" | "payment";
  amount: number;
  trx_date: string;
  created_at: string;
};

export const BRANDS = [
  "Asus",
  "Google",
  "Honor",
  "Huawei",
  "Infinix",
  "iQOO",
  "itel",
  "Oppo",
  "Poco",
  "Realme",
  "Samsung",
  "Tecno",
  "Vivo",
  "Xiaomi",
].sort((a, b) =>
  a.localeCompare(b, "id-ID", { sensitivity: "base" }),
);

type DeviceAssetContext = {
  keys: () => string[];
  (key: string): any;
};

const normalizeBrandAssetKey = (value?: string | null) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

// Expo Router enables Metro context modules. This bundles every supported image
// currently present in assets/devices without requiring a source-code map.
// @ts-expect-error Metro provides require.context in Expo projects.
const DEVICE_ASSET_CONTEXT: DeviceAssetContext = require.context(
  "../../../assets/devices",
  false,
  /\.(png|jpe?g|webp)$/i,
);

const DEVICE_BRAND_IMAGES = DEVICE_ASSET_CONTEXT.keys().reduce<
  Record<string, any>
>((images, assetPath) => {
  const fileName = assetPath
    .replace(/^\.\//, "")
    .replace(/\.[^.]+$/, "");

  images[normalizeBrandAssetKey(fileName)] =
    DEVICE_ASSET_CONTEXT(assetPath);

  return images;
}, {});

const DEFAULT_DEVICE_IMAGE =
  DEVICE_BRAND_IMAGES[normalizeBrandAssetKey("default")];

export const getDeviceBrandImage = (brand?: string | null) =>
  DEVICE_BRAND_IMAGES[normalizeBrandAssetKey(brand)] ??
  DEFAULT_DEVICE_IMAGE;

const normalizeOptionalText = (value?: string | null) => {
  const normalized = value?.trim() ?? "";
  return normalized || null;
};

const normalizeDeviceEmail = (value?: string | null) => {
  const normalized = value?.trim().toLowerCase() ?? "";

  if (normalized && !/^\S+@\S+\.\S+$/.test(normalized)) {
    throw new Error("Email perangkat tidak valid.");
  }

  return normalized || null;
};

export const getDevices = async () => {
  const { data, error } = await supabase
    .from("devices")
    .select("*")
    .order("device_name", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data || [];
};

export const getDevicesWithBalance = async () => {
  const { data, error } = await supabase.rpc("get_devices_with_balance");

  if (error) {
    throw new Error(error.message);
  }

  return data || [];
};

export const getDeviceById = async (id: string) => {
  const { data, error } = await supabase
    .from("devices")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

export const getDeviceDetail = async (
  id: string,
  startDate: string,
  endDate: string,
) => {
  const [device, balanceResponse, periodResponse, dailyResponse, activityResponse] =
    await Promise.all([
      getDeviceById(id),
      supabase.rpc("get_device_balance_summary", {
        p_device_id: id,
      }),
      supabase.rpc("get_device_period_summary", {
        p_device_id: id,
        p_start_date: startDate,
        p_end_date: endDate,
      }),
      supabase.rpc("get_device_daily_totals", {
        p_device_id: id,
        p_start_date: startDate,
        p_end_date: endDate,
      }),
      supabase.rpc("get_device_recent_activity", {
        p_device_id: id,
        p_start_date: startDate,
        p_end_date: endDate,
        p_limit: 10,
      }),
    ]);

  if (balanceResponse.error) {
    throw new Error(balanceResponse.error.message);
  }

  if (periodResponse.error) {
    throw new Error(periodResponse.error.message);
  }

  if (dailyResponse.error) {
    throw new Error(dailyResponse.error.message);
  }

  if (activityResponse.error) {
    throw new Error(activityResponse.error.message);
  }

  const balanceRow = Array.isArray(balanceResponse.data)
    ? balanceResponse.data[0]
    : balanceResponse.data;
  const periodRow = Array.isArray(periodResponse.data)
    ? periodResponse.data[0]
    : periodResponse.data;

  const dailyTotals: DeviceDailyTotal[] = (dailyResponse.data ?? []).map(
    (row: any) => ({
      trx_date: row.trx_date,
      income_amount: Number(row.income_amount ?? 0),
      payment_amount: Number(row.payment_amount ?? 0),
    }),
  );

  const activities: DeviceActivity[] = (activityResponse.data ?? []).map(
    (row: any) => ({
      id: row.transaction_id,
      type: row.transaction_type,
      amount: Number(row.amount ?? 0),
      trx_date: row.trx_date,
      created_at: row.created_at,
    }),
  );

  return {
    device,
    totalIncome: Number(periodRow?.total_income ?? 0),
    totalPayment: Number(periodRow?.total_payment ?? 0),
    balance: Number(balanceRow?.balance ?? 0),
    dailyTotals,
    activities,
  };
};

export const addDevice = async (deviceData: {
  brand: string;
  device_name: string;
  phone_number?: string;
  email?: string;
  ewallet?: string | null;
  login_via?: "email" | "phone" | null;
  is_active: boolean;
}) => {
  const { data, error } = await supabase
    .from("devices")
    .insert([
      {
        brand: deviceData.brand.trim(),
        device_name: deviceData.device_name.trim(),
        phone_number: normalizeOptionalText(deviceData.phone_number),
        email: normalizeDeviceEmail(deviceData.email),
        ewallet: normalizeOptionalText(deviceData.ewallet),
        login_via: deviceData.login_via ?? null,
        is_active: deviceData.is_active,
        status: deviceData.is_active ? "active" : "inactive",
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

export const updateDevice = async (
  id: string,
  deviceData: {
    brand: string;
    device_name: string;
    phone_number?: string;
    email?: string;
    ewallet?: string | null;
    login_via?: "email" | "phone" | null;
    is_active: boolean;
  },
) => {
  const { data, error } = await supabase
    .from("devices")
    .update({
      brand: deviceData.brand.trim(),
      device_name: deviceData.device_name.trim(),
      phone_number: normalizeOptionalText(deviceData.phone_number),
      email: normalizeDeviceEmail(deviceData.email),
      ewallet: normalizeOptionalText(deviceData.ewallet),
      login_via: deviceData.login_via ?? null,
      is_active: deviceData.is_active,
      status: deviceData.is_active ? "active" : "inactive",
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};
