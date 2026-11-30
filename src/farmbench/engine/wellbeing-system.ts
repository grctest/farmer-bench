/**
 * Models owner wellbeing: fatigue, sleep debt, stress and health.
 *
 * Owner labour is unpriced but not free. Sustaining the owner above the
 * published sustainable load raises slips and injuries, which is the priced
 * downside of a "hero schedule" through a six-week peak. The agent sees coarse
 * bands rather than the underlying numbers.
 */
import type { SimClock } from './clock.ts';
import { disabilityCoverPays } from './household-system.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { isOwnerAvailableForWork } from './owner-health.ts';
import type {
  OwnerLifecycleState,
  OwnerLifecycleStatus,
} from './owner-lifecycle.ts';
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
  /** 0–100; higher is healthier. */
  readonly health: number;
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
  /** Health events sustained today, 0–1. */
  readonly healthEventRate?: number;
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
 * follows the supplied distress signal; health drops only when a health event
 * is rolled.
 */
export function advanceOwnerWellbeing(
  state: OwnerWellbeingState,
  input: OwnerWellbeingInput,
): OwnerWellbeingState {
  const {
    hoursWorked,
    nightHours = 0,
    restDay = false,
    distress = 0,
    healthEventRate = 0,
  } = input;
  if (!Number.isFinite(hoursWorked) || hoursWorked < 0 || hoursWorked > 24) {
    throw new RangeError('hours worked must be between 0 and 24');
  }
  if (!Number.isFinite(nightHours) || nightHours < 0 || nightHours > 24) {
    throw new RangeError('night hours must be between 0 and 24');
  }
  if (
    !Number.isFinite(healthEventRate) ||
    healthEventRate < 0 ||
    healthEventRate > 1
  ) {
    throw new RangeError('health event rate must be between 0 and 1');
  }
  validateWellbeing(state);

  if (restDay) {
    return {
      fatigue: clamp(state.fatigue - 18),
      sleepDebt: clamp(state.sleepDebt - 25),
      stress: clamp(state.stress - clamp(distress) * 0.25),
      health: clamp(state.health + 1),
      consecutiveWorkDays: 0,
    };
  }

  const overload = Math.max(0, hoursWorked - SUSTAINABLE_DAILY_HOURS);
  const extreme = Math.max(0, hoursWorked - OVERLOAD_HOURS);
  const fatigueDelta =
    overload * 6 + extreme * 6 + nightHours * 4 - (state.fatigue > 0 ? 2 : 0);
  const sleepDebtDelta = overload * 4 + nightHours * 6 - 3;
  const stressDelta = clamp(distress) * 0.35 + overload * 1.5 - 2;
  const healthDelta =
    -healthEventRate * 25 - Math.max(0, state.stress - 70) * 0.05;

  return {
    fatigue: clamp(state.fatigue + fatigueDelta),
    sleepDebt: clamp(state.sleepDebt + sleepDebtDelta),
    stress: clamp(state.stress + stressDelta),
    health: clamp(state.health + healthDelta),
    consecutiveWorkDays: state.consecutiveWorkDays + 1,
  };
}

/**
 * Combines household health and needs into a farm well-being measure.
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
 * Returns the probability of an injury event for the day.
 *
 * Night work, overload and poor health compound; a rested, healthy owner on a
 * normal schedule keeps the probability near zero.
 */
export function ownerInjuryProbability(
  state: OwnerWellbeingState,
  input: Pick<OwnerWellbeingInput, 'hoursWorked' | 'nightHours'>,
): number {
  validateWellbeing(state);
  const night = input.nightHours ?? 0;
  const overload = Math.max(0, input.hoursWorked - SUSTAINABLE_DAILY_HOURS);
  const raw =
    0.002 +
    state.fatigue * 0.0006 +
    state.sleepDebt * 0.0004 +
    overload * 0.004 +
    night * 0.006 +
    Math.max(0, 100 - state.health) * 0.0008;
  return Math.min(0.5, Math.max(0, raw));
}

/**
 * Guardian-dog handling seam: disposition and bite risk.
 *
 * Guardian dogs are capital animals (bought via `buy_livestock`, linked via
 * `assign_guardian`), not generic safety hazards, so this seam applies only
 * in the guardian-dog handling context surfaced by `get_owner_status`. The
 * generic `ownerInjuryProbability` / `slipRate` paths below are unchanged.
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
    GUARDIAN_DOG_DISPOSITION_MULTIPLIER[
      input.disposition ?? 'reactive'
    ] ?? 1;
  const raw =
    1 -
    (1 - GUARDIAN_DOG_BITE_BASE_PROBABILITY * multiplier) ** contacts;
  return Math.max(0, Math.min(0.05, raw));
}

/**
 * Guardian-handling injury probability: the generic owner injury rate plus
 * the disposition bite seam. The base rate is untouched; the bite term only
 * applies when the owner actually handled guardian dogs today.
 */
export function guardianHandlingInjuryProbability(input: {
  readonly baseProbability: number;
  readonly biteProbability?: number;
}): number {
  if (!Number.isFinite(input.baseProbability) || input.baseProbability < 0) {
    throw new RangeError('base injury probability must be finite');
  }
  const bite = Math.max(
    0,
    Math.min(0.05, input.biteProbability ?? 0),
  );
  return Math.min(0.5, Math.max(0, input.baseProbability) + bite);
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
  readonly injuryRisk: number;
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
    injuryRisk:
      Math.round(ownerInjuryProbability(state, { hoursWorked }) * 1000) / 1000,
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
    health: 90,
    consecutiveWorkDays: 0,
    ...overrides,
  };
}

/** Validate wellbeing. */
function validateWellbeing(state: OwnerWellbeingState): void {
  const values = [state.fatigue, state.sleepDebt, state.stress, state.health];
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

/**
 * Owner-injury seam: while `unavailable` the owner cannot be booked for
 * field work (activation reports OPERATOR_EXHAUSTED-style) and off-farm
 * income is forced to zero. Additive and optional; absent means available.
 */
export interface OwnerInjurySeam {
  readonly unavailable: boolean;
  readonly sinceDay: number;
  readonly sinceYearIndex: number;
  /** Nights spent waiting under the injury (drives the disability cover). */
  readonly waitingDays: number;
  /** Whether disability cover is enrolled for the owner. */
  readonly disabilityEnrolled: boolean;
  /** Waiting period before the cover pays, in nights. */
  readonly waitingPeriodDays: number;
  /** Flat sick-pay payout per night once disability cover pays, in cents. */
  readonly sickPayCentsPerDay: number;
  /** Kind of injury sustained, when engine-rolled from an exposure. */
  readonly kind?:
    | 'sprain'
    | 'strain'
    | 'laceration'
    | 'heat_stress'
    | 'respiratory'
    | 'crush';
  /** Severity band: sets recovery length and owner capacity. */
  readonly severity?: 1 | 2 | 3;
  /** Nights remaining until the owner is fully fit again. */
  readonly recoveryDaysRemaining?: number;
  /** Source tool/task/work order that caused the injury. */
  readonly cause?: string;
  /** Owner capabilities blocked while the injury is active. */
  readonly blockedCapabilities?: readonly OwnerCapability[];
}

/** Owner capabilities an injury can restrict. */
export const OWNER_CAPABILITIES = [
  'bin_entry',
  'night_work',
  'chemical_handling',
  'heavy_machinery',
  'heat_work',
  'livestock_handling',
] as const;

/** One owner capability. */
export type OwnerCapability = (typeof OWNER_CAPABILITIES)[number];

/** Extended-systems augmentation for owner-injury tracking (additive). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly ownerInjury?: OwnerInjurySeam;
  }
}

/** Flat owner sick-pay payout per night once disability cover pays. */
export const OWNER_SICK_PAY_CENTS_PER_DAY = 15000;

/** Waiting period before enrolled disability cover pays, in nights. */
export const OWNER_DISABILITY_WAITING_PERIOD_DAYS = 7;

/** Total recovery nights per injury severity band. */
export const OWNER_RECOVERY_DAYS: Readonly<Record<1 | 2 | 3, number>> = {
  1: 7,
  2: 21,
  3: 45,
};

/** Fully immobile nights at the start of each severity band. */
export const OWNER_IMMOBILE_DAYS: Readonly<Record<1 | 2 | 3, number>> = {
  1: 4,
  2: 14,
  3: 30,
};

/** Returns the severity band for a hazard severity boost. */
export function ownerInjurySeverity(severityBoost: number): 1 | 2 | 3 {
  if (severityBoost >= 2) return 3;
  if (severityBoost === 1) return 2;
  return 1;
}

/** Owner capacity multiplier: 0 while immobile, rising to 1 as recovery ends. */
export function ownerCapacityMultiplier(
  seam: OwnerInjurySeam | undefined,
): number {
  if (seam === undefined) return 1;
  if (seam.unavailable === true) return 0;
  const remaining = seam.recoveryDaysRemaining ?? 0;
  if (remaining <= 0) return 1;
  const severity = seam.severity ?? 1;
  const convalescence =
    OWNER_RECOVERY_DAYS[severity] - OWNER_IMMOBILE_DAYS[severity];
  if (convalescence <= 0) return 1;
  return Math.round((0.5 + 0.5 * (1 - remaining / convalescence)) * 100) / 100;
}

/** Starts an available (no-injury) owner seam. */
export function createOwnerInjurySeam(
  overrides: Partial<OwnerInjurySeam> = {},
): OwnerInjurySeam {
  return {
    unavailable: false,
    sinceDay: 1,
    sinceYearIndex: 0,
    waitingDays: 0,
    disabilityEnrolled: false,
    waitingPeriodDays: OWNER_DISABILITY_WAITING_PERIOD_DAYS,
    sickPayCentsPerDay: OWNER_SICK_PAY_CENTS_PER_DAY,
    ...overrides,
  };
}

/** True when owner injury or illness blocks W-owner bookings. */
export function isOwnerUnavailable(
  seam: OwnerInjurySeam | undefined,
  lifecycle?: OwnerLifecycleState,
): boolean {
  return !isOwnerAvailableForWork(seam, lifecycle);
}

/**
 * Nightly sick-pay notice stamp: one id per (year, day) keeps the disability
 * payout exactly-once across retries, reflection replays and Night reruns.
 */
export function ownerSickPayStampId(clock: SimClock): string {
  return `NOTICE-OWNER-SICKPAY-${clock.yearIndex}-${clock.day}`;
}

/** True when tonight's sick pay was already posted (idempotence guard). */
export function ownerSickPayAlreadySettled(
  state: FarmState,
  clock: SimClock,
): boolean {
  const stamp = ownerSickPayStampId(clock);
  return state.notices.some((notice) => notice.id === stamp);
}

/**
 * Posts one bounded disability sick-pay credit exactly once per night.
 * Eligibility (enrollment, waiting period) is decided by the caller; this is
 * the settlement seam. Zero or negative amounts and repeat calls post
 * nothing and change no state. Integer cents with an explicit clamp.
 */
export function postOwnerDisabilitySickPayOnce(
  state: FarmState,
  clock: SimClock,
  amountCents: number,
): { readonly state: FarmState; readonly postedCents: number } {
  const amount = Math.max(0, Math.round(amountCents));
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return { state, postedCents: 0 };
  }
  if (ownerSickPayAlreadySettled(state, clock)) {
    return { state, postedCents: 0 };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'Owner disability sick pay',
    [
      { accountId: 'cash', direction: 'debit', amountCents: amount },
      { accountId: 'other_income', direction: 'credit', amountCents: amount },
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
      notices: [
        ...state.notices,
        {
          id: ownerSickPayStampId(clock),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'OWNER_SICK_PAY',
          message: `Disability cover pays ${amount}c sick pay`,
        },
      ],
    },
    postedCents: amount,
  };
}

/**
 * Whole-cent disability pay due tonight, derived only from the persisted
 * injury seam: unavailable owner, enrolled cover, waiting period met. The
 * amount is clamped to the published flat daily rate, and the exactly-once
 * guard lives in `postOwnerDisabilitySickPayOnce`.
 */
export function ownerDisabilitySickPayDueCents(
  state: FarmState,
  clock: SimClock,
): number {
  const seam = state.extendedSystems?.ownerInjury;
  if (seam === undefined || seam.unavailable !== true) return 0;
  if (
    !disabilityCoverPays({
      enrolled: seam.disabilityEnrolled,
      waitingDays: seam.waitingDays,
      currentDay: clock.day,
      waitingPeriodDays: seam.waitingPeriodDays,
    })
  ) {
    return 0;
  }
  const raw = Math.round(seam.sickPayCentsPerDay);
  if (!Number.isSafeInteger(raw) || raw <= 0) return 0;
  return Math.max(0, Math.min(OWNER_SICK_PAY_CENTS_PER_DAY, raw));
}

/**
 * Settles the due disability pay once through the stamp-guarded posting seam.
 * A repeated call (or a retry after reflection) posts nothing and returns the
 * same state, so the capacity readout and the ledger cannot disagree.
 */
export function settleOwnerDisabilitySickPayForState(
  state: FarmState,
  clock: SimClock,
): { readonly state: FarmState; readonly postedCents: number } {
  return postOwnerDisabilitySickPayOnce(
    state,
    clock,
    ownerDisabilitySickPayDueCents(state, clock),
  );
}

/**
 * Agent-visible owner status payload.
 *
 * This is the data source the `get_owner_status` observation should publish
 * (the scheduler status tool surfaces the same payload so the readout stays
 * available whichever registry owns the observation).
 */
export function ownerStatusPayload(input: {
  readonly wellbeing?:
    | (OwnerWellbeingState & { readonly workedHoursToday?: number })
    | undefined;
  readonly ownerInjury?: OwnerInjurySeam | undefined;
  readonly ownerLifecycle?: OwnerLifecycleState | undefined;
  /**
   * Guardian-dog handling context for `get_owner_status`: persisted health
   * and walk freshness per handled dog herd plus today's handling contacts.
   * Absent means no guardian handling today, so the bite seam stays neutral.
   */
  readonly guardianDogs?:
    | readonly {
        readonly healthPct?: number;
        readonly walkFresh?: boolean;
      }[]
    | undefined;
  readonly handlingContacts?: number | undefined;
}): OwnerStatus & {
  readonly fatigue: number;
  readonly stress: number;
  readonly sleepDebt: number;
  readonly unavailable: boolean;
  readonly condition: 'fit' | 'recovering' | 'unavailable';
  readonly recoveryDaysRemaining: number;
  readonly capacityMultiplier: number;
  readonly severity?: 1 | 2 | 3;
  readonly cause?: string;
  readonly blockedCapabilities: readonly OwnerCapability[];
  readonly status: OwnerLifecycleStatus;
  readonly terminal: boolean;
  /** Worst disposition across handled guardian-dog herds, when any. */
  readonly guardianDisposition?: GuardianDogDisposition;
  /** Bounded bite probability for today's handling, when any. */
  readonly guardianBiteProbability?: number;
  /** Bounded liability exposure for today's handling, in cents. */
  readonly guardianLiabilityCents?: number;
} {
  const wellbeing = input.wellbeing;
  const injury = input.ownerInjury;
  const lifecycleStatus = input.ownerLifecycle?.status ?? 'active';
  const hoursWorked = wellbeing?.workedHoursToday ?? 0;
  const unavailable = isOwnerUnavailable(injury, input.ownerLifecycle);
  const recoveryDaysRemaining = injury?.recoveryDaysRemaining ?? 0;
  const status = {
    status: lifecycleStatus,
    terminal: lifecycleStatus === 'deceased',
    unavailable,
    condition: (unavailable
      ? 'unavailable'
      : recoveryDaysRemaining > 0
        ? 'recovering'
        : 'fit') as 'fit' | 'recovering' | 'unavailable',
    recoveryDaysRemaining,
    capacityMultiplier: ownerCapacityMultiplier(injury),
    ...(injury?.severity === undefined ? {} : { severity: injury.severity }),
    ...(injury?.cause === undefined ? {} : { cause: injury.cause }),
    blockedCapabilities: injury?.blockedCapabilities ?? [],
  };
  if (wellbeing === undefined) {
    return {
      ...ownerStatus(createOwnerWellbeing(), hoursWorked),
      fatigue: 0,
      stress: 0,
      sleepDebt: 0,
      ...status,
    };
  }
  const state: OwnerWellbeingState = {
    fatigue: wellbeing.fatigue,
    sleepDebt: wellbeing.sleepDebt ?? 0,
    stress: wellbeing.stress,
    health: wellbeing.health ?? 100,
    consecutiveWorkDays: wellbeing.consecutiveWorkDays ?? 0,
  };
  const base = ownerStatus(state, hoursWorked);
  // Guardian-handling context only: fold the worst disposition bite seam into
  // the published injury risk and price one bounded liability exposure. No
  // guardian handling today means no bite term and no liability line.
  const dogs = input.guardianDogs ?? [];
  if (dogs.length === 0) {
    return {
      ...base,
      fatigue: state.fatigue,
      stress: state.stress,
      sleepDebt: state.sleepDebt,
      ...status,
    };
  }
  const rank: Record<GuardianDogDisposition, number> = {
    steady: 0,
    reactive: 1,
    aggressive: 2,
  };
  const guardianDisposition = dogs
    .map((dog) => guardianDogDisposition(dog))
    .sort((left, right) => rank[right] - rank[left])[0] ?? 'reactive';
  const guardianBiteProbability = guardianDogBiteProbability({
    disposition: guardianDisposition,
    ...(input.handlingContacts === undefined
      ? {}
      : { handlingContacts: input.handlingContacts }),
  });
  const guardianLiabilityCents = guardianDogLiabilityCents(
    guardianBiteProbability > 0.01 ? 1 : 0,
  );
  return {
    ...base,
    injuryRisk:
      Math.round(
        guardianHandlingInjuryProbability({
          baseProbability: ownerInjuryProbability(state, { hoursWorked }),
          biteProbability: guardianBiteProbability,
        }) * 1000,
      ) / 1000,
    fatigue: state.fatigue,
    stress: state.stress,
    sleepDebt: state.sleepDebt,
    ...status,
    guardianDisposition,
    guardianBiteProbability,
    guardianLiabilityCents,
  };
}

/** Recovery choices published while the owner is hurt, usable by any strategy. */
export function ownerRecoveryGuidance(state: FarmState): {
  readonly owner: ReturnType<typeof ownerStatusPayload>;
  readonly alternatives: readonly string[];
  readonly expectedRecoveryDay: number;
} {
  const owner = ownerStatusPayload({
    wellbeing: state.extendedSystems?.wellbeing,
    ownerInjury: state.extendedSystems?.ownerInjury,
    ownerLifecycle: state.extendedSystems?.ownerLifecycle,
  });
  const crewHired =
    state.labour?.workers.filter((worker) => worker.employed).length ?? 0;
  const alternatives =
    crewHired === 0
      ? ['get_owner_status', 'rest_until_fit', 'end_day']
      : [
          'get_owner_status',
          'rest_until_fit',
          'assign_task',
          'delegate_work_order',
        ];
  return {
    owner,
    alternatives,
    expectedRecoveryDay:
      state.clock.day + Math.max(0, owner.recoveryDaysRemaining),
  };
}
