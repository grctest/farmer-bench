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
import type { FarmState, HerdState, InventoryLotState } from './state/types.ts';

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
  'honey_extracted',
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
  return (
    RESIDUE_TESTED_PRODUCTS.has(productId) || productId.startsWith('processed_')
  );
}

/** True when a finished good's source herd could carry a treatment residue. */
function processedProductResiduePossible(productId: string): boolean {
  return productId.startsWith('processed_');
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

/**
 * True when a herd relevant to a product is inside a withdrawal window.
 * Finished goods use the lineage's source herd ids; missing lineage is a
 * traceability failure handled by `finishedGoodSaleBlock`, not a reason to
 * penalise unrelated herds.
 */
export function matchingWithdrawalActive(
  livestock: readonly HerdState[],
  productId: string,
  currentTick: number,
  sourceHerdIds: readonly string[] = [],
): boolean {
  if (processedProductResiduePossible(productId)) {
    if (sourceHerdIds.length === 0) return false;
    return livestock.some(
      (herd) =>
        sourceHerdIds.includes(herd.id) &&
        herdWithdrawalActive(herd, currentTick),
    );
  }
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

/** Lot shape carrying a persisted, replay-stable residue outcome. */
type ResidueTestedLot = InventoryLotState & {
  readonly residueTestResult?: ResidueTestResult;
};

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
  /** Persisted outcome for this lot; replay returns it instead of re-rolling. */
  readonly persisted?: ResidueTestResult;
}): ResidueTestResult {
  if (input.persisted?.tested === true) return input.persisted;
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
  const stableCoordinate = (kind: string): string =>
    rngPhaseCoordinate(0, 'stable', kind, `${input.productId}:${input.lotId}`);
  const residueDraw = uniform(
    input.seed,
    'events',
    0,
    stableCoordinate('residue'),
    0,
  );
  const foreignDraw = uniform(
    input.seed,
    'events',
    0,
    stableCoordinate('foreign_matter'),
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

/** Lot temperature fields a receiving or storage wave can populate. */
export interface LotBinTemperatureState {
  readonly binTemperatureC?: number | null;
  readonly grainTemperatureC?: number | null;
}

/** Resolved lot temperature; 20 C stays the published provisional fallback. */
export function lotBinTemperatureC(lot: LotBinTemperatureState): number {
  const raw = lot.binTemperatureC ?? lot.grainTemperatureC;
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : 20;
}

/** Aggregate residue outcome across every saleable lot in a sale. */
export interface ResidueLotTestOutcome {
  readonly tested: boolean;
  readonly passed: boolean;
  readonly testedLotIds: readonly string[];
  readonly failedLotIds: readonly string[];
  readonly reason: ResidueTestResult['reason'];
  readonly fineCents: number;
  readonly results: readonly {
    readonly lotId: string;
    readonly result: ResidueTestResult;
  }[];
}

/**
 * Sale-side residue gate for a whole sale. Only lots with positive quantity
 * are saleable, so an empty first lot can no longer hide a contaminated one.
 */
export function residueTestAcrossLots(input: {
  readonly seed: string;
  readonly productId: string;
  readonly clock: SimClock;
  readonly withdrawalActive: boolean;
  readonly lots: readonly InventoryLotState[];
}): ResidueLotTestOutcome {
  if (!residueTestRequired(input.productId)) {
    return {
      tested: false,
      passed: true,
      testedLotIds: [],
      failedLotIds: [],
      reason: 'OK',
      fineCents: 0,
      results: [],
    };
  }
  const saleable = input.lots.filter((lot) => lot.quantity > 0);
  const results = saleable.map((lot) => ({
    lotId: lot.id,
    result: residueTestOutcome({
      seed: input.seed,
      productId: input.productId,
      lotId: lot.id,
      clock: input.clock,
      withdrawalActive: input.withdrawalActive,
      traceable: traceabilityComplete(lot),
      ...((lot as ResidueTestedLot).residueTestResult === undefined
        ? {}
        : {
            persisted: (lot as ResidueTestedLot)
              .residueTestResult as ResidueTestResult,
          }),
    }),
  }));
  const failures = results.filter((entry) => !entry.result.passed);
  return {
    tested: results.length > 0,
    passed: failures.length === 0,
    testedLotIds: results.map((entry) => entry.lotId),
    failedLotIds: failures.map((entry) => entry.lotId),
    reason: failures[0]?.result.reason ?? 'OK',
    fineCents: failures.reduce(
      (total, entry) => total + entry.result.fineCents,
      0,
    ),
    results,
  };
}

/** Persists a seeded residue outcome on every lot tested in a sale. */
export function withPersistedResidueResults(
  state: FarmState,
  outcome: ResidueLotTestOutcome,
): FarmState {
  if (!outcome.tested) return state;
  const byLot = new Map(
    outcome.results.map((entry) => [entry.lotId, entry.result]),
  );
  return {
    ...state,
    inventory: state.inventory.map((lot) => {
      const result = byLot.get(lot.id);
      return result === undefined ||
        (lot as ResidueTestedLot).residueTestResult !== undefined
        ? lot
        : ({ ...lot, residueTestResult: result } as InventoryLotState);
    }),
  };
}

/**
 * Lots need a stable ID, product identity and a resolvable origin chain to be
 * traceable. An origin is any recorded seed lot, harvest report or explicit
 * origin reference; a bare id/productId pair is no longer sufficient.
 */
export function traceabilityComplete(lot: InventoryLotState): boolean {
  const stableIdentity =
    typeof lot.id === 'string' &&
    lot.id.length > 0 &&
    typeof lot.productId === 'string' &&
    lot.productId.length > 0;
  if (!stableIdentity) return false;
  const origin = (lot as { origin?: unknown }).origin;
  const hasOrigin =
    (typeof lot.seedLotId === 'string' && lot.seedLotId.length > 0) ||
    (typeof (lot as { processedFromLotId?: unknown }).processedFromLotId ===
      'string' &&
      ((lot as { processedFromLotId?: unknown }).processedFromLotId as string)
        .length > 0) ||
    lot.seedLot !== undefined ||
    lot.harvestReport !== undefined ||
    (typeof origin === 'string' && origin.length > 0) ||
    (origin !== null &&
      typeof origin === 'object' &&
      Object.values(origin as Record<string, unknown>).some(
        (value) => typeof value === 'string' && value.length > 0,
      ));
  return hasOrigin;
}

/** Reason a finished-good sale is blocked by food-safety state. */
export type FinishedGoodSaleBlock =
  | 'WITHDRAWAL_ACTIVE'
  | 'TRACEABILITY_INCOMPLETE'
  | null;

/** Gates a finished-good lot on source withdrawal and traceability. */
export function finishedGoodSaleBlock(input: {
  readonly productId: string;
  readonly withdrawalActive: boolean;
  readonly traceable: boolean;
  readonly sourceHerdIds?: readonly string[];
}): FinishedGoodSaleBlock {
  if (!processedProductResiduePossible(input.productId)) return null;
  if (input.withdrawalActive) return 'WITHDRAWAL_ACTIVE';
  if (!input.traceable) return 'TRACEABILITY_INCOMPLETE';
  return null;
}

/** Human-readable traceability reference for a sale receipt. */
export function traceabilityLotId(lot: InventoryLotState): string {
  return traceabilityComplete(lot) ? lot.id : 'UNTRACEABLE';
}

/** Apiary entry shape needed to read a honey treatment withdrawal clock. */
export interface HoneyWithdrawalState {
  readonly honeyWithdrawalUntilTick?: number;
}

/** True when any colony is still inside a honey treatment withdrawal window. */
export function apiaryWithdrawalActive(
  apiary: readonly HoneyWithdrawalState[],
  currentTick: number,
): boolean {
  return apiary.some(
    (entry) => (entry.honeyWithdrawalUntilTick ?? 0) > currentTick,
  );
}

/** Lot shape carrying a sale hold derived from a hive withdrawal clock. */
export interface HoneyLotHoldState {
  readonly lotHoldUntilTick?: number;
}

/** Validated lot hold tick derived from a colony's withdrawal clock. */
export function honeyLotHoldUntilTick(
  honeyWithdrawalUntilTick?: number,
): number | undefined {
  return honeyWithdrawalUntilTick !== undefined &&
    Number.isSafeInteger(honeyWithdrawalUntilTick) &&
    honeyWithdrawalUntilTick >= 0
    ? honeyWithdrawalUntilTick
    : undefined;
}

/** True while a buyer must keep a honey lot out of sale. */
export function lotHoldActive(
  lot: HoneyLotHoldState,
  currentTick: number,
): boolean {
  return (lot.lotHoldUntilTick ?? 0) > currentTick;
}

/** Minimal state needed to evaluate the apiary-side honey sale hold. */
export interface ApiarySaleState {
  readonly clock: { readonly ticks: number };
  readonly apiary: readonly HoneyWithdrawalState[];
}

/**
 * True when a honey sale is held by any colony's treatment withdrawal clock.
 *
 * Clean honey sales pass: the hold is derived only from a live apiary
 * withdrawal, so lots with no seeded treatment remain saleable.
 */
export function apiarySaleBlocked(
  state: ApiarySaleState,
  productId: string,
): boolean {
  if (productId !== 'honey_extracted') return false;
  return state.apiary.some((entry) => {
    const lotHoldUntilTick = honeyLotHoldUntilTick(
      entry.honeyWithdrawalUntilTick,
    );
    return lotHoldActive(
      lotHoldUntilTick === undefined ? {} : { lotHoldUntilTick },
      state.clock.ticks,
    );
  });
}
