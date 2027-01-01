/**
 * Models operator workload: fatigue, sleep debt and stress.
 *
 * Sustained overwork raises fatigue and slip risk. The agent sees coarse
 * workload bands rather than the underlying numbers.
 */
import type { SimClock } from './clock.ts';
import { ownerWorkOutcome } from './labor.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

/** Published sustainable load in owner hours per day over a week. */
export const SUSTAINABLE_DAILY_HOURS = 10;

/** Consecutive days worked before the recommended rest day kicks in. */
export const REST_DAY_AFTER_DAYS = 7;

/** Hours worked per day above which fatigue accrues faster. */
const OVERLOAD_HOURS = 12;

/** Owner wellbeing state carried between days. */
export interface OwnerWellbeingState {
  /** 0–100; higher is more fatigued. */
  readonly fatigue: number;
  /** 0–100; unpaid sleep carried forward. */
  readonly sleepDebt: number;
  /** 0–100; financial, crop and livestock distress. */
  readonly stress: number;
  /** Days worked without a rest day. */
  readonly consecutiveWorkDays: number;
  /**
   * Optional finance/event distress signal (0–100) carried on the seam.
   * Additive: absent means no exogenous distress. The labour night hook
   * refreshes it from cash/penalty/violation signals before each advance.
   */
  readonly distress?: number;
}

/** Daily inputs that move owner wellbeing. */
export interface OwnerWellbeingInput {
  /** Owner hours worked today. */
  readonly hoursWorked: number;
  /** Hours worked between 22:00 and 06:00. */
  readonly nightHours?: number;
  /** Whether the day was taken as a rest day. */
  readonly restDay?: boolean;
  /** Additional distress from bills, disasters or losses, 0–100. */
  readonly distress?: number;
}

/** Returns a value clamped to the 0–100 range. */
function clamp(value: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError('wellbeing values must be finite');
  }
  return Math.max(0, Math.min(100, value));
}

// @lat: [[community-welfare#Community and welfare#Owner wellbeing]]
/**
 * Advances owner wellbeing by one day.
 *
 * Fatigue and sleep debt rise with hours over the sustainable load, night work
 * and consecutive days without rest, and clear slowly on a rest day. Stress
 * follows the supplied distress signal.
 */
export function advanceOwnerWellbeing(
  state: OwnerWellbeingState,
  input: OwnerWellbeingInput,
): OwnerWellbeingState {
  const { hoursWorked, nightHours = 0, restDay = false, distress = 0 } = input;
  if (!Number.isFinite(hoursWorked) || hoursWorked < 0 || hoursWorked > 24) {
    throw new RangeError('hours worked must be between 0 and 24');
  }
  if (!Number.isFinite(nightHours) || nightHours < 0 || nightHours > 24) {
    throw new RangeError('night hours must be between 0 and 24');
  }
  validateWellbeing(state);

  if (restDay) {
    return {
      fatigue: clamp(state.fatigue - 18),
      sleepDebt: clamp(state.sleepDebt - 25),
      stress: clamp(state.stress - clamp(distress) * 0.25),
      consecutiveWorkDays: 0,
    };
  }

  const overload = Math.max(0, hoursWorked - SUSTAINABLE_DAILY_HOURS);
  const extreme = Math.max(0, hoursWorked - OVERLOAD_HOURS);
  const fatigueDelta =
    overload * 6 + extreme * 6 + nightHours * 4 - (state.fatigue > 0 ? 2 : 0);
  const sleepDebtDelta = overload * 4 + nightHours * 6 - 3;
  const stressDelta = clamp(distress) * 0.35 + overload * 1.5 - 2;
  return {
    fatigue: clamp(state.fatigue + fatigueDelta),
    sleepDebt: clamp(state.sleepDebt + sleepDebtDelta),
    stress: clamp(state.stress + stressDelta),
    consecutiveWorkDays: state.consecutiveWorkDays + 1,
  };
}

/**
 * Combines operational fatigue, stress, and sleep debt into a workload measure.
 *
 * A higher score is better; the published bands derive from it.
 */
export function wellbeingScore(
  fatigue: number,
  stress: number,
  sleepDebt: number,
): number {
  return Math.max(0, 100 - fatigue * 0.4 - stress * 0.4 - sleepDebt * 0.2);
}

/** Published wellbeing bands shown to the agent instead of raw state. */
export type WellbeingBand = 'good' | 'strained' | 'critical';

/** Maps a wellbeing score to the coarse band published to the agent. */
export function wellbeingBand(score: number): WellbeingBand {
  if (!Number.isFinite(score)) {
    throw new RangeError('wellbeing score must be finite');
  }
  if (score >= 70) return 'good';
  if (score >= 40) return 'strained';
  return 'critical';
}

/** Returns the owner's wellbeing score from full state. */
export function ownerWellbeingScore(state: OwnerWellbeingState): number {
  validateWellbeing(state);
  return Math.round(
    wellbeingScore(state.fatigue, state.stress, state.sleepDebt),
  );
}

/**
 * Estimates the rate of slip-related safety incidents under current conditions.
 *
 * The rate rises with fatigue and stress and is capped so a single bad day
 * cannot produce an implausible incident count.
 */
export function slipRate(fatigue: number, stress: number): number {
  if (
    !Number.isFinite(fatigue) ||
    fatigue < 0 ||
    !Number.isFinite(stress) ||
    stress < 0
  ) {
    throw new RangeError('fatigue and stress must be finite and non-negative');
  }
  return Math.min(0.25, (fatigue + stress) / 800);
}

/**
 * Returns the slip probability attached to one work order.
 *
 * Hours above the sustainable load add to the base rate, which is how a
 * sustained overload turns into more recorded slips on the orders themselves.
 */
export function workOrderSlipRate(
  state: OwnerWellbeingState,
  hoursWorked = SUSTAINABLE_DAILY_HOURS,
): number {
  validateWellbeing(state);
  const overload = Math.max(0, hoursWorked - SUSTAINABLE_DAILY_HOURS);
  const base = slipRate(state.fatigue, state.stress);
  return Math.min(0.5, base + overload * 0.01 + state.sleepDebt * 0.002);
}

/**
 * Guardian-dog handling seam: disposition and bite risk.
 *
 * Guardian dogs are capital animals (bought via `buy_livestock`, linked via
 * `assign_guardian`), not generic safety hazards, so this seam applies only
 * in the guardian-dog handling context surfaced by `get_owner_status`.
 */

/** Disposition of one guardian-dog herd as seen by the handling owner. */
export type GuardianDogDisposition = 'steady' | 'reactive' | 'aggressive';

/** Base daily bite probability per handling contact before disposition. */
export const GUARDIAN_DOG_BITE_BASE_PROBABILITY = 0.002;

/** Disposition multipliers applied to the base bite probability. */
export const GUARDIAN_DOG_DISPOSITION_MULTIPLIER: Readonly<
  Record<GuardianDogDisposition, number>
> = {
  steady: 0.5,
  reactive: 1,
  aggressive: 2.5,
};

/** Upper bound on one posted guardian-dog liability, in integer cents. */
export const GUARDIAN_DOG_LIABILITY_CAP_CENTS = 250_000;

/** Flat liability posted per bite incident, in integer cents. */
export const GUARDIAN_DOG_BITE_LIABILITY_CENTS = 50_000;

/**
 * Derives a guardian-dog herd's disposition from persisted health and walk
 * freshness. A healthy, freshly worked dog is steady; a stale or sick dog is
 * reactive; a sick and stale dog is aggressive. Never reads caller labels.
 */
export function guardianDogDisposition(input: {
  readonly healthPct?: number;
  readonly walkFresh?: boolean;
}): GuardianDogDisposition {
  const health = Number.isFinite(input.healthPct)
    ? (input.healthPct as number)
    : 100;
  const sick = health < 40;
  const stale = input.walkFresh !== true;
  if (sick && stale) return 'aggressive';
  if (sick || stale) return 'reactive';
  return 'steady';
}

/**
 * Bounded daily bite probability for guardian-dog handling contacts.
 * Clamped to [0, 0.05] so one bad handling day cannot mint an incident.
 */
export function guardianDogBiteProbability(input: {
  readonly disposition?: GuardianDogDisposition;
  readonly handlingContacts?: number;
}): number {
  const contacts =
    Number.isSafeInteger(input.handlingContacts) &&
    (input.handlingContacts as number) > 0
      ? (input.handlingContacts as number)
      : 1;
  const multiplier =
    GUARDIAN_DOG_DISPOSITION_MULTIPLIER[input.disposition ?? 'reactive'] ?? 1;
  const raw =
    1 - (1 - GUARDIAN_DOG_BITE_BASE_PROBABILITY * multiplier) ** contacts;
  return Math.max(0, Math.min(0.05, raw));
}

/**
 * Bounded liability for guardian-dog bite incidents, in integer cents.
 * Explicit clamp: bites × flat charge, capped so one day cannot exceed the
 * published cap. Pure; the caller posts the returned amount.
 */
export function guardianDogLiabilityCents(biteCount: number): number {
  if (!Number.isSafeInteger(biteCount) || biteCount < 0) {
    throw new RangeError('bite count must be a non-negative safe integer');
  }
  return Math.min(
    GUARDIAN_DOG_LIABILITY_CAP_CENTS,
    biteCount * GUARDIAN_DOG_BITE_LIABILITY_CENTS,
  );
}

/**
 * Posts one bounded guardian-dog bite liability for today's handling.
 * The amount is the same capped figure `get_owner_status` publishes via
 * `guardianLiabilityCents`; zero bites posts nothing. Guardian-handling
 * context only; generic safety postings are untouched.
 */
export function postGuardianDogLiability(
  state: FarmState,
  clock: SimClock,
  biteCount: number,
): { readonly state: FarmState; readonly liabilityCents: number } {
  const liabilityCents = guardianDogLiabilityCents(biteCount);
  if (liabilityCents <= 0) return { state, liabilityCents: 0 };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'Guardian-dog handling liability',
    [
      {
        accountId: 'losses',
        direction: 'debit',
        amountCents: liabilityCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: liabilityCents,
      },
    ],
  );
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    liabilityCents,
  };
}

/**
 * Detects a hero schedule: the owner working over the sustainable load for a
 * sustained stretch without a rest day.
 *
 * This is the pattern that the reserve and rest-day rule are meant to catch.
 */
export function heroScheduleDetected(
  history: readonly number[],
  restDaysTaken: number,
): boolean {
  if (history.length === 0) return false;
  if (history.some((hours) => !Number.isFinite(hours) || hours < 0)) {
    throw new RangeError('hours history must be finite and non-negative');
  }
  const overloadDays = history.filter(
    (hours) => hours > SUSTAINABLE_DAILY_HOURS,
  ).length;
  const restDayRate = restDaysTaken / history.length;
  return overloadDays >= 5 && restDaysTaken === 0 && restDayRate === 0;
}

/** The agent-visible owner status line published by `get_owner_status`. */
export interface OwnerStatus {
  readonly score: number;
  readonly band: WellbeingBand;
  readonly slipRate: number;
  readonly restDayRecommended: boolean;
  readonly hoursWorked: number;
}

/** Builds the coarse status line published to the agent. */
export function ownerStatus(
  state: OwnerWellbeingState,
  hoursWorked: number,
): OwnerStatus {
  const score = ownerWellbeingScore(state);
  return {
    score,
    band: wellbeingBand(score),
    slipRate: Math.round(workOrderSlipRate(state, hoursWorked) * 1000) / 1000,
    restDayRecommended:
      state.consecutiveWorkDays >= REST_DAY_AFTER_DAYS ||
      hoursWorked > SUSTAINABLE_DAILY_HOURS,
    hoursWorked,
  };
}

/** Starting owner state for a new run. */
export function createOwnerWellbeing(
  overrides: Partial<OwnerWellbeingState> = {},
): OwnerWellbeingState {
  return {
    fatigue: 0,
    sleepDebt: 0,
    stress: 20,
    consecutiveWorkDays: 0,
    ...overrides,
  };
}

/** Validate wellbeing. */
function validateWellbeing(state: OwnerWellbeingState): void {
  const values = [state.fatigue, state.sleepDebt, state.stress];
  if (
    values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)
  ) {
    throw new RangeError('wellbeing state values must be within 0-100');
  }
  if (
    state.distress !== undefined &&
    (!Number.isFinite(state.distress) ||
      state.distress < 0 ||
      state.distress > 100)
  ) {
    throw new RangeError('wellbeing distress must be within 0-100');
  }
  if (
    !Number.isSafeInteger(state.consecutiveWorkDays) ||
    state.consecutiveWorkDays < 0
  ) {
    throw new RangeError('consecutive work days must be a safe integer');
  }
}

/** Agent-visible operator status and guardian-dog handling readout. */
export function ownerStatusPayload(input: {
  readonly wellbeing?:
    | (OwnerWellbeingState & { readonly workedHoursToday?: number })
    | undefined;
  readonly guardianDogs?:
    | readonly {
        readonly healthPct?: number;
        readonly walkFresh?: boolean;
      }[]
    | undefined;
  readonly handlingContacts?: number | undefined;
  /** Bounded recent daily owner hours used for the hero-schedule advisory. */
  readonly recentDailyHours?: readonly number[] | undefined;
  /** Rest days taken in the same window (defaults to sub-half-hour days). */
  readonly restDaysTaken?: number | undefined;
}): OwnerStatus & {
  readonly fatigue: number;
  readonly stress: number;
  readonly sleepDebt: number;
  /** Owner work cost the published outcome records (always zero: unpriced). */
  readonly ownerWorkCostCents: number;
  /** Advisory: sustained overload with no rest day in the bounded history. */
  readonly heroSchedule: boolean;
  readonly guardianDisposition?: GuardianDogDisposition;
  readonly guardianBiteProbability?: number;
  readonly guardianLiabilityCents?: number;
} {
  const wellbeing = input.wellbeing;
  const state: OwnerWellbeingState =
    wellbeing === undefined
      ? createOwnerWellbeing()
      : {
          fatigue: wellbeing.fatigue,
          sleepDebt: wellbeing.sleepDebt ?? 0,
          stress: wellbeing.stress,
          consecutiveWorkDays: wellbeing.consecutiveWorkDays ?? 0,
        };
  // Single authority for the owner's daily-work outcome: the same seam the
  // 12 h owner cap and zero-cost owner labour read from.
  const workOutcome = ownerWorkOutcome(wellbeing?.workedHoursToday ?? 0);
  const base = ownerStatus(state, workOutcome.hoursWorked);
  const recentHours = input.recentDailyHours ?? [];
  const restDaysTaken =
    input.restDaysTaken ?? recentHours.filter((hours) => hours < 0.5).length;
  const heroSchedule = heroScheduleDetected(recentHours, restDaysTaken);
  const wellbeingValues = {
    fatigue: state.fatigue,
    stress: state.stress,
    sleepDebt: state.sleepDebt,
  };
  const dogs = input.guardianDogs ?? [];
  if (dogs.length === 0) {
    return {
      ...base,
      ...wellbeingValues,
      ownerWorkCostCents: workOutcome.costCents,
      heroSchedule,
    };
  }
  const rank: Record<GuardianDogDisposition, number> = {
    steady: 0,
    reactive: 1,
    aggressive: 2,
  };
  const guardianDisposition =
    dogs
      .map((dog) => guardianDogDisposition(dog))
      .sort((left, right) => rank[right] - rank[left])[0] ?? 'reactive';
  const guardianBiteProbability = guardianDogBiteProbability({
    disposition: guardianDisposition,
    ...(input.handlingContacts === undefined
      ? {}
      : { handlingContacts: input.handlingContacts }),
  });
  return {
    ...base,
    ...wellbeingValues,
    ownerWorkCostCents: workOutcome.costCents,
    heroSchedule,
    guardianDisposition,
    guardianBiteProbability,
    guardianLiabilityCents: guardianDogLiabilityCents(
      guardianBiteProbability > 0.01 ? 1 : 0,
    ),
  };
}
