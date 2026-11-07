/** Calculates routine machinery reserves and deferred-upkeep debt. */
export function upkeepReserve(
  assetValueCents: number,
  rate: number,
  deferred: boolean,
): { reserveCents: number; debtCents: number } {
  if (!Number.isSafeInteger(assetValueCents) || assetValueCents < 0) {
    throw new RangeError('asset value must be a non-negative safe integer');
  }
  if (!Number.isFinite(rate) || rate < 0 || rate > 1) {
    throw new RangeError('upkeep rate must be between 0 and 1');
  }
  if (typeof deferred !== 'boolean') {
    throw new TypeError('deferred must be a boolean');
  }
  const reserveCents = Math.max(0, Math.round(assetValueCents * rate));
  return {
    reserveCents,
    debtCents: deferred ? reserveCents : 0,
  };
}
