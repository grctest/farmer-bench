/** Calculates daily and phase-specific work capacity from crews, machines, and daylight. */
import { daylightHoursForRunDay } from '../../core/calendar.ts';
import { type Phase, phaseWindow, type SimClock } from '../clock.ts';
import { machineDelivered, machineGrounded } from '../machinery.ts';
import type { MachineState } from '../state/land-state.ts';
import type { FarmState } from '../state/types.ts';
import { overheadReserveHours } from '../upkeep.ts';
import {
  ownerCapacityMultiplier,
  SUSTAINABLE_DAILY_HOURS,
} from '../wellbeing-system.ts';
import { crewHoursAfterReserve } from '../workforce.ts';

// @lat: [[scheduler#Work scheduling#Capacity]]
/**
 * Loads-math canonical (cross-chunk agreement, 23 ↔ 25): bushels→loads
 * conversion lives in exactly one place — `truckLoadsForBushels` in
 * engine/elevator.ts (chunk 25 owns hauling math; `truckLoads`,
 * `haulLoads` and `grainHaulLoads` in engine/storage-logistics.ts are
 * deprecated aliases that must not gain new callers). The scheduler side
 * never converts bushels: slot integration counts bound orders only
 * (`boundTruckSlots` in scheduler/index.ts) against the `trucks` fleet
 * size below, so the two layers meet at a single integer.
 */
export interface CapacityResources {
  readonly crew: number;
  readonly machines: number;
  readonly trucks: number;
  readonly nightLights?: boolean;
  /** Owner productive-capacity factor (0 immobile, 1 fit). */
  readonly ownerCapacityMultiplier?: number;
  /**
   * Daily overhead reserve hours held back before scheduling. When undefined
   * the published upkeep reserve is computed from the farm and clamped to a
   * positive minimum; it is never zero by default. Set explicitly to 0 only
   * to run the unreserved hero schedule on purpose.
   */
  readonly overheadReserveHours?: number;
}

/** Shared default capacity resources constant used across capacity calculations. */
export const DEFAULT_CAPACITY_RESOURCES: CapacityResources = {
  crew: 2,
  machines: 1,
  trucks: 1,
};

/**
 * Equipment ids that occupy the published truck fleet. The catalogue marks
 * these with `kind: 'truck'`; state stores only `equipmentId`, so the stable
 * id prefix is the single source shared by reporting and dispatch.
 */
export const TRUCK_EQUIPMENT_ID_PREFIX = 'grain_truck';

/** True when a machine is one of the serviceable truck fleet. */
export function isTruckMachine(
  machine: MachineState,
  yearIndex: number,
  day: number,
): boolean {
  return (
    (machine.equipmentId?.startsWith(TRUCK_EQUIPMENT_ID_PREFIX) ?? false) &&
    machine.condition > 0 &&
    !machine.outOfService &&
    !machineGrounded(machine) &&
    machineDelivered(machine, yearIndex, day)
  );
}

/**
 * Derives live field capacity from farm state and a base resource set.
 *
 * Crew follows headcount (owner plus employed hands) and machines/trucks
 * follow the delivered, serviceable fleet, so buying kit or hiring crew
 * actually raises the slots both reporting and dispatch see. `base` is kept
 * as a floor and as the fallback when a session supplies no resources of its
 * own; with the published default a farm with no delivered machines still
 * gets one slot.
 */
export function capacityResourcesForState(
  state: FarmState,
  base: CapacityResources = DEFAULT_CAPACITY_RESOURCES,
): CapacityResources {
  const employed = (state.labour?.workers ?? []).filter(
    (worker) => worker.employed,
  ).length;
  const serviceable = state.machinery.machines.filter(
    (machine) =>
      machine.condition > 0 &&
      !machine.outOfService &&
      !machineGrounded(machine) &&
      machineDelivered(machine, state.clock.yearIndex, state.clock.day),
  );
  const serviceableTrucks = serviceable.filter((machine) =>
    isTruckMachine(machine, state.clock.yearIndex, state.clock.day),
  ).length;
  return {
    ...base,
    // Crew is derived from the people actually on payroll. `base.crew` is a
    // fallback for callers with no state, never a phantom-slot floor.
    crew: 1 + employed,
    machines: Math.max(base.machines, serviceable.length),
    // An explicit zero is a deliberate "no truck slots" override, not a
    // missing base; only a positive base acts as a floor.
    trucks: base.trucks === 0 ? 0 : Math.max(base.trucks, serviceableTrucks),
    ownerCapacityMultiplier:
      base.ownerCapacityMultiplier ??
      ownerCapacityMultiplier(state.extendedSystems?.ownerInjury),
  };
}

/** Structured phase capacity exchanged between capacity callers. */
export interface PhaseCapacity {
  readonly phase: Phase;
  readonly windowHours: number;
  readonly daylightHours: number;
  readonly fieldHours: number;
  readonly crewHours: number;
  readonly machineHours: number;
  readonly truckHours: number;
}

/** Computes phase capacity from clock, daylight, and available resources. */
export function phaseCapacity(
  clock: SimClock,
  resources: CapacityResources,
): PhaseCapacity {
  if (
    !Number.isSafeInteger(resources.crew) ||
    !Number.isSafeInteger(resources.machines) ||
    !Number.isSafeInteger(resources.trucks) ||
    resources.crew < 0 ||
    resources.machines < 0 ||
    resources.trucks < 0
  ) {
    throw new RangeError('capacity resources must be non-negative integers');
  }
  const multiplier = resources.ownerCapacityMultiplier ?? 1;
  if (!Number.isFinite(multiplier) || multiplier < 0 || multiplier > 1) {
    throw new RangeError('owner capacity multiplier must be within [0, 1]');
  }
  const window = phaseWindow(clock.phase);
  const windowHours = (window.endHour - window.startHour + 24) % 24;
  const daylightHours = daylightHoursForRunDay(clock.day);
  const fieldHours = window.interactive
    ? overlapWithDaylight(window.startHour, window.endHour, daylightHours)
    : resources.nightLights === true
      ? windowHours
      : 0;
  return {
    phase: clock.phase,
    windowHours,
    daylightHours,
    fieldHours,
    crewHours:
      windowHours *
      (resources.crew === 0 ? 0 : resources.crew - 1 + multiplier),
    machineHours: windowHours * resources.machines,
    truckHours: windowHours * resources.trucks,
  };
}

/** Minimum daily overhead reserve: the schedule never assumes zero upkeep. */
export const MIN_OVERHEAD_RESERVE_HOURS_PER_DAY = 0.5;

/**
 * Published daily overhead reserve for a farm. Rises with headcount, fleet
 * and livestock and is clamped to a
 * positive minimum so booking at 100% of nominal is never free.
 */
export function overheadReserveHoursForState(
  state: FarmState,
  phase = 'field',
): number {
  const employed = (state.labour?.workers ?? []).filter(
    (worker) => worker.employed,
  ).length;
  const workerCount = 1 + employed;
  const assetCount = state.machinery.machines.length + state.structures.length;
  const livestockHead = state.livestock.reduce(
    (total, herd) => total + (herd.head ?? 0),
    0,
  );
  const computed = overheadReserveHours({
    phase,
    workerCount,
    assetCount,
    livestockHead,
  });
  return Math.max(
    MIN_OVERHEAD_RESERVE_HOURS_PER_DAY,
    Math.round(computed * 1000) / 1000,
  );
}

/** Owner daily-hours readout derived from wellbeing, never from caller input. */
export function ownerHoursForState(state: FarmState): {
  readonly ownerHoursBudget: number;
  readonly ownerHoursUsed: number;
} {
  return {
    ownerHoursBudget: SUSTAINABLE_DAILY_HOURS,
    ownerHoursUsed: Math.max(
      0,
      Math.min(24, state.extendedSystems?.wellbeing?.workedHoursToday ?? 0),
    ),
  };
}

/** Daily reserve apportioned to one phase window. */
export function reservePhaseShareHours(
  reserveHoursPerDay: number,
  windowHours: number,
): number {
  if (!Number.isFinite(reserveHoursPerDay) || reserveHoursPerDay < 0) {
    throw new RangeError('daily reserve must be finite and non-negative');
  }
  if (!Number.isFinite(windowHours) || windowHours < 0) {
    throw new RangeError('window hours must be finite and non-negative');
  }
  return (reserveHoursPerDay * windowHours) / 24;
}

/** Crew hours left after the overhead reserve is taken out of capacity. */
export function availableCrewHours(
  capacity: PhaseCapacity,
  reserveHoursPerDay: number,
): number {
  return Math.max(
    0,
    Math.round(
      (capacity.crewHours -
        reservePhaseShareHours(reserveHoursPerDay, capacity.windowHours)) *
        1000,
    ) / 1000,
  );
}

/**
 * Crew hours after the rostered reserve and the overhead reserve. The roster
 * claim is subtracted from hours by `crewHoursAfterReserve`, so it never
 * consumes a whole worker slot.
 */
export function crewHoursAfterReserves(
  state: FarmState,
  capacity: PhaseCapacity,
  reserveHoursPerDay: number,
): number {
  return availableCrewHours(
    {
      ...capacity,
      crewHours: crewHoursAfterReserve(state, capacity.crewHours),
    },
    reserveHoursPerDay,
  );
}

/** Crew hours and schedulable slots after both reserves are applied. */
export interface CrewAfterReserves {
  readonly crewHours: number;
  readonly slots: number;
}

/**
 * Derives schedulable slots from the hours left after reserve claims. A held
 * reserve reduces crew hours, not the headcount: a one-hand farm still gets
 * its single binding as long as productive hours remain.
 */
export function crewSlotsAfterReserves(
  state: FarmState,
  capacity: PhaseCapacity,
  effectiveCrew: number,
  reserveHoursPerDay: number,
): CrewAfterReserves {
  const crewHours = crewHoursAfterReserves(state, capacity, reserveHoursPerDay);
  return { crewHours, slots: crewHours > 0 ? effectiveCrew : 0 };
}

/**
 * Crew slots schedulable under the overhead reserve alone. Kept for callers
 * that have no rostered reserve seam to derive; new callers should use
 * `crewSlotsAfterReserves`.
 */
export function schedulableCrewSlots(
  effectiveCrew: number,
  reserveHoursPerDay: number,
): number {
  if (!Number.isSafeInteger(effectiveCrew) || effectiveCrew < 0) {
    throw new RangeError('effective crew must be a non-negative integer');
  }
  if (!Number.isFinite(reserveHoursPerDay) || reserveHoursPerDay < 0) {
    throw new RangeError('daily reserve must be finite and non-negative');
  }
  if (effectiveCrew === 0) return 0;
  if (reserveHoursPerDay <= 0) return effectiveCrew;
  return Math.max(1, effectiveCrew - 1);
}

/** Resolves the daily reserve: explicit override or the published farm figure. */
export function resolveOverheadReserveHours(
  state: FarmState,
  resources: CapacityResources,
): number {
  if (
    resources.overheadReserveHours !== undefined &&
    (!Number.isFinite(resources.overheadReserveHours) ||
      resources.overheadReserveHours < 0)
  ) {
    throw new RangeError('overhead reserve override must be non-negative');
  }
  return resources.overheadReserveHours ?? overheadReserveHoursForState(state);
}

/** Returns the overlap in hours between a phase window and daylight. */
export function overlapWithDaylight(
  startHour: number,
  endHour: number,
  daylightHours: number,
): number {
  if (daylightHours <= 0) {
    return 0;
  }
  const sunrise = 12 - daylightHours / 2;
  const sunset = 12 + daylightHours / 2;
  const start = startHour;
  const end = endHour < startHour ? endHour + 24 : endHour;
  const daylightEnd = sunset;
  return Math.max(0, Math.min(end, daylightEnd) - Math.max(start, sunrise));
}
