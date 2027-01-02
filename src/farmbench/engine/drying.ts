/** Models grain drying, moisture changes, and condition-based wet holding limits. */
import grainHandlingCatalog from '../catalog/data/grain-handling.json' with {
  type: 'json',
};
import { ToolInputError } from '../core/errors.ts';
import {
  CALIBRATED_MACHINERY,
  dryingFuelGalPerBuPerPoint,
} from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import {
  cropQualityRefusal,
  donAdjustedMycotoxinRisk,
  grainGradeAfterDrying,
  grainGradeAfterReconditioning,
  grainMoistureBandsForCrop,
  grainWeightLbPerBushel,
  isGrainWeightLot,
  maltingClaimForLot,
} from './crop-quality.ts';
import { binGradeAfterMixing, gradeDiscountTableRate } from './elevator.ts';
import { flowerLotMassPathRefusal } from './flower-enterprise.ts';
import {
  lotBinTemperatureC,
  PROVISIONAL_GRAIN_TEMPERATURE_C,
} from './food-safety.ts';
import { fuelDeliveryCostCents } from './fuel-pricing.ts';
import { DEFAULT_GRADE_DISCOUNT, GRADE_DISCOUNTS } from './grade-discounts.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from './infrastructure-service.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type {
  FarmState,
  InventoryLotState,
  StagedExposureState,
} from './state/types.ts';
import {
  type AerationEquilibriumStamp,
  BIN_PREP_MULTIPLIER_BAITED,
  BIN_PREP_MULTIPLIER_PREPPED,
  BIN_PREP_MULTIPLIER_UNPREPPED,
  binMixingSpoilageLoss,
  binMixingSpoilageShare,
  binSpoilageLossByUnit,
  clampDryBeanHeatRecovery,
  isRootWeightUnit,
  storageDecayBu as logisticsStorageDecayBu,
  siloHeatingRisk,
  storageAirForDay,
  validAerationEquilibriumPct,
} from './storage-logistics.ts';
import { weatherForStateRead } from './weather.ts';

export { BIN_PREP_MULTIPLIER_BAITED, BIN_PREP_MULTIPLIER_PREPPED };
/** Structured dryer state exchanged between drying callers. */
export interface DryerState {
  readonly capacityBuPerHour: number;
  readonly fuelLitresPerBu: number;
}

/** Structured drying estimate exchanged between drying callers. */
export interface DryingEstimate {
  readonly inputQuantityBu: number;
  readonly outputQuantityBu: number;
  readonly shrinkBushels: number;
  readonly moisturePointsRemoved: number;
  readonly initialMoisturePct: number;
  readonly targetMoisturePct: number;
  readonly dryingCostCents: number;
  readonly dryingHours: number;
  readonly fuelGallons: number;
}

/** Lifecycle state of one persisted drying batch. */
export type DryingBatchStatus = 'queued' | 'drying' | 'finished';

/**
 * One persisted drying batch.
 * Purpose: dryer work is recorded as state, not only as a tool response, so a
 * batch can be started, progressed and finished across save/load.
 * Owner: drying; Sync: `hours` is completed dryer hours and `fuelUsedL` is the
 * metered fuel burned by those hours.
 */
export interface DryingBatchState {
  readonly batchId: string;
  readonly lotId: string;
  readonly startMoisturePct: number;
  readonly targetMoisturePct: number;
  readonly hours: number;
  readonly fuelUsedL: number;
  readonly status: DryingBatchStatus;
}

/** Bounded persisted drying batch queue. */
export interface DryingBatchQueue {
  readonly batches: readonly DryingBatchState[];
}

/**
 * Engine-owned cap on retained drying batch records.
 * Purpose: the queue is history plus live work, so it must not grow without
 * bound across a long run; the oldest finished record is dropped first.
 */
export const MAX_DRYING_BATCHES = 24;

/** Prefix for engine-minted drying batch ids. */
export const DRYING_BATCH_ID_PREFIX = 'DRY-BATCH';

/** Ledger once key binding one drying batch's fuel settlement. */
export function dryerBatchOnceKey(batchId: string): string {
  if (batchId.length === 0) {
    throw new RangeError('drying batch id must not be empty');
  }
  return `dryer-batch:${batchId}`;
}

/** Ledger once key binding one drying batch's commercial fee settlement. */
export function dryerBatchFeeOnceKey(batchId: string): string {
  return `${dryerBatchOnceKey(batchId)}:fee`;
}

/** Reads the persisted queue, defaulting an old save to an empty queue. */
export function dryingBatchQueueOf(
  state: Pick<FarmState, 'dryingBatches'>,
): DryingBatchQueue {
  return { batches: state.dryingBatches ?? [] };
}

/**
 * Deterministic id for one drying operation.
 * Purpose: a replayed call mints the same id from the same pre-state, so the
 * ledger once key can block a second settlement; a later batch on the same lot
 * differs because the lot moisture or clock moved.
 */
export function dryingBatchId(input: {
  readonly lotId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly ticks: number;
  readonly startMoisturePct: number;
  readonly targetMoisturePct: number;
}): string {
  return [
    DRYING_BATCH_ID_PREFIX,
    input.lotId,
    input.yearIndex,
    input.day,
    input.ticks,
    input.startMoisturePct,
    input.targetMoisturePct,
  ].join('-');
}

/** Rejects one malformed drying batch record. */
function assertDryingBatchRecord(batch: DryingBatchState): void {
  if (
    typeof batch.batchId !== 'string' ||
    !batch.batchId.startsWith(`${DRYING_BATCH_ID_PREFIX}-`)
  ) {
    throw new TypeError('drying batch id must use the engine prefix');
  }
  if (typeof batch.lotId !== 'string' || batch.lotId.length === 0) {
    throw new TypeError(`drying batch ${batch.batchId} has no lot reference`);
  }
  for (const [label, value] of [
    ['start moisture', batch.startMoisturePct],
    ['target moisture', batch.targetMoisturePct],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw new TypeError(
        `drying batch ${batch.batchId} ${label} must be between 0 and 100`,
      );
    }
  }
  if (batch.targetMoisturePct > batch.startMoisturePct) {
    throw new TypeError(
      `drying batch ${batch.batchId} target moisture exceeds its start`,
    );
  }
  if (!Number.isFinite(batch.hours) || batch.hours < 0) {
    throw new TypeError(
      `drying batch ${batch.batchId} hours must be finite and non-negative`,
    );
  }
  if (!Number.isFinite(batch.fuelUsedL) || batch.fuelUsedL < 0) {
    throw new TypeError(
      `drying batch ${batch.batchId} fuel must be finite and non-negative`,
    );
  }
  if (
    batch.status !== 'queued' &&
    batch.status !== 'drying' &&
    batch.status !== 'finished'
  ) {
    throw new TypeError(`drying batch ${batch.batchId} has an unknown status`);
  }
  if (
    batch.status === 'queued' &&
    (batch.hours !== 0 || batch.fuelUsedL !== 0)
  ) {
    throw new TypeError(
      `queued drying batch ${batch.batchId} cannot carry progress`,
    );
  }
  if (batch.status === 'finished' && batch.hours <= 0) {
    throw new TypeError(
      `finished drying batch ${batch.batchId} must record completed hours`,
    );
  }
}

/** Trims a queue to the cap, dropping the oldest finished record first. */
function trimDryingBatchQueue(
  batches: readonly DryingBatchState[],
): readonly DryingBatchState[] {
  const kept = [...batches];
  while (kept.length > MAX_DRYING_BATCHES) {
    const finishedIndex = kept.findIndex(
      (candidate) => candidate.status === 'finished',
    );
    if (finishedIndex < 0) {
      throw new RangeError('drying batch queue is full of live batches');
    }
    kept.splice(finishedIndex, 1);
  }
  return kept;
}

/** Starts (or returns) one queued drying batch. */
export function startDryingBatch(
  queue: DryingBatchQueue,
  input: {
    readonly batchId: string;
    readonly lotId: string;
    readonly startMoisturePct: number;
    readonly targetMoisturePct: number;
  },
): { readonly queue: DryingBatchQueue; readonly batch: DryingBatchState } {
  const existing = queue.batches.find(
    (candidate) => candidate.batchId === input.batchId,
  );
  if (existing !== undefined) return { queue, batch: existing };
  const batch: DryingBatchState = {
    batchId: input.batchId,
    lotId: input.lotId,
    startMoisturePct: input.startMoisturePct,
    targetMoisturePct: input.targetMoisturePct,
    hours: 0,
    fuelUsedL: 0,
    status: 'queued',
  };
  assertDryingBatchRecord(batch);
  return {
    queue: { batches: trimDryingBatchQueue([...queue.batches, batch]) },
    batch,
  };
}

/** Records completed hours and fuel for one queued/drying batch, idempotently. */
export function progressDryingBatch(
  queue: DryingBatchQueue,
  batchId: string,
  hours: number,
  fuelUsedL: number,
): DryingBatchQueue {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError(
      'drying progress hours must be finite and non-negative',
    );
  }
  if (!Number.isFinite(fuelUsedL) || fuelUsedL < 0) {
    throw new RangeError(
      'drying progress fuel must be finite and non-negative',
    );
  }
  const index = queue.batches.findIndex(
    (candidate) => candidate.batchId === batchId,
  );
  const batch = queue.batches[index];
  if (batch === undefined) {
    throw new RangeError(`unknown drying batch ${batchId}`);
  }
  if (batch.status === 'finished') {
    throw new RangeError(`finished drying batch ${batchId} cannot progress`);
  }
  const next: DryingBatchState = {
    ...batch,
    hours: Math.max(batch.hours, hours),
    fuelUsedL: Math.max(batch.fuelUsedL, fuelUsedL),
    status: 'drying',
  };
  assertDryingBatchRecord(next);
  return {
    batches: queue.batches.map((candidate, position) =>
      position === index ? next : candidate,
    ),
  };
}

/** Finishes one drying batch; a second finish is a no-op. */
export function finishDryingBatch(
  queue: DryingBatchQueue,
  batchId: string,
): DryingBatchQueue {
  const index = queue.batches.findIndex(
    (candidate) => candidate.batchId === batchId,
  );
  const batch = queue.batches[index];
  if (batch === undefined) {
    throw new RangeError(`unknown drying batch ${batchId}`);
  }
  if (batch.status === 'finished') return queue;
  if (batch.status !== 'drying') {
    throw new RangeError(`drying batch ${batchId} has not started drying`);
  }
  const next: DryingBatchState = { ...batch, status: 'finished' };
  assertDryingBatchRecord(next);
  return {
    batches: queue.batches.map((candidate, position) =>
      position === index ? next : candidate,
    ),
  };
}

/** Records one fully settled batch, reusing an existing finished record. */
export function recordFinishedDryingBatch(
  queue: DryingBatchQueue,
  input: {
    readonly batchId: string;
    readonly lotId: string;
    readonly startMoisturePct: number;
    readonly targetMoisturePct: number;
    readonly hours: number;
    readonly fuelUsedL: number;
  },
): { readonly queue: DryingBatchQueue; readonly batch: DryingBatchState } {
  const started = startDryingBatch(queue, input);
  if (started.batch.status === 'finished') {
    return { queue: started.queue, batch: started.batch };
  }
  const progressed = progressDryingBatch(
    started.queue,
    input.batchId,
    input.hours,
    input.fuelUsedL,
  );
  const finished = finishDryingBatch(progressed, input.batchId);
  const batch = finished.batches.find(
    (candidate) => candidate.batchId === input.batchId,
  );
  if (batch === undefined) {
    throw new RangeError(`drying batch ${input.batchId} was not recorded`);
  }
  return { queue: finished, batch };
}

// @lat: [[persistence#Persistence#Canonical state and persistence]]
/**
 * Validates the persisted drying queue.
 * Purpose: a corrupt save must fail before it can settle a batch twice or
 * point a live batch at a missing lot. Finished records are immutable history,
 * so they may name a lot that has since been sold.
 */
export function assertDryingBatchState(
  state: Pick<FarmState, 'inventory' | 'dryingBatches'>,
): void {
  const batches = state.dryingBatches;
  if (batches === undefined) return;
  if (!Array.isArray(batches) || batches.length > MAX_DRYING_BATCHES) {
    throw new TypeError('drying batch queue must be a bounded array');
  }
  const lotIds = new Set(state.inventory.map((lot) => lot.id));
  const batchIds = new Set<string>();
  for (const batch of batches) {
    assertDryingBatchRecord(batch);
    if (batchIds.has(batch.batchId)) {
      throw new TypeError(`drying batch ${batch.batchId} is duplicated`);
    }
    batchIds.add(batch.batchId);
    if (batch.status !== 'finished' && !lotIds.has(batch.lotId)) {
      throw new TypeError(
        `drying batch ${batch.batchId} references missing lot ${batch.lotId}`,
      );
    }
  }
}

/** Provisional single-shift dryer throughput used when no dryer state is supplied. */
export const PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500;
/**
 * Engine-owned ceiling on bushels a single operating window can accept.
 * Purpose: an agent cannot dry an arbitrarily large lot in one call by naming
 * a huge `availableHours`; the ceiling is a published limit, not caller input.
 * Owner: drying; Sync: default window hours x provisional hourly throughput.
 */
export const MAX_DRYER_BUSHELS_PER_CALL =
  PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR * 10;
// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
/**
 * Single calibrated dryer fuel rate in gallons per bushel per moisture point.
 * Purpose: one authority for every metered drying path; the literal band lives
 * in `calibrated-livestock.ts` so a band change moves gallons, ledger burn and
 * readouts together. Owner: calibrated machinery; Sync: this constant is a
 * derived alias, never an independent hardcoded rate.
 */
export const DRYER_FUEL_GALLONS_PER_BU_PER_POINT = dryingFuelGalPerBuPerPoint();

/**
 * Published dryer fuel-rate calibration band (GD-06). Purpose: the dryer
 * publishes the 0.018–0.022 gal/bu/point calibrated band and its midpoint
 * provenance so an agent can see whether a quoted burn is calibrated or a
 * provisional constant.
 */
export function dryingFuelRateBand(): {
  readonly minGalPerBuPerPoint: number;
  readonly maxGalPerBuPerPoint: number;
  readonly midpointGalPerBuPerPoint: number;
  readonly minLitresPerBuPerPoint: number;
  readonly maxLitresPerBuPerPoint: number;
  readonly source: 'calibrated_midpoint';
  readonly calibrated: true;
  readonly provisional: false;
} {
  const band = CALIBRATED_MACHINERY.dryingFuelGalPerBuPerPoint;
  return {
    minGalPerBuPerPoint: band.min,
    maxGalPerBuPerPoint: band.max,
    midpointGalPerBuPerPoint: dryingFuelGalPerBuPerPoint(),
    minLitresPerBuPerPoint:
      Math.round(band.min * DRYER_LITRES_PER_GALLON * 1e4) / 1e4,
    maxLitresPerBuPerPoint:
      Math.round(band.max * DRYER_LITRES_PER_GALLON * 1e4) / 1e4,
    source: 'calibrated_midpoint',
    calibrated: true,
    provisional: false,
  };
}

/**
 * Calculates the cost of drying grain.
 * Purpose: the catalog rate is published per bushel per moisture point, so the
 * fee must scale with the points actually removed. Owner: drying; Sync:
 * `estimateDrying` passes the points it removes.
 */
export function dryingCostCents(
  wetBushels: number,
  rateCentsPerBu: number,
  moisturePointsRemoved: number,
): number {
  if (!Number.isFinite(wetBushels) || wetBushels < 0) {
    throw new RangeError('wet bushels must be finite and non-negative');
  }
  assertDryingRate(rateCentsPerBu);
  if (!Number.isFinite(moisturePointsRemoved) || moisturePointsRemoved < 0) {
    throw new RangeError('moisture points must be finite and non-negative');
  }
  const cost = Math.round(wetBushels * rateCentsPerBu * moisturePointsRemoved);
  if (!Number.isSafeInteger(cost)) {
    throw new RangeError('drying cost exceeds safe cents');
  }
  return cost;
}

// @lat: [[crop-operations#Crop operations#Hauling and storage#Hauling, drying, and harvest intake]]
/** Returns the maximum moisture level that can be stored safely. */
export function safeStorageMoisture(
  moisturePct: number,
  maxMoisturePct: number,
): boolean {
  assertPercentage(moisturePct, 'moisture');
  assertPercentage(maxMoisturePct, 'maximum moisture');
  return moisturePct <= maxMoisturePct;
}

/**
 * Grain-handling profile id for a harvested lot. `corn_early` is a management
 * variant of corn, so it resolves to the published `corn` profile, matching
 * the harvest-settlement alias in `crop-completion-harvest.ts`. Every other
 * crop resolves to itself and profile lookup is otherwise unchanged.
 */
export function grainHandlingCropIdFor(cropId: string): string {
  return cropId === 'corn_early' ? 'corn' : cropId;
}

/** The published grain-or-oilseed handling profile for one crop, if any. */
export function grainHandlingProfileForCrop(
  cropId: string,
): (typeof grainHandlingCatalog.profiles)[number] | undefined {
  const resolved = grainHandlingCropIdFor(cropId);
  return grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === resolved &&
      (candidate.handling_class === 'grain' ||
        candidate.handling_class === 'oilseed'),
  );
}

/** Crop drying gate read out of one published grain-handling profile. */
export interface DryingGateProfile {
  readonly safeMinPct: number;
  readonly safeMaxPct: number;
  readonly rateCentsPerBu: number;
  readonly fuelGallonsPerBuPerPoint: number;
}

/**
 * Resolves the safe-moisture band, drying fee and fuel rate for a crop.
 * Purpose: the storage projection and drying callers share one catalog lookup
 * instead of each reading the profile ranges independently. Owner: drying.
 */
export function dryingGateForCrop(
  cropId: string,
): DryingGateProfile | undefined {
  const profile = grainHandlingProfileForCrop(cropId);
  const safeMinPct = profile?.safe_storage_moisture_pct?.min;
  const safeMaxPct = profile?.safe_storage_moisture_pct?.max;
  if (
    typeof safeMinPct !== 'number' ||
    typeof safeMaxPct !== 'number' ||
    !Number.isFinite(safeMinPct) ||
    !Number.isFinite(safeMaxPct) ||
    safeMaxPct <= 0
  ) {
    return undefined;
  }
  const rateRange = profile?.elevator_drying_fee_cents_per_bu_per_point;
  const midpoint =
    rateRange === undefined || rateRange === null
      ? Number.NaN
      : Math.round((rateRange.min + rateRange.max) / 2);
  return {
    safeMinPct,
    safeMaxPct,
    rateCentsPerBu: Number.isFinite(midpoint) && midpoint > 0 ? midpoint : 8,
    fuelGallonsPerBuPerPoint: dryingFuelGalPerBuPerPoint(),
  };
}

/**
 * Removes a lot's wet-holding clock once drying or aeration reaches its
 * catalog safe-moisture ceiling. Purpose: a dry lot must stop paying wet-bin
 * spoilage and heating notices; owner: drying; sync: only grain/oilseed
 * profiles with a published safe limit can clear a clock, so unprofiled lots
 * keep their clock rather than being silently declared safe.
 */
export function clearWetClockIfDry<T extends InventoryLotState>(
  lot: T,
  moisturePct: number,
): T {
  if (lot.wetHoldingHours === undefined || !Number.isFinite(moisturePct)) {
    return lot;
  }
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === grainHandlingCropIdFor(lot.productId) &&
      (candidate.handling_class === 'grain' ||
        candidate.handling_class === 'oilseed'),
  );
  const safeMaxPct = profile?.safe_storage_moisture_pct?.max;
  if (safeMaxPct === undefined || safeMaxPct === null) return lot;
  if (!safeStorageMoisture(moisturePct, safeMaxPct)) return lot;
  // Omit the clock keys rather than assigning `undefined`: the dispatcher's
  // canonical JSON serializer rejects explicit undefined own properties.
  const {
    wetHoldingHours: _wetHoldingHours,
    wetHoldingLimitHours: _wetHoldingLimitHours,
    ...rest
  } = lot;
  return rest as T;
}

// @lat: [[marketing-channels#Marketing channels#Elevator and freight]]
/** Estimates dry-matter-preserving shrink and cost for drying a grain lot. */
export function estimateDrying(
  quantityBu: number,
  moisturePct: number,
  targetMoisturePct: number,
  rateCentsPerBu: number,
  capacityBuPerHour: number = PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
): DryingEstimate {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  assertPercentage(moisturePct, 'initial moisture');
  assertPercentage(targetMoisturePct, 'target moisture');
  assertDryingRate(rateCentsPerBu);
  if (!Number.isFinite(capacityBuPerHour) || capacityBuPerHour <= 0) {
    throw new RangeError('dryer capacity must be finite and positive');
  }

  const needsDrying = moisturePct > targetMoisturePct;
  const moisturePointsRemoved = needsDrying
    ? moisturePct - targetMoisturePct
    : 0;
  const outputQuantityBu = needsDrying
    ? (quantityBu * (100 - moisturePct)) / (100 - targetMoisturePct)
    : quantityBu;
  const dryingHours = needsDrying ? quantityBu / capacityBuPerHour : 0;
  const fuelGallons = needsDrying
    ? dryerBatchFuelGallons(
        quantityBu,
        moisturePointsRemoved,
        dryerFuelGallonsPerBuPerPoint(),
      )
    : 0;
  if (!Number.isFinite(outputQuantityBu)) {
    throw new RangeError('dried grain quantity must be finite');
  }
  if (!Number.isFinite(dryingHours) || !Number.isFinite(fuelGallons)) {
    throw new RangeError('drying time and fuel estimates must be finite');
  }
  return {
    inputQuantityBu: quantityBu,
    outputQuantityBu,
    shrinkBushels: quantityBu - outputQuantityBu,
    moisturePointsRemoved,
    initialMoisturePct: moisturePct,
    targetMoisturePct: needsDrying ? targetMoisturePct : moisturePct,
    dryingCostCents: needsDrying
      ? dryingCostCents(quantityBu, rateCentsPerBu, moisturePointsRemoved)
      : 0,
    dryingHours,
    fuelGallons,
  };
}

/**
 * T4 bin-prep economics (provisional — extension-service magnitudes pending
 * calibration). A swept/aerated bin holds grade longer than a neglected one;
 * baiting cuts vermin pressure further. Covered ground piles track the old
 * baseline; uncovered piles and vermin-cut piles rot faster.
 */
/** Shared open air uncovered multiplier constant used across drying calculations. */
export const OPEN_AIR_UNCOVERED_MULTIPLIER = 1.5;
/** Shared open air vermin multiplier constant used across drying calculations. */
export const OPEN_AIR_VERMIN_MULTIPLIER = 1.4;
/** Extra open-air loss per millimetre of overnight precipitation. */
export const OPEN_AIR_RAIN_LOSS_UPLIFT_PER_MM = 0.05;
/** Extra open-air loss per humidity point above the dry reference (70%). */
export const OPEN_AIR_HUMIDITY_LOSS_UPLIFT_PER_PCT = 0.01;
/** Upper bound on the combined open-air weather multiplier. */
export const OPEN_AIR_WEATHER_MULTIPLIER_CAP = 1.5;

/**
 * Shared staged/outdoor predicate used by the Night pass, storage status,
 * observation slice and cover tools. A lot is outdoors when it has no
 * compatible bushel structure (oilseed pounds bridge to bushel bins).
 */
export function lotIsStagedOutdoor(
  lot: Pick<InventoryLotState, 'storageStructureId' | 'unit' | 'productId'>,
  structures: readonly {
    readonly id: string;
    readonly capacityUnit: string;
  }[],
): boolean {
  if (lot.storageStructureId === undefined) return true;
  const structure = structures.find(
    (candidate) => candidate.id === lot.storageStructureId,
  );
  if (structure === undefined) return true;
  if (structure.capacityUnit === lot.unit) return false;
  return !(isGrainWeightLot(lot) && structure.capacityUnit === 'bu');
}

/** True when the lot is a grain or oilseed pile eligible for outdoor staging. */
export function isStagedGrainLot(
  lot: Pick<InventoryLotState, 'unit' | 'productId' | 'storageQuality'>,
): boolean {
  return (
    lot.unit === 'bu' ||
    isGrainWeightLot(lot) ||
    lot.storageQuality?.handlingClass === 'grain' ||
    lot.storageQuality?.handlingClass === 'oilseed'
  );
}

/** Stamps a fresh staging record on a harvested grain or oilseed lot. */
export function withStagedExposureAtHarvest(
  lot: InventoryLotState,
  clock: Pick<SimClock, 'yearIndex' | 'day'>,
): InventoryLotState {
  if (!isStagedGrainLot(lot) || lot.stagedExposure !== undefined) return lot;
  return {
    ...lot,
    stagedExposure: {
      sinceYearIndex: clock.yearIndex,
      sinceDay: clock.day,
      nightsPriced: 0,
      covered: false,
      verminControlled: false,
    },
  };
}

/**
 * Bounded Night weather factor for open-air grain. Purpose: a dry night is the
 * neutral 1× baseline, while rain and high humidity make staged grain lose
 * strictly more; the cap keeps a single storm from dominating the ledger.
 */
export function openAirWeatherMultiplier(
  precipMm: number = 0,
  relativeHumidityPct: number = 55,
): number {
  const rain = Number.isFinite(precipMm) ? Math.max(0, precipMm) : 0;
  const humidity = Number.isFinite(relativeHumidityPct)
    ? Math.max(0, relativeHumidityPct)
    : 55;
  const uplift =
    rain * OPEN_AIR_RAIN_LOSS_UPLIFT_PER_MM +
    Math.max(0, humidity - 70) * OPEN_AIR_HUMIDITY_LOSS_UPLIFT_PER_PCT;
  return Math.min(OPEN_AIR_WEATHER_MULTIPLIER_CAP, 1 + Math.max(0, uplift));
}

/** Rejects T4 spoilage multiplier inputs (bounded, presence-safe). */
function assertSpoilageMultiplier(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 3) {
    throw new RangeError(`${label} must be between 0 and 3`);
  }
}

/** Estimates grain lost to spoilage while held in a wet bin. */
export function wetBinSpoilageBu(
  quantityBu: number,
  hours: number,
  spoilageRatePerHour: number,
  prepMultiplier: number = 1,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('wet-bin hours must be finite and non-negative');
  }
  if (
    !Number.isFinite(spoilageRatePerHour) ||
    spoilageRatePerHour < 0 ||
    spoilageRatePerHour > 1
  ) {
    throw new RangeError('spoilage rate must be between 0 and 1');
  }
  assertSpoilageMultiplier(prepMultiplier, 'prep multiplier');
  const spoiled = Math.round(
    quantityBu * (1 - (1 - spoilageRatePerHour) ** hours) * prepMultiplier,
  );
  if (!Number.isSafeInteger(spoiled)) {
    throw new RangeError('spoiled quantity exceeds the safe integer range');
  }
  return Math.max(0, spoiled);
}

/** Estimates grain lost to open-air exposure while awaiting handling or transport. */
export function openAirExposureLossBu(
  quantityBu: number,
  days: number,
  lossRatePerDay: number,
  prepMultiplier: number = 1,
  coverMultiplier: number = 1,
  verminMultiplier: number = 1,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  if (!Number.isFinite(days) || days < 0) {
    throw new RangeError('exposure days must be finite and non-negative');
  }
  if (
    !Number.isFinite(lossRatePerDay) ||
    lossRatePerDay < 0 ||
    lossRatePerDay > 1
  ) {
    throw new RangeError('exposure loss rate must be between 0 and 1');
  }
  assertSpoilageMultiplier(prepMultiplier, 'prep multiplier');
  assertSpoilageMultiplier(coverMultiplier, 'cover multiplier');
  assertSpoilageMultiplier(verminMultiplier, 'vermin multiplier');
  const lost = Math.round(
    quantityBu *
      (1 - (1 - lossRatePerDay) ** days) *
      prepMultiplier *
      coverMultiplier *
      verminMultiplier,
  );
  if (!Number.isSafeInteger(lost)) {
    throw new RangeError('exposure loss exceeds the safe integer range');
  }
  return Math.max(0, lost);
}

/** Maximum airflow a single aeration call may apply, in hours (one fan-day). */
export const AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24;

/**
 * Daily fan-hour ceiling, enforced on the persisted lot rather than the clock:
 * the aeration seam settles fan usage without advancing the day, so repeated
 * calls in one day would otherwise equilibrate a bin for one flat fan charge.
 * Owner: drying; Sync: the lot stamp is the single per-day counter.
 */
export const AERATION_MAX_FAN_HOURS_PER_DAY = 24;

/**
 * Engine-owned hourly air-exchange rate for aeration. Purpose: how fast a bin
 * approaches equilibrium is a property of the fan and bin, not a caller knob;
 * a request may shorten the airflow window but never raise the exchange rate.
 * Owner: drying; Sync: one published rate shared by the engine seam and the
 * `manage_storage` aeration handler.
 */
export const AERATION_EXCHANGE_RATE_PER_HOUR = 0.1;

/**
 * Engine-owned fan electricity price. Purpose: a caller cannot buy a cheap fan
 * run by understating `fanCostCentsPerHour`; the rate belongs to the powered
 * aeration asset, not to the request. Owner: drying; Sync: the tool handler
 * echoes a supplied rate as ignored and imports this published constant.
 */
export const AERATION_FAN_COST_CENTS_PER_HOUR = 120;

/** Provisional hourly wet-bin spoilage rate used when a lot is aerated out of the wet window. */
export const WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001;

/**
 * Extra next-day spoilage for a lot whose crop carries the catalog
 * `storage_sensitive` identity flag. Purpose: makes the advertised identity
 * flag consequential in the buyer-facing risk readout. Owner: drying;
 * Sync: keep consistent with crop flag semantics in `catalog/schemas.ts`.
 */
export const STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER = 1.25;

/** Inputs to the one-lot night-shrink loss shared with the market Night pass. */
export interface GrainNightShrinkInput {
  readonly lot: InventoryLotState;
  readonly prepMultiplier: number;
  readonly moistureSpreadPct: number;
  readonly stagedOutdoor: boolean;
  readonly storageSensitive?: boolean;
  readonly stageState?: StagedExposureState;
  readonly rainMm?: number;
  readonly relativeHumidityPct?: number;
  readonly lossCarryBu?: number;
}

/**
 * Wet-bin hours priced by one Night shrink. Purpose: the wet clock advances by
 * every phase window (about 24 h per day) while the Night pass settles once per
 * day, so charging a flat single hour under-prices long-held grain by roughly a
 * day. Owner: drying; Sync: each Night settles at most one day of accumulation,
 * and a lot that only just turned wet is charged the hours it has actually held.
 */
function wetBinNightHours(lot: { readonly wetHoldingHours?: number }): number {
  const hours = lot.wetHoldingHours;
  if (typeof hours !== 'number' || !Number.isFinite(hours)) return 1;
  return Math.min(24, Math.max(1, hours));
}

/**
 * One lot's Night shrink: open-air staging, wet holding, neglected bin, or a
 * prepped bin, with the bin-mixing share added for co-located moisture spread.
 * Root weight units go through the unit-aware bin helper instead of being
 * skipped. The market Night pass calls this so there is one shrink formula.
 */
function grainNightShrinkLossBase(input: GrainNightShrinkInput): {
  readonly loss: number;
  readonly mixingShare: number;
  readonly wetHoursPriced?: number;
} {
  const mixingShare = binMixingSpoilageShare(input.moistureSpreadPct);
  const mixingLoss = binMixingSpoilageLoss(
    input.lot.quantity,
    mixingShare,
    input.prepMultiplier,
  );
  if (isRootWeightUnit(input.lot.unit)) {
    return {
      loss: binSpoilageLossByUnit(
        input.lot.quantity,
        input.lot.unit,
        1,
        0.001,
        input.prepMultiplier,
        mixingShare,
      ),
      mixingShare,
    };
  }
  const coverMultiplier = input.stageState?.covered
    ? 1
    : OPEN_AIR_UNCOVERED_MULTIPLIER;
  const verminMultiplier = input.stageState?.verminControlled
    ? 1
    : OPEN_AIR_VERMIN_MULTIPLIER;
  const weatherMultiplier = openAirWeatherMultiplier(
    input.rainMm,
    input.relativeHumidityPct,
  );
  if (input.lot.wetHoldingLimitHours !== undefined) {
    const wetHours = wetBinNightHours(input.lot);
    const exactWet =
      input.lot.quantity *
      (1 - (1 - WET_BIN_SPOILAGE_RATE_PER_HOUR) ** wetHours) *
      input.prepMultiplier;
    const stagedWetUplift = input.stagedOutdoor
      ? coverMultiplier * verminMultiplier * weatherMultiplier
      : 1;
    return {
      loss: exactWet * stagedWetUplift + mixingLoss,
      mixingShare,
      wetHoursPriced: wetHours,
    };
  }
  if (input.stagedOutdoor) {
    const exactOpenAir =
      input.lot.quantity *
      (1 - (1 - 0.001)) *
      input.prepMultiplier *
      coverMultiplier *
      verminMultiplier *
      weatherMultiplier;
    return {
      loss: exactOpenAir,
      mixingShare,
    };
  }
  if (input.prepMultiplier >= BIN_PREP_MULTIPLIER_UNPREPPED) {
    const exactNeglected =
      input.lot.quantity * (1 - (1 - 0.001)) * input.prepMultiplier;
    return {
      loss: exactNeglected + mixingLoss,
      mixingShare,
    };
  }
  const exactPrepped =
    input.lot.quantity * (1 - (1 - 0.001)) * input.prepMultiplier;
  return {
    loss: exactPrepped + mixingLoss,
    mixingShare,
  };
}

/**
 * Night shrink with the catalog `storage_sensitive` acceleration applied.
 * Purpose: the market Night pass prices a flagged lot as more fragile than an
 * otherwise identical ordinary grain lot. Owner: drying; Sync: multiplier
 * tracks the catalog flag semantics in `catalog/crops.ts`.
 */
export function grainNightShrinkLoss(input: GrainNightShrinkInput): {
  readonly loss: number;
  readonly mixingShare: number;
  readonly remainderBu: number;
  readonly wetHoursPriced?: number;
} {
  // Pounds-denominated grain/oilseed lots use the same one canonical curve on
  // their bushel-equivalent quantity, then the loss is converted back to pounds.
  const lbPerBu = isGrainWeightLot(input.lot)
    ? grainWeightLbPerBushel(input.lot.productId)
    : undefined;
  if (lbPerBu !== undefined) {
    const normalized = grainNightShrinkLoss({
      ...input,
      ...(input.lossCarryBu === undefined
        ? {}
        : { lossCarryBu: input.lossCarryBu / lbPerBu }),
      lot: {
        ...input.lot,
        unit: 'bu',
        quantity: input.lot.quantity / lbPerBu,
      },
    });
    return {
      loss: normalized.loss * lbPerBu,
      mixingShare: normalized.mixingShare,
      remainderBu: normalized.remainderBu * lbPerBu,
      ...(normalized.wetHoursPriced === undefined
        ? {}
        : { wetHoursPriced: normalized.wetHoursPriced }),
    };
  }
  const base = grainNightShrinkLossBase(input);
  const multiplier = input.storageSensitive
    ? STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER
    : 1;
  const carry =
    typeof input.lossCarryBu === 'number' && Number.isFinite(input.lossCarryBu)
      ? input.lossCarryBu
      : 0;
  const settled = Math.max(0, base.loss * multiplier + carry);
  const rounded = Math.min(
    input.lot.quantity,
    Math.max(0, Math.round(settled)),
  );
  const remainderBu = Math.max(-0.5, Math.min(0.5, settled - rounded));
  return {
    loss: rounded,
    mixingShare: base.mixingShare,
    remainderBu,
    ...(base.wetHoursPriced === undefined
      ? {}
      : { wetHoursPriced: base.wetHoursPriced }),
  };
}

/** Share of reference price retained at a grade, used to reprice aerated lots. */
function gradeValueRetention(grade: string | null | undefined): number {
  const discount =
    typeof grade === 'string'
      ? gradeDiscountTableRate(grade)
      : gradeDiscountTableRate('');
  return 1 - discount;
}

/** Shared open air spoilage bu constant used across drying calculations. */
export const openAirSpoilageBu = openAirExposureLossBu;
/** Shared open air loss bu constant used across drying calculations. */
export const openAirLossBu = openAirExposureLossBu;
/**
 * Storage decay alias. Thin wrapper delegating to the storage-logistics
 * canonical implementation so both paths share one formula. Behaviour is
 * unchanged: the storage-logistics decay matches open-air exposure loss with
 * default cover/vermin multipliers exactly.
 */
export function storageDecayBu(
  quantity: number,
  days: number,
  ratePerDay: number,
  prepMultiplier: number = 1,
): number {
  return logisticsStorageDecayBu(quantity, days, ratePerDay, prepMultiplier);
}

/** Dries a grain lot while conserving dry matter and returns the updated lot. */
export function dryGrainLot(
  lot: InventoryLotState,
  targetMoisturePct: number,
  rateCentsPerBu = 8,
  dryingTempC?: number,
  capacityBuPerHour?: number,
): {
  readonly lot: InventoryLotState;
  readonly estimate: DryingEstimate;
  readonly costCents: number;
} {
  // Ornamental bunches are not wet grain. Purpose: refuse them with the
  // shared bushel-only code instead of drying a count as if it were a bushel.
  // Owner: drying. Sync: uses market-sale-paths' canonical block and code.
  const ornamental = flowerLotMassPathRefusal(lot, 'dryGrainLot');
  if (ornamental !== null) {
    throw new ToolInputError(`${ornamental.code}: ${ornamental.reason}`);
  }
  if (lot.unit !== 'bu') {
    throw new RangeError('only bushel grain lots can be dried');
  }
  const moisturePct =
    typeof lot.moisturePct === 'number' ? lot.moisturePct : targetMoisturePct;
  const estimate = estimateDrying(
    lot.quantity,
    moisturePct,
    targetMoisturePct,
    rateCentsPerBu,
    capacityBuPerHour,
  );
  const pricePerBu = lot.quantity > 0 ? lot.valueCents / lot.quantity : 0;
  const quantityBu = Math.round(estimate.outputQuantityBu);
  const priorPaid = (lot as { dryingFeePaidCents?: unknown })
    .dryingFeePaidCents;
  const dryingFeePaidCents =
    (typeof priorPaid === 'number' && Number.isFinite(priorPaid)
      ? priorPaid
      : 0) + estimate.dryingCostCents;
  // Drying is the remedy for accumulated storage loss: once a batch actually
  // removes moisture the persisted loss share resets, so downstream loss reads
  // do not keep pricing a condition the dryer already fixed. A no-op dry
  // (already at/below target) leaves the recorded loss untouched.
  const clearedStorageLoss =
    estimate.moisturePointsRemoved > 0 && lot.storageQuality !== undefined
      ? {
          storageQuality: {
            ...lot.storageQuality,
            storageLossPct: 0,
            // The record's moisture copy moves with the dried lot; a stale
            // pre-dry value would keep driving forage holding loss at Night.
            moisturePct: estimate.targetMoisturePct,
          },
        }
      : {};
  // A moisture-removing batch ends any aeration approach: keeping the old equilibrium
  // target would let a stale lower value under-price later mould risk.
  type LotWithAerationTarget = InventoryLotState & {
    readonly aerationEquilibriumTargetPct?: number;
    readonly aerationEquilibriumStamp?: AerationEquilibriumStamp;
  };
  const stampedLot = lot as LotWithAerationTarget;
  const storedEquilibrium = stampedLot.aerationEquilibriumTargetPct;
  let reconditionedLot: InventoryLotState = lot;
  if (
    estimate.moisturePointsRemoved > 0 &&
    (storedEquilibrium !== undefined ||
      stampedLot.aerationEquilibriumStamp !== undefined)
  ) {
    const {
      aerationEquilibriumTargetPct: _staleEquilibrium,
      aerationEquilibriumStamp: _staleStamp,
      ...rest
    } = stampedLot;
    reconditionedLot = rest;
  }
  // Preserve the accumulated wet-holding mycotoxin risk across the dry (GD-07):
  // the live clock is cleared so the dry lot stops paying wet-bin spoilage,
  // but a snapshot keeps the pre-dry hours/moisture so `effectiveGradeForLot`
  // still caps badly handled grain at `sample`.
  const priorRiskSnapshot = reconditionedLot.dryingRiskSnapshot;
  const priorWetHours = reconditionedLot.wetHoldingHours ?? 0;
  const dryingRiskSnapshot =
    estimate.moisturePointsRemoved > 0 &&
    (priorWetHours > 0 || priorRiskSnapshot !== undefined)
      ? {
          moisturePct: Math.max(
            moisturePct,
            priorRiskSnapshot?.moisturePct ?? 0,
          ),
          grainTemperatureC: Math.max(
            lotBinTemperatureC(reconditionedLot),
            priorRiskSnapshot?.grainTemperatureC ?? -40,
          ),
          wetHoldingHours: Math.max(
            priorWetHours,
            priorRiskSnapshot?.wetHoldingHours ?? 0,
          ),
        }
      : undefined;
  const updatedLot: InventoryLotState & { dryingFeePaidCents?: number } = {
    ...clearWetClockIfDry(reconditionedLot, estimate.targetMoisturePct),
    quantity: quantityBu,
    moisturePct: estimate.targetMoisturePct,
    valueCents: Math.round(pricePerBu * quantityBu),
    ...(dryingRiskSnapshot === undefined ? {} : { dryingRiskSnapshot }),
    grade: grainGradeAfterReconditioning(
      lot.grade,
      estimate.targetMoisturePct,
      grainMoistureBandsForCrop(lot.productId).safeMaxPct,
      estimate.moisturePointsRemoved > 0
        ? lot.storageQuality?.gradeAtStorageEntry
        : undefined,
    ),
    ...clearedStorageLoss,
    ...(dryingFeePaidCents > 0 ? { dryingFeePaidCents } : {}),
  };
  // Dry-bean overheat: air above 35 C on a wet lot applies one bounded heat-damage step;
  // a safe re-dry keeps the stamped share and grade so the residual dock persists.
  const beanSeam = lot as InventoryLotState & {
    readonly heatDamageShare?: number;
    readonly heatDamageApplied?: DryingHeatDamageStamp;
  };
  const priorBeanShare =
    typeof beanSeam.heatDamageShare === 'number' &&
    Number.isFinite(beanSeam.heatDamageShare)
      ? Math.max(0, Math.min(1, beanSeam.heatDamageShare))
      : 0;
  const priorBeanStamp = beanSeam.heatDamageApplied;
  if (
    lot.productId === 'dry_bean' &&
    (priorBeanShare > 0 || dryingTempC !== undefined)
  ) {
    let freshShare = 0;
    let airTemp: number | undefined;
    if (dryingTempC !== undefined) {
      if (!Number.isFinite(dryingTempC)) {
        throw new RangeError('drying temperature must be finite');
      }
      airTemp = dryingTempC;
      freshShare = cropHeatDamageShare(
        {
          dryingTempC: airTemp,
          moisturePct,
          exposureHours: Math.max(0, estimate.dryingHours),
        },
        'dry_bean',
      );
    }
    const boundedShare = clampDryBeanHeatRecovery(priorBeanShare, freshShare);
    const pointsRemoved = Math.max(0, moisturePct - estimate.targetMoisturePct);
    if (priorBeanShare > 0) {
      // Residual dock: value already carries the prior haircut through the
      // docked unit price, so carry the stamped share without re-docking.
      const restamp =
        freshShare >= priorBeanShare &&
        freshShare > 0 &&
        airTemp !== undefined &&
        dryingHeatDamageApplies(pointsRemoved, moisturePct, priorBeanStamp)
          ? {
              heatDamageApplied: {
                tempC: airTemp,
                share: boundedShare,
                moisturePct,
              },
            }
          : {};
      const carried: InventoryLotState & {
        readonly heatDamageShare?: number;
        readonly heatDamageApplied?: DryingHeatDamageStamp;
      } = {
        ...updatedLot,
        grade: 'heat_damaged',
        heatDamageShare: boundedShare,
        ...(priorBeanStamp === undefined
          ? {}
          : { heatDamageApplied: priorBeanStamp }),
        ...restamp,
      };
      return {
        lot: carried,
        estimate,
        costCents: estimate.dryingCostCents,
      };
    }
    if (
      boundedShare > 0 &&
      airTemp !== undefined &&
      dryingHeatDamageApplies(pointsRemoved, moisturePct, priorBeanStamp)
    ) {
      const stamped: InventoryLotState & {
        readonly heatDamageShare?: number;
        readonly heatDamageApplied?: DryingHeatDamageStamp;
      } = {
        ...updatedLot,
        valueCents: Math.round(updatedLot.valueCents * (1 - boundedShare)),
        grade: 'heat_damaged',
        heatDamageShare: boundedShare,
        heatDamageApplied: {
          tempC: airTemp,
          share: boundedShare,
          moisturePct,
        },
      };
      return {
        lot: stamped,
        estimate,
        costCents: estimate.dryingCostCents,
      };
    }
  }
  return {
    lot: updatedLot,
    estimate,
    costCents: estimate.dryingCostCents,
  };
}

/** Shared dry grain batch constant used across drying calculations. */
export const dryGrainBatch = dryGrainLot;
/** Shared dry batch constant used across drying calculations. */
export const dryBatch = dryGrainLot;

/** Estimates the hours needed to dry a grain batch at the configured throughput. */
export function dryerBatchHours(
  quantityBu: number,
  capacityBuPerHour: number,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  if (!Number.isFinite(capacityBuPerHour) || capacityBuPerHour <= 0) {
    throw new RangeError('dryer capacity must be finite and positive');
  }
  const hours = quantityBu / capacityBuPerHour;
  if (!Number.isFinite(hours)) {
    throw new RangeError('dryer batch hours exceed finite range');
  }
  return hours;
}

/**
 * Returns the single calibrated dryer fuel rate for unmetered batches.
 * Purpose: the one accessor drying estimates, batch plans and ledger settlement
 * read, so no caller label or duplicated constant can move the burn.
 */
export function dryerFuelGallonsPerBuPerPoint(): number {
  return dryingFuelGalPerBuPerPoint();
}

/** The one metered batch-fuel formula shared by gallons and litres callers. */
function dryerBatchFuelAmount(
  quantityBu: number,
  moisturePointsRemoved: number,
  ratePerBuPerPoint: number,
): number {
  const gallons = quantityBu * moisturePointsRemoved * ratePerBuPerPoint;
  if (!Number.isFinite(gallons)) {
    throw new RangeError('dryer fuel estimate exceeds finite range');
  }
  return gallons;
}

/** Estimates fuel use for a grain drying batch. */
export function dryerBatchFuelGallons(
  quantityBu: number,
  moisturePointsRemoved: number,
  gallonsPerBuPerPoint: number = DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  if (!Number.isFinite(moisturePointsRemoved) || moisturePointsRemoved < 0) {
    throw new RangeError('moisture points must be finite and non-negative');
  }
  if (!Number.isFinite(gallonsPerBuPerPoint) || gallonsPerBuPerPoint < 0) {
    throw new RangeError('fuel rate must be finite and non-negative');
  }
  return dryerBatchFuelAmount(
    quantityBu,
    moisturePointsRemoved,
    gallonsPerBuPerPoint,
  );
}

/** Litres in one US gallon, used only to price a metered propane burn. */
export const DRYER_LITRES_PER_GALLON = 3.785411784;

/**
 * Prices a dryer fuel burn in integer cents.
 * Purpose: the single drying-side cost authority for metered fuel, so every
 * batch - including one with no persisted dryer - burns the documented
 * default fuel instead of drying for free. Owner: drying; Sync: gallons
 * convert to whole litres and settle at the delivered-fuel price.
 */
export function dryerFuelCostCents(fuelGallons: number): number {
  if (!Number.isFinite(fuelGallons) || fuelGallons < 0) {
    throw new RangeError('dryer fuel gallons must be finite and non-negative');
  }
  const litres = Math.round(fuelGallons * DRYER_LITRES_PER_GALLON);
  return litres > 0 ? fuelDeliveryCostCents(litres) : 0;
}

/** Shared batch drying hours constant used across drying calculations. */
export const batchDryingHours = dryerBatchHours;
/** Shared batch drying fuel gallons constant used across drying calculations. */
export const batchDryingFuelGallons = dryerBatchFuelGallons;

/** Rejects percentage values outside the supported range. */
function assertPercentage(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError(`${label} must be between 0 and 100`);
  }
}

/** Checks that a grain-drying rate is valid before it is applied. */
function assertDryingRate(rateCentsPerBu: number): void {
  if (!Number.isSafeInteger(rateCentsPerBu) || rateCentsPerBu < 0) {
    throw new RangeError('drying rate must be non-negative whole cents');
  }
}

/** A capacity-limited batch plan for one dryer operating window. */
export interface DryerBatchPlan {
  readonly requestedBu: number;
  readonly acceptedBu: number;
  readonly overflowBu: number;
  readonly dryingHours: number;
  readonly fuelLitres: number;
  /** Effective hours after the engine cap; disclosed so an oversized caller value is visible. */
  readonly availableHours: number;
  /** Bounded heat-damage share for the planned batch; present when air/crop are supplied. */
  readonly heatDamageShare?: number;
  /** Drying-air ceiling applied to the planned batch; present when air/crop are supplied. */
  readonly maxDryingAirTempC?: number;
}

/** Crop/air context for a dryer batch plan; both fields are optional. */
export interface DryerBatchOptions {
  readonly dryingTempC?: number;
  readonly cropId?: string;
}

/** Plans a batch against dryer throughput and available operating hours. */
export function planDryerBatch(
  quantityBu: number,
  moisturePct: number,
  targetMoisturePct: number,
  dryer: DryerState,
  availableHours: number,
  options?: DryerBatchOptions,
): DryerBatchPlan {
  assertPercentage(moisturePct, 'initial moisture');
  assertPercentage(targetMoisturePct, 'target moisture');
  if (!Number.isFinite(availableHours) || availableHours < 0) {
    throw new RangeError(
      'available dryer hours must be finite and non-negative',
    );
  }
  if (
    !Number.isFinite(dryer.capacityBuPerHour) ||
    dryer.capacityBuPerHour <= 0
  ) {
    throw new RangeError('dryer capacity must be finite and positive');
  }
  if (!Number.isFinite(dryer.fuelLitresPerBu) || dryer.fuelLitresPerBu < 0) {
    throw new RangeError('dryer fuel rate must be finite and non-negative');
  }
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  // Engine-owned hard cap: a caller may shorten a window but never extend it
  // past the published per-call bushel ceiling with an oversized hour value.
  const effectiveHours = Math.min(
    availableHours,
    MAX_DRYER_BUSHELS_PER_CALL / dryer.capacityBuPerHour,
  );
  const acceptedBu = Math.min(
    quantityBu,
    dryer.capacityBuPerHour * effectiveHours,
  );
  const pointsRemoved = Math.max(0, moisturePct - targetMoisturePct);
  const dryingHours = acceptedBu / dryer.capacityBuPerHour;
  // Bean-aware heat enforcement: when the caller supplies the effective air
  // temperature (and optionally the crop), the plan prices the bounded
  // heat-damage share against the applicable ceiling instead of silently
  // planning a hot dry. Omitted options keep the legacy shape unchanged.
  if (options?.dryingTempC === undefined && options?.cropId === undefined) {
    return {
      requestedBu: quantityBu,
      acceptedBu,
      overflowBu: quantityBu - acceptedBu,
      dryingHours,
      availableHours: effectiveHours,
      fuelLitres: dryerBatchFuelAmount(
        acceptedBu,
        pointsRemoved,
        dryer.fuelLitresPerBu,
      ),
    };
  }
  const dryingTempC = options?.dryingTempC;
  if (dryingTempC !== undefined && !Number.isFinite(dryingTempC)) {
    throw new RangeError('drying temperature must be finite');
  }
  const cropId = options?.cropId;
  const maxAirTempC =
    cropId === undefined
      ? MAX_DRYING_AIR_TEMP_C
      : maxDryingAirTempCForCrop(cropId);
  const plannedHeatShare =
    dryingTempC === undefined
      ? 0
      : cropId === undefined
        ? heatDamageShare({
            dryingTempC,
            moisturePct,
            exposureHours: dryingHours,
          })
        : cropHeatDamageShare(
            { dryingTempC, moisturePct, exposureHours: dryingHours },
            cropId,
          );
  return {
    requestedBu: quantityBu,
    acceptedBu,
    overflowBu: quantityBu - acceptedBu,
    dryingHours,
    availableHours: effectiveHours,
    fuelLitres: dryerBatchFuelAmount(
      acceptedBu,
      pointsRemoved,
      dryer.fuelLitresPerBu,
    ),
    heatDamageShare: plannedHeatShare,
    maxDryingAirTempC: maxAirTempC,
  };
}

/** Provisional equilibrium moisture content for aeration air. */
export function aerationEquilibriumMoisturePct(
  airTemperatureC: number,
  relativeHumidityPct: number,
): number {
  if (
    !Number.isFinite(airTemperatureC) ||
    airTemperatureC < -40 ||
    airTemperatureC > 60
  ) {
    throw new RangeError('air temperature must be between -40 and 60 C');
  }
  assertPercentage(relativeHumidityPct, 'relative humidity');
  const estimate =
    4 + relativeHumidityPct * 0.18 + (20 - airTemperatureC) * 0.02;
  return Math.min(35, Math.max(4, estimate));
}

/** Approaches equilibrium moisture exponentially during aeration. */
export function aeratedMoisturePct(
  currentMoisturePct: number,
  equilibriumMoisturePct: number,
  airflowHours: number,
  exchangeRatePerHour: number,
): number {
  assertPercentage(currentMoisturePct, 'current moisture');
  assertPercentage(equilibriumMoisturePct, 'equilibrium moisture');
  if (!Number.isFinite(airflowHours) || airflowHours < 0) {
    throw new RangeError('airflow hours must be finite and non-negative');
  }
  if (!Number.isFinite(exchangeRatePerHour) || exchangeRatePerHour < 0) {
    throw new RangeError('exchange rate must be finite and non-negative');
  }
  return (
    equilibriumMoisturePct +
    (currentMoisturePct - equilibriumMoisturePct) *
      Math.exp(-exchangeRatePerHour * airflowHours)
  );
}

/**
 * Mycotoxin risk per moisture point, per warm degree and per holding hour.
 * Calibrated so a 20%-moisture lot held at 20 C for the published 24-48 h
 * short-term window reaches (>=50) the sample-grade suspicion threshold while
 * a borderline 15% lot stays far below it.
 */
export const MYCOTOXIN_RISK_COEFFICIENT = 0.02;
/** Risk index at or above which a held lot is graded `sample` at sale. */
export const SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50;

/** Catalog grain-handling fields that govern mould susceptibility. */
export interface MycotoxinProfile {
  readonly safe_storage_moisture_pct?: {
    readonly min: number;
    readonly max: number;
  } | null;
  readonly test_weight_lb_per_bu?: {
    readonly min: number;
    readonly max: number;
  } | null;
}

/**
 * Optional catalog context for the curve: the handling profile published for
 * the lot's crop and, when known, the aeration equilibrium moisture the lot is
 * approaching. Owner: drying; Sync: both inputs come from the catalog/air
 * calculation, never from a caller-supplied risk claim.
 */
export interface MycotoxinRiskContext {
  readonly profile?: MycotoxinProfile | null;
  readonly equilibriumMoisturePct?: number | null;
  /** Field-derived Fusarium/DON risk stamped at harvest, composed as a floor. */
  readonly donRiskPct?: number | null | undefined;
}

/**
 * Catalog context for a stored lot's mould-risk curve: its published handling
 * profile, any recorded aeration equilibrium target, and field DON. Purpose:
 * every risk readout and safety gate derives the context the same way instead
 * of scoring a lot against a flat coefficient. Owner: drying; Sync: the
 * profile lookup uses the same crop-id alias as harvest settlement.
 */
export function mycotoxinRiskContextForLot(lot: {
  readonly productId: string;
  readonly moisturePct?: number | null;
  readonly grainTemperatureC?: number;
  readonly donRiskPct?: number | null | undefined;
  readonly aerationEquilibriumTargetPct?: number | null | undefined;
  readonly aerationEquilibriumStamp?: AerationEquilibriumStamp;
}): MycotoxinRiskContext {
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) => candidate.crop_id === grainHandlingCropIdFor(lot.productId),
  );
  // Aeration persists the equilibrium it approached; the risk curve reads it
  // only while the stamp still matches the lot's crop, moisture and
  // temperature, so an aerated lot is priced on the air it actually saw
  // without a stale cap. Equilibrium can only lower the realized moisture.
  const equilibrium = validAerationEquilibriumPct(lot);
  return {
    profile: profile ?? null,
    ...(equilibrium === undefined
      ? {}
      : { equilibriumMoisturePct: equilibrium }),
    ...(typeof lot.donRiskPct === 'number'
      ? { donRiskPct: lot.donRiskPct }
      : {}),
  };
}

/**
 * Catalog-derived mould multiplier. A lower safe-moisture ceiling or a lighter
 * test weight marks a more mould-prone lot (oats' limited hull protection is
 * the published example). Corn's 15% / 56 lb profile resolves to 1, so the
 * legacy calibration is preserved for the reference grain. Owner: drying;
 * Sync: both fields come from grain-handling.json, not independent constants.
 */
function mycotoxinCoefficientForProfile(
  profile: MycotoxinProfile | null | undefined,
): number {
  if (profile === null || profile === undefined) {
    return MYCOTOXIN_RISK_COEFFICIENT;
  }
  const safeMax = profile.safe_storage_moisture_pct?.max;
  const testWeight = profile.test_weight_lb_per_bu?.max;
  if (typeof safeMax !== 'number' && typeof testWeight !== 'number') {
    return MYCOTOXIN_RISK_COEFFICIENT;
  }
  const moistureFactor =
    typeof safeMax === 'number' && safeMax > 0
      ? Math.min(1.25, Math.max(0.9, 15 / safeMax))
      : 1;
  const testWeightFactor =
    typeof testWeight === 'number' && testWeight > 0
      ? Math.min(1.6, Math.max(1, 50 / testWeight))
      : 1;
  return MYCOTOXIN_RISK_COEFFICIENT * moistureFactor * testWeightFactor;
}

// @lat: [[precision-agronomy#Precision agronomy#Pest pressure]]
/**
 * Returns a bounded 0-100 mold/mycotoxin risk index for warm wet storage.
 * With no catalog context the original 14% / flat-coefficient curve is used;
 * with a profile the mould coefficient is catalog-derived and an aerated
 * equilibrium moisture can only lower the realized moisture, never raise it.
 */
export function mycotoxinRiskIndex(
  moisturePct: number,
  grainTemperatureC: number,
  storageHours: number,
  context?: MycotoxinRiskContext | null,
): number {
  assertPercentage(moisturePct, 'grain moisture');
  if (
    !Number.isFinite(grainTemperatureC) ||
    grainTemperatureC < -40 ||
    grainTemperatureC > 70
  ) {
    throw new RangeError('grain temperature must be between -40 and 70 C');
  }
  if (!Number.isFinite(storageHours) || storageHours < 0) {
    throw new RangeError('storage hours must be finite and non-negative');
  }
  const equilibrium = context?.equilibriumMoisturePct;
  const effectiveMoisturePct =
    typeof equilibrium === 'number' &&
    Number.isFinite(equilibrium) &&
    equilibrium >= 0 &&
    equilibrium <= 100
      ? Math.min(moisturePct, equilibrium)
      : moisturePct;
  const wetness = Math.max(0, effectiveMoisturePct - 14);
  const warmth = Math.max(0, grainTemperatureC - 10);
  const index = Math.min(
    100,
    Math.max(
      0,
      wetness *
        warmth *
        storageHours *
        mycotoxinCoefficientForProfile(context?.profile),
    ),
  );
  // One composition authority: a cool dry bin cannot hide a field DON risk,
  // and a clean field never inflates the storage index. Owner: crop-quality's
  // donAdjustedMycotoxinRisk; this seam only supplies the base storage index.
  return donAdjustedMycotoxinRisk(
    index,
    typeof context?.donRiskPct === 'number' ? context.donRiskPct : undefined,
  );
}

/**
 * Single sale-grade gate shared by every grain outlet. Purpose: a suspect lot
 * is graded `sample` at spot, elevator, direct and Night limit-order fills
 * alike, using only persisted lot state; owner: drying; sync: uses the same
 * mycotoxin threshold and state-derived bin temperature as the risk readout.
 */
export function effectiveGradeForLot(
  lot: Pick<
    InventoryLotState,
    | 'productId'
    | 'grade'
    | 'moisturePct'
    | 'wetHoldingHours'
    | 'grainTemperatureC'
    | 'donRiskPct'
    | 'dryingRiskSnapshot'
  > &
    Partial<Parameters<typeof lotBinTemperatureC>[0]> & {
      readonly unit?: string | null;
      readonly bruisePct?: number | null;
      readonly germinationPct?: number | null;
      readonly proteinPct?: number | null;
      readonly fusariumRejected?: boolean;
      readonly harvestReport?: {
        readonly proteinPct?: number | null;
        readonly germinationPct?: number | null;
        readonly cumulativeDailyQuality?: number | null;
      } | null;
      readonly refusalReason?: string | null;
      readonly chillingPct?: number | null;
      readonly coStoredMateRiskIndexes?: readonly number[];
      readonly storageQuality?: {
        readonly handlingClass?: string;
        readonly chillingPct?: number;
        readonly gradeAtStorageEntry?: string | null;
      } | null;
    },
): string {
  let grade =
    typeof lot.grade === 'string' && lot.grade.length > 0
      ? lot.grade
      : 'US No. 1';
  // Persisted refusal and bruise/chilling truth cap the grade at every outlet
  // before the bin-air risk readout; a caller grade label cannot clear them.
  if (typeof lot.refusalReason === 'string' && lot.refusalReason.length > 0) {
    return 'sample';
  }
  // One malting claim for every outlet: a lot dried to spec regains `malting`
  // from its persisted protein/moisture/germination truth, and a malting lot
  // whose persisted grain facts fell below spec caps to `feed`. A lot that
  // aged out of malting in storage is not restored.
  if (lot.productId === 'barley') {
    const claim = maltingClaimForLot({
      proteinPct: lot.proteinPct ?? lot.harvestReport?.proteinPct,
      moisturePct: lot.moisturePct,
      germinationPct: lot.germinationPct ?? lot.harvestReport?.germinationPct,
      donRiskPct: lot.donRiskPct,
      fusariumRejected: lot.fusariumRejected,
      cumulativeQuality: lot.harvestReport?.cumulativeDailyQuality,
    });
    const agedOutOfMalting =
      lot.storageQuality?.gradeAtStorageEntry === 'malting' && grade === 'feed';
    if (!claim.missingSpec) {
      if (
        claim.accepted &&
        !agedOutOfMalting &&
        (grade === 'feed' || grade === 'malting')
      ) {
        grade = 'malting';
      } else if (!claim.accepted && grade === 'malting') {
        grade = 'feed';
      }
    }
  }
  const cropRefusal = cropQualityRefusal({
    cropId: lot.productId,
    grade,
    ...(typeof lot.moisturePct === 'number'
      ? { moisturePct: lot.moisturePct }
      : {}),
    ...(typeof lot.donRiskPct === 'number'
      ? { donRiskPct: lot.donRiskPct }
      : {}),
    ...(typeof lot.germinationPct === 'number'
      ? { germinationPct: lot.germinationPct }
      : {}),
  });
  if (cropRefusal !== null) return cropRefusal.grade;
  const bruise =
    typeof lot.bruisePct === 'number' && Number.isFinite(lot.bruisePct)
      ? Math.max(0, lot.bruisePct)
      : 0;
  const chilling =
    typeof lot.chillingPct === 'number' && Number.isFinite(lot.chillingPct)
      ? lot.chillingPct
      : typeof lot.storageQuality?.chillingPct === 'number'
        ? lot.storageQuality.chillingPct
        : 0;
  const isProduce =
    lot.productId === 'pumpkin' ||
    lot.storageQuality?.handlingClass === 'produce';
  const bruiseCeiling =
    bruise >= 25
      ? isProduce
        ? 'C'
        : 'sample'
      : bruise >= 10
        ? isProduce
          ? 'B'
          : 'US No. 2'
        : null;
  if (
    bruiseCeiling !== null &&
    (grade === 'US No. 1' ||
      grade === 'A' ||
      (bruiseCeiling === 'sample' && grade === 'US No. 2'))
  ) {
    return bruiseCeiling;
  }
  if (
    chilling > 0 &&
    (grade === 'US No. 1' || grade === 'A' || grade === 'US No. 2')
  ) {
    return 'chilled';
  }
  const ownRisk = ownMycotoxinRiskIndexForCoStorage(lot);
  if (ownRisk === null) {
    // Fail closed: a bushel lot with no recorded moisture but a wet-holding
    // or field-DON signal cannot prove it is clean, so every outlet caps it
    // at sample exactly like `settlementGradeCapForLot`'s fail-closed branch.
    const bushelLot = lot.unit === undefined || lot.unit === 'bu';
    const missingMoistureWet =
      bushelLot &&
      typeof lot.moisturePct !== 'number' &&
      ((lot.wetHoldingHours ?? 0) > 0 || (lot.donRiskPct ?? 0) > 0);
    if (missingMoistureWet) {
      const persistedDiscount =
        GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT;
      const sampleDiscount =
        GRADE_DISCOUNTS['sample'] ?? DEFAULT_GRADE_DISCOUNT;
      return sampleDiscount > persistedDiscount ? 'sample' : grade;
    }
    return grade;
  }
  // F-C4: a heating wet mate transfers a bounded share of its risk to clean
  // lots in the same bin; isolation removes the mates and the uplift with it.
  const risk = coStoredMycotoxinRisk(
    ownRisk,
    lot.coStoredMateRiskIndexes ?? [],
  );
  if (risk < SAMPLE_GRADE_MYCOTOXIN_THRESHOLD) return grade;
  // A sample-grade cap must never upgrade a worse persisted grade (e.g. a
  // smoke-damaged lot), so the effective grade only downgrades to sample when
  // the sample haircut is at least the persisted grade's.
  const persistedDiscount = GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT;
  const sampleDiscount = GRADE_DISCOUNTS['sample'] ?? DEFAULT_GRADE_DISCOUNT;
  return sampleDiscount >= persistedDiscount ? 'sample' : grade;
}

/** Minimal state slice needed to resolve a lot's bin-mixing provenance. */
export interface SettlementGradeState {
  readonly inventory: readonly {
    readonly id: string;
    readonly moisturePct?: number | null;
    readonly storageStructureId?: string | null;
    readonly originStructureId?: string | null;
  }[];
}

/**
 * Co-storage moisture spread for one lot. Purpose: lots sharing a receiving
 * structure across a moisture spread rot together, so every outlet must read
 * the same spread instead of the elevator re-deriving it alone. Owner: drying;
 * sync: matches `originStructureId ?? storageStructureId` provenance.
 */
export function binMoistureSpreadPts(
  state: SettlementGradeState,
  lot: { readonly id: string; readonly moisturePct?: number | null } & {
    readonly storageStructureId?: string | null;
    readonly originStructureId?: string | null;
  },
): number {
  const provenanceStructureId = lot.originStructureId ?? lot.storageStructureId;
  if (
    provenanceStructureId === undefined ||
    provenanceStructureId === null ||
    typeof lot.moisturePct !== 'number'
  ) {
    return 0;
  }
  let spread = 0;
  for (const mate of state.inventory) {
    if (mate.id === lot.id) continue;
    const mateOrigin = mate.originStructureId ?? mate.storageStructureId;
    if (
      mateOrigin !== provenanceStructureId ||
      typeof mate.moisturePct !== 'number'
    ) {
      continue;
    }
    spread = Math.max(spread, Math.abs(lot.moisturePct - mate.moisturePct));
  }
  return Math.round(spread * 10) / 10;
}

/**
 * The one settlement-grade authority shared by spot, direct, elevator and
 * limit-order quotes. Purpose: the same persisted lot grades identically at
 * every outlet before channel-specific docks, so co-storage bin mixing cannot
 * be arbitraged by picking a lower-dock outlet. Owner: drying; sync: layered
 * on `effectiveGradeForLot` (fail-closed cap + mycotoxin/refusal gates).
 */
export function settlementGradeForLot(
  state: SettlementGradeState,
  lot: Parameters<typeof effectiveGradeForLot>[0] & {
    readonly id: string;
    readonly storageStructureId?: string | null;
    readonly originStructureId?: string | null;
  },
): string {
  return binGradeAfterMixing(
    effectiveGradeForLot(lot),
    binMoistureSpreadPts(state, lot),
  );
}

/**
 * Share of the wettest co-stored lot's risk transferred to clean mates.
 * Purpose: warm wet grain heats shared bin air, so adjacent clean lots
 * inherit part of the peak without ever exceeding it. Provisional
 * (estimate/low) until bin-atmosphere logging calibrates it.
 */
export const CO_STORAGE_CONTAGION_SHARE = 0.25;

/** Cap on contagion uplift in mycotoxin index points (provisional, estimate/low). */
export const CO_STORAGE_CONTAGION_CAP_POINTS = 25;

/**
 * Priced isolation move that breaks co-storage coupling (integer cents).
 * Purpose: moving the wet lot to its own structure is the paid recovery;
 * provisional (estimate/low) until elevator receiving fees calibrate it.
 */
export const CO_STORAGE_ISOLATION_COST_CENTS = 500;

const CO_STORAGE_ISOLATION_ONCE_PREFIX = 'co-storage-isolation';

export function coStorageIsolationOnceKey(
  lotId: string,
  yearIndex: number,
  day: number,
): string {
  if (lotId.length === 0) {
    throw new RangeError('isolation lot id must not be empty');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('isolation year must be a non-negative integer');
  }
  if (!Number.isSafeInteger(day) || day < 0) {
    throw new RangeError('isolation day must be a non-negative integer');
  }
  return `${CO_STORAGE_ISOLATION_ONCE_PREFIX}:${lotId}:${yearIndex}:${day}`;
}

/**
 * Bounded cross-lot heating contagion inside one structure. Returns the
 * uplift in index points a lot inherits from wetter co-stored mates:
 * a share of the mates' peak risk, capped, never negative. An isolated
 * lot (no mates) inherits nothing.
 */
export function coStoredContagionUplift(
  mateRiskIndexes: readonly number[],
): number {
  let peak = 0;
  for (const risk of mateRiskIndexes) {
    if (Number.isFinite(risk)) peak = Math.max(peak, risk);
  }
  if (peak <= 0) return 0;
  const uplift = peak * CO_STORAGE_CONTAGION_SHARE;
  return (
    Math.round(
      Math.max(0, Math.min(CO_STORAGE_CONTAGION_CAP_POINTS, uplift)) * 100,
    ) / 100
  );
}

// @lat: [[crop-operations#Crop operations#Quality grading]]
/**
 * Risk index of a lot coupled to its co-stored mates, bounded 0..100.
 * Purpose: the single readout that applies the contagion rule; isolation
 * (moving the wet lot out, priced at CO_STORAGE_ISOLATION_COST_CENTS via
 * manage_storage) removes the mates and the uplift with them.
 */
export function coStoredMycotoxinRisk(
  ownRiskIndex: number,
  mateRiskIndexes: readonly number[],
): number {
  const own = Number.isFinite(ownRiskIndex)
    ? Math.max(0, Math.min(100, ownRiskIndex))
    : 0;
  return Math.max(
    0,
    Math.min(100, own + coStoredContagionUplift(mateRiskIndexes)),
  );
}

/**
 * Own storage-risk index used for co-storage coupling, or null for a lot that
 * has no moisture reading or is produce (both stay outside the grain gate).
 * Purpose: the Night stamp writer and the sale-grade gate must derive the same
 * index from the same persisted moisture, bin temperature, wet hours and DON;
 * owner: drying; sync: identical inputs to `effectiveGradeForLot`.
 */
export function ownMycotoxinRiskIndexForCoStorage(
  lot: Parameters<typeof effectiveGradeForLot>[0],
): number | null {
  if (typeof lot.moisturePct !== 'number') return null;
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) => candidate.crop_id === grainHandlingCropIdFor(lot.productId),
  );
  if (profile?.handling_class === 'produce') return null;
  const liveRisk = mycotoxinRiskIndex(
    lot.moisturePct,
    lotBinTemperatureC(lot),
    lot.wetHoldingHours ?? 0,
    mycotoxinRiskContextForLot(lot),
  );
  const snapshot = lot.dryingRiskSnapshot;
  if (snapshot === undefined) return liveRisk;
  // Risk accumulated before drying still caps the grade (GD-07): take the
  // larger of the live post-dry index and the pre-dry snapshot.
  const snapshotRisk = mycotoxinRiskIndex(
    snapshot.moisturePct,
    snapshot.grainTemperatureC,
    snapshot.wetHoldingHours,
    mycotoxinRiskContextForLot(lot),
  );
  return Math.max(liveRisk, snapshotRisk);
}

/** Cap on mate indexes stamped per lot, bounding canonical state size. */
export const MAX_CO_STORED_MATE_RISK_INDEXES = 16;

/** Bounded two-decimal risk index used in a co-storage stamp. */
function clampMateRiskIndex(index: number): number {
  const bounded = Number.isFinite(index)
    ? Math.max(0, Math.min(100, index))
    : 0;
  return Math.round(bounded * 100) / 100;
}

/**
 * Nightly co-storage risk stamp: each bin shares its air, so every resident
 * positive-quantity lot in an existing structure receives its mates' bounded risk
 * indexes (own excluded, so no lot amplifies itself). Stable inventory order and
 * a descending risk sort keep the stamp deterministic under canonical hashing.
 */
export function applyCoStoredRiskIndexesNight(state: FarmState): FarmState {
  const structureIds = new Set(
    state.structures.map((structure) => structure.id),
  );
  const residentsById = new Map<
    string,
    { readonly lot: InventoryLotState; readonly risk: number }[]
  >();
  for (const lot of state.inventory) {
    const structureId = lot.storageStructureId;
    if (
      structureId === undefined ||
      !structureIds.has(structureId) ||
      lot.quantity <= 0
    ) {
      continue;
    }
    const residents = residentsById.get(structureId) ?? [];
    residents.push({
      lot,
      risk: ownMycotoxinRiskIndexForCoStorage(lot) ?? 0,
    });
    residentsById.set(structureId, residents);
  }
  let changed = false;
  const inventory = state.inventory.map((lot) => {
    const structureId = lot.storageStructureId;
    const residents =
      structureId === undefined ? [] : (residentsById.get(structureId) ?? []);
    const mates = residents
      .filter((resident) => resident.lot.id !== lot.id)
      .map((resident) => clampMateRiskIndex(resident.risk))
      .filter((risk) => risk > 0)
      .sort((a, b) => b - a)
      .slice(0, MAX_CO_STORED_MATE_RISK_INDEXES);
    const prior = lot.coStoredMateRiskIndexes;
    if (
      (prior === undefined && mates.length === 0) ||
      (prior !== undefined &&
        prior.length === mates.length &&
        prior.every((value, index) => value === mates[index]))
    ) {
      return lot;
    }
    changed = true;
    if (mates.length === 0) {
      const { coStoredMateRiskIndexes: _stale, ...uncoupled } = lot;
      return uncoupled;
    }
    return { ...lot, coStoredMateRiskIndexes: mates };
  });
  return changed ? { ...state, inventory } : state;
}

/** Wet-holding clock fields carried by a wet lot from harvest onward. */
export interface WetHoldingClockFields {
  readonly wetHoldingHours: number;
  readonly wetHoldingLimitHours: number;
}

/** Profile inputs used to stamp a wet-holding clock at harvest completion. */
export interface WetHoldingHarvestInput {
  readonly moisturePct: number | null | undefined;
  readonly safeStorageMoisturePct?: number | null;
  readonly shortTermHoldingHoursMin?: number | null;
  readonly initialHours?: number;
}

/**
 * Harvest-facing wet-holding clock. A lot only carries the clock when it is
 * wetter than the handling profile's safe moisture and the profile publishes a
 * positive conservative holding window; dry or profile-less lots stay clean.
 */
export function wetHoldingClockAtHarvest(
  input: WetHoldingHarvestInput,
): WetHoldingClockFields | undefined {
  if (
    typeof input.moisturePct !== 'number' ||
    !Number.isFinite(input.moisturePct)
  ) {
    return undefined;
  }
  assertPercentage(input.moisturePct, 'grain moisture');
  const maxMoisture = input.safeStorageMoisturePct;
  if (
    typeof maxMoisture !== 'number' ||
    !Number.isFinite(maxMoisture) ||
    maxMoisture < 0 ||
    maxMoisture > 100
  ) {
    return undefined;
  }
  if (input.moisturePct <= maxMoisture) return undefined;
  const limitHours = input.shortTermHoldingHoursMin;
  if (
    typeof limitHours !== 'number' ||
    !Number.isFinite(limitHours) ||
    limitHours <= 0
  ) {
    return undefined;
  }
  const initialHours = input.initialHours ?? 0;
  if (!Number.isFinite(initialHours) || initialHours < 0) {
    throw new RangeError('initial wet-holding hours must be non-negative');
  }
  return { wetHoldingHours: initialHours, wetHoldingLimitHours: limitHours };
}

/** Stamps the resolved wet-holding clock onto one harvested grain lot. */
export function withWetHoldingClockAtHarvest(
  lot: InventoryLotState,
  input: WetHoldingHarvestInput,
): InventoryLotState {
  const clock = wetHoldingClockAtHarvest(input);
  return clock === undefined ? lot : { ...lot, ...clock };
}

/** Optional stored-state context for one grain risk readout. */
export interface GrainStorageRiskContext {
  readonly stagedOutdoor?: boolean;
  readonly stageState?: StagedExposureState;
  readonly prepMultiplier?: number;
  readonly rainMm?: number;
  readonly relativeHumidityPct?: number;
  readonly lossCarryBu?: number;
}

/** Publishable pre-sale risk and storage status for one stored lot. */
export interface GrainStorageRiskReadout {
  readonly lotId: string;
  readonly moisturePct: number | null;
  readonly wetHoldingHours: number;
  readonly wetHoldingLimitHours: number | null;
  readonly mycotoxinRiskIndex: number;
  readonly siloHeatingRisk: boolean;
  readonly nextDaySpoilagePct: number;
  readonly stagedOutdoor: boolean;
  readonly coverState: 'covered' | 'uncovered' | 'in_storage';
  readonly verminControlState: 'controlled' | 'uncontrolled' | 'in_storage';
  readonly coverMultiplier: number;
  readonly verminMultiplier: number;
  readonly weatherLossMultiplier: number;
  readonly openAirLossNextNightBu: number;
  readonly nextNightExposureBu: number;
  readonly nextNightExposurePct: number;
  readonly wetHoursPricedLastNight: number;
  readonly inCart: boolean;
  readonly nightsStaged?: number;
  readonly stagedSinceYearIndex?: number;
  readonly stagedSinceDay?: number;
  readonly storageSensitive?: boolean;
  readonly oilseed?: boolean;
  readonly sampleGradeSuspected: boolean;
  /** Fusarium/DON risk stamped at harvest; omitted when the lot carries none. */
  readonly donRiskPct?: number;
  /** Stamped bean heat-damage share; present when the lot carries heat damage. */
  readonly heatDamageShare?: number;
  /** Applicable drying-air ceiling; present on dry-bean lots (35 C). */
  readonly maxDryingAirTempC?: number;
  readonly status:
    | 'unknown'
    | 'dry_safe'
    | 'wet_holding'
    | 'wet_limit_exceeded'
    | 'heating';
}

/**
 * Pre-sale readout from the existing assay helpers: mycotoxin index, silo
 * heating and one more day of wet-bin spoilage are published rather than left
 * as latent calculator inputs, so a buyer-facing status tool can surface them.
 * Dry-bean lots additionally surface the 35 C air ceiling and any stamped
 * heat-damage share so an overheat stays visible with its residual dock.
 */
export function grainStorageRiskReadout(
  lot: Pick<
    InventoryLotState,
    | 'id'
    | 'quantity'
    | 'moisturePct'
    | 'wetHoldingHours'
    | 'wetHoldingLimitHours'
    | 'storageQuality'
    | 'storageStructureId'
    | 'stagedExposure'
    | 'storageLossRemainderBu'
    | 'lastWetHoursPriced'
  > & {
    readonly productId?: string;
    readonly unit?: string;
    readonly heatDamageShare?: number;
    readonly donRiskPct?: number | null;
    readonly aerationEquilibriumTargetPct?: number | null;
    readonly aerationEquilibriumStamp?: AerationEquilibriumStamp;
  },
  grainTemperatureC: number = PROVISIONAL_GRAIN_TEMPERATURE_C,
  storageSensitive: boolean = false,
  context: GrainStorageRiskContext = {},
): GrainStorageRiskReadout {
  const oilseed = lot.storageQuality?.handlingClass === 'oilseed';
  const moisturePct =
    typeof lot.moisturePct === 'number' &&
    Number.isFinite(lot.moisturePct) &&
    lot.moisturePct >= 0 &&
    lot.moisturePct <= 100
      ? lot.moisturePct
      : null;
  const hours = lot.wetHoldingHours ?? 0;
  const limit = lot.wetHoldingLimitHours ?? null;
  // One context builder for every risk readout: the status view scores the
  // lot with the same catalog profile, field DON and aeration equilibrium the
  // sale-grade gate reads, instead of a second bare moisture curve.
  const riskContext = mycotoxinRiskContextForLot({
    productId: lot.productId ?? lot.storageQuality?.cropId ?? '',
    donRiskPct: lot.donRiskPct,
    aerationEquilibriumTargetPct: lot.aerationEquilibriumTargetPct,
    ...(lot.aerationEquilibriumStamp === undefined
      ? {}
      : { aerationEquilibriumStamp: lot.aerationEquilibriumStamp }),
  });
  const riskIndex =
    moisturePct === null
      ? 0
      : mycotoxinRiskIndex(moisturePct, grainTemperatureC, hours, riskContext);
  const heating =
    moisturePct !== null &&
    siloHeatingRisk(moisturePct, grainTemperatureC, hours, oilseed);
  // A dry lot carries no wet-holding clock and cannot spoil overnight; every
  // readout still goes through the same branch selection and multipliers as
  // the market Night pass, so a staged lot cannot be shown a wet-bin number.
  const stageState = context.stageState ?? lot.stagedExposure;
  const inferredGrain =
    lot.unit === 'bu' ||
    lot.storageQuality?.handlingClass === 'grain' ||
    lot.storageQuality?.handlingClass === 'oilseed';
  const stagedOutdoor =
    context.stagedOutdoor ??
    (lot.storageStructureId === undefined && inferredGrain);
  const coverMultiplier = stageState?.covered
    ? 1
    : stagedOutdoor
      ? OPEN_AIR_UNCOVERED_MULTIPLIER
      : 1;
  const verminMultiplier = stageState?.verminControlled
    ? 1
    : stagedOutdoor
      ? OPEN_AIR_VERMIN_MULTIPLIER
      : 1;
  const weatherLossMultiplier = stagedOutdoor
    ? openAirWeatherMultiplier(context.rainMm, context.relativeHumidityPct)
    : 1;
  const nextDayShrink =
    moisturePct === null || lot.quantity <= 0
      ? undefined
      : grainNightShrinkLoss({
          lot: {
            id: lot.id,
            productId: lot.productId ?? lot.storageQuality?.cropId ?? '',
            quantity: lot.quantity,
            unit: lot.unit ?? 'bu',
            valueCents: 0,
            ...(lot.moisturePct === undefined
              ? {}
              : { moisturePct: lot.moisturePct }),
            ...(lot.wetHoldingHours === undefined
              ? {}
              : { wetHoldingHours: lot.wetHoldingHours }),
            ...(lot.wetHoldingLimitHours === undefined
              ? {}
              : { wetHoldingLimitHours: lot.wetHoldingLimitHours }),
            ...(lot.storageStructureId === undefined
              ? {}
              : { storageStructureId: lot.storageStructureId }),
            ...(lot.storageQuality === undefined
              ? {}
              : { storageQuality: lot.storageQuality }),
            ...(lot.stagedExposure === undefined
              ? {}
              : { stagedExposure: lot.stagedExposure }),
            ...(lot.storageLossRemainderBu === undefined
              ? {}
              : { storageLossRemainderBu: lot.storageLossRemainderBu }),
            ...(lot.lastWetHoursPriced === undefined
              ? {}
              : { lastWetHoursPriced: lot.lastWetHoursPriced }),
          },
          prepMultiplier: context.prepMultiplier ?? 1,
          moistureSpreadPct: 0,
          stagedOutdoor,
          storageSensitive,
          ...(stageState === undefined ? {} : { stageState }),
          ...(context.rainMm === undefined ? {} : { rainMm: context.rainMm }),
          ...(context.relativeHumidityPct === undefined
            ? {}
            : { relativeHumidityPct: context.relativeHumidityPct }),
          lossCarryBu: context.lossCarryBu ?? lot.storageLossRemainderBu ?? 0,
        });
  const nextDayLoss = nextDayShrink?.loss ?? 0;
  const nextDaySpoilagePct =
    lot.quantity > 0 ? Math.round((nextDayLoss / lot.quantity) * 1000) / 10 : 0;
  const nextNightExposureBu = stagedOutdoor ? nextDayLoss : 0;
  const nextNightExposurePct =
    lot.quantity > 0
      ? Math.round((nextNightExposureBu / lot.quantity) * 1000) / 10
      : 0;
  const safeCeilingPct =
    dryingGateForCrop(lot.productId ?? lot.storageQuality?.cropId ?? '')
      ?.safeMaxPct ?? 15;
  const status =
    moisturePct === null
      ? 'unknown'
      : heating
        ? 'heating'
        : limit !== null && hours >= limit
          ? 'wet_limit_exceeded'
          : limit !== null || moisturePct > safeCeilingPct
            ? 'wet_holding'
            : 'dry_safe';
  const stampedHeatShare =
    typeof lot.heatDamageShare === 'number' &&
    Number.isFinite(lot.heatDamageShare) &&
    lot.heatDamageShare > 0
      ? Math.max(0, Math.min(1, lot.heatDamageShare))
      : undefined;
  const hasCropDryingCeiling =
    lot.productId !== undefined &&
    Object.hasOwn(CROP_MAX_DRYING_AIR_TEMP_C, lot.productId);
  return {
    lotId: lot.id,
    moisturePct,
    wetHoldingHours: hours,
    wetHoldingLimitHours: limit,
    mycotoxinRiskIndex: riskIndex,
    siloHeatingRisk: heating,
    nextDaySpoilagePct,
    stagedOutdoor,
    coverState: !stagedOutdoor
      ? 'in_storage'
      : stageState?.covered
        ? 'covered'
        : 'uncovered',
    verminControlState: !stagedOutdoor
      ? 'in_storage'
      : stageState?.verminControlled
        ? 'controlled'
        : 'uncontrolled',
    coverMultiplier,
    verminMultiplier,
    weatherLossMultiplier,
    openAirLossNextNightBu: nextNightExposureBu,
    nextNightExposureBu,
    nextNightExposurePct,
    wetHoursPricedLastNight: lot.lastWetHoursPriced ?? 0,
    inCart: stageState?.inCart === true,
    ...(stageState === undefined
      ? {}
      : {
          nightsStaged: stageState.nightsPriced,
          stagedSinceYearIndex: stageState.sinceYearIndex,
          stagedSinceDay: stageState.sinceDay,
        }),
    ...(storageSensitive ? { storageSensitive: true as const } : {}),
    ...(oilseed ? { oilseed: true as const } : {}),
    sampleGradeSuspected: riskIndex >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
    ...(typeof lot.donRiskPct === 'number'
      ? { donRiskPct: lot.donRiskPct }
      : {}),
    ...(stampedHeatShare === undefined
      ? {}
      : { heatDamageShare: stampedHeatShare }),
    ...(hasCropDryingCeiling && lot.productId !== undefined
      ? {
          maxDryingAirTempC: maxDryingAirTempCForCrop(lot.productId),
        }
      : {}),
    status,
  };
}

/** Pre-sale risk/status for every inventory lot, keyed by lot id order. */
export function preSaleStorageRiskView(
  inventory: readonly InventoryLotState[],
  grainTemperatureC: number = PROVISIONAL_GRAIN_TEMPERATURE_C,
  isStorageSensitive?: (cropId: string) => boolean,
): readonly GrainStorageRiskReadout[] {
  return inventory.map((lot) =>
    grainStorageRiskReadout(
      lot,
      grainTemperatureC,
      isStorageSensitive?.(lot.productId) ?? false,
    ),
  );
}

/** Persisted aeration stamp projected identically by observation and storage. */
export interface AerationStampReadout {
  readonly aerationEquilibriumTargetPct?: number;
  readonly aerationAirTemperatureC?: number;
  readonly aerationRelativeHumidityPct?: number;
  readonly aerationAirEquilibriumPct?: number;
  readonly aerationFanHoursUsedToday?: number;
}

/**
 * Aeration stamp fields for one lot. Purpose: the observation slice and the
 * focused `get_storage_status` readout must publish the same air the lot was
 * last aerated with and the day-scoped fan hours used. Owner: drying; Sync:
 * `grainStorageView` and `get_storage_status` both spread this result.
 */
export function aerationStampView(
  lot: InventoryLotState,
  clock: { readonly day: number; readonly yearIndex: number },
): AerationStampReadout {
  const target = (lot as { readonly aerationEquilibriumTargetPct?: number })
    .aerationEquilibriumTargetPct;
  const air = lot.lastAerationAir;
  let airEquilibriumPct: number | undefined;
  if (air !== undefined) {
    try {
      airEquilibriumPct =
        Math.round(
          aerationEquilibriumMoisturePct(
            air.airTemperatureC,
            air.relativeHumidityPct,
          ) * 10,
        ) / 10;
    } catch {
      airEquilibriumPct = undefined;
    }
  }
  return {
    ...(target === undefined ? {} : { aerationEquilibriumTargetPct: target }),
    ...(air === undefined
      ? {}
      : {
          aerationAirTemperatureC: air.airTemperatureC,
          aerationRelativeHumidityPct: air.relativeHumidityPct,
          ...(airEquilibriumPct === undefined
            ? {}
            : { aerationAirEquilibriumPct: airEquilibriumPct }),
        }),
    ...(lot.aerationFanHoursDay === clock.day &&
    lot.aerationFanHoursYearIndex === clock.yearIndex
      ? { aerationFanHoursUsedToday: lot.aerationFanHoursOnDay ?? 0 }
      : {}),
  };
}

// @lat: [[environmental-systems#Environmental systems#Worker safety]]
/** Bin-entry guard: oxygen, crusting and standby support are all required. */
export function binEntryAllowed(
  oxygenPct: number,
  crustedGrain: boolean,
  harnessUsed: boolean,
  standbyObserver: boolean,
): { readonly allowed: boolean; readonly reasons: readonly string[] } {
  assertPercentage(oxygenPct, 'oxygen level');
  const reasons: string[] = [];
  if (oxygenPct < 19.5) reasons.push('oxygen below 19.5%');
  if (crustedGrain)
    reasons.push('crusted or bridged grain must be broken externally');
  if (!harnessUsed) reasons.push('safety harness required');
  if (!standbyObserver) reasons.push('standby observer required');
  return { allowed: reasons.length === 0, reasons };
}

/** Structured heat damage input exchanged between drying callers. */
export interface HeatDamageInput {
  readonly dryingTempC: number;
  readonly moisturePct: number;
  readonly exposureHours: number;
}

/**
 * Published generic drying-air ceiling for the farm dryer.
 * Purpose: the engine, not the caller, owns the enforced heat-damage onset;
 * an effective air temperature above this band damages wet grain.
 * Owner: drying; Sync: the published dryer ceiling is 60 C; dry beans use the
 * lower `DRY_BEAN_MAX_DRYING_AIR_TEMP_C` band below.
 */
export const MAX_DRYING_AIR_TEMP_C = 60;

/**
 * Dry-bean drying-air ceiling. Purpose: the engine, not the caller, owns the
 * enforced heat-damage onset for dry beans; air above 35 C on wet bean grain
 * splits the seed coat. Owner: drying; Sync: the dry-bean handling notes in
 * `grain-handling.json` ("Keep drying air below 35 C"); the generic dryer
 * ceiling above stays 60 C for all other crops.
 */
export const DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35;

/**
 * Malting-barley drying-air ceiling. Purpose: the engine, not the caller, owns
 * the enforced heat-damage onset for malting barley; the published handling
 * note caps drying air at 43 C, above which germination energy is lost and the
 * lot cannot hold its malting claim. Owner: drying; Sync: the barley handling
 * note in `grain-handling.json` ("maximum drying-air temperature 43 C").
 */
export const BARLEY_MAX_DRYING_AIR_TEMP_C = 43;

/**
 * Per-crop drying-air ceilings. Purpose: one published table so the ceiling a
 * planning readout reports and the heat damage every batch prices cannot drift
 * apart. Owner: drying; Sync: dry beans split at 35 C, malting barley loses
 * germination above 43 C, the generic dryer ceiling above stays 60 C.
 */
export const CROP_MAX_DRYING_AIR_TEMP_C: Readonly<Record<string, number>> = {
  dry_bean: DRY_BEAN_MAX_DRYING_AIR_TEMP_C,
  barley: BARLEY_MAX_DRYING_AIR_TEMP_C,
};

/**
 * Effective drying-air ceiling for a crop id. Dry beans resolve to the 35 C
 * bean ceiling, barley to the 43 C malting ceiling, and every other crop to
 * the generic 60 C dryer ceiling.
 */
export function maxDryingAirTempCForCrop(cropId: string): number {
  return CROP_MAX_DRYING_AIR_TEMP_C[cropId] ?? MAX_DRYING_AIR_TEMP_C;
}

/**
 * Effective drying-air temperature from persisted dryer state. Purpose: the
 * caller cannot bypass the ceiling by naming a comfortable `dryingTempC`;
 * only a state-derived temperature can exceed it. Owner: drying; Sync: the
 * ceiling constant above is the safe default when no dryer setting exists.
 */
export function effectiveDryingAirTempC(
  stateDryer: Readonly<Record<string, unknown>> | undefined,
  cropId?: string,
): number {
  const ceiling =
    cropId === undefined
      ? MAX_DRYING_AIR_TEMP_C
      : maxDryingAirTempCForCrop(cropId);
  const setting = stateDryer?.['airTemperatureC'];
  if (typeof setting !== 'number' || !Number.isFinite(setting)) {
    // An unset dryer runs at the crop's own ceiling, never the generic one.
    return ceiling;
  }
  // A persisted setpoint is state-derived and may exceed the ceiling (that is
  // what heat damage prices); a caller label cannot.
  return Math.max(0, Math.min(120, setting));
}

/**
 * State-authoritative writer for the persisted dryer air-temperature setpoint.
 *
 * Purpose: `effectiveDryingAirTempC` above is a reader only, so without a writer
 * every batch runs at the 60 C fallback. Dry beans then always exceed their 35 C
 * ceiling and are heat-docked with no in-game remedy. This builder is the single
 * validated authority a `manage_storage action=set_drying_temp` writer must call:
 * it refuses a non-finite/out-of-band request, caps the value at the crop ceiling
 * (`maxDryingAirTempCForCrop`), and persists the provisional dryer profile when
 * the opening farm has no dryer asset. An explicit `allowOverCeiling` opt-in lets a
 * caller persist a hotter setpoint up to 120 C so the engine's heat-damage dockage
 * is reachable in play; the chosen setpoint sets `overCeiling`. Owner: engine/drying.ts. Sync: the written value is consumed by
 * `effectiveDryingAirTempC` and reported as `dryingTempSource:
 * 'persisted_dryer_state'` by the dry-batch tools.
 */
export function setDryingAirTempC(
  state: FarmState,
  cropId: string,
  requestedTempC: number,
  options?: { readonly allowOverCeiling?: boolean },
): {
  readonly state: FarmState;
  readonly airTemperatureC: number;
  readonly maxDryingAirTempC: number;
  readonly capped: boolean;
  readonly created: boolean;
  readonly overCeiling: boolean;
  readonly predictedHeatDamageShare: number;
} {
  if (
    !Number.isFinite(requestedTempC) ||
    requestedTempC < 0 ||
    requestedTempC > 120
  ) {
    throw new RangeError(
      'drying air temperature must be finite within 0..120 C',
    );
  }
  const maxDryingAirTempC = maxDryingAirTempCForCrop(cropId);
  const allowOverCeiling = options?.allowOverCeiling === true;
  const airTemperatureC = allowOverCeiling
    ? requestedTempC
    : Math.min(maxDryingAirTempC, requestedTempC);
  const overCeiling = airTemperatureC > maxDryingAirTempC;
  const dryer = state.dryer;
  // An opening farm has no dryer asset; persist the provisional profile rather
  // than leaving the setpoint unwritable (the exact AHA-01 dead end). Additive:
  // a farm that already owns a dryer keeps its capacity/fuel/condition.
  const baseDryer = dryer ?? {
    id: 'dryer-on-farm',
    capacityBuPerHour: PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
    fuelLitresPerBu:
      DRYER_FUEL_GALLONS_PER_BU_PER_POINT * DRYER_LITRES_PER_GALLON,
  };
  return {
    state: {
      ...state,
      dryer: {
        ...baseDryer,
        airTemperatureC,
        overCeiling,
      },
    },
    airTemperatureC,
    maxDryingAirTempC,
    capped: airTemperatureC < requestedTempC,
    created: dryer === undefined,
    overCeiling,
    // Predicted dockage for a wet 22% lot over a representative 6 h batch, so
    // the agent sees the heat cost of the setpoint before running a batch.
    predictedHeatDamageShare: cropHeatDamageShare(
      { dryingTempC: airTemperatureC, moisturePct: 22, exposureHours: 6 },
      cropId,
    ),
  };
}

/**
 * Heat-damage realization: drying air above the published 60 C ceiling on wet
 * grain produces stress cracks and quality discounts. Returns 0 at or below
 * the ceiling; the damaged share is bounded in [0, 1].
 */
export function heatDamageShare(input: HeatDamageInput): number {
  assertPercentage(input.moisturePct, 'grain moisture');
  if (!Number.isFinite(input.dryingTempC)) {
    throw new RangeError('drying temperature must be finite');
  }
  if (!Number.isFinite(input.exposureHours) || input.exposureHours < 0) {
    throw new RangeError('exposure hours must be finite and non-negative');
  }
  if (input.dryingTempC <= MAX_DRYING_AIR_TEMP_C || input.exposureHours === 0) {
    return 0;
  }
  const heat = (input.dryingTempC - MAX_DRYING_AIR_TEMP_C) / 40;
  const wetness = Math.max(0, input.moisturePct - 15) / 10 + 0.5;
  return Math.max(0, Math.min(1, heat * wetness * input.exposureHours * 0.05));
}

/**
 * Crop-aware heat-damage realization. Dry-bean lots use the 35 C bean ceiling;
 * every other crop uses the generic 60 C ceiling. Returns 0 at or below the
 * applicable ceiling; the damaged share is bounded in [0, 1].
 */
export function cropHeatDamageShare(
  input: HeatDamageInput,
  cropId?: string,
): number {
  const ceiling =
    cropId === undefined
      ? MAX_DRYING_AIR_TEMP_C
      : maxDryingAirTempCForCrop(cropId);
  assertPercentage(input.moisturePct, 'grain moisture');
  if (!Number.isFinite(input.dryingTempC)) {
    throw new RangeError('drying temperature must be finite');
  }
  if (!Number.isFinite(input.exposureHours) || input.exposureHours < 0) {
    throw new RangeError('exposure hours must be finite and non-negative');
  }
  if (input.dryingTempC <= ceiling || input.exposureHours === 0) {
    return 0;
  }
  const heat = (input.dryingTempC - ceiling) / 40;
  const wetness = Math.max(0, input.moisturePct - 15) / 10 + 0.5;
  return Math.max(0, Math.min(1, heat * wetness * input.exposureHours * 0.05));
}

/** Idempotency stamp written once to a lot that took heat damage. */
export interface DryingHeatDamageStamp {
  readonly tempC: number;
  readonly share: number;
  readonly moisturePct: number;
}

/**
 * Decides whether a batch may apply a heat-damage haircut. Purpose: a no-op
 * re-dry of an already dry lot and a repeated call on a stamped batch must not
 * compound the discount; only a genuinely wetter batch may re-stamp. Owner:
 * drying; Sync: the stamp's `moisturePct` is the pre-dry moisture of that batch.
 */
export function dryingHeatDamageApplies(
  moisturePointsRemoved: number,
  moisturePct: number,
  prior?: DryingHeatDamageStamp,
): boolean {
  if (moisturePointsRemoved <= 0) return false;
  return prior === undefined || moisturePct > prior.moisturePct;
}

/** Structured commercial drying schedule exchanged between drying callers. */
export interface CommercialDryingSchedule {
  readonly baseCentsPerBu: number;
  readonly perPointCentsPerBu: number;
  readonly handlingCentsPerBu: number;
}

/**
 * Commercial elevator drying fee from a published-style schedule: base plus
 * per-point-of-moisture-removed plus handling, all per bushel.
 */
export function commercialDryingFeeCents(
  quantityBu: number,
  moisturePointsRemoved: number,
  schedule: CommercialDryingSchedule,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  if (!Number.isFinite(moisturePointsRemoved) || moisturePointsRemoved < 0) {
    throw new RangeError('moisture points must be finite and non-negative');
  }
  for (const [label, value] of [
    ['base rate', schedule.baseCentsPerBu],
    ['per-point rate', schedule.perPointCentsPerBu],
    ['handling rate', schedule.handlingCentsPerBu],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${label} must be non-negative whole cents`);
    }
  }
  const perBu =
    schedule.baseCentsPerBu +
    schedule.perPointCentsPerBu * moisturePointsRemoved +
    schedule.handlingCentsPerBu;
  return Math.round(quantityBu * perBu);
}

/**
 * Builds the commercial drying schedule from a published fee band or flat fee.
 * Purpose: the catalog band is the only price authority for both the commercial
 * quote and elevator settlement, so neither path can be overridden by a caller.
 * Owner: drying; Sync: a `null` band falls back to the published flat fee.
 */
export function commercialScheduleFromFeeBand(
  centsPerBuPerPoint: number | null | undefined,
  flatCentsPerBu: number = 0,
): CommercialDryingSchedule {
  const base =
    Number.isFinite(flatCentsPerBu) && flatCentsPerBu >= 0
      ? Math.round(flatCentsPerBu)
      : 0;
  const perPoint =
    typeof centsPerBuPerPoint === 'number' &&
    Number.isFinite(centsPerBuPerPoint)
      ? Math.max(0, Math.round(centsPerBuPerPoint))
      : 0;
  return {
    baseCentsPerBu: base,
    perPointCentsPerBu: perPoint,
    handlingCentsPerBu: 0,
  };
}

/** Structured storage valuation input exchanged between drying callers. */
export interface StorageValuationInput {
  readonly quantityBu: number;
  readonly priceCentsPerBu: number;
  readonly moisturePct: number;
  readonly targetMoisturePct: number;
  readonly storageCostCentsPerBu: number;
  readonly damageShare?: number;
}

/**
 * Stored-grain value net of moisture shrink, heat damage, and storage cost.
 * Returns gross, deductions, and net value in cents.
 */
export function storageValueCents(input: StorageValuationInput): {
  readonly grossCents: number;
  readonly shrinkCents: number;
  readonly damageCents: number;
  readonly storageCostCents: number;
  readonly netCents: number;
} {
  if (!Number.isFinite(input.quantityBu) || input.quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  if (
    !Number.isSafeInteger(input.priceCentsPerBu) ||
    input.priceCentsPerBu < 0
  ) {
    throw new RangeError('grain price must be non-negative whole cents');
  }
  assertPercentage(input.moisturePct, 'grain moisture');
  assertPercentage(input.targetMoisturePct, 'target moisture');
  if (
    !Number.isSafeInteger(input.storageCostCentsPerBu) ||
    input.storageCostCentsPerBu < 0
  ) {
    throw new RangeError('storage cost must be non-negative whole cents');
  }
  const damage = input.damageShare ?? 0;
  if (!Number.isFinite(damage) || damage < 0 || damage > 1) {
    throw new RangeError('damage share must be between 0 and 1');
  }
  const gross = Math.round(input.quantityBu * input.priceCentsPerBu);
  const shrunkBu =
    input.moisturePct > input.targetMoisturePct
      ? (input.quantityBu * (100 - input.moisturePct)) /
        (100 - input.targetMoisturePct)
      : input.quantityBu;
  const shrinkCents = Math.round(
    (input.quantityBu - shrunkBu) * input.priceCentsPerBu,
  );
  const damageCents = Math.round(shrunkBu * input.priceCentsPerBu * damage);
  const storageCostCents = Math.round(
    input.quantityBu * input.storageCostCentsPerBu,
  );
  return {
    grossCents: gross,
    shrinkCents,
    damageCents,
    storageCostCents,
    netCents: gross - shrinkCents - damageCents - storageCostCents,
  };
}

export interface AerateGrainInput {
  readonly lotId: string;
  /**
   * Retained for call compatibility only. Aeration air is resolved from the
   * persisted weather seed inside this engine seam; a supplied value is never
   * an authority and is echoed as ignored by the `manage_storage` handler.
   */
  readonly airTemperatureC: number;
  readonly airflowHours: number;
  /**
   * Retained for call compatibility only; the engine rate is authoritative.
   */
  readonly exchangeRatePerHour: number;
  /** Retained for call compatibility only; the engine fan price is authoritative. */
  readonly fanCostCentsPerHour: number;
  readonly relativeHumidityPct?: number;
  /** Retained for call compatibility only; a grain reading is never caller-supplied. */
  readonly grainTemperatureC?: number;
  /**
   * Explicit opt-in to run a fan even when the day's air equilibrium is wetter
   * than the lot. Without it, a rewetting run is refused before any fan spend.
   */
  readonly force?: boolean;
}

/**
 * Serviced-fan gate. A powered, serviceable dryer/aeration asset is the fan;
 * a farm without a persisted dryer keeps the published provisional fan (the
 * same convention `infrastructure-assets#dryerServiceAdjustedBatch` uses for
 * drying), but an out-of-service or worn-out fan can never run aeration.
 */
function aerationFanServiced(state: FarmState): boolean {
  const dryer = state.dryer;
  if (dryer === undefined) return true;
  if (dryer.outOfService === true) return false;
  if (typeof dryer.conditionPct === 'number' && dryer.conditionPct <= 0) {
    return false;
  }
  return (dryer.capacityBuPerHour ?? 0) > 0;
}

/**
 * In-service bushel storage structure gate for an aerated lot.
 * Purpose: aeration is a bin operation; a lot with no bin link (staged in the
 * open) must first be stored, so the gate accepts only the lot's own in-service
 * bushel structure. Owner: drying; Sync: `store_grain` materializes the link.
 */
function aerationStorageServiced(
  state: FarmState,
  lot: InventoryLotState,
): boolean {
  const linked = lot.storageStructureId;
  if (linked === undefined || linked.length === 0) return false;
  const structure = state.structures.find(
    (candidate) => candidate.id === linked,
  );
  return (
    structure !== undefined &&
    structure.capacityUnit === 'bu' &&
    structure.condition > STRUCTURE_FAILED_CONDITION_PCT
  );
}

/**
 * Bushel-crop handling profile gate. Aeration uses bushel dry-matter math, so
 * it only applies to grain/oilseed lots with a published bushel test weight;
 * ornamentals, roots and forages cannot be repriced by this seam.
 */
function aerationBushelProfile(
  lot: InventoryLotState,
): (typeof grainHandlingCatalog.profiles)[number] | undefined {
  const bushelUnit = lot.unit === 'bu' || lot.unit === 'lb';
  if (!bushelUnit) return undefined;
  return grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === grainHandlingCropIdFor(lot.productId) &&
      (candidate.handling_class === 'grain' ||
        candidate.handling_class === 'oilseed') &&
      candidate.test_weight_lb_per_bu !== null &&
      candidate.test_weight_lb_per_bu !== undefined,
  );
}

/** Fan hours already charged to this lot on the given crop day. */
function aerationFanHoursUsed(lot: InventoryLotState, clock: SimClock): number {
  if (
    lot.aerationFanHoursDay !== clock.day ||
    lot.aerationFanHoursYearIndex !== clock.yearIndex ||
    typeof lot.aerationFanHoursOnDay !== 'number' ||
    !Number.isFinite(lot.aerationFanHoursOnDay)
  ) {
    return 0;
  }
  return Math.max(0, lot.aerationFanHoursOnDay);
}

export function aerateGrainLot(
  state: FarmState,
  input: AerateGrainInput,
  clock: SimClock,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: Readonly<Record<string, number | string>>;
    }
  | { readonly ok: false; readonly code: string; readonly reason?: string } {
  const lot = state.inventory.find((candidate) => candidate.id === input.lotId);
  if (lot === undefined || typeof lot.moisturePct !== 'number') {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const ornamental = flowerLotMassPathRefusal(lot, 'aerateGrainLot');
  if (ornamental !== null) {
    return { ok: false, code: ornamental.code };
  }
  if (!Number.isFinite(input.airflowHours) || input.airflowHours <= 0) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  // Grain temperature is a bin sensor reading, never a fan-run input and never
  // a value this seam writes. A corrupt persisted reading is refused rather
  // than allowed to drive a risk/grade decision through `lotBinTemperatureC`.
  if (
    lot.grainTemperatureC !== undefined &&
    (!Number.isFinite(lot.grainTemperatureC) ||
      lot.grainTemperatureC < -40 ||
      lot.grainTemperatureC > 70)
  ) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      reason: 'grain temperature reading is out of range',
    };
  }
  // A serviced fan and an in-service bushel store are preconditions, not caller
  // claims; a non-bushel lot cannot be repriced by bushel dry-matter math.
  if (!aerationFanServiced(state)) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      reason: 'aeration fan is out of service',
    };
  }
  if (!aerationStorageServiced(state, lot)) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      reason: 'no in-service bushel storage structure for the lot',
    };
  }
  if (aerationBushelProfile(lot) === undefined) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      reason: 'lot has no bushel grain/oilseed handling profile',
    };
  }
  // Air is state-derived: resolve the persisted run seed/clock through the one
  // regime-aware resolver. Never invent neutral air when weather is unresolved,
  // and never read a caller air/relative-humidity claim at this boundary.
  const weather = weatherForStateRead({
    // The facade publishes the run seed on `runConfig`; a state built directly
    // from `buildStartingState` still has the published opening seed, so there
    // is always a deterministic weather authority and never a neutral fallback.
    seed: state.runConfig?.weatherSeed ?? 'farmbench',
    climate: state.climate,
    yearIndex: clock.yearIndex,
    day: clock.day,
  });
  if (weather === undefined) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      reason: 'weather could not be resolved for the aeration day',
    };
  }
  const air = storageAirForDay({}, weather, clock.phase);
  if (air.source !== 'weather') {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      reason: 'aeration air could not be resolved from persisted weather',
    };
  }
  const fanHoursUsed = aerationFanHoursUsed(lot, clock);
  const fanHoursRemainingToday = Math.max(
    0,
    AERATION_MAX_FAN_HOURS_PER_DAY - fanHoursUsed,
  );
  if (fanHoursRemainingToday <= 0) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      reason: 'daily fan-hour cap reached for this lot',
    };
  }
  const airflowHours = Math.min(
    AERATION_MAX_AIRFLOW_HOURS_PER_CALL,
    fanHoursRemainingToday,
    input.airflowHours,
  );
  // Exchange rate and fan price are engine-owned properties of the fan/bin; a
  // caller may ask for a shorter window but cannot buy a faster or cheaper run.
  const exchangeRatePerHour = AERATION_EXCHANGE_RATE_PER_HOUR;
  const airTemperatureC = air.airTemperatureC;
  const relativeHumidityPct = air.relativeHumidityPct;
  const equilibriumMoisturePct = aerationEquilibriumMoisturePct(
    airTemperatureC,
    relativeHumidityPct,
  );
  // Aeration moves grain toward the air's equilibrium. When that air is wetter
  // than the lot, running the fan would rewet the grain instead of drying it:
  // the moisture is held and the risk is disclosed rather than applied.
  const rewettingRisk = equilibriumMoisturePct > lot.moisturePct;
  if (rewettingRisk && input.force !== true) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      reason:
        'aeration air is wetter than the lot; wait for drier air or pass force: true',
    };
  }
  const moisturePct = rewettingRisk
    ? lot.moisturePct
    : Math.round(
        aeratedMoisturePct(
          lot.moisturePct,
          equilibriumMoisturePct,
          airflowHours,
          exchangeRatePerHour,
        ) * 10,
      ) / 10;
  const fanCostCents = Math.round(
    airflowHours * AERATION_FAN_COST_CENTS_PER_HOUR,
  );
  if (state.finance.cashCents < fanCostCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Aerate grain lot ${lot.id}`,
    [
      { accountId: 'utilities', direction: 'debit', amountCents: fanCostCents },
      { accountId: 'cash', direction: 'credit', amountCents: fanCostCents },
    ],
    undefined,
    lot.fieldId,
  );
  const aeratedGrade = grainGradeAfterDrying(
    lot.grade,
    moisturePct,
    grainMoistureBandsForCrop(lot.productId).safeMaxPct,
  );
  const quantity =
    moisturePct < lot.moisturePct && lot.moisturePct < 100
      ? Math.round(
          (lot.quantity * (100 - lot.moisturePct)) / (100 - moisturePct),
        )
      : lot.quantity;
  const retentionRatio =
    gradeValueRetention(aeratedGrade) / gradeValueRetention(lot.grade);
  const valueCents = Math.round(
    (lot.valueCents / Math.max(1, lot.quantity)) * quantity * retentionRatio,
  );
  const spoilageAvoidedBu =
    lot.moisturePct > 14 && moisturePct <= 14
      ? wetBinSpoilageBu(
          lot.quantity,
          airflowHours,
          WET_BIN_SPOILAGE_RATE_PER_HOUR,
        )
      : 0;
  return {
    ok: true,
    state: {
      ...state,
      inventory: state.inventory.map((candidate) =>
        candidate.id === lot.id
          ? {
              ...clearWetClockIfDry(candidate, moisturePct),
              quantity,
              valueCents,
              moisturePct,
              grade: aeratedGrade ?? lot.grade ?? null,
              // Aeration air is a separate record: a bin-temperature sensor
              // reading is never overwritten by the day's weather here.
              lastAerationAir: {
                airTemperatureC,
                relativeHumidityPct,
                day: clock.day,
                yearIndex: clock.yearIndex,
                source: 'weather',
              },
              aerationFanHoursOnDay: fanHoursUsed + airflowHours,
              aerationFanHoursDay: clock.day,
              aerationFanHoursYearIndex: clock.yearIndex,
              // The storage-quality record is a second copy of the lot's
              // moisture (forage holding loss reads it). Aeration changes the
              // physical lot, so the copy must move with it or Night keeps
              // pricing the pre-fan moisture.
              ...(candidate.storageQuality === undefined
                ? {}
                : {
                    storageQuality: {
                      ...candidate.storageQuality,
                      moisturePct,
                    },
                  }),
            }
          : candidate,
      ),
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      lotId: lot.id,
      previousMoisturePct: lot.moisturePct,
      moisturePct,
      equilibriumMoisturePct,
      aerationMode: rewettingRisk ? 'held_rewetting_risk' : 'drying',
      relativeHumidityPct,
      airTemperatureC,
      airflowHours,
      exchangeRatePerHour,
      fanCostCents,
      quantity,
      valueCents,
      spoilageAvoidedBu,
      airSource: 'weather',
      fanHoursUsedToday: fanHoursUsed + airflowHours,
      fanHoursRemainingToday: Math.max(
        0,
        AERATION_MAX_FAN_HOURS_PER_DAY - fanHoursUsed - airflowHours,
      ),
      grainTemperatureSource:
        lot.grainTemperatureC === undefined ? 'unmeasured' : 'lot_reading',
    },
  };
}
