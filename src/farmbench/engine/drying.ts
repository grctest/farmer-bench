/** Models grain drying, moisture changes, and condition-based wet holding limits. */
import type { InventoryLotState } from './state/types.ts';
export interface DryerState {
  readonly capacityBuPerHour: number;
  readonly fuelLitresPerBu: number;
}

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

const PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500;
const PROVISIONAL_FUEL_GALLONS_PER_BU_PER_POINT = 0.02;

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

/** Returns the maximum moisture level that can be stored safely. */
export function safeStorageMoisture(
  moisturePct: number,
  maxMoisturePct: number,
): boolean {
  assertPercentage(moisturePct, 'moisture');
  assertPercentage(maxMoisturePct, 'maximum moisture');
  return moisturePct <= maxMoisturePct;
}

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
    ? quantityBu *
      moisturePointsRemoved *
      PROVISIONAL_FUEL_GALLONS_PER_BU_PER_POINT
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

/** Estimates grain lost to spoilage while held in a wet bin. */
export function wetBinSpoilageBu(
  quantityBu: number,
  hours: number,
  spoilageRatePerHour: number,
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
  const spoiled = Math.round(
    quantityBu * (1 - (1 - spoilageRatePerHour) ** hours),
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
  const lost = Math.round(quantityBu * (1 - (1 - lossRatePerDay) ** days));
  if (!Number.isSafeInteger(lost)) {
    throw new RangeError('exposure loss exceeds the safe integer range');
  }
  return Math.max(0, lost);
}

export const openAirSpoilageBu = openAirExposureLossBu;
export const openAirLossBu = openAirExposureLossBu;
export const storageDecayBu = openAirExposureLossBu;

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
  const updatedLot: InventoryLotState = {
    ...lot,
    quantity: estimate.outputQuantityBu,
    moisturePct: estimate.targetMoisturePct,
    valueCents: Math.round(pricePerBu * estimate.outputQuantityBu),
  };
  return {
    lot: updatedLot,
    estimate,
    costCents: estimate.dryingCostCents,
  };
}

export const dryGrainBatch = dryGrainLot;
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

/** Estimates fuel use for a grain drying batch. */
export function dryerBatchFuelGallons(
  quantityBu: number,
  moisturePointsRemoved: number,
  gallonsPerBuPerPoint: number,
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
  const gallons = quantityBu * moisturePointsRemoved * gallonsPerBuPerPoint;
  if (!Number.isFinite(gallons)) {
    throw new RangeError('dryer fuel estimate exceeds finite range');
  }
  return gallons;
}

export const batchDryingHours = dryerBatchHours;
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
