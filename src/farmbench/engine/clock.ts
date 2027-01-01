/** Defines simulation phases, their interaction windows, and crop-year clock advancement. */
import {
  absoluteRunDay,
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
} from '../core/calendar.ts';

export const PHASES = ['morning', 'afternoon', 'evening', 'night'] as const;

// @lat: [[simulation#Simulation core#Phase clock]]
/** Named phase variant used across clock. */
export type Phase = (typeof PHASES)[number];

/** Structured phase window exchanged between clock callers. */
export interface PhaseWindow {
  readonly phase: Phase;
  readonly startHour: number;
  readonly endHour: number;
  readonly interactive: boolean;
  readonly maxRounds: number;
}

/**
 * Phase windows and provisional action budgets.
 *
 * `startHour`/`endHour` are duration metadata for hour-based capacity math
 * (shift hours, night length, market rhythm); a phase begins and ends at its
 * tick boundary and `SimClock` carries no observable hour field.
 */
export const PHASE_WINDOWS: Readonly<Record<Phase, PhaseWindow>> = {
  morning: {
    phase: 'morning',
    startHour: 6,
    endHour: 12,
    interactive: true,
    maxRounds: 10,
  },
  afternoon: {
    phase: 'afternoon',
    startHour: 12,
    endHour: 17,
    interactive: true,
    maxRounds: 10,
  },
  evening: {
    phase: 'evening',
    startHour: 17,
    endHour: 21,
    interactive: true,
    maxRounds: 10,
  },
  night: {
    phase: 'night',
    startHour: 21,
    endHour: 6,
    interactive: false,
    maxRounds: 0,
  },
};

/** Shared max reflection rounds constant used across clock calculations. */
export const MAX_REFLECTION_ROUNDS = 10;
/** Shared max rounds per day, including the reflection window. */
export const MAX_ROUNDS_PER_DAY =
  PHASE_WINDOWS.morning.maxRounds +
  PHASE_WINDOWS.afternoon.maxRounds +
  PHASE_WINDOWS.evening.maxRounds +
  MAX_REFLECTION_ROUNDS;

const NEXT_PHASE: Record<Phase, Phase> = {
  morning: 'afternoon',
  afternoon: 'evening',
  evening: 'night',
  night: 'morning',
};

/** Structured sim clock exchanged between clock callers. */
export interface SimClock {
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: Phase;
  readonly ticks: number;
}

/** Creates the clock at the first day and morning of a crop year. */
export function initialClock(): SimClock {
  return { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 };
}

// @lat: [[simulation#Simulation core#Absolute day and horizons]]
/** Reconstructs the calendar clock for a tick counted from year zero. */
export function clockAtTick(tick: number): SimClock {
  if (!Number.isSafeInteger(tick) || tick < 0) {
    throw new RangeError('tick must be a non-negative safe integer');
  }
  const daysElapsed = Math.floor(tick / PHASES_PER_DAY);
  const phase = PHASES[tick % PHASES.length];
  if (phase === undefined) {
    throw new RangeError('tick does not map to a simulation phase');
  }
  return {
    yearIndex: Math.floor(daysElapsed / DAYS_PER_CROP_YEAR),
    day: (daysElapsed % DAYS_PER_CROP_YEAR) + 1,
    phase,
    ticks: tick,
  };
}

/**
 * Zero-based absolute run day for cross-year countdowns and HUD labels. The
 * crop-year `day` resets at 365, so any "days remaining" arithmetic must use
 * this instead of comparing bare day numbers.
 */
export function clockRunDay(clock: SimClock): number {
  return absoluteRunDay(clock.yearIndex, clock.day);
}

/** Advances one phase-end tick and rolls the fixed 365-day crop calendar forward. */ export function advancePhase(
  clock: SimClock,
): SimClock {
  if (
    !Number.isSafeInteger(clock.yearIndex) ||
    clock.yearIndex < 0 ||
    !Number.isSafeInteger(clock.day) ||
    clock.day < 1 ||
    clock.day > DAYS_PER_CROP_YEAR ||
    !Number.isSafeInteger(clock.ticks) ||
    clock.ticks < 0
  ) {
    throw new RangeError('clock contains an invalid year, day, or tick');
  }

  const phaseIndex = PHASES.indexOf(clock.phase);
  if (phaseIndex < 0) {
    throw new RangeError('clock contains an invalid phase');
  }

  const ticks = clock.ticks + 1;
  if (phaseIndex < PHASES.length - 1) {
    return { ...clock, phase: NEXT_PHASE[clock.phase], ticks };
  }
  if (clock.day < DAYS_PER_CROP_YEAR) {
    return { ...clock, day: clock.day + 1, phase: 'morning', ticks };
  }
  return {
    yearIndex: clock.yearIndex + 1,
    day: 1,
    phase: 'morning',
    ticks,
  };
}

/** Returns the published window and action budget for a phase. */
export function phaseWindow(phase: Phase): PhaseWindow {
  return PHASE_WINDOWS[phase];
}

/** Reports whether agents may act during a phase. */
export function isInteractivePhase(phase: Phase): boolean {
  return PHASE_WINDOWS[phase].interactive;
}
