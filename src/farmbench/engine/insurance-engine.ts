/** Defines insurance policies and evaluates coverage, premiums, and insured losses. */
export interface InsurancePolicy {
  readonly policyId: string;
  readonly coverageLevel: number;
  readonly unitStructure: 'basic' | 'enterprise';
  readonly fields: readonly string[];
  readonly insuredAcres: number;
  readonly aph: number;
  readonly projectedPriceCents: number;
  readonly premiumCents: number;
  readonly subsidyPct: number;
  readonly salesClosingDay: number;
  readonly acreageReportDay: number;
  readonly premiumDueDay: number;
  /** Insured crop; defaults to corn for legacy policies. */
  readonly cropId?: string;
  /** Year-end indemnity already paid on this policy (prevents double pay). */
  readonly settledYear?: number;
  readonly settledCents?: number;
}

/** Creates an insurance policy from the selected coverage and premium terms. */
export function createInsurancePolicy(input: {
  policyId: string;
  coverageLevel: number;
  unitStructure: 'basic' | 'enterprise';
  fields: readonly string[];
  insuredAcres: number;
  aph: number;
  projectedPriceCents: number;
  subsidyPct: number;
  premiumRate: number;
  cropId?: string;
}): InsurancePolicy {
  const liability =
    input.aph *
    input.coverageLevel *
    (input.projectedPriceCents / 100) *
    input.insuredAcres;
  const premiumCents = Math.round(liability * input.premiumRate * 100);
  return {
    policyId: input.policyId,
    coverageLevel: input.coverageLevel,
    unitStructure: input.unitStructure,
    fields: input.fields,
    insuredAcres: input.insuredAcres,
    aph: input.aph,
    projectedPriceCents: input.projectedPriceCents,
    premiumCents,
    subsidyPct: input.subsidyPct,
    salesClosingDay: 15,
    acreageReportDay: 137,
    premiumDueDay: 200,
    ...(input.cropId === undefined ? {} : { cropId: input.cropId }),
  };
}

/** Calculates the insurance indemnity owed for a covered loss. */
export function indemnityCents(
  guaranteedYield: number,
  actualYield: number,
  priceCents: number,
  acres: number,
): number {
  const shortfall = Math.max(0, guaranteedYield - actualYield);
  return Math.round(shortfall * priceCents * acres);
}

/** Calculates the planting loss attributable to an insured event. */
export function preventedPlantingCents(
  acres: number,
  guaranteeCentsPerAcre: number,
  factor = 0.55,
): number {
  return Math.round(acres * guaranteeCentsPerAcre * factor);
}
