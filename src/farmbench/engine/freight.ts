// @lat: [[marketing-channels#Marketing channels#Elevator and freight]]
/**
 * Truck payload and freight pricing shared by the elevator, haul and manure
 * logistics paths. Lives below them so a logistics module never has to import
 * the elevator module (which imports selling paths) just to read a payload.
 */

/** Published truck + trailer payload in short tons. */
export const TRUCK_PAYLOAD_SHORT_TONS = 25;
/** Pounds in one short ton (published). */
export const POUNDS_PER_SHORT_TON = 2_000;
/** Truck payload in pounds at the published short-ton limit. */
export const TRUCK_PAYLOAD_LB = TRUCK_PAYLOAD_SHORT_TONS * POUNDS_PER_SHORT_TON;
/** Corn test weight; soybean loads use 60 lb/bu in the same published rule. */
export const DEFAULT_BUSHEL_WEIGHT_LB = 56;
/** Provisional freight rate per truck per kilometre. */
export const PROVISIONAL_FREIGHT_CENTS_PER_KM = 185;

function assertNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}

/** Bushel payload of one truck at the published short-ton limit. */
export function truckCapacityBu(
  bushelWeightLb: number = DEFAULT_BUSHEL_WEIGHT_LB,
): number {
  if (!Number.isFinite(bushelWeightLb) || bushelWeightLb <= 0) {
    throw new RangeError('bushel weight must be finite and positive');
  }
  return Math.round(TRUCK_PAYLOAD_LB / bushelWeightLb);
}

/** Number of truckloads needed for a grain quantity. */
export function truckLoadsForBushels(
  bushels: number,
  bushelWeightLb: number = DEFAULT_BUSHEL_WEIGHT_LB,
): number {
  assertNonNegative(bushels, 'haul bushels');
  const capacity = truckCapacityBu(bushelWeightLb);
  if (bushels === 0) return 0;
  return Math.ceil(bushels / capacity);
}

/** Freight bill for a haul after truck-capacity and distance effects. */
export function freightCostCents(
  distanceKm: number,
  loads: number,
  centsPerKm: number = PROVISIONAL_FREIGHT_CENTS_PER_KM,
): number {
  assertNonNegative(distanceKm, 'haul distance');
  assertNonNegative(loads, 'truck loads');
  assertNonNegative(centsPerKm, 'freight rate');
  const cost = Math.round(distanceKm * loads * centsPerKm);
  if (!Number.isSafeInteger(cost)) {
    throw new RangeError('freight cost exceeds safe cents');
  }
  return cost;
}
