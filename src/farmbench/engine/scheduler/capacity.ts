/** Calculates daily and phase-specific work capacity from crews, machines, and daylight. */
import { daylightHoursForRunDay } from '../../core/calendar.ts';
import { type Phase, phaseWindow, type SimClock } from '../clock.ts';

export interface CapacityResources {
  readonly crew: number;
  readonly machines: number;
  readonly trucks: number;
  readonly nightLights?: boolean;
}

export const DEFAULT_CAPACITY_RESOURCES: CapacityResources = {
  crew: 2,
  machines: 1,
  trucks: 1,
};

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
    crewHours: windowHours * resources.crew,
    machineHours: windowHours * resources.machines,
    truckHours: windowHours * resources.trucks,
  };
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
