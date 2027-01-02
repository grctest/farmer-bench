/** Shared machinery lease-expiry seam: one path removes the asset and its schedule. */
import type { SimClock } from './clock.ts';
import { dayOrdinal } from './machinery.ts';
import type { FarmState } from './state/types.ts';

/** Result of returning every leased machine whose term has elapsed. */
export interface ExpiredLeaseReturn {
  readonly state: FarmState;
  readonly expiredMachineIds: readonly string[];
}

/**
 * Removes every leased machine whose stored expiry has elapsed and drops the
 * orphaned monthly `lease_payment` rows that still name it. Both the machinery
 * Night system and the finance Night obligations call this one helper, so a
 * returned machine can never leave a payment schedule behind.
 */
export function returnExpiredLeasedMachines(
  state: FarmState,
  clock: SimClock,
): ExpiredLeaseReturn {
  const today = dayOrdinal(clock.yearIndex, clock.day);
  const expired = state.machinery.machines.filter((machine) => {
    if (machine.leased !== true) return false;
    if (
      machine.leaseExpiryYearIndex === undefined ||
      machine.leaseExpiryDay === undefined
    ) {
      return false;
    }
    return (
      dayOrdinal(machine.leaseExpiryYearIndex, machine.leaseExpiryDay) <= today
    );
  });
  if (expired.length === 0) return { state, expiredMachineIds: [] };
  const removed = new Set(expired.map((machine) => machine.machineId));
  return {
    state: {
      ...state,
      machinery: {
        machines: state.machinery.machines.filter(
          (machine) => !removed.has(machine.machineId),
        ),
      },
      // A returned tank or parlor must not leave a dangling herd binding:
      // the herd would sit at COOLER_UNAVAILABLE forever with no way back.
      livestock: state.livestock.map((herd) => {
        const clearTank =
          herd.tankMachineId !== undefined && removed.has(herd.tankMachineId);
        const clearParlor =
          herd.milkingParlorMachineId !== undefined &&
          removed.has(herd.milkingParlorMachineId);
        if (!clearTank && !clearParlor) return herd;
        const {
          tankMachineId: _tank,
          milkingParlorMachineId: _parlor,
          ...rest
        } = herd;
        return {
          ...rest,
          ...(clearTank ? {} : { tankMachineId: herd.tankMachineId }),
          ...(clearParlor
            ? {}
            : { milkingParlorMachineId: herd.milkingParlorMachineId }),
        };
      }),
      scheduled: state.scheduled.filter(
        (item) =>
          !(
            item.kind === 'lease_payment' &&
            item.productId !== undefined &&
            removed.has(item.productId)
          ),
      ),
    },
    expiredMachineIds: [...removed],
  };
}
