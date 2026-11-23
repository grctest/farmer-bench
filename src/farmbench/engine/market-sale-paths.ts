/** Classifies sale routes and their settlement behavior for farm products. */
import { reputationPriceMultiplier } from './reputation.ts';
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

/**
 * Published grade haircuts, as a share of the reference price. Covers every
 * grade emitted by harvest/crop-quality, forage, malting, apiary and grain
 * handling so a graded lot always prices differently from a feed lot.
 */
export const GRADE_DISCOUNTS: Readonly<Record<string, number>> = {
  'US No. 1': 0,
  'US No. 2': 0.02,
  'US No. 3': 0.05,
  grade_1: 0,
  malting: 0,
  A: 0,
  'high moisture': 0.12,
  'light test weight': 0.08,
  feed: 0.12,
  B: 0.1,
  C: 0.28,
  smoke_damaged: 0.35,
  processing: 0.6,
  sample: 0.15,
};

/** Safe haircut for an unrecognised grade: treat it as slightly suspect. */
export const DEFAULT_GRADE_DISCOUNT = 0.05;

/** Returns the grade haircut rate, defaulting safely for unknown grades. */
function gradeDiscountRate(grade: string): number {
  return GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT;
}

/** Returns a quality discount in cents from a unit price and quantity. */
export function gradeDiscountFromPriceCents(
  grade: string,
  priceCentsPerUnit: number,
  quantity: number,
): number {
  return Math.round(priceCentsPerUnit * quantity * gradeDiscountRate(grade));
}

/** Backward-compatible alias; prefer the intent-named price helper. */
export const gradeDiscountCents = gradeDiscountFromPriceCents;

// @lat: [[enterprise-economics#Enterprise economics#Chains and sale paths]]
/** Returns a quality-adjusted price per unit. */
export function qualityAdjustedPriceCents(
  priceCentsPerUnit: number,
  grade: string,
): number {
  return Math.max(
    0,
    Math.round(priceCentsPerUnit * (1 - gradeDiscountRate(grade))),
  );
}

/** Lot-carried fields that recover a quality-adjusted settled value at sale. */
export interface SettledLotPricingInput {
  readonly quantity: number;
  readonly valueCents?: number;
  readonly valueCentsPerUnit?: number | null;
  readonly settledValueFactor?: number | null;
  readonly qualityIndex?: number | null;
  readonly basePriceCentsPerUnit?: number | null;
  readonly grade?: string | null | undefined;
  readonly marketPriceCentsPerUnit: number;
  /** Buyer reputation score applied after the grade floor (neutral = 50). */
  readonly counterpartyScore?: number;
  /** Cash penalty from prior missed delivery windows, in cents. */
  readonly deliveryMissPenaltyCents?: number;
}

/** Resolved per-unit sale price and the state signals behind it. */
export interface SettledLotPrice {
  readonly priceCentsPerUnit: number;
  readonly settledValueCentsPerUnit: number | null;
  readonly gradeAdjustedMarketPriceCents: number;
  readonly grade: string;
  readonly source: 'lot-value' | 'market-grade';
}

/** True when a field holds a usable positive finite number. */
function isPositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/**
 * Resolves the price a lot must settle at. A lot's own settled value (book
 * value per unit, or an explicit factor/index) is authoritative because it
 * already embeds harvest quality, grade and IP/malting premiums; the current
 * market quote adjusted for grade is a floor and the fallback for lots with
 * no settled value. Neither input can be set by a sale caller, so no caller
 * mark can mint money through this path.
 */
export function settledLotPriceCents(
  input: SettledLotPricingInput,
): SettledLotPrice {
  const grade =
    typeof input.grade === 'string' && input.grade.length > 0
      ? input.grade
      : 'US No. 1';
  const marketPrice = isPositive(input.marketPriceCentsPerUnit)
    ? Math.round(input.marketPriceCentsPerUnit)
    : 0;
  const gradeAdjustedMarketPriceCents = qualityAdjustedPriceCents(
    marketPrice,
    grade,
  );
  const applyCounterpartyTerms = (price: number): number => {
    const repriced =
      input.counterpartyScore === undefined
        ? price
        : Math.max(
            1,
            Math.round(
              price * reputationPriceMultiplier(input.counterpartyScore),
            ),
          );
    const penalty = input.deliveryMissPenaltyCents ?? 0;
    const perUnitPenalty =
      penalty > 0 ? Math.round(penalty / Math.max(1, input.quantity)) : 0;
    return Math.max(1, repriced - perUnitPenalty);
  };
  const basePrice = isPositive(input.basePriceCentsPerUnit)
    ? input.basePriceCentsPerUnit
    : marketPrice;
  const explicitPerUnit = isPositive(input.valueCentsPerUnit)
    ? Math.round(input.valueCentsPerUnit)
    : null;
  let settledValueCentsPerUnit: number | null = null;
  if (explicitPerUnit !== null) {
    settledValueCentsPerUnit = explicitPerUnit;
  } else if (isPositive(input.valueCents) && isPositive(input.quantity)) {
    settledValueCentsPerUnit = Math.round(input.valueCents / input.quantity);
  } else if (isPositive(input.settledValueFactor) && isPositive(basePrice)) {
    settledValueCentsPerUnit = Math.round(basePrice * input.settledValueFactor);
  } else if (isPositive(input.qualityIndex) && isPositive(basePrice)) {
    settledValueCentsPerUnit = Math.round(basePrice * input.qualityIndex);
  }
  if (
    settledValueCentsPerUnit !== null &&
    Number.isSafeInteger(settledValueCentsPerUnit) &&
    settledValueCentsPerUnit > 0
  ) {
    // An ungraded lot's book value is not a price claim: it can sit above the
    // quote simply because it was booked earlier. Only an explicit quality or
    // IP signal (premium grade, factor, index or per-unit value) may realize a
    // settled value above the graded market quote. This keeps caller marks and
    // stale book values from minting money at settlement.
    const explicitGrade =
      typeof input.grade === 'string' && input.grade.length > 0;
    const discountGrade = gradeDiscountRate(grade) > 0;
    const premiumSignalled =
      (explicitPerUnit !== null && explicitPerUnit > marketPrice) ||
      (isPositive(input.settledValueFactor) && input.settledValueFactor > 1) ||
      (isPositive(input.qualityIndex) && input.qualityIndex > 1) ||
      (explicitGrade && !discountGrade);
    return {
      priceCentsPerUnit: applyCounterpartyTerms(
        Math.max(
          premiumSignalled
            ? settledValueCentsPerUnit
            : Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents),
          gradeAdjustedMarketPriceCents,
        ),
      ),
      settledValueCentsPerUnit,
      gradeAdjustedMarketPriceCents,
      grade,
      source: 'lot-value',
    };
  }
  return {
    priceCentsPerUnit: applyCounterpartyTerms(gradeAdjustedMarketPriceCents),
    settledValueCentsPerUnit: null,
    gradeAdjustedMarketPriceCents,
    grade,
    source: 'market-grade',
  };
}

/** Engine-derived per-bushel premiums paid at specialty settlement. */
export const MALTING_PREMIUM_CENTS_PER_BU = 150;
export const MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40;
export const MAX_IP_PREMIUM_CENTS_PER_BU = 500;

/**
 * Grade-to-multiplier table used by product sales (honey, lamb, spent hens).
 *
 * Derived from the published haircut table that elevator.ts re-exports as
 * CANONICAL_GRADE_DISCOUNTS, so a grade's multiplier is always one minus its
 * canonical discount and every grade table agrees. The symbol is retained for
 * existing consumers.
 */
export const GRADE_MULTIPLIERS: Readonly<Record<string, number>> =
  Object.freeze(
    Object.fromEntries(
      Object.entries(GRADE_DISCOUNTS).map(([grade, discount]) => [
        grade,
        Math.max(0, Math.min(1.5, Math.round((1 - discount) * 1000) / 1000)),
      ]),
    ),
  );

/** Bounded multiplier for a product lot grade; unknown grades stay neutral. */
export function gradeMultiplier(grade: string | null | undefined): number {
  if (typeof grade !== 'string' || grade.length === 0) return 1;
  const value = GRADE_MULTIPLIERS[grade] ?? 1 - gradeDiscountRate(grade);
  return Math.max(0.25, Math.min(1.5, value));
}
