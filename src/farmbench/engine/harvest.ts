export interface HarvestLotInput {
  readonly cropId: string;
  readonly harvestedQuantity: number;
  readonly unit: string;
  readonly moisturePct: number;
  readonly testWeight: number;
  readonly grade: string;
  readonly valueCentsPerUnit: number;
}

export interface InventoryLot {
  readonly id: string;
  readonly productId: string;
  readonly quantity: number;
  readonly unit: string;
  readonly moisturePct: number;
  readonly testWeight: number;
  readonly grade: string;
  readonly valueCents: number;
}

let lotCounter = 0;

/** Converts a harvested yield into a canonical inventory lot. */
export function harvestToInventory(input: HarvestLotInput): InventoryLot {
  lotCounter += 1;
  const quantity = Math.round(input.harvestedQuantity);
  return {
    id: `L-${String(lotCounter).padStart(3, '0')}`,
    productId: input.cropId,
    quantity,
    unit: input.unit,
    moisturePct: input.moisturePct,
    testWeight: input.testWeight,
    grade: input.grade,
    valueCents: Math.round(quantity * input.valueCentsPerUnit),
  };
}
