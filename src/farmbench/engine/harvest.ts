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

/** Converts a harvested yield into a canonical inventory lot. */
export function harvestToInventory(input: HarvestLotInput): InventoryLot {
  if (
    input.id.length === 0 ||
    !Number.isFinite(input.harvestedQuantity) ||
    input.harvestedQuantity < 0 ||
    !Number.isFinite(input.valueCentsPerUnit) ||
    input.valueCentsPerUnit < 0
  ) {
    throw new RangeError('harvest lot ID, quantity, or value is invalid');
  }
  const quantity = Math.round(input.harvestedQuantity);
  return {
    id: input.id,
    productId: input.cropId,
    quantity,
    unit: input.unit,
    moisturePct: input.moisturePct ?? null,
    testWeight: input.testWeight ?? null,
    grade: input.grade ?? null,
    valueCents: Math.round(quantity * input.valueCentsPerUnit),
    ...(input.harvestReport === undefined
      ? {}
      : { harvestReport: input.harvestReport }),
  };
}
