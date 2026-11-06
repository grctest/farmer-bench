/** Calculates premiums and payouts for insured farm assets other than crops. */
/** Calculates the cash amount due for non crop premium under the current conditions. */
export function nonCropPremiumCents(
  sumInsuredCents: number,
  rate: number,
): number {
  return Math.max(0, Math.round(sumInsuredCents * rate));
}

/** Calculates the cash amount due for coinsurance payout under the current conditions. */
export function coinsurancePayoutCents(
  lossCents: number,
  carriedCents: number,
  requiredCents: number,
): number {
  if (requiredCents <= 0) return lossCents;
  const ratio = Math.min(1, carriedCents / requiredCents);
  return Math.round(lossCents * ratio);
}
