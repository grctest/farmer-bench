/** Models grain drying, moisture changes, and condition-based wet holding limits. */
import type { SimClock } from './clock.ts';
import { grainGradeAfterDrying } from './crop-quality.ts';
import { gradeDiscountTableCents } from './elevator.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState, InventoryLotState } from './state/types.ts';
import {
  BIN_PREP_MULTIPLIER_BAITED,
  BIN_PREP_MULTIPLIER_PREPPED,
  BIN_PREP_MULTIPLIER_UNPREPPED,
  binMixingSpoilageLoss,
  binMixingSpoilageShare,
  binSpoilageLossBu,
  binSpoilageLossByUnit,
  grainQualityDecayBu,
  isRootWeightUnit,
  storageDecayBu as logisticsStorageDecayBu,
  siloHeatingRisk,
} from './storage-logistics.ts';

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

/** Provisional single-shift dryer throughput used when no dryer state is supplied. */
export const PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500;
/**
 * Single calibrated dryer fuel rate in gallons per bushel per moisture point.
 * Every metered drying path reads this accessor; callers with a measured rate
 * pass their own value to the shared batch-fuel formula.
 */
export const DRYER_FUEL_GALLONS_PER_BU_PER_POINT = 0.02;

/** Calculates the cost of drying grain from its current moisture level. */
export function dryingCostCents(
  wetBushels: number,
  rateCentsPerBu: number,
): number {
  if (!Number.isFinite(wetBushels) || wetBushels < 0) {
    throw new RangeError('wet bushels must be finite and non-negative');
  }
  assertDryingRate(rateCentsPerBu);
  const cost = Math.round(wetBushels * rateCentsPerBu);
  if (!Number.isSafeInteger(cost)) {
    throw new RangeError('drying cost exceeds safe cents');
  }
  return cost;
}

// @lat: [[crop-operations#Crop operations#Hauling and storage]]
/** Returns the maximum moisture level that can be stored safely. */
export function safeStorageMoisture(
  moisturePct: number,
  maxMoisturePct: number,
): boolean {
  assertPercentage(moisturePct, 'moisture');
  assertPercentage(maxMoisturePct, 'maximum moisture');
  return moisturePct <= maxMoisturePct;
}

// @lat: [[marketing-channels#Marketing channels#Elevator and freight]]
/** Estimates dry-matter-preserving shrink and cost for drying a grain lot. */
export function estimateDrying(
  quantityBu: number,
  moisturePct: number,
  targetMoisturePct: number,
  rateCentsPerBu: number,
): DryingEstimate {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  assertPercentage(moisturePct, 'initial moisture');
  assertPercentage(targetMoisturePct, 'target moisture');
  assertDryingRate(rateCentsPerBu);

  const needsDrying = moisturePct > targetMoisturePct;
  const moisturePointsRemoved = needsDrying
    ? moisturePct - targetMoisturePct
    : 0;
  const outputQuantityBu = needsDrying
    ? (quantityBu * (100 - moisturePct)) / (100 - targetMoisturePct)
    : quantityBu;
  const dryingHours = needsDrying
    ? quantityBu / PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR
    : 0;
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
      ? dryingCostCents(quantityBu, rateCentsPerBu)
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

/** Provisional hourly wet-bin spoilage rate used when a lot is aerated out of the wet window. */
export const WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001;

/** Inputs to the one-lot night-shrink loss shared with the market Night pass. */
export interface GrainNightShrinkInput {
  readonly lot: InventoryLotState;
  readonly prepMultiplier: number;
  readonly moistureSpreadPct: number;
  readonly stagedOutdoor: boolean;
}

/**
 * One lot's Night shrink: open-air staging, wet holding, neglected bin, or a
 * prepped bin, with the bin-mixing share added for co-located moisture spread.
 * Root weight units go through the unit-aware bin helper instead of being
 * skipped. The market Night pass calls this so there is one shrink formula.
 */
export function grainNightShrinkLoss(input: GrainNightShrinkInput): {
  readonly loss: number;
  readonly mixingShare: number;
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
  if (input.stagedOutdoor) {
    return {
      loss: openAirExposureLossBu(
        input.lot.quantity,
        1,
        0.001,
        input.prepMultiplier,
      ),
      mixingShare,
    };
  }
  if (input.lot.wetHoldingLimitHours !== undefined) {
    return {
      loss:
        wetBinSpoilageBu(
          input.lot.quantity,
          1,
          WET_BIN_SPOILAGE_RATE_PER_HOUR,
          input.prepMultiplier,
        ) + mixingLoss,
      mixingShare,
    };
  }
  if (input.prepMultiplier >= BIN_PREP_MULTIPLIER_UNPREPPED) {
    return {
      loss:
        grainQualityDecayBu(
          input.lot.quantity,
          1,
          0.001,
          input.prepMultiplier,
        ) + mixingLoss,
      mixingShare,
    };
  }
  return {
    loss: binSpoilageLossBu(
      input.lot.quantity,
      1,
      0.001,
      input.prepMultiplier,
      mixingShare,
    ),
    mixingShare,
  };
}

/** Share of reference price retained at a grade, used to reprice aerated lots. */
function gradeValueRetention(grade: string | null | undefined): number {
  const discount =
    typeof grade === 'string'
      ? gradeDiscountTableCents(grade)
      : gradeDiscountTableCents('');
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
): {
  readonly lot: InventoryLotState;
  readonly estimate: DryingEstimate;
  readonly costCents: number;
} {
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
  );
  const pricePerBu = lot.quantity > 0 ? lot.valueCents / lot.quantity : 0;
  const quantityBu = Math.round(estimate.outputQuantityBu);
  const priorPaid = (lot as { dryingFeePaidCents?: unknown })
    .dryingFeePaidCents;
  const dryingFeePaidCents =
    (typeof priorPaid === 'number' && Number.isFinite(priorPaid)
      ? priorPaid
      : 0) + estimate.dryingCostCents;
  const updatedLot: InventoryLotState & { dryingFeePaidCents?: number } = {
    ...lot,
    quantity: quantityBu,
    moisturePct: estimate.targetMoisturePct,
    valueCents: Math.round(pricePerBu * quantityBu),
    grade: grainGradeAfterDrying(lot.grade, estimate.targetMoisturePct),
    ...(dryingFeePaidCents > 0 ? { dryingFeePaidCents } : {}),
  };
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

/** Returns the single calibrated dryer fuel rate for unmetered batches. */
export function dryerFuelGallonsPerBuPerPoint(): number {
  return DRYER_FUEL_GALLONS_PER_BU_PER_POINT;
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
}

/** Plans a batch against dryer throughput and available operating hours. */
export function planDryerBatch(
  quantityBu: number,
  moisturePct: number,
  targetMoisturePct: number,
  dryer: DryerState,
  availableHours: number,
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
  const acceptedBu = Math.min(
    quantityBu,
    dryer.capacityBuPerHour * availableHours,
  );
  const pointsRemoved = Math.max(0, moisturePct - targetMoisturePct);
  return {
    requestedBu: quantityBu,
    acceptedBu,
    overflowBu: quantityBu - acceptedBu,
    dryingHours: acceptedBu / dryer.capacityBuPerHour,
    fuelLitres: dryerBatchFuelAmount(
      acceptedBu,
      pointsRemoved,
      dryer.fuelLitresPerBu,
    ),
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

/** Returns a bounded 0-100 mold/mycotoxin risk index for warm wet storage. */
export function mycotoxinRiskIndex(
  moisturePct: number,
  grainTemperatureC: number,
  storageHours: number,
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
  const wetness = Math.max(0, moisturePct - 14);
  const warmth = Math.max(0, grainTemperatureC - 10);
  const index = wetness * warmth * storageHours * MYCOTOXIN_RISK_COEFFICIENT;
  return Math.min(100, Math.max(0, index));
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

/** Publishable pre-sale risk and storage status for one stored lot. */
export interface GrainStorageRiskReadout {
  readonly lotId: string;
  readonly moisturePct: number | null;
  readonly wetHoldingHours: number;
  readonly wetHoldingLimitHours: number | null;
  readonly mycotoxinRiskIndex: number;
  readonly siloHeatingRisk: boolean;
  readonly nextDaySpoilagePct: number;
  readonly sampleGradeSuspected: boolean;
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
 */
export function grainStorageRiskReadout(
  lot: Pick<
    InventoryLotState,
    | 'id'
    | 'quantity'
    | 'moisturePct'
    | 'wetHoldingHours'
    | 'wetHoldingLimitHours'
  >,
  grainTemperatureC: number = 25,
): GrainStorageRiskReadout {
  const moisturePct =
    typeof lot.moisturePct === 'number' &&
    Number.isFinite(lot.moisturePct) &&
    lot.moisturePct >= 0 &&
    lot.moisturePct <= 100
      ? lot.moisturePct
      : null;
  const hours = lot.wetHoldingHours ?? 0;
  const limit = lot.wetHoldingLimitHours ?? null;
  const riskIndex =
    moisturePct === null
      ? 0
      : mycotoxinRiskIndex(moisturePct, grainTemperatureC, hours);
  const heating =
    moisturePct !== null &&
    siloHeatingRisk(moisturePct, grainTemperatureC, hours);
  const nextDayLoss =
    moisturePct === null
      ? 0
      : wetBinSpoilageBu(lot.quantity, 24, WET_BIN_SPOILAGE_RATE_PER_HOUR);
  const nextDaySpoilagePct =
    lot.quantity > 0 ? Math.round((nextDayLoss / lot.quantity) * 1000) / 10 : 0;
  const status =
    moisturePct === null
      ? 'unknown'
      : heating
        ? 'heating'
        : limit !== null && hours >= limit
          ? 'wet_limit_exceeded'
          : limit !== null || moisturePct > 15
            ? 'wet_holding'
            : 'dry_safe';
  return {
    lotId: lot.id,
    moisturePct,
    wetHoldingHours: hours,
    wetHoldingLimitHours: limit,
    mycotoxinRiskIndex: riskIndex,
    siloHeatingRisk: heating,
    nextDaySpoilagePct,
    sampleGradeSuspected: riskIndex >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
    status,
  };
}

/** Pre-sale risk/status for every inventory lot, keyed by lot id order. */
export function preSaleStorageRiskView(
  inventory: readonly InventoryLotState[],
  grainTemperatureC: number = 25,
): readonly GrainStorageRiskReadout[] {
  return inventory.map((lot) =>
    grainStorageRiskReadout(lot, grainTemperatureC),
  );
}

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
 * Heat-damage realization: high dryer temperatures on wet grain produce
 * stress cracks and quality discounts. Returns the damaged share in [0, 1].
 */
export function heatDamageShare(input: HeatDamageInput): number {
  assertPercentage(input.moisturePct, 'grain moisture');
  if (!Number.isFinite(input.dryingTempC)) {
    throw new RangeError('drying temperature must be finite');
  }
  if (!Number.isFinite(input.exposureHours) || input.exposureHours < 0) {
    throw new RangeError('exposure hours must be finite and non-negative');
  }
  if (input.dryingTempC <= 60 || input.exposureHours === 0) return 0;
  const heat = (input.dryingTempC - 60) / 40;
  const wetness = Math.max(0, input.moisturePct - 15) / 10 + 0.5;
  return Math.max(0, Math.min(1, heat * wetness * input.exposureHours * 0.05));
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
  readonly airTemperatureC: number;
  readonly airflowHours: number;
  readonly exchangeRatePerHour: number;
  readonly fanCostCentsPerHour: number;
  readonly relativeHumidityPct?: number;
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
  | { readonly ok: false; readonly code: string } {
  const lot = state.inventory.find((candidate) => candidate.id === input.lotId);
  if (lot === undefined || typeof lot.moisturePct !== 'number') {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  if (
    !Number.isFinite(input.airTemperatureC) ||
    input.airTemperatureC < -40 ||
    input.airTemperatureC > 60 ||
    !Number.isFinite(input.airflowHours) ||
    input.airflowHours <= 0 ||
    !Number.isFinite(input.exchangeRatePerHour) ||
    input.exchangeRatePerHour < 0 ||
    input.exchangeRatePerHour > 1 ||
    (input.relativeHumidityPct !== undefined &&
      (!Number.isFinite(input.relativeHumidityPct) ||
        input.relativeHumidityPct < 0 ||
        input.relativeHumidityPct > 100))
  ) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const airflowHours = Math.min(
    AERATION_MAX_AIRFLOW_HOURS_PER_CALL,
    input.airflowHours,
  );
  const relativeHumidityPct = input.relativeHumidityPct ?? 50;
  const equilibriumMoisturePct = aerationEquilibriumMoisturePct(
    input.airTemperatureC,
    relativeHumidityPct,
  );
  const moisturePct =
    Math.round(
      aeratedMoisturePct(
        lot.moisturePct,
        equilibriumMoisturePct,
        airflowHours,
        input.exchangeRatePerHour,
      ) * 10,
    ) / 10;
  const fanCostCents = Math.round(airflowHours * input.fanCostCentsPerHour);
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
  );
  const aeratedGrade = grainGradeAfterDrying(lot.grade, moisturePct);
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
              ...candidate,
              quantity,
              valueCents,
              moisturePct,
              grade: aeratedGrade ?? lot.grade ?? null,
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
      relativeHumidityPct,
      airTemperatureC: input.airTemperatureC,
      airflowHours,
      fanCostCents,
      quantity,
      valueCents,
      spoilageAvoidedBu,
    },
  };
}
