export const ADMIN_FEES = {
  ShopeePay: 750,
  Dana: 2500,
  OVO: 2500,
  GoPay: 2500,
} as const;

export type SupportedWallet = keyof typeof ADMIN_FEES;

export const isSupportedWallet = (
  wallet: string | null | undefined,
): wallet is SupportedWallet => Boolean(wallet && wallet in ADMIN_FEES);

export const getAdminFeeForWallet = (
  wallet: string | null | undefined,
): number | null => {
  if (!isSupportedWallet(wallet)) {
    return null;
  }

  return ADMIN_FEES[wallet];
};
