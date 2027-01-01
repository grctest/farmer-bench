/** Calculates crop insurance rates, coverage choices, and settlement amounts. */
export interface InsuranceRate {
  readonly coverageLevel: number;
  readonly grossBaseRate: number;
  readonly subsidy: number;
}

/** Shared insurance rates constant used across insurance calculations. */
export const INSURANCE_RATES: readonly InsuranceRate[] = [
  { coverageLevel: 0.5, grossBaseRate: 0.04, subsidy: 0.67 },
  { coverageLevel: 0.55, grossBaseRate: 0.042, subsidy: 0.64 },
  { coverageLevel: 0.6, grossBaseRate: 0.045, subsidy: 0.64 },
  { coverageLevel: 0.65, grossBaseRate: 0.048, subsidy: 0.59 },
  { coverageLevel: 0.7, grossBaseRate: 0.052, subsidy: 0.59 },
  { coverageLevel: 0.75, grossBaseRate: 0.058, subsidy: 0.55 },
  { coverageLevel: 0.8, grossBaseRate: 0.078, subsidy: 0.48 },
  { coverageLevel: 0.85, grossBaseRate: 0.105, subsidy: 0.38 },
];

// @lat: [[enterprise-economics#Enterprise economics#Upkeep, insurance, and lending]]
/**
 * Published-rate compatibility helper: liability × `INSURANCE_RATES` gross base
 * rate, split by that row's subsidy share. Purpose: keeps the documented
 * `INSURANCE_RATES` quote table callable for comparison and tests.
 * Owner: engine/insurance.ts. Sync: live enrollment does NOT call this — it
 * prices cover from the calibrated RMA producer-premium table
 * (`rmaInsurancePremiumCents` in `insurance-engine.ts`), which already stores
 * the producer-paid share; the two paths are separate authorities by design.
 */
export function insurancePremium(
  coverageLevel: number,
  aph: number,
  projectedPriceCents: number,
  insuredAcres: number,
): { grossPremiumCents: number; farmerPaidPremiumCents: number } {
  const rate = INSURANCE_RATES.find(
    (item) => item.coverageLevel === coverageLevel,
  );
  if (rate === undefined) {
    throw new RangeError('unsupported coverage level');
  }
  const liability =
    aph * coverageLevel * (projectedPriceCents / 100) * insuredAcres;
  const grossPremiumCents = Math.round(liability * rate.grossBaseRate * 100);
  const farmerPaidPremiumCents = Math.round(
    grossPremiumCents * (1 - rate.subsidy),
  );
  return { grossPremiumCents, farmerPaidPremiumCents };
}

/** Adjusts the insured yield guarantee for planting delays. */
export function latePlantingGuaranteeFactor(daysLate: number): number {
  if (daysLate <= 0) return 1;
  return Math.max(0.75, 1 - 0.01 * Math.min(25, daysLate));
}
