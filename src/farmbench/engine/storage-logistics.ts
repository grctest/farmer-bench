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
