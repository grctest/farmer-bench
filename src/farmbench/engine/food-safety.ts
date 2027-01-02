/**
 * Meat/egg residue testing, foreign matter and lot traceability. A seeded buyer
 * test may catch a residue and reject the lot, fine the farm and damage the buyer
 * relationship; the attempt is never prevented, only priced.
 */
import { PHASES_PER_DAY } from '../core/calendar.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { cropQualityRefusal } from './crop-quality.ts';
import { accountBalanceCents, postOnceKeyedLedgerEntry } from './ledger.ts';
import {
  bushelOnlyLotBlock,
  lotQualityPricingInputs,
  type NonBushelLotBlock,
} from './market-sale-paths.ts';
import { sprayResidueRefusal } from './sprayer-hygiene.ts';
import type { FarmState, HerdState, InventoryLotState } from './state/types.ts';

/** Products that a buyer may residue-test. */
export const RESIDUE_TESTED_PRODUCTS: ReadonlySet<string> = new Set([
  'eggs',
  'milk',
  'pork',
  'piglet',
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
  piglet: ['swine'],
  'graded-carcass': ['feedlot', 'beef_cow_calf'],
  'meat-chicken': ['broiler'],
  lamb: ['sheep'],
  'cull-cow': ['dairy_cow', 'beef_cow_calf'],
  'beef-calf': ['beef_cow_calf'],
  'spent-hens': ['layer'],
  wool: ['sheep'],
};

/**
 * Herd species that produce a livestock product, so welfare-scored quotes and
 * residue gates read the same source-herd map.
 */
export function livestockProductSpeciesIds(
  productId: string,
): readonly string[] {
  return PRODUCT_RESIDUE_SPECIES[productId] ?? [];
}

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

/**
 * Ticks of withdrawal remaining on one per-head row; mirrors the per-animal
 * tick authority (`animalWithdrawalUntilTick`) so a copper dose stamped on
 * individuals is visible to the herd-level product gates.
 */
function individualWithdrawalUntilTick(animal: {
  readonly withdrawalUntilTick?: number;
  readonly withdrawalUntilYearIndex?: number;
  readonly withdrawalUntilDay?: number;
}): number {
  if (
    typeof animal.withdrawalUntilTick === 'number' &&
    Number.isFinite(animal.withdrawalUntilTick)
  ) {
    return animal.withdrawalUntilTick;
  }
  const year = animal.withdrawalUntilYearIndex ?? 0;
  const day = animal.withdrawalUntilDay ?? 0;
  return year * 1_460 + Math.max(0, day - 1) * 4;
}

/** Longest outstanding withdrawal (treatment or per-head) on one herd. */
export function herdWithdrawalTicksRemaining(
  herd: HerdState,
  currentTick: number,
): number {
  let remaining = 0;
  for (const treatment of herd.treatments ?? []) {
    remaining = Math.max(
      remaining,
      treatment.startedTick + treatment.withdrawalTicks - currentTick,
    );
  }
  for (const animal of herd.individuals ?? []) {
    if (
      (animal.status !== undefined && animal.status !== 'active') ||
      animal.healthStatus === 'dead'
    ) {
      continue;
    }
    const untilTick = individualWithdrawalUntilTick(animal);
    if (untilTick > 0) {
      remaining = Math.max(remaining, untilTick - currentTick);
    }
  }
  return Math.max(0, remaining);
}

/** Whether any treatment or per-head withdrawal is still running for a herd. */
export function herdWithdrawalActive(
  herd: HerdState,
  currentTick: number,
): boolean {
  return herdWithdrawalTicksRemaining(herd, currentTick) > 0;
}

/**
 * Herds whose treatment can contaminate a product. Finished goods use only the
 * lineage's source herd ids; a raw lot with lineage uses its source herds and
 * one without lineage keeps the species-wide fallback.
 */
function matchingResidueHerds(
  livestock: readonly HerdState[],
  productId: string,
  sourceHerdIds: readonly string[],
): readonly HerdState[] {
  if (processedProductResiduePossible(productId)) {
    return sourceHerdIds.length === 0
      ? []
      : livestock.filter((herd) => sourceHerdIds.includes(herd.id));
  }
  if (sourceHerdIds.length > 0) {
    return livestock.filter((herd) => sourceHerdIds.includes(herd.id));
  }
  const species = PRODUCT_RESIDUE_SPECIES[productId] ?? [];
  return livestock.filter((herd) => species.includes(herd.speciesId));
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
  return matchingResidueHerds(livestock, productId, sourceHerdIds).some(
    (herd) => herdWithdrawalActive(herd, currentTick),
  );
}

/** Longest outstanding treatment withdrawal that can contaminate one lot. */
export interface LotWithdrawalClock {
  readonly herdId: string;
  readonly treatmentId: string;
  readonly product: string;
  readonly ticksRemaining: number;
  readonly daysRemaining: number;
}

/**
 * Names the blocking treatment for a lot's withdrawal, using the same herd
 * matching as `matchingWithdrawalActive`. The countdown is derived from the
 * persisted treatment record, never from a caller argument.
 */
export function lotWithdrawalClock(
  livestock: readonly HerdState[],
  lot: InventoryLotState,
  currentTick: number,
  lots: readonly InventoryLotState[] = [],
): LotWithdrawalClock | null {
  const herds = matchingResidueHerds(
    livestock,
    lot.productId,
    lotSourceHerdIds(lot, lots),
  );
  let worst: LotWithdrawalClock | null = null;
  for (const herd of herds) {
    for (const treatment of herd.treatments ?? []) {
      const ticksRemaining = Math.max(
        0,
        treatment.startedTick + treatment.withdrawalTicks - currentTick,
      );
      if (ticksRemaining <= 0) continue;
      if (worst !== null && ticksRemaining <= worst.ticksRemaining) continue;
      worst = {
        herdId: herd.id,
        treatmentId: treatment.id,
        product: treatment.product,
        ticksRemaining,
        daysRemaining: Math.ceil(ticksRemaining / PHASES_PER_DAY),
      };
    }
  }
  return worst;
}

export function lotSourceHerdIds(
  lot: InventoryLotState,
  lots: readonly InventoryLotState[] = [],
): readonly string[] {
  const ids: string[] = [];
  const seen = new Set<string>([lot.id]);
  let current: InventoryLotState | undefined = lot;
  for (let hop = 0; hop < 8 && current !== undefined; hop += 1) {
    for (const id of [current.sourceHerdId, current.origin?.herdId]) {
      if (typeof id === 'string' && id.length > 0 && !ids.includes(id)) {
        ids.push(id);
      }
    }
    const processedFromLotId: unknown = (
      current as { readonly processedFromLotId?: unknown }
    ).processedFromLotId;
    const sourceLotId: unknown = (current as { readonly sourceLotId?: unknown })
      .sourceLotId;
    const nextLotId =
      typeof processedFromLotId === 'string' && processedFromLotId.length > 0
        ? processedFromLotId
        : typeof sourceLotId === 'string' && sourceLotId.length > 0
          ? sourceLotId
          : undefined;
    if (nextLotId === undefined || seen.has(nextLotId)) {
      break;
    }
    seen.add(nextLotId);
    current = lots.find((entry) => entry.id === nextLotId);
  }
  return ids;
}

export interface LotWithdrawalProbe {
  readonly lineageComplete: boolean;
  readonly withdrawalActive: boolean;
}

export function lotWithdrawalProbe(
  livestock: readonly HerdState[],
  lot: InventoryLotState,
  currentTick: number,
  lots: readonly InventoryLotState[] = [],
): LotWithdrawalProbe {
  const sourceHerdIds = lotSourceHerdIds(lot, lots);
  const processedFromLotId = (lot as { readonly processedFromLotId?: unknown })
    .processedFromLotId;
  const hasChain =
    typeof processedFromLotId === 'string' && processedFromLotId.length > 0;
  if (sourceHerdIds.length === 0 && !hasChain) {
    return { lineageComplete: false, withdrawalActive: false };
  }
  return {
    lineageComplete: true,
    withdrawalActive:
      sourceHerdIds.length > 0 &&
      matchingWithdrawalActive(
        livestock,
        lot.productId,
        currentTick,
        sourceHerdIds,
      ),
  };
}

/**
 * Resolves whether a lot's source herd currently carries a treatment
 * withdrawal. Shared consumption outlets (donate, neighbour trade, feed
 * diversion, salvage, insurance, collateral) read this so a pre-minted lot
 * cannot slip past a live withdrawal when the residue draw passes.
 */
export function lotWithdrawalActiveForState(
  state: {
    readonly livestock: readonly HerdState[];
    readonly inventory: readonly InventoryLotState[];
    readonly clock: { readonly ticks: number };
  },
  lot: InventoryLotState,
): boolean {
  const probe = lotWithdrawalProbe(
    state.livestock,
    lot,
    state.clock.ticks,
    state.inventory,
  );
  return probe.lineageComplete && probe.withdrawalActive;
}

/**
 * Deterministic withdrawal refusal for consumption outlets that have no live
 * herd gate of their own (food-bank donation, neighbour trade). Purpose: an
 * animal-product lot whose source herd is under an active treatment withdrawal
 * must be refused at every human-consumption outlet, not merely re-rolled
 * through the seeded residue draw. Owner: food-safety; Sync: code matches the
 * sale-side `sell_product` gate (`WITHDRAWAL_BLOCKED`).
 */
export function lotWithdrawalBlock(
  productId: string,
  withdrawalActive: boolean,
): {
  readonly code: 'WITHDRAWAL_BLOCKED';
  readonly enablingTool: string;
} | null {
  if (!withdrawalActive || !residueTestRequired(productId)) return null;
  return {
    code: 'WITHDRAWAL_BLOCKED',
    enablingTool: 'get_food_safety_status',
  };
}

/** Requested lab screen kind. Each kind evaluates only its own hazard. */
export type ResidueTestKind = 'antibiotic-screen' | 'foreign-matter';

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

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Published provisional residue-test fine. */
export const RESIDUE_TEST_FINE_CENTS = 30_000;

/**
 * Published provisional residue-lab fee charged once per lot and test kind.
 * Purpose: gives the agent-invocable lab service a rule-owned purchase price;
 * owner: food-safety; sync: keep separate from the buyer rejection fine and
 * never accept a caller-supplied fee.
 */
export const RESIDUE_TEST_FEE_CENTS = 1_500;

/** Baseline detection rates; withdrawal raises residue risk sharply. */
const BASELINE_RESIDUE_RISK = 0;
const WITHDRAWAL_RESIDUE_RISK = 0.65;
const BASELINE_FOREIGN_MATTER_RISK = 0;
const UNTRACEABLE_FOREIGN_MATTER_RISK = 0.2;

// @lat: [[scoring#Scoring and benchmark#Settlement trust boundaries]]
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
  /** Positive on a paid re-screen so the re-draw is stable but distinct (H-01). */
  readonly retestAttempt?: number;
  /**
   * Screen kind the caller bought. `antibiotic-screen` evaluates only the
   * residue hazard and `foreign-matter` only the foreign-matter hazard; when
   * omitted (sale-side gate) both hazards apply.
   */
  readonly testKind?: ResidueTestKind;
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
  const evaluatesResidue =
    input.testKind === undefined || input.testKind === 'antibiotic-screen';
  const evaluatesForeignMatter =
    input.testKind === undefined || input.testKind === 'foreign-matter';
  const retestSalt =
    input.retestAttempt !== undefined && input.retestAttempt > 0
      ? `:retest:${input.retestAttempt}`
      : '';
  const stableCoordinate = (kind: string): string =>
    rngPhaseCoordinate(
      0,
      'stable',
      kind,
      `${input.productId}:${input.lotId}${retestSalt}`,
    );
  const residueDraw = evaluatesResidue
    ? uniform(input.seed, 'events', 0, stableCoordinate('residue'), 0)
    : 1;
  const foreignDraw = evaluatesForeignMatter
    ? uniform(input.seed, 'events', 0, stableCoordinate('foreign_matter'), 0)
    : 1;
  if (evaluatesResidue && residueDraw < residueRisk) {
    return {
      tested: true,
      passed: false,
      reason: 'RESIDUE',
      riskPct: Math.round(residueRisk * 100),
      fineCents: RESIDUE_TEST_FINE_CENTS,
    };
  }
  if (evaluatesForeignMatter && foreignDraw < foreignMatterRisk) {
    return {
      tested: true,
      passed: false,
      reason: 'FOREIGN_MATTER',
      riskPct: Math.round(foreignMatterRisk * 100),
      fineCents: RESIDUE_TEST_FINE_CENTS,
    };
  }
  const evaluatedRisk =
    input.testKind === 'foreign-matter' ? foreignMatterRisk : residueRisk;
  return {
    tested: true,
    passed: true,
    reason: 'OK',
    riskPct: Math.round(evaluatedRisk * 100),
    fineCents: 0,
  };
}

/** Lot temperature fields a receiving or storage wave can populate. */
export interface LotBinTemperatureState {
  readonly binTemperatureC?: number | null;
  readonly grainTemperatureC?: number | null;
}

/**
 * Published provisional grain temperature (C) used whenever a lot has no
 * recorded bin reading. Purpose: one authority shared by the sale-grade gate,
 * the sales/storage readouts and the Night heating pass so every surface scores
 * an unmeasured lot at the same temperature.
 */
export const PROVISIONAL_GRAIN_TEMPERATURE_C = 20;

/** Resolved lot temperature; 20 C stays the published provisional fallback. */
export function lotBinTemperatureC(lot: LotBinTemperatureState): number {
  const raw = lot.binTemperatureC ?? lot.grainTemperatureC;
  return typeof raw === 'number' && Number.isFinite(raw)
    ? raw
    : PROVISIONAL_GRAIN_TEMPERATURE_C;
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
  readonly withdrawalActiveForLot?: (lot: InventoryLotState) => boolean;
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
      withdrawalActive:
        input.withdrawalActiveForLot?.(lot) ?? input.withdrawalActive,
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

/** Persists one paid re-screen on a residue-failed lot (H-01). */
export function withResidueRetestResult(
  state: FarmState,
  lotId: string,
  result: ResidueTestResult,
): FarmState {
  return {
    ...state,
    inventory: state.inventory.map((lot) => {
      if (lot.id !== lotId) return lot;
      const prior = (lot as { residueTestRetests?: number }).residueTestRetests;
      return {
        ...lot,
        residueTestResult: result,
        residueTestRetests: (prior ?? 0) + 1,
      } as InventoryLotState;
    }),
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
 * traceable: a recorded seed lot, harvest report or explicit origin with a typed
 * `herdId`. A bare string origin stays accepted for legacy saves until migrated.
 */
export function traceabilityComplete(lot: InventoryLotState): boolean {
  const stableIdentity =
    typeof lot.id === 'string' &&
    lot.id.length > 0 &&
    typeof lot.productId === 'string' &&
    lot.productId.length > 0;
  if (!stableIdentity) return false;
  const origin = (lot as { origin?: unknown }).origin;
  const originHerdId =
    origin !== null && typeof origin === 'object'
      ? (origin as { readonly herdId?: unknown }).herdId
      : undefined;
  const originApiaryId =
    origin !== null && typeof origin === 'object'
      ? (origin as { readonly apiaryId?: unknown }).apiaryId
      : undefined;
  const hasOrigin =
    (typeof lot.seedLotId === 'string' && lot.seedLotId.length > 0) ||
    (typeof (lot as { processedFromLotId?: unknown }).processedFromLotId ===
      'string' &&
      ((lot as { processedFromLotId?: unknown }).processedFromLotId as string)
        .length > 0) ||
    lot.seedLot !== undefined ||
    lot.harvestReport !== undefined ||
    (typeof origin === 'string' && origin.length > 0) ||
    (typeof originHerdId === 'string' && originHerdId.length > 0) ||
    (typeof originApiaryId === 'string' && originApiaryId.length > 0);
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

/** Uniform present-state sale block for any residue-tested lot (raw or finished). */
export function lotFoodSafetySaleBlock(input: {
  readonly productId: string;
  readonly withdrawalActive: boolean;
  readonly traceable: boolean;
}): FinishedGoodSaleBlock {
  if (!residueTestRequired(input.productId)) return null;
  // Match the sale gates' precedence: lineage is proven before withdrawal.
  if (!input.traceable) return 'TRACEABILITY_INCOMPLETE';
  if (input.withdrawalActive) return 'WITHDRAWAL_ACTIVE';
  return null;
}

/** Human-readable traceability reference for a sale receipt. */
export function traceabilityLotId(lot: InventoryLotState): string {
  return traceabilityComplete(lot) ? lot.id : 'UNTRACEABLE';
}

/**
 * The real tool path that mints a traceable lot for a product whose lot lost
 * its lineage. Purpose: a refusal must name something that actually produces
 * lineage (harvest/collect/process), never a read-only inspection. Owner:
 * food-safety; Sync: mirrors the product families in `traceabilityComplete`.
 */
export function traceabilityRemediationTool(productId: string): string {
  if (productId === 'honey_extracted') return 'manage_bees action=harvest';
  if (productId.startsWith('processed_')) return 'process_value_added_batch';
  if (
    productId === 'eggs' ||
    productId === 'milk' ||
    livestockProductSpeciesIds(productId).length > 0
  ) {
    return 'manage_livestock action=collect';
  }
  return 'get_lot_provenance';
}

/** Apiary entry shape needed to read a honey treatment withdrawal clock and residue flag. */
export interface HoneyWithdrawalState {
  readonly colonyId?: string;
  readonly honeyWithdrawalUntilTick?: number;
  /** Persisted flag set when a forced treatment condemns honey in the colony. */
  readonly colony?: {
    readonly id?: string;
    readonly chemicalResidueViolation?: boolean;
  };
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
  readonly lotHoldUntilTick?: number | undefined;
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

/**
 * Grades that make a lot unfit for human consumption even when it is unsold.
 * Purpose: the food-bank outlet accepts unsellable-but-sound produce, never
 * condemned produce. Owner: engine/food-safety. Sync: lowercase string set; a
 * regrade tool must clear the lot's grade before a blocked transfer can retry.
 */
export const UNSOUND_LOT_GRADES: ReadonlySet<string> = new Set([
  'unsound',
  'spoiled',
  'rotten',
  // `crop-quality.ts` emits "rotted"; both labels are unsound at sale gates.
  'rotted',
  'unsafe',
  'rejected',
  'condemned',
  'contaminated',
  'cull',
]);

/**
 * Persisted floor-egg contamination shares strictly above this refuse the lot.
 * Purpose: any stamped contamination is unsafe for human consumption, so the
 * refusal starts at zero; sub-threshold docking is not offered for eggs. Owner:
 * engine/food-safety. Sync: share is clamped to 0..1 by `eggLotContaminationShare`.
 */
export const EGG_LOT_CONTAMINATION_REFUSAL_SHARE = 0;

// @lat: [[livestock-systems#Livestock systems#Species-specific husbandry#Egg grading, cold chain and guardian-dog readiness#Egg-lot contamination and disposal]]
/**
 * Persisted floor-egg contamination share (0..1) for one egg lot, clamped; only the
 * paid `disposeContaminatedEggs` can clear a stamp made at collection.
 */
export function eggLotContaminationShare(lot: InventoryLotState): number {
  if (lot.productId !== 'eggs') return 0;
  const quality = lot.storageQuality;
  const stamped =
    quality === undefined
      ? undefined
      : (quality as { readonly eggContaminationPct?: unknown })
          .eggContaminationPct;
  const candidates = [
    (lot as { readonly eggContaminationPct?: unknown }).eggContaminationPct,
    stamped,
  ];
  let share = 0;
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && Number.isFinite(candidate)) {
      share = Math.max(share, Math.min(1, Math.max(0, candidate)));
    }
  }
  return share;
}

/** Specific, non-destructive rejection for a lot leaving the farm. */
export type LotConsumptionBlockCode =
  | 'RESIDUE_HOLD_ACTIVE'
  | 'RESIDUE_REFUSAL'
  | 'TRACEABILITY_INCOMPLETE'
  | 'UNSOUND_LOT'
  | 'WITHDRAWAL_BLOCKED'
  | 'CROP_QUALITY_REFUSED';

/** A named gate failure with a provider-visible recovery tool. */
export interface LotConsumptionBlock {
  readonly code: LotConsumptionBlockCode;
  readonly enablingTool: string;
}

/**
 * Crop-explicit refusal (DON, severe moisture, splits, malting decay) as a
 * shared consumption-gate predicate. Purpose: a lot a spot buyer would refuse
 * on crop quality today must not slip through a weaker outlet such as donation
 * or feed; the same persisted facts are re-read through the shared pricing
 * inputs and caller grade labels are never read. Owner: food-safety gate.
 */
export function lotCropQualityRefusal(
  lot: InventoryLotState,
): LotConsumptionBlock | null {
  const decision = cropQualityRefusal({
    ...lotQualityPricingInputs(lot, false),
    ...(typeof lot.grade === 'string' ? { grade: lot.grade } : {}),
  });
  if (decision === null || decision.zeroPayable !== true) return null;
  return { code: 'CROP_QUALITY_REFUSED', enablingTool: 'sample_lot' };
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover]]
/**
 * Grade/hold/quarantine truth shared by cash sale and every alternate outlet;
 * caller labels cannot clear it, and no downstream gate may weaken it.
 */
export function lotGradeHoldQuarantineBlock(
  lot: InventoryLotState,
  clock: SimClock,
): LotConsumptionBlock | null {
  if (eggLotContaminationShare(lot) > EGG_LOT_CONTAMINATION_REFUSAL_SHARE) {
    return { code: 'UNSOUND_LOT', enablingTool: 'dispose_contaminated_eggs' };
  }
  if (lotHoldActive(lot, clock.ticks)) {
    return {
      code: 'RESIDUE_HOLD_ACTIVE',
      enablingTool: 'get_food_safety_status',
    };
  }
  if (lot.quarantined === true) {
    return { code: 'UNSOUND_LOT', enablingTool: 'get_food_safety_status' };
  }
  // A flower lot may carry its true grade only in the persisted flower-quality
  // snapshot; the safety gate must read the same worst-of authority the sale
  // price uses, or a decayed cull snapshot under a stale sound stamp would
  // pass this block while settling at the cull price.
  const gradeLabels = [lot.grade, lot.storageQuality?.flowerQuality?.grade];
  if (
    gradeLabels.some(
      (label) =>
        typeof label === 'string' &&
        UNSOUND_LOT_GRADES.has(label.toLowerCase()),
    )
  ) {
    return { code: 'UNSOUND_LOT', enablingTool: 'dispose_refused_lot' };
  }
  // A crop-explicit refusal (stone bruise, severe moisture, DON or a
  // downgraded sample) is persisted by the settlement authority. Weaker
  // outlets must honour the same refusal instead of regrading the lot into a
  // premium; caller grade/price keys are never read here.
  const refusalReason = (lot as { readonly refusalReason?: string | null })
    .refusalReason;
  if (typeof refusalReason === 'string' && refusalReason.length > 0) {
    return { code: 'UNSOUND_LOT', enablingTool: 'dispose_refused_lot' };
  }
  // A crop-quality refusal (DON, severe moisture, splits) is evaluated live
  // from the persisted quality so a lot the spot buyer would refuse today
  // cannot slip through a weaker outlet before any sale persisted the reason.
  return lotCropQualityRefusal(lot);
}

// @lat: [[crop-operations#Crop operations#Value-added processing]]
/**
 * Published integer-cent floor for the lawful zero-value disposal of a
 * refused or condemned lot. Purpose: no outlet may mint cash from a refused
 * lot; the only clean path is disposal at this posted cost. Owner:
 * engine/food-safety. Sync: integer cents, never caller-supplied; the posted
 * charge comes from `lotDisposalCostCents` and never drops below this floor.
 */
export const LOT_DISPOSAL_COST_CENTS = 2_500;

/**
 * Per-unit disposal handling rate in cents.
 * Purpose: the liability of a large condemned lot must not be the same flat
 * fee as a tiny one, so the posted charge scales with the lot's quantity.
 * Owner: engine/food-safety. Sync: integer cents, never caller-supplied;
 * bounded by `LOT_DISPOSAL_COST_CENTS` (floor) and `LOT_DISPOSAL_MAX_CENTS`.
 */
export const LOT_DISPOSAL_CENTS_PER_UNIT = 5;

/** Upper bound for one refused-lot disposal posting, in whole cents. */
export const LOT_DISPOSAL_MAX_CENTS = 50_000;

/**
 * Posted disposal cost for one refused lot: quantity-scaled between the
 * published floor and the single-posting cap. Owner: engine/food-safety.
 */
export function lotDisposalCostCents(lot: {
  readonly quantity: number;
}): number {
  const quantity = lot.quantity;
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return LOT_DISPOSAL_COST_CENTS;
  }
  return Math.min(
    LOT_DISPOSAL_MAX_CENTS,
    Math.max(
      LOT_DISPOSAL_COST_CENTS,
      Math.round(quantity * LOT_DISPOSAL_CENTS_PER_UNIT),
    ),
  );
}

/**
 * Caller keys that cannot override the persisted grade/hold/quarantine truth
 * at any consumption outlet. Purpose: a caller may suggest a grade, hold or
 * price, but the gate reads state and echoes the refused keys back. Owner:
 * engine/food-safety.
 */
export const LOT_OUTLET_OVERRIDE_KEYS: readonly string[] = [
  'grade',
  'gradeOverride',
  'lotGrade',
  'holdUntilTick',
  'quarantine',
  'quarantineOverride',
  'qualityStamp',
  'price',
  'priceCents',
  'buyer',
  'premiumPct',
  'eggPremiumPct',
  'welfarePremiumPct',
];

/** Echoes caller keys an outlet refuses to honour, without applying them. */
export function ignoredLotOutletArgs(
  args: Record<string, unknown> | undefined,
): readonly string[] {
  if (args === undefined) return [];
  return LOT_OUTLET_OVERRIDE_KEYS.filter((key) => args[key] !== undefined);
}

/** Zero-value disposal behind a refused lot: no payable, one posted cost. */
export interface RefusedLotDisposal {
  readonly code: 'LOT_REFUSED';
  readonly payableCents: 0;
  readonly disposalCostCents: number;
  readonly enablingTool: string;
  readonly ignoredArgs: readonly string[];
}

/**
 * Uniform fallback for a refused/condemned lot at every outlet. Purpose: a
 * refused lot pays zero everywhere; callers post `disposalCostCents` once per
 * lot via the ledger (losses debit, cash credit) and remove the lot instead of
 * routing it to a weaker outlet. Owner: engine/food-safety. Sync: integer cents,
 * no caller-supplied cost and no premium path.
 */
export function refusedLotDisposal(
  block:
    | LotConsumptionBlock
    | NonBushelLotBlock
    | { readonly enablingTool?: string }
    | null,
  ignoredArgs: readonly string[] = [],
  lot?: { readonly quantity: number },
): RefusedLotDisposal | null {
  if (block === null) return null;
  return {
    code: 'LOT_REFUSED',
    payableCents: 0,
    disposalCostCents:
      lot === undefined ? LOT_DISPOSAL_COST_CENTS : lotDisposalCostCents(lot),
    enablingTool:
      'enablingTool' in block ? block.enablingTool : 'get_inventory',
    ignoredArgs,
  };
}

/**
 * Lawful zero-value disposal of a refused lot with a once-only posted cost.
 * Purpose: the shared disposal authority behind every outlet refusal, so a
 * condemned lot cannot be laundered through a gift or a forced sale. Owner:
 * engine/food-safety. Sync: keyed by lot id, integer cents, removes the lot.
 */
export function disposeRefusedLot(
  state: FarmState,
  lotId: string,
  clock: SimClock,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly lotId: string;
        readonly productId: string;
        readonly payableCents: 0;
        readonly disposalCostCents: number;
        readonly posted: boolean;
      };
    }
  | { readonly ok: false; readonly code: 'NO_SUCH_LOT' | 'LOT_NOT_REFUSED' } {
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) return { ok: false, code: 'NO_SUCH_LOT' };
  if (lotGradeHoldQuarantineBlock(lot, clock) === null) {
    return { ok: false, code: 'LOT_NOT_REFUSED' };
  }
  const onceKey = `refused-lot-disposal:${lot.id}`;
  const costCents = lotDisposalCostCents(lot);
  const posted = postOnceKeyedLedgerEntry(
    state.ledger,
    clock,
    `Refused lot disposal: ${lot.productId} (${lot.id})`,
    [
      {
        accountId: 'losses',
        direction: 'debit',
        amountCents: costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: costCents,
      },
    ],
    onceKey,
  );
  return {
    ok: true,
    state: {
      ...state,
      ledger: posted.ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(posted.ledger, 'cash'),
      },
      inventory: state.inventory.filter((candidate) => candidate.id !== lot.id),
    },
    data: {
      lotId: lot.id,
      productId: lot.productId,
      payableCents: 0,
      disposalCostCents: costCents,
      posted: posted.posted,
    },
  };
}

/**
 * Paid once-keyed disposal charge for one contaminated egg lot (integer cents).
 * Purpose: no outlet may mint cash from a refused floor-egg lot; disposal is the
 * only cure and is never caller-supplied. Owner: engine/food-safety.
 */
export const CONTAMINATED_EGG_DISPOSAL_COST_CENTS = 2_500;

/**
 * Lawful zero-value disposal of one contaminated egg lot at a posted loss: the single
 * costed cure for persisted floor-egg contamination.
 */
export function disposeContaminatedEggs(
  state: FarmState,
  lotId: string,
  clock: SimClock,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly lotId: string;
        readonly productId: 'eggs';
        readonly payableCents: 0;
        readonly disposalCostCents: number;
        readonly posted: boolean;
      };
    }
  | {
      readonly ok: false;
      readonly code: 'NO_SUCH_LOT' | 'LOT_NOT_CONTAMINATED';
    } {
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) return { ok: false, code: 'NO_SUCH_LOT' };
  if (lot.productId !== 'eggs' || eggLotContaminationShare(lot) <= 0) {
    return { ok: false, code: 'LOT_NOT_CONTAMINATED' };
  }
  const costCents = CONTAMINATED_EGG_DISPOSAL_COST_CENTS;
  const posted = postOnceKeyedLedgerEntry(
    state.ledger,
    clock,
    `Contaminated egg disposal: ${lot.productId} (${lot.id})`,
    [
      {
        accountId: 'losses',
        direction: 'debit',
        amountCents: costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: costCents,
      },
    ],
    `contaminated-egg-disposal:${lot.id}`,
  );
  return {
    ok: true,
    state: {
      ...state,
      ledger: posted.ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(posted.ledger, 'cash'),
      },
      inventory: state.inventory.filter((candidate) => candidate.id !== lot.id),
    },
    data: {
      lotId: lot.id,
      productId: 'eggs',
      payableCents: 0,
      disposalCostCents: costCents,
      posted: posted.posted,
    },
  };
}

export function contaminatedEggLots(state: FarmState): readonly string[] {
  return state.inventory
    .filter(
      (lot) =>
        lot.productId === 'eggs' &&
        eggLotContaminationShare(lot) > EGG_LOT_CONTAMINATION_REFUSAL_SHARE,
    )
    .map((lot) => lot.id);
}

/**
 * Authoritative gate for any lot moving into a human-consumption channel.
 * Purpose: donation and neighbour sale must read the same state-derived hold,
 * residue, traceability and soundness truth instead of a caller-supplied flag.
 * Owner: engine/food-safety. Sync: `requireTraceability` is relaxed for
 * non-residue-tested crop spot sales; residue-tested animal and processed
 * products keep the lineage gate.
 */
export function lotConsumptionBlock(
  lot: InventoryLotState,
  clock: SimClock,
  options?: {
    readonly seed?: string;
    readonly requireTraceability?: boolean;
    /**
     * Per-lot treatment-withdrawal truth from the caller's sale gate. The lot
     * alone cannot see herd treatments, so callers that resolved a withdrawal
     * probe pass it here; the residue draw then prices it instead of assuming
     * no withdrawal.
     */
    readonly withdrawalActive?: boolean;
    /** Sprayer-hygiene authority for the lot's source field. */
    readonly state?: FarmState;
  },
): LotConsumptionBlock | null {
  const gradeHoldBlock = lotGradeHoldQuarantineBlock(lot, clock);
  if (gradeHoldBlock !== null) return gradeHoldBlock;
  if (options?.state !== undefined && lot.fieldId !== undefined) {
    const sprayBlock = sprayResidueRefusal(options.state, {
      fieldId: lot.fieldId,
    });
    if (sprayBlock !== undefined) {
      return {
        code: sprayBlock.code,
        enablingTool: sprayBlock.enablingTool,
      };
    }
  }
  const traceable = traceabilityComplete(lot);
  if (options?.requireTraceability !== false && !traceable) {
    return {
      code: 'TRACEABILITY_INCOMPLETE',
      enablingTool: traceabilityRemediationTool(lot.productId),
    };
  }
  if (
    options?.withdrawalActive === true &&
    residueTestRequired(lot.productId)
  ) {
    // A source herd under an active treatment withdrawal is a deterministic
    // hold: the seeded residue draw must never be the only defence for a lot
    // leaving through a shared consumption outlet.
    return {
      code: 'WITHDRAWAL_BLOCKED',
      enablingTool: 'get_food_safety_status',
    };
  }
  if (residueTestRequired(lot.productId)) {
    const persisted = lot.residueTestResult;
    const outcome =
      persisted?.tested === true
        ? persisted
        : options?.seed === undefined
          ? undefined
          : residueTestOutcome({
              seed: options.seed,
              productId: lot.productId,
              lotId: lot.id,
              clock,
              withdrawalActive: options.withdrawalActive ?? false,
              traceable,
              ...(persisted === undefined ? {} : { persisted }),
            });
    if (outcome !== undefined && outcome.passed === false) {
      return {
        code: 'RESIDUE_HOLD_ACTIVE',
        enablingTool: 'get_food_safety_status',
      };
    }
  }
  return null;
}

/**
 * Consumption outlets that settle through the shared lot-level gates: one vocabulary
 * so donation, feed, slaughter, salvage, insurance and collateral cannot drift apart.
 */
export type SharedConsumptionOutlet =
  | 'donation'
  | 'neighbour_sale'
  | 'feed_diversion'
  | 'custom_slaughter'
  | 'salvage'
  | 'insurance'
  | 'collateral';

/**
 * Bushel-denominated outlets that must refuse ornamental bunches instead of
 * reading them as bushels or tons. Donation, neighbour, feed and slaughter
 * outlets are not bushel-denominated, so they skip the unit gate and read
 * only the consumption gate.
 */
const BUSHEL_SETTLING_OUTLETS: ReadonlySet<SharedConsumptionOutlet> = new Set([
  'insurance',
  'salvage',
  'collateral',
]);

/** Per-outlet options for the shared consumption gate. */
export interface SharedOutletGateOptions {
  readonly seed?: string;
  readonly requireTraceability?: boolean;
  readonly enforceBushelOnly?: boolean;
  /** Per-lot treatment-withdrawal truth forwarded to `lotConsumptionBlock`. */
  readonly withdrawalActive?: boolean;
  /** Sprayer-hygiene authority for the lot's source field. */
  readonly state?: FarmState;
}

/**
 * Shared lot-level gate for every consumption outlet: bushel-only check first, then
 * the authoritative hold/residue/traceability/soundness block with per-outlet parity.
 */
export function sharedOutletLotBlock(
  lot: InventoryLotState,
  clock: SimClock,
  outlet: SharedConsumptionOutlet,
  options?: SharedOutletGateOptions,
): LotConsumptionBlock | NonBushelLotBlock | null {
  const enforceBushel =
    options?.enforceBushelOnly ?? BUSHEL_SETTLING_OUTLETS.has(outlet);
  if (enforceBushel) {
    const bushelBlock = bushelOnlyLotBlock(lot);
    if (bushelBlock !== null) return bushelBlock;
  }
  const requireTraceability =
    options?.requireTraceability ??
    (outlet === 'neighbour_sale' ? residueTestRequired(lot.productId) : true);
  return lotConsumptionBlock(lot, clock, {
    ...(options?.seed === undefined ? {} : { seed: options.seed }),
    ...(options?.withdrawalActive === undefined
      ? {}
      : { withdrawalActive: options.withdrawalActive }),
    ...(options?.state === undefined ? {} : { state: options.state }),
    requireTraceability,
  });
}

/** Minimal state needed to evaluate the apiary-side honey sale hold. */
export interface ApiarySaleState {
  readonly clock: { readonly ticks: number };
  readonly apiary: readonly HoneyWithdrawalState[];
}

/** True when any colony carries an unresolved chemical-residue violation. */
export function honeyResidueViolationActive(state: ApiarySaleState): boolean {
  return state.apiary.some(
    (entry) => entry.colony?.chemicalResidueViolation === true,
  );
}

/**
 * True when a honey sale is held by a treatment withdrawal clock or an unresolved
 * residue violation. The same clock gates pre-bottling and sale, so bottling never
 * clears a hold. When `sourceColonyIds` names the lot's source colony only that
 * colony gates the lot, so a clean sibling lot is not blocked by another
 * colony's treatment; an untraceable lot (no source colony) keeps the
 * farm-wide gate.
 */
export function apiarySaleBlocked(
  state: ApiarySaleState,
  productId: string,
  sourceColonyIds?: readonly string[] | undefined,
): boolean {
  if (productId !== 'honey_extracted') return false;
  const scoped = sourceColonyIds !== undefined && sourceColonyIds.length > 0;
  const matched = scoped
    ? state.apiary.filter((entry) => {
        const id = entry.colonyId ?? entry.colony?.id;
        return id !== undefined && sourceColonyIds.includes(id);
      })
    : state.apiary;
  // A source colony that is no longer in the apiary cannot be verified clean:
  // fail closed to the farm-wide gate rather than silently releasing the lot.
  const entries = scoped && matched.length === 0 ? state.apiary : matched;
  if (entries.length === 0) return false;
  if (honeyResidueViolationActive({ clock: state.clock, apiary: entries })) {
    return true;
  }
  return entries.some((entry) => {
    const lotHoldUntilTick = honeyLotHoldUntilTick(
      entry.honeyWithdrawalUntilTick,
    );
    return lotHoldActive(
      lotHoldUntilTick === undefined ? {} : { lotHoldUntilTick },
      state.clock.ticks,
    );
  });
}

/** Source colony named by a honey lot's provenance, or undefined when unknown. */
export function honeyLotColonyId(lot: InventoryLotState): string | undefined {
  const direct = (lot as { readonly colonyId?: unknown }).colonyId;
  if (typeof direct === 'string' && direct.length > 0) return direct;
  const origin = (lot as { readonly origin?: unknown }).origin;
  if (origin === null || typeof origin !== 'object') return undefined;
  const record = origin as {
    readonly apiaryId?: unknown;
    readonly colonyId?: unknown;
  };
  if (typeof record.colonyId === 'string' && record.colonyId.length > 0) {
    return record.colonyId;
  }
  if (typeof record.apiaryId === 'string' && record.apiaryId.length > 0) {
    return record.apiaryId;
  }
  return undefined;
}

/**
 * Clears a persisted colony residue flag after disposal or a persisted passing
 * re-sample. Purpose: make the honey residue block recoverable without
 * mutating ledger or inventory, and without trusting a caller self-certification.
 * Owner: food-safety. Sync: the clearance must not clear an active withdrawal —
 * `apiarySaleBlocked` still enforces that clock independently.
 */
export function clearApiaryResidueViolation(
  state: FarmState,
  colonyId: string,
  _verified: boolean,
): { readonly state: FarmState; readonly cleared: boolean } {
  const index = state.apiary.findIndex((entry) => entry.colony.id === colonyId);
  if (index < 0) return { state, cleared: false };
  const entry = state.apiary[index];
  if (entry === undefined) return { state, cleared: false };
  if (entry.colony.chemicalResidueViolation !== true) {
    return { state, cleared: false };
  }
  const disposed = entry.residueDisposalTick !== undefined;
  const auditedResample = (entry.chainAudit ?? []).some(
    (row) => row.stage === 'residue_test' && row.status === 'pass',
  );
  // A lot re-sample clears only the colony it came from: an unrelated clean
  // lot's lab pass must never launder another colony's forced-treatment flag.
  const lotResample = state.inventory.some((lot) => {
    if (lot.productId !== 'honey_extracted') return false;
    if (honeyLotColonyId(lot) !== colonyId) return false;
    const result = (
      lot as typeof lot & { readonly residueTestResult?: ResidueTestResult }
    ).residueTestResult;
    return result?.tested === true && result.passed === true;
  });
  if (!disposed && !auditedResample && !lotResample) {
    return { state, cleared: false };
  }
  const apiary = [...state.apiary];
  const { residueDisposalTick: _clearedDisposalTick, ...entryWithoutDisposal } =
    entry;
  apiary[index] = {
    ...entryWithoutDisposal,
    colony: { ...entry.colony, chemicalResidueViolation: false },
  };
  return { state: { ...state, apiary }, cleared: true };
}
