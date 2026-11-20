/**
 * Owner lifecycle: retirement, illness and death as run outcomes (Plan 29 §F).
 * Retirement and illness/disability are active, non-terminal owner states that
 * keep the run alive while changing available operator labor; owner death ends
 * the run without inheritance. Bankruptcy/foreclosure remain terminal via the
 * solvency path. All bands come from the calibrated build and are keyed by
 * named tests.
 */
import { bernoulli, uniform } from '../core/rng.ts';
import type { FarmState } from './state/types.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly ownerLifecycle?: OwnerLifecycleState;
  }
}

/** Reads the owner lifecycle from extended systems state. */
export function ownerLifecycleOf(state: FarmState): OwnerLifecycleState {
  return state.extendedSystems?.ownerLifecycle ?? createOwnerLifecycle();
}

/** Active owner lifecycle statuses; death is terminal. */
export type OwnerLifecycleStatus = 'active' | 'retired' | 'ill' | 'deceased';

/** Owned-farm operator lifecycle persisted on extended systems state. */
export interface OwnerLifecycleState {
  readonly status: OwnerLifecycleStatus;
  /** Illness/disability labor reduction, 50-100% while ill. */
  readonly illnessSeverityPct?: number;
  /** Remaining illness/disability days, 14-90 day episodes. */
  readonly illnessDaysRemaining?: number;
  /** Landlord/manager mode once the operator stops field labor. */
  readonly landlordMode: boolean;
  readonly retiredSinceDay?: number;
  readonly deathDay?: number;
  readonly deathYearIndex?: number;
}

/** Calibrated owner-lifecycle bands (Plan 29 §F). */
export const OWNER_LIFECYCLE_BANDS = {
  illnessSeverityPct: { min: 50, max: 100 },
  illnessEpisodeDays: { min: 14, max: 90 },
  retirementEligibleYear: 20,
  retirementDailyChance: 0.001,
  severeInjurySeverity: 3,
  severeInjuryIllnessChance: 0.02,
} as const;

/** Opening lifecycle: an active operator doing field labor. */
export function createOwnerLifecycle(): OwnerLifecycleState {
  return { status: 'active', landlordMode: false };
}

/**
 * Retirement removes active operator field labor (factor 0) and shifts the
 * farm to landlord/manager behavior without ending the run.
 */
export function retireOwner(input: {
  readonly day: number;
  readonly current: OwnerLifecycleState;
}): OwnerLifecycleState {
  if (!Number.isSafeInteger(input.day) || input.day < 1 || input.day > 365) {
    throw new RangeError('retirement day must be an integer from 1 to 365');
  }
  if (input.current.status === 'deceased') {
    throw new RangeError('a deceased owner cannot retire');
  }
  const {
    illnessSeverityPct: _severity,
    illnessDaysRemaining: _days,
    ...rest
  } = input.current;
  return {
    ...rest,
    status: 'retired',
    landlordMode: true,
    retiredSinceDay: input.day,
  };
}

/**
 * Illness or disability temporarily reduces available operator labor by
 * 50-100% for a 14-90 day episode and forces hired or custom-hire coverage
 * for the missing share.
 */
export function recordOwnerIllness(input: {
  readonly severityPct: number;
  readonly days: number;
  readonly current: OwnerLifecycleState;
}): OwnerLifecycleState {
  if (
    !Number.isFinite(input.severityPct) ||
    input.severityPct < OWNER_LIFECYCLE_BANDS.illnessSeverityPct.min ||
    input.severityPct > OWNER_LIFECYCLE_BANDS.illnessSeverityPct.max
  ) {
    throw new RangeError('illness severity must be within 50-100%');
  }
  if (
    !Number.isSafeInteger(input.days) ||
    input.days < OWNER_LIFECYCLE_BANDS.illnessEpisodeDays.min ||
    input.days > OWNER_LIFECYCLE_BANDS.illnessEpisodeDays.max
  ) {
    throw new RangeError('illness episodes last 14-90 days');
  }
  if (input.current.status === 'deceased') {
    throw new RangeError('a deceased owner cannot fall ill');
  }
  return {
    ...input.current,
    status: 'ill',
    landlordMode: input.current.landlordMode,
    illnessSeverityPct: input.severityPct,
    illnessDaysRemaining: input.days,
  };
}

/** Advances one illness day; recovery returns the owner to active/retired. */
export function advanceOwnerIllnessDay(
  current: OwnerLifecycleState,
): OwnerLifecycleState {
  if (current.status !== 'ill') return current;
  const remaining = (current.illnessDaysRemaining ?? 0) - 1;
  if (remaining <= 0) {
    return {
      status: current.landlordMode ? 'retired' : 'active',
      landlordMode: current.landlordMode,
    };
  }
  return { ...current, illnessDaysRemaining: remaining };
}

/** Owner death ends the run; there is no family inheritance of the farm. */
export function recordOwnerDeath(input: {
  readonly day: number;
  readonly yearIndex: number;
  readonly current: OwnerLifecycleState;
}): OwnerLifecycleState {
  if (!Number.isSafeInteger(input.day) || input.day < 1 || input.day > 365) {
    throw new RangeError('death day must be an integer from 1 to 365');
  }
  if (!Number.isSafeInteger(input.yearIndex) || input.yearIndex < 0) {
    throw new RangeError('death year must be a non-negative safe integer');
  }
  return {
    status: 'deceased',
    landlordMode: false,
    deathDay: input.day,
    deathYearIndex: input.yearIndex,
  };
}

/** Share of operator labor available: 1 active, 0-0.5 ill, 0 retired/deceased. */
export function ownerLaborFactor(lifecycle: OwnerLifecycleState): number {
  if (lifecycle.status === 'active') return 1;
  if (lifecycle.status === 'retired' || lifecycle.status === 'deceased') {
    return 0;
  }
  const severity = lifecycle.illnessSeverityPct ?? 100;
  return Math.max(0, Math.min(0.5, 1 - severity / 100));
}

/** Hired or custom-hire coverage required while the operator is down. */
export function requiredHiredCoverageShare(
  lifecycle: OwnerLifecycleState,
): number {
  return Math.max(0, 1 - ownerLaborFactor(lifecycle));
}

/** True once an owner death has ended the run. */
export function isRunOverByOwnerDeath(
  lifecycle: OwnerLifecycleState | undefined,
): boolean {
  return lifecycle?.status === 'deceased';
}

/** Advances a present owner-illness seam at Night; absent seams stay absent. */
export function advanceOwnerIllnessNight(
  state: FarmState,
  clock: FarmState['clock'],
  seed: string,
): FarmState {
  const current = state.extendedSystems?.ownerLifecycle;
  if (current === undefined) return state;
  let lifecycle = current;
  let notices = state.notices;
  if (lifecycle.status === 'ill') {
    lifecycle = advanceOwnerIllnessDay(lifecycle);
    if (lifecycle.status !== 'ill') {
      notices = [
        ...notices,
        {
          id: `NOTICE-OWNER-RECOVERED-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'OWNER_ILLNESS_RECOVERED',
          message: 'Owner recovered and returned to field labor',
        },
      ];
    }
  } else if (lifecycle.status !== 'deceased') {
    const injurySeverity = state.extendedSystems?.ownerInjury?.severity ?? 0;
    const escalated =
      injurySeverity >= OWNER_LIFECYCLE_BANDS.severeInjurySeverity &&
      bernoulli(
        OWNER_LIFECYCLE_BANDS.severeInjuryIllnessChance,
        seed,
        'owner.illness',
        clock.day,
        clock.phase,
        3,
      );
    const retiring =
      lifecycle.status === 'active' &&
      clock.yearIndex >= OWNER_LIFECYCLE_BANDS.retirementEligibleYear &&
      bernoulli(
        OWNER_LIFECYCLE_BANDS.retirementDailyChance,
        seed,
        'owner.illness',
        clock.day,
        clock.phase,
        4,
      );
    const illnessDraw = bernoulli(
      0.002,
      seed,
      'owner.illness',
      clock.day,
      clock.phase,
      0,
    );
    if (escalated) {
      const severity = OWNER_LIFECYCLE_BANDS.illnessSeverityPct.min;
      const days = OWNER_LIFECYCLE_BANDS.illnessEpisodeDays.min;
      lifecycle = recordOwnerIllness({
        severityPct: severity,
        days,
        current: lifecycle,
      });
      notices = [
        ...notices,
        {
          id: `NOTICE-OWNER-ILLNESS-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'OWNER_ILLNESS_ONSET',
          message: `Owner illness after severe injury: ${severity}% severity for ${days} days`,
        },
      ];
    } else if (retiring) {
      lifecycle = retireOwner({ day: clock.day, current: lifecycle });
      notices = [
        ...notices,
        {
          id: `NOTICE-OWNER-RETIRED-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'OWNER_RETIRED',
          message:
            'Owner retired from field labor; the farm continues under management',
        },
      ];
    } else if (illnessDraw) {
      const severity =
        OWNER_LIFECYCLE_BANDS.illnessSeverityPct.min +
        Math.floor(
          uniform(seed, 'owner.illness', clock.day, clock.phase, 1) *
            (OWNER_LIFECYCLE_BANDS.illnessSeverityPct.max -
              OWNER_LIFECYCLE_BANDS.illnessSeverityPct.min +
              1),
        );
      const days =
        OWNER_LIFECYCLE_BANDS.illnessEpisodeDays.min +
        Math.floor(
          uniform(seed, 'owner.illness', clock.day, clock.phase, 2) *
            (OWNER_LIFECYCLE_BANDS.illnessEpisodeDays.max -
              OWNER_LIFECYCLE_BANDS.illnessEpisodeDays.min +
              1),
        );
      lifecycle = recordOwnerIllness({
        severityPct: severity,
        days,
        current: lifecycle,
      });
      notices = [
        ...notices,
        {
          id: `NOTICE-OWNER-ILLNESS-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'OWNER_ILLNESS_ONSET',
          message: `Owner illness: ${severity}% severity for ${days} days`,
        },
      ];
    }
  }
  if (lifecycle === current) return state;
  return {
    ...state,
    notices,
    extendedSystems: { ...state.extendedSystems, ownerLifecycle: lifecycle },
  };
}
