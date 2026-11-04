export interface DryerState {
  readonly capacityBuPerHour: number;
  readonly fuelLitresPerBu: number;
}

export function dryingCostCents(
  wetBushels: number,
  rateCentsPerBu: number,
): number {
  return Math.max(0, Math.round(wetBushels * rateCentsPerBu));
}

export function safeStorageMoisture(
  moisturePct: number,
  maxMoisturePct: number,
): boolean {
  return moisturePct <= maxMoisturePct;
}

export function wetBinSpoilageBu(
  quantityBu: number,
  hours: number,
  spoilageRatePerHour: number,
): number {
  return Math.max(
    0,
    Math.round(quantityBu * (1 - (1 - spoilageRatePerHour) ** hours)),
  );
}
