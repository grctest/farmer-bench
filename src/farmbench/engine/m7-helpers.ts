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

export function gradePrice(baseCents: number, discountCents: number): number {
  return Math.max(0, baseCents - discountCents);
}

export function dryerCostCents(
  bushels: number,
  rateCentsPerBu: number,
): number {
  return Math.max(0, Math.round(bushels * rateCentsPerBu));
}

export function binSpoilage(
  quantity: number,
  days: number,
  ratePerDay: number,
): number {
  return Math.max(0, Math.round(quantity * (1 - (1 - ratePerDay) ** days)));
}

export function resaleHaircutCents(
  valueCents: number,
  haircutRate: number,
): number {
  return Math.max(0, Math.round(valueCents * (1 - haircutRate)));
}

export function upkeepReserveCents(
  assetValueCents: number,
  rate: number,
): number {
  return Math.max(0, Math.round(assetValueCents * rate));
}

export function canResumePausedOrder(windowOpen: boolean): boolean {
  return windowOpen;
}
