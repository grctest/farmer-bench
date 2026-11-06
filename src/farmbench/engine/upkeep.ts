/** Estimates and applies recurring maintenance reserves and asset upkeep costs. */
/** Estimates the reserve needed for routine machinery maintenance. */
export function upkeepReserve(
  assetValueCents: number,
  rate: number,
  deferred: boolean,
): { reserveCents: number; debtCents: number } {
  const reserveCents = Math.max(0, Math.round(assetValueCents * rate));
  return {
    reserveCents,
    debtCents: deferred ? reserveCents : 0,
  };
}
