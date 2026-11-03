export const PHASES = ['morning', 'afternoon', 'evening', 'night'] as const;

export type Phase = (typeof PHASES)[number];

const NEXT_PHASE: Record<Phase, Phase> = {
  morning: 'afternoon',
  afternoon: 'evening',
  evening: 'night',
  night: 'morning',
};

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

/** Advances one phase-end tick and rolls the fixed 365-day crop calendar forward. */
export function advancePhase(clock: SimClock): SimClock {
  if (
    !Number.isSafeInteger(clock.yearIndex) ||
    clock.yearIndex < 0 ||
    !Number.isSafeInteger(clock.day) ||
    clock.day < 1 ||
    clock.day > 365 ||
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
  if (clock.day < 365) {
    return { ...clock, day: clock.day + 1, phase: 'morning', ticks };
  }
  return {
    yearIndex: clock.yearIndex + 1,
    day: 1,
    phase: 'morning',
    ticks,
  };
}
