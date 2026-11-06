import type { InventoryLotState } from './state/types.ts';

export function truckLoads(quantity: number, truckCapacity: number): number {
  if (truckCapacity <= 0)
    throw new RangeError('truck capacity must be positive');
  return Math.ceil(quantity / truckCapacity);
}

export function elevatorQueueWaitMinutes(
  queueDepth: number,
  throughputBuPerHour: number,
): number {
  if (throughputBuPerHour <= 0) return 0;
  return Math.round((queueDepth / throughputBuPerHour) * 60);
}

export function storageCapacityAvailable(
  used: number,
  capacity: number,
): number {
  return Math.max(0, capacity - used);
}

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
