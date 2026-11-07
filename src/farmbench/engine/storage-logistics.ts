/** Manages inventory movement, storage capacity, and grain logistics across the farm. */
import type { InventoryLotState } from './state/types.ts';

/** Calculates the number of truckloads needed for the supplied quantity. */
export function truckLoads(quantity: number, truckCapacity: number): number {
  if (truckCapacity <= 0)
    throw new RangeError('truck capacity must be positive');
  return Math.ceil(quantity / truckCapacity);
}

/** Estimates waiting time from the elevator queue and service rate. */
export function elevatorQueueWaitMinutes(
  queueDepth: number,
  throughputBuPerHour: number,
): number {
  if (throughputBuPerHour <= 0) return 0;
  return Math.round((queueDepth / throughputBuPerHour) * 60);
}

/** Returns the unused capacity available in the selected structure. */
export function storageCapacityAvailable(
  used: number,
  capacity: number,
): number {
  return Math.max(0, capacity - used);
}

/** Totals the quantity currently held in one storage structure. */
export function storedQuantityInStructure(
  inventory: readonly InventoryLotState[],
  structureId: string,
): number {
  return inventory.reduce(
    (total, lot) =>
      lot.storageStructureId === structureId ? total + lot.quantity : total,
    0,
  );
}

/** Totals stored quantities grouped by measurement unit. */
export function storedQuantityByUnit(
  inventory: readonly InventoryLotState[],
  unit: string,
): number {
  return inventory.reduce(
    (total, lot) =>
      lot.storageStructureId !== undefined && lot.unit === unit
        ? total + lot.quantity
        : total,
    0,
  );
}

/** Advances wet-grain holding time and applies any resulting spoilage. */
export function advanceWetHoldingClocks(
  inventory: readonly InventoryLotState[],
  elapsedHours: number,
): {
  readonly inventory: readonly InventoryLotState[];
  readonly limitsReached: readonly {
    readonly lotId: string;
    readonly limitHours: number;
  }[];
} {
  if (!Number.isFinite(elapsedHours) || elapsedHours < 0) {
    throw new RangeError(
      'storage elapsed hours must be finite and non-negative',
    );
  }

  const limitsReached: { lotId: string; limitHours: number }[] = [];
  let changed = false;
  const nextInventory = inventory.map((lot) => {
    if (
      lot.quantity <= 0 ||
      lot.wetHoldingHours === undefined ||
      lot.wetHoldingLimitHours === undefined
    ) {
      return lot;
    }

    const wetHoldingHours = lot.wetHoldingHours + elapsedHours;
    if (!Number.isFinite(wetHoldingHours)) {
      throw new RangeError(
        `wet holding time exceeds finite range for ${lot.id}`,
      );
    }
    if (
      lot.wetHoldingHours < lot.wetHoldingLimitHours &&
      wetHoldingHours >= lot.wetHoldingLimitHours
    ) {
      limitsReached.push({
        lotId: lot.id,
        limitHours: lot.wetHoldingLimitHours,
      });
    }
    changed = true;
    return { ...lot, wetHoldingHours };
  });

  return {
    inventory: changed ? nextInventory : inventory,
    limitsReached,
  };
}

/** Returns the number of truckloads needed to haul a quantity. */
export function haulLoads(quantity: number, truckCapacity: number): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('haul quantity must be finite and non-negative');
  }
  if (!Number.isFinite(truckCapacity) || truckCapacity <= 0) {
    throw new RangeError('truck capacity must be finite and positive');
  }
  return Math.ceil(quantity / truckCapacity);
}

/** Transfers a grain lot to another structure when capacity allows. */
export function transferGrainLot(
  inventory: readonly InventoryLotState[],
  lotId: string,
  toStructureId: string,
  capacity: number,
): readonly InventoryLotState[] {
  const lot = inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    throw new RangeError(`inventory lot does not exist: ${lotId}`);
  }
  if (lot.storageStructureId === toStructureId) {
    return inventory;
  }
  const occupied = inventory.reduce(
    (total, candidate) =>
      candidate.storageStructureId === toStructureId && candidate.id !== lotId
        ? total + candidate.quantity
        : total,
    0,
  );
  if (occupied + lot.quantity > capacity) {
    throw new RangeError('destination structure lacks capacity');
  }
  return inventory.map((candidate) =>
    candidate.id === lotId
      ? { ...candidate, storageStructureId: toStructureId }
      : candidate,
  );
}

/** Returns the quantity that exceeds the selected storage capacity. */
export function storageOverflowBu(quantity: number, capacity: number): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('storage quantity must be finite and non-negative');
  }
  if (!Number.isFinite(capacity) || capacity < 0) {
    throw new RangeError('storage capacity must be finite and non-negative');
  }
  return Math.max(0, quantity - capacity);
}

/** Estimates grain lost to calibrated storage decay over time. */
export function grainQualityDecayBu(
  quantity: number,
  days: number,
  ratePerDay: number,
): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  if (!Number.isFinite(days) || days < 0) {
    throw new RangeError('storage days must be finite and non-negative');
  }
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0 || ratePerDay > 1) {
    throw new RangeError('storage decay rate must be between 0 and 1');
  }
  const decayed = Math.round(quantity * (1 - (1 - ratePerDay) ** days));
  if (!Number.isSafeInteger(decayed)) {
    throw new RangeError('storage decay exceeds the safe integer range');
  }
  return Math.max(0, decayed);
}

/** Reports whether warm, moist grain is at risk of silo heating. */
export function siloHeatingRisk(
  moisturePct: number,
  temperatureC: number,
  hours: number,
): boolean {
  if (!Number.isFinite(moisturePct) || moisturePct < 0 || moisturePct > 100) {
    throw new RangeError('moisture must be between 0 and 100');
  }
  if (!Number.isFinite(temperatureC)) {
    throw new RangeError('temperature must be finite');
  }
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('holding hours must be finite and non-negative');
  }
  return moisturePct > 20 && temperatureC > 20 && hours > 24;
}

/** Estimates grain lost to silo heating over the supplied holding period. */
export function siloHeatingLossBu(
  quantity: number,
  days: number,
  ratePerDay: number,
): number {
  return grainQualityDecayBu(quantity, days, ratePerDay);
}

export const storageDecayBu = grainQualityDecayBu;
export const storageOverflowQuantityBu = storageOverflowBu;

export const grainHaulLoads = haulLoads;
export const moveGrainLot = transferGrainLot;
