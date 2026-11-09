/** Classifies sale routes and their settlement behavior for farm products. */
// NOTE (audit 2026-11-09): salePathSettlementCents is believed-unused dead
// code, kept intentionally (settlement sites use qualityAdjustedPriceCents and
// sellSpotLot directly).
export type SalePath =
  | 'spot'
  | 'limit'
  | 'futures'
  | 'forward'
  | 'hta'
  | 'basis'
  | 'min_price'
  | 'deferred_pay';

/** Calculates the seller?s net proceeds for the selected sale path. */
export function salePathSettlementCents(
  quantity: number,
  priceCentsPerUnit: number,
  basisCents: number,
  discountCents: number,
): number {
  return Math.max(
    0,
    quantity * (priceCentsPerUnit + basisCents) - discountCents,
  );
}

/** Determines when a deferred sale payment becomes due. */
export function deferredPaymentDay(
  deliveryDay: number,
  deferralDays: number,
): number {
  return deliveryDay + deferralDays;
}

const GRADE_DISCOUNTS: Readonly<Record<string, number>> = {
  'US No. 1': 0,
  'US No. 2': 0.02,
  'US No. 3': 0.05,
  sample: 0.15,
};

/** Returns a quality discount in cents for a given grade. */
export function gradeDiscountCents(
  grade: string,
  priceCentsPerUnit: number,
  quantity: number,
): number {
  const rate = GRADE_DISCOUNTS[grade] ?? 0;
  return Math.round(priceCentsPerUnit * quantity * rate);
}

/** Returns a quality-adjusted price per unit. */
export function qualityAdjustedPriceCents(
  priceCentsPerUnit: number,
  grade: string,
): number {
  const rate = GRADE_DISCOUNTS[grade] ?? 0;
  return Math.round(priceCentsPerUnit * (1 - rate));
}
