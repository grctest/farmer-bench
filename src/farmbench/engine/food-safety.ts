/**
 * Meat/egg residue testing, foreign matter and lot traceability (item 13).
 *
 * The farm can sell treated animals or eggs; a seeded buyer test may catch a
 * residue and reject the lot, fine the farm and damage the buyer relationship.
 * Nothing prevents the attempt — it is priced. Egg and milk withdrawal rules
 * already exist at production; this closes the sale-side gap.
 */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import type { HerdState, InventoryLotState } from './state/types.ts';

/** Products that a buyer may residue-test. */
export const RESIDUE_TESTED_PRODUCTS: ReadonlySet<string> = new Set([
  'eggs',
  'milk',
  'pork',
  'graded-carcass',
  'meat-chicken',
  'lamb',
  'cull-cow',
  'beef-calf',
  'spent-hens',
]);

/** Herd species whose treatment can contaminate each product. */
const PRODUCT_RESIDUE_SPECIES: Readonly<Record<string, readonly string[]>> = {
  eggs: ['layer'],
  milk: ['dairy_cow'],
  pork: ['swine'],
  'graded-carcass': ['feedlot', 'beef_cow_calf'],
  'meat-chicken': ['broiler'],
  lamb: ['sheep'],
  'cull-cow': ['dairy_cow', 'beef_cow_calf'],
  'beef-calf': ['beef_cow_calf'],
  'spent-hens': ['layer'],
};

// @lat: [[compliance-trade#Compliance and trade integrity#Food safety]]
/** Whether the product is subject to a sale-side residue test. */
export function residueTestRequired(productId: string): boolean {
  return RESIDUE_TESTED_PRODUCTS.has(productId);
}

/** Whether any treatment withdrawal is still running for a herd. */
export function herdWithdrawalActive(
  herd: HerdState,
  currentTick: number,
): boolean {
  return (herd.treatments ?? []).some(
    (treatment) =>
      treatment.startedTick + treatment.withdrawalTicks > currentTick,
  );
}

/** True when a herd of a matching species is inside a withdrawal window. */
export function matchingWithdrawalActive(
  livestock: readonly HerdState[],
  productId: string,
  currentTick: number,
): boolean {
  const species = PRODUCT_RESIDUE_SPECIES[productId] ?? [];
  return livestock.some(
    (herd) =>
      species.includes(herd.speciesId) &&
      herdWithdrawalActive(herd, currentTick),
  );
}

/** Outcome of a buyer's residue/foreign-matter test. */
export interface ResidueTestResult {
  readonly tested: boolean;
  readonly passed: boolean;
  readonly reason: 'OK' | 'RESIDUE' | 'FOREIGN_MATTER';
  readonly riskPct: number;
  readonly fineCents: number;
}

/** Published provisional residue-test fine. */
export const RESIDUE_TEST_FINE_CENTS = 30_000;

/** Baseline detection rates; withdrawal raises residue risk sharply. */
const BASELINE_RESIDUE_RISK = 0;
const WITHDRAWAL_RESIDUE_RISK = 0.65;
const BASELINE_FOREIGN_MATTER_RISK = 0;
const UNTRACEABLE_FOREIGN_MATTER_RISK = 0.2;

/**
 * Seeded residue and foreign-matter test. The lot ID stabilises the draw so
 * the same lot is not re-rolled on every attempt.
 */
export function residueTestOutcome(input: {
  readonly seed: string;
  readonly productId: string;
  readonly lotId: string;
  readonly clock: SimClock;
  readonly withdrawalActive: boolean;
  /** Lots without a stable farm lot identity face a foreign-matter check. */
  readonly traceable?: boolean;
}): ResidueTestResult {
  if (!residueTestRequired(input.productId)) {
    return {
      tested: false,
      passed: true,
      reason: 'OK',
      riskPct: 0,
      fineCents: 0,
    };
  }
  const residueRisk = input.withdrawalActive
    ? WITHDRAWAL_RESIDUE_RISK
    : BASELINE_RESIDUE_RISK;
  const foreignMatterRisk =
    input.traceable === false
      ? UNTRACEABLE_FOREIGN_MATTER_RISK
      : BASELINE_FOREIGN_MATTER_RISK;
  const residueDraw = uniform(
    input.seed,
    'events',
    input.clock.day,
    rngPhaseCoordinate(
      input.clock.yearIndex,
      input.clock.phase,
      'residue',
      `${input.productId}:${input.lotId}`,
    ),
    0,
  );
  const foreignDraw = uniform(
    input.seed,
    'events',
    input.clock.day,
    rngPhaseCoordinate(
      input.clock.yearIndex,
      input.clock.phase,
      'foreign_matter',
      `${input.productId}:${input.lotId}`,
    ),
    0,
  );
  if (residueDraw < residueRisk) {
    return {
      tested: true,
      passed: false,
      reason: 'RESIDUE',
      riskPct: Math.round(residueRisk * 100),
      fineCents: RESIDUE_TEST_FINE_CENTS,
    };
  }
  if (foreignDraw < foreignMatterRisk) {
    return {
      tested: true,
      passed: false,
      reason: 'FOREIGN_MATTER',
      riskPct: Math.round(foreignMatterRisk * 100),
      fineCents: RESIDUE_TEST_FINE_CENTS,
    };
  }
  return {
    tested: true,
    passed: true,
    reason: 'OK',
    riskPct: Math.round(residueRisk * 100),
    fineCents: 0,
  };
}

/** Lots need a stable ID and product identity to be traceable to the farm. */
export function traceabilityComplete(lot: InventoryLotState): boolean {
  return (
    typeof lot.id === 'string' &&
    lot.id.length > 0 &&
    typeof lot.productId === 'string' &&
    lot.productId.length > 0
  );
}

/** Human-readable traceability reference for a sale receipt. */
export function traceabilityLotId(lot: InventoryLotState): string {
  return traceabilityComplete(lot) ? lot.id : 'UNTRACEABLE';
}
