/** Classifies sale routes and their settlement behavior for farm products. */
// NOTE: salePathSettlementCents and deferredPaymentDay were deleted
// (audit proved zero callers; wiring them would double-apply grade math).
// Settlement sites use qualityAdjustedPriceCents and sellSpotLot directly.
/** Named sale path variant used across market sale paths. */
export type SalePath =
  | 'spot'
  | 'limit'
  | 'futures'
  | 'forward'
  | 'hta'
  | 'basis'
  | 'min_price'
  | 'deferred_pay';

const GRADE_DISCOUNTS: Readonly<Record<string, number>> = {
  'US No. 1': 0,
  'US No. 2': 0.02,
  'US No. 3': 0.05,
  sample: 0.15,
};

/** Returns a quality discount in cents from a unit price and quantity. */
export function gradeDiscountFromPriceCents(
  grade: string,
  priceCentsPerUnit: number,
  quantity: number,
): number {
  const rate = GRADE_DISCOUNTS[grade] ?? 0;
  return Math.round(priceCentsPerUnit * quantity * rate);
}

/** Backward-compatible alias; prefer the intent-named price helper. */
export const gradeDiscountCents = gradeDiscountFromPriceCents;

// @lat: [[enterprise-economics#Enterprise economics#Chains and sale paths]]
/** Returns a quality-adjusted price per unit. */
export function qualityAdjustedPriceCents(
  priceCentsPerUnit: number,
  grade: string,
): number {
  const rate = GRADE_DISCOUNTS[grade] ?? 0;
  return Math.round(priceCentsPerUnit * (1 - rate));
}
