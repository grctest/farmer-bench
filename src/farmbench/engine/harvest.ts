/** Resolves crop harvest quantity, quality, nutrient settlement, and field outcomes. */
import type { DailyQualityRecord } from './phenology.ts';

export interface HarvestLotInput {
  readonly id: string;
  readonly cropId: string;
  readonly harvestedQuantity: number;
  readonly unit: string;
  readonly moisturePct?: number | null;
  readonly testWeight?: number | null;
  readonly grade?: string | null;
  readonly valueCentsPerUnit: number;
  readonly harvestReport?: CropHarvestReport;
}

export interface CropHarvestReport {
  readonly yieldPotentialPerAcre: number;
  readonly biologicalYieldPerAcre: number;
  readonly harvestedYieldPerAcre: number;
  readonly cumulativeDailyQuality: number;
  readonly qualityHistory: readonly DailyQualityRecord[];
}

export interface InventoryLot {
  readonly id: string;
  readonly productId: string;
  readonly quantity: number;
  readonly unit: string;
  readonly moisturePct: number | null;
  readonly testWeight: number | null;
  readonly grade: string | null;
  readonly valueCents: number;
  readonly harvestReport?: CropHarvestReport;
}

/** Estimates moisture after air-drying for a given number of days. */
export function drydownMoisture(
  initialMoisturePct: number,
  days: number,
  ratePctPerDay: number = 0.5,
): number {
  assertPercentage(initialMoisturePct, 'initial moisture');
  if (!Number.isFinite(days) || days < 0) {
    throw new RangeError('drydown days must be finite and non-negative');
  }
  if (!Number.isFinite(ratePctPerDay) || ratePctPerDay < 0) {
    throw new RangeError('drydown rate must be finite and non-negative');
  }
  const moisture = initialMoisturePct - days * ratePctPerDay;
  if (!Number.isFinite(moisture)) {
    throw new RangeError('drydown result must be finite');
  }
  const floor = Math.min(8, initialMoisturePct);
  return Math.max(
    floor,
    Math.min(initialMoisturePct, Math.round(moisture * 10) / 10),
  );
}

/** Assigns a grade based on moisture and test weight. */
export function harvestGrade(
  moisturePct: number,
  testWeightLbPerBu: number,
  maxMoisturePct: number = 15.5,
  minTestWeight: number = 54,
): string {
  assertPercentage(moisturePct, 'harvest moisture');
  assertPercentage(maxMoisturePct, 'maximum moisture');
  if (!Number.isFinite(testWeightLbPerBu) || testWeightLbPerBu < 0) {
    throw new RangeError('test weight must be finite and non-negative');
  }
  if (!Number.isFinite(minTestWeight) || minTestWeight < 0) {
    throw new RangeError('minimum test weight must be finite and non-negative');
  }
  if (moisturePct > maxMoisturePct) return 'high moisture';
  if (testWeightLbPerBu < minTestWeight) return 'light test weight';
  if (testWeightLbPerBu >= 58) return 'US No. 1';
  return 'US No. 2';
}

/** Applies a moisture discount to a price per unit. */
export function moistureDiscountCents(
  priceCentsPerUnit: number,
  moisturePct: number,
  standardMoisturePct: number = 15.5,
  discountPerPct: number = 0.02,
): number {
  if (!Number.isSafeInteger(priceCentsPerUnit) || priceCentsPerUnit < 0) {
    throw new RangeError('unit price must be non-negative whole cents');
  }
  assertPercentage(moisturePct, 'harvest moisture');
  assertPercentage(standardMoisturePct, 'standard moisture');
  if (
    !Number.isFinite(discountPerPct) ||
    discountPerPct < 0 ||
    discountPerPct > 1
  ) {
    throw new RangeError('moisture discount rate must be between 0 and 1');
  }
  if (moisturePct <= standardMoisturePct) return 0;
  const excess = moisturePct - standardMoisturePct;
  const discount = Math.round(priceCentsPerUnit * excess * discountPerPct);
  if (!Number.isSafeInteger(discount)) {
    throw new RangeError('moisture discount exceeds safe cents');
  }
  return discount;
}

/** Rejects percentage values outside the supported range. */
function assertPercentage(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError(`${label} must be between 0 and 100`);
  }
}

/** Converts a harvested yield into a canonical inventory lot. */
export function harvestToInventory(input: HarvestLotInput): InventoryLot {
  if (
    input.id.trim().length === 0 ||
    input.cropId.trim().length === 0 ||
    input.unit.trim().length === 0 ||
    !Number.isFinite(input.harvestedQuantity) ||
    input.harvestedQuantity < 0 ||
    !Number.isSafeInteger(input.valueCentsPerUnit) ||
    input.valueCentsPerUnit < 0
  ) {
    throw new RangeError('harvest lot ID, quantity, or value is invalid');
  }
  const quantity = Math.round(input.harvestedQuantity);
  if (!Number.isSafeInteger(quantity)) {
    throw new RangeError('harvested quantity exceeds the safe integer range');
  }
  const moisturePct = input.moisturePct ?? null;
  if (moisturePct !== null) {
    assertPercentage(moisturePct, 'harvest moisture');
  }
  const testWeight = input.testWeight ?? null;
  if (testWeight !== null && (!Number.isFinite(testWeight) || testWeight < 0)) {
    throw new RangeError('harvest test weight must be finite and non-negative');
  }
  const grade = input.grade ?? null;
  if (grade !== null && grade.trim().length === 0) {
    throw new RangeError('harvest grade must not be empty');
  }
  const valueCents = Math.round(quantity * input.valueCentsPerUnit);
  if (!Number.isSafeInteger(valueCents)) {
    throw new RangeError('harvest lot value exceeds safe cents');
  }
  return {
    id: input.id,
    productId: input.cropId,
    quantity,
    unit: input.unit,
    moisturePct,
    testWeight,
    grade,
    valueCents,
    ...(input.harvestReport === undefined
      ? {}
      : { harvestReport: input.harvestReport }),
  };
}
