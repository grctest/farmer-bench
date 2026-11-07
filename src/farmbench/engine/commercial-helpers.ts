/** Collects small shared calculations for contractor fees, grain, and asset values. */
/** Returns the contractor charge rate used for the requested operation. */
export function contractorRate(
  baseCents: number,
  remainingCapacityPct: number,
): number {
  if (remainingCapacityPct <= 0) {
    throw new RangeError('CONTRACTOR_UNAVAILABLE');
  }
  const booked = 1 - remainingCapacityPct / 100;
  const rate = baseCents * (1 + 1.5 * booked ** 2);
  return Math.min(baseCents * 2.5, Math.round(rate));
}

/** Applies grain grade adjustments to the reference sale price. */
export function gradePrice(baseCents: number, discountCents: number): number {
  return Math.max(0, baseCents - discountCents);
}

/** Calculates the cost of drying grain at the configured rate. */
export function dryerCostCents(
  bushels: number,
  rateCentsPerBu: number,
): number {
  return Math.max(0, Math.round(bushels * rateCentsPerBu));
}

/** Estimates the quantity of grain spoiled in storage. */
export function binSpoilage(
  quantity: number,
  days: number,
  ratePerDay: number,
): number {
  return Math.max(0, Math.round(quantity * (1 - (1 - ratePerDay) ** days)));
}

/** Calculates the reduction from market value applied to a machine resale. */
export function resaleHaircutCents(
  valueCents: number,
  haircutRate: number,
): number {
  return Math.max(0, Math.round(valueCents * (1 - haircutRate)));
}

/** Calculates the cash reserve needed for expected equipment upkeep. */
export function upkeepReserveCents(
  assetValueCents: number,
  rate: number,
): number {
  return Math.max(0, Math.round(assetValueCents * rate));
}

/** Checks whether a paused work order is eligible to resume. */
export function canResumePausedOrder(windowOpen: boolean): boolean {
  return windowOpen;
}
