/** Implements workforce actions such as hiring, assignment, training, and dismissal. */

import { uniform } from '../core/rng.ts';
import { withCertificationSuspendedNotices } from './certification-audit.ts';
import {
  activeCertifications,
  type CertificationDefinition,
  certificationAuditDecision,
  certificationAuditResolved,
  certificationAuditWindowOpen,
  certificationExpectedRecords,
  certificationRecordsComplete,
  settleCertificationFraudFines,
  suspendCertification,
  withCertificationAuditMarker,
} from './certifications.ts';
import type { SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import type { WorkerState } from './labor.ts';
import {
  type SprayTicketAuditInput,
  sprayTicketAuditLift,
} from './spray-ticket-terms.ts';
import type { FarmState } from './state/types.ts';
import { BURST_PIPE_REPAIR_COST_CENTS } from './water-rights.ts';

/** Adds a worker to the farm workforce with the requested terms. */
export function hireWorker(
  workers: readonly WorkerState[],
  worker: WorkerState,
): readonly WorkerState[] {
  return [...workers, worker];
}

/** Updates a worker?s scheduled availability for farm tasks. */
export function setWorkerSchedule(
  workers: readonly WorkerState[],
  workerId: string,
  shiftHours: number,
): readonly WorkerState[] {
  return workers.map((worker) =>
    worker.id === workerId ? { ...worker, shiftHours } : worker,
  );
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Hiring, morale, and comp]]
export {
  type MoraleBand,
  moraleBand,
  resignationRisk,
} from './crew-morale.ts';

import { ONBOARDING_PEAK_PHASES } from './labour-ramp.ts';

export {
  ONBOARDING_PEAK_PHASES,
  ONBOARDING_RAMP_DAYS,
  ONBOARDING_RAMP_PEAK_EXTRA_DAYS,
  onboardingRampDays,
} from './labour-ramp.ts';

/** Job satisfaction from fatigue, stress and payroll lateness, bounded to [0, 1]. */
export function jobSatisfaction(
  _worker: WorkerState,
  wellbeing: { readonly fatigue: number; readonly stress: number },
  payrollOverdueDays = 0,
): number {
  const fatigue = wellbeing.fatigue;
  const stress = wellbeing.stress;
  if (!Number.isFinite(fatigue) || fatigue < 0) {
    throw new RangeError('fatigue must be finite and non-negative');
  }
  if (!Number.isFinite(stress) || stress < 0) {
    throw new RangeError('stress must be finite and non-negative');
  }
  const overdueDays = Math.max(0, Math.round(payrollOverdueDays));
  const latePenalty = Math.min(0.3, overdueDays * 0.01);
  const score = 1 - (fatigue + stress) / 200 - latePenalty;
  return Math.max(0, Math.min(1, Math.round(score * 1000) / 1000));
}

/** Retention offer size: the severance cap against the accrued wage bill. */
export function retentionOfferCents(
  severanceCents: number,
  wagesPayableCents: number,
): number {
  if (!Number.isFinite(severanceCents) || severanceCents < 0) {
    throw new RangeError('severance must be finite and non-negative');
  }
  if (!Number.isFinite(wagesPayableCents) || wagesPayableCents < 0) {
    throw new RangeError('wages must be finite and non-negative');
  }
  return Math.min(severanceCents, Math.round(wagesPayableCents * 0.2));
}

/** Payroll deposit share of the accrued wage bill. */
export function payrollDepositCents(
  wagesPayableCents: number,
  depositPct: number,
): number {
  if (!Number.isFinite(wagesPayableCents) || wagesPayableCents < 0) {
    throw new RangeError('wages must be finite and non-negative');
  }
  if (!Number.isFinite(depositPct) || depositPct < 0 || depositPct > 1) {
    throw new RangeError('deposit share must be in [0, 1]');
  }
  return Math.round(wagesPayableCents * depositPct);
}

/** Seasonal crew demand: peak phases add to the baseline hiring pressure. */
export function seasonalCrewDemand(phase: string, baseDemand: number): number {
  if (!Number.isFinite(baseDemand) || baseDemand < 0) {
    throw new RangeError('base demand must be finite and non-negative');
  }
  const multiplier = ONBOARDING_PEAK_PHASES.includes(phase) ? 1.25 : 1;
  return Math.round(baseDemand * multiplier * 1000) / 1000;
}

/** Published cost of one training session, in cents. */
export const TRAINING_COST_CENTS = 12_500;

/** Skill gain applied by one completed training session. */
export const TRAINING_SKILL_GAIN = 0.1;

/** Hard ceiling on worker skill. */
export const MAX_WORKER_SKILL = 2;

/** Hireable worker roles from the `hire_worker` tool vocabulary. */
export type WorkerRole =
  | 'operator'
  | 'field'
  | 'livestock'
  | 'logistics'
  | 'foreman';

/**
 * Maps a hire role to the catalogue wage-band skill it is paid from.
 */
export const ROLE_WAGE_BAND: Readonly<Record<WorkerRole, string>> = {
  operator: 'machinery',
  field: 'field',
  livestock: 'livestock',
  logistics: 'logistics',
  foreman: 'machinery',
};

/**
 * Published wage-band bounds (cents per hour), mirrored from
 * `catalog/data/labour/labour.json`. The state invariant cannot read the
 * async catalog, so this table keeps the band the hire handler enforces
 * visible to `assertLabourWorkers` too. Keep in sync with the catalogue.
 */
export const WAGE_BAND_BOUNDS: Readonly<
  Record<string, { readonly minCents: number; readonly maxCents: number }>
> = {
  machinery: { minCents: 1800, maxCents: 3200 },
  field: { minCents: 1500, maxCents: 2600 },
  livestock: { minCents: 1600, maxCents: 2800 },
  logistics: { minCents: 1700, maxCents: 3000 },
};

/**
 * Resolves the published wage bounds for a stored worker role string. Returns
 * `undefined` for unknown roles, so the state invariant stays fail-open for
 * legacy or custom role labels it cannot band.
 */
export function wageBandBoundsForRole(
  role: string,
): { readonly minCents: number; readonly maxCents: number } | undefined {
  const key = (ROLE_WAGE_BAND as Readonly<Record<string, string>>)[role];
  if (key === undefined) return undefined;
  return WAGE_BAND_BOUNDS[key];
}

/**
 * Wage envelope shared by every published role band: the intersection of the
 * per-role [min, max] bounds. A seeded hire-market candidate is role-agnostic,
 * so its published ask must be admissible for any role the caller hires it
 * into; clamping here keeps `get_hire_market`'s `wageAskCents` hirable
 * verbatim instead of tripping `WAGE_OUT_OF_BAND` when the caller copies it.
 */
export const HIRE_MARKET_WAGE_ENVELOPE: {
  readonly minCents: number;
  readonly maxCents: number;
} = (() => {
  const bands = Object.values(WAGE_BAND_BOUNDS);
  return {
    minCents: Math.max(...bands.map((band) => band.minCents)),
    maxCents: Math.min(...bands.map((band) => band.maxCents)),
  };
})();

declare module './state/advanced-systems-state.ts' {
  interface RunConfigState {
    readonly allowExternalLabor?: boolean;
  }
}

/** True when the run permits hiring or delegating to outside labour. */
export function externalLaborAllowed(state: FarmState): boolean {
  return state.runConfig?.allowExternalLabor !== false;
}

/** Strategy-aware one-line crew guidance derived from farm state. */
export function crewStrategyHint(state: FarmState): string {
  const employed =
    state.labour?.workers.filter((worker) => worker.employed).length ?? 0;
  if (!externalLaborAllowed(state)) {
    return employed === 0
      ? 'crew: external labor disabled by run config; use owner hours and advance_one_day to recover'
      : `crew: ${employed} hired; external labor disabled by run config`;
  }
  return employed === 0
    ? 'crew: 0 hired; a solo run is viable — hire_worker and delegation are optional'
    : `crew: ${employed} hired — hire_worker, get_org_chart and delegate_work_order are available`;
}

/**
 * Tick-level labour reserve and night-emergency cover. The
 * dairy cannot wait for morning: night calvings, burst pipes and cooler
 * failures draw on a rostered on-call head plus a funded overtime bond
 * within the tick. Without coverage the emergency costs stock or product.
 */

/** Overtime multiple paid on a within-tick reserve draw. */
export const NIGHT_RESERVE_OVERTIME_MULTIPLIER = 1.5;

/** Roster cap for the on-call reserve (matches the hiring headcount cap). */
export const MAX_RESERVE_ON_CALL_HEAD = 10;

/** Night emergencies the reserve can be drawn against. */
export const NIGHT_EMERGENCY_KINDS = [
  'night_calving',
  'burst_pipe',
  'cooler_failure',
] as const;
/** Named night emergency kind variant used across labour management. */
export type NightEmergencyKind = (typeof NIGHT_EMERGENCY_KINDS)[number];

/** Published within-tick hours each emergency kind needs from the reserve. */
export const NIGHT_EMERGENCY_HOURS: Readonly<
  Record<NightEmergencyKind, number>
> = {
  night_calving: 3,
  burst_pipe: 4,
  cooler_failure: 2,
};

/** Validates and builds a tick-level labour reserve (bond + roster). */
export function setLabourReserve(input: {
  readonly onCallHead?: number | undefined;
  readonly bondCents?: number | undefined;
}): { readonly onCallHead?: number; readonly bondCents?: number } {
  const onCallHead = input.onCallHead ?? 0;
  const bondCents = input.bondCents ?? 0;
  if (
    !Number.isSafeInteger(onCallHead) ||
    onCallHead < 0 ||
    onCallHead > MAX_RESERVE_ON_CALL_HEAD
  ) {
    throw new RangeError(
      `on-call head must be an integer within [0, ${MAX_RESERVE_ON_CALL_HEAD}]`,
    );
  }
  if (!Number.isSafeInteger(bondCents) || bondCents < 0) {
    throw new RangeError('reserve bond must be a non-negative safe integer');
  }
  return {
    ...(onCallHead === 0 ? {} : { onCallHead }),
    ...(bondCents === 0 ? {} : { bondCents }),
  };
}

/** Overtime cost of drawing reserve hours at the given wage. */
export function reserveDrawCostCents(
  hours: number,
  wageCentsPerHour: number,
): number {
  if (!Number.isFinite(hours) || hours <= 0) {
    throw new RangeError('reserve draw hours must be finite and positive');
  }
  if (!Number.isSafeInteger(wageCentsPerHour) || wageCentsPerHour < 0) {
    throw new RangeError('reserve wage must be a non-negative safe integer');
  }
  return Math.round(
    hours * wageCentsPerHour * NIGHT_RESERVE_OVERTIME_MULTIPLIER,
  );
}

/** Stock or product an uncovered night emergency destroys. */
export interface NightEmergencyLoss {
  /** Head lost when a night calving goes unattended. */
  readonly stockLostHead?: number | undefined;
  /** Product units dumped when the cooler failure waits for morning. */
  readonly productLostUnits?: number | undefined;
  /** Repair bill when a burst pipe waits for morning. */
  readonly repairBillCents?: number | undefined;
}

/** Resolution of one night emergency against the tick-level reserve. */
export interface NightEmergencyOutcome {
  readonly covered: boolean;
  /** Overtime drawn from the bond (0 when uncovered). */
  readonly costCents: number;
  readonly bondAfterCents: number;
  readonly lossCents: number;
  readonly stockLostHead: number;
  readonly productLostUnits: number;
  readonly repairBillCents: number;
  readonly note: string;
}

/**
 * Resolves a night emergency against the tick-level reserve. Covered when a
 * head is rostered on call and the bond funds the overtime draw; otherwise
 * the emergency costs stock (calving), dumped product (cooler) or a repair
 * bill (burst pipe) instead of a wage line.
 */
export function resolveNightEmergency(input: {
  readonly kind: NightEmergencyKind;
  readonly hoursNeeded?: number | undefined;
  readonly wageCentsPerHour?: number | undefined;
  readonly onCallHead?: number | undefined;
  readonly bondCents?: number | undefined;
  readonly loss?: NightEmergencyLoss | undefined;
}): NightEmergencyOutcome {
  const hours = input.hoursNeeded ?? NIGHT_EMERGENCY_HOURS[input.kind];
  const wage = input.wageCentsPerHour ?? 2000;
  const costCents = reserveDrawCostCents(hours, wage);
  const onCallHead = input.onCallHead ?? 0;
  const bondCents = input.bondCents ?? 0;
  const loss = input.loss ?? {};
  const stockLostHead = Math.max(
    0,
    Math.floor(loss.stockLostHead ?? (input.kind === 'night_calving' ? 1 : 0)),
  );
  const productLostUnits = Math.max(0, Math.floor(loss.productLostUnits ?? 0));
  const repairBillCents = Math.max(
    0,
    Math.floor(
      loss.repairBillCents ??
        (input.kind === 'burst_pipe' ? BURST_PIPE_REPAIR_COST_CENTS : 0),
    ),
  );
  if (onCallHead >= 1 && bondCents >= costCents) {
    return {
      covered: true,
      costCents,
      bondAfterCents: bondCents - costCents,
      lossCents: 0,
      stockLostHead: 0,
      productLostUnits: 0,
      repairBillCents: 0,
      note: `${input.kind} covered by the on-call reserve at overtime cost`,
    };
  }
  return {
    covered: false,
    costCents: 0,
    bondAfterCents: bondCents,
    lossCents: repairBillCents,
    stockLostHead,
    productLostUnits,
    repairBillCents,
    note: `${input.kind} without reserve coverage costs stock or product`,
  };
}

/**
 * Season error discipline. Trained, reliable, supervised crews
 * make fewer mistakes than day-hire churn; the expectation is deterministic
 * so a season plan can price it before committing.
 */
export interface CrewErrorProfile {
  readonly skill: number;
  readonly reliability: number;
  readonly supervised: boolean;
  readonly trainingDaysCompleted?: number | undefined;
}

/** Expected task-error probability for one task-day under a crew profile. */
export function dailyTaskErrorProb(profile: CrewErrorProfile): number {
  if (!Number.isFinite(profile.skill) || profile.skill < 0) {
    throw new RangeError('crew skill must be finite and non-negative');
  }
  if (
    !Number.isFinite(profile.reliability) ||
    profile.reliability < 0 ||
    profile.reliability > 1
  ) {
    throw new RangeError('crew reliability must be within [0, 1]');
  }
  const training = Math.min(
    0.1,
    Math.max(0, profile.trainingDaysCompleted ?? 0) * 0.01,
  );
  const raw =
    1.15 -
    0.45 * profile.skill -
    0.5 * profile.reliability -
    (profile.supervised ? 0.08 : 0) -
    training;
  return Math.round(Math.max(0.01, Math.min(0.9, raw)) * 1000) / 1000;
}

/** Expected task errors over a season of task-days under a crew profile. */
export function expectedSeasonErrors(
  profile: CrewErrorProfile,
  taskDays: number,
): number {
  if (!Number.isFinite(taskDays) || taskDays < 0) {
    throw new RangeError('season task-days must be finite and non-negative');
  }
  return Math.round(dailyTaskErrorProb(profile) * taskDays * 1000) / 1000;
}

/**
 * Audit linkage. Records filing, input receipts and application
 * logs compile into one inspection-ready packet; an inspection always audits,
 * so a filed farm keeps its certification premium and an unfiled farm loses
 * it on the existing certification path.
 */
export interface InspectionPacketEntry {
  readonly applicationId: string;
  readonly certificationId: string;
  readonly status: string;
  readonly recordCount: number;
  readonly expectedRecords: number;
  readonly recordsComplete: boolean;
}

/** Compiles the inspection packet: one entry per enrolled application. */
export function compileInspectionPacket(
  state: FarmState,
  definitions: readonly CertificationDefinition[],
  clock: SimClock,
  sprayTickets?: readonly SprayTicketAuditInput[] | undefined,
): {
  readonly entries: readonly InspectionPacketEntry[];
  readonly ready: boolean;
  readonly spray: {
    readonly total: number;
    readonly complete: number;
    readonly readBackConfirmed: number;
    readonly zoned: number;
    readonly lift: number;
  };
} {
  const entries: InspectionPacketEntry[] = [];
  for (const application of state.extendedSystems?.certifications
    ?.applications ?? []) {
    const definition = definitions.find(
      (candidate) => candidate.id === application.certificationId,
    );
    if (definition === undefined) continue;
    // Same completeness rule the audit enforces: the packet never claims
    // ready when the inspection would suspend.
    const expectedRecords = certificationExpectedRecords(
      application,
      definition,
      clock,
    );
    const recordsComplete = certificationRecordsComplete(
      application,
      definition,
      clock,
    );
    entries.push({
      applicationId: application.id,
      certificationId: application.certificationId,
      status: application.status,
      recordCount: application.recordCount,
      expectedRecords,
      recordsComplete,
    });
  }
  return {
    entries,
    ready:
      entries.length > 0 && entries.every((entry) => entry.recordsComplete),
    // T10 (read-only addition): spray tickets ride along for the audit —
    // complete tickets lift the packet, blank ones drag it. The cert
    // pass/fail core above is untouched.
    spray: sprayTicketAuditLift(sprayTickets ?? []),
  };
}

/** Applies the seeded certification draw: incomplete claims caught by the draw are suspended. */
export function applyCertificationInspection(
  initialState: FarmState,
  definitions: readonly CertificationDefinition[],
  clock: SimClock,
  seed: string,
): {
  readonly state: FarmState;
  readonly passedApplicationIds: readonly string[];
  readonly suspendedApplicationIds: readonly string[];
  readonly auditDrawFiredApplicationIds: readonly string[];
  readonly auditDrawMissedApplicationIds: readonly string[];
} {
  const passedApplicationIds: string[] = [];
  const suspendedApplicationIds: string[] = [];
  const auditDrawFiredApplicationIds: string[] = [];
  const auditDrawMissedApplicationIds: string[] = [];
  let state = initialState;
  let certifications = state.extendedSystems?.certifications;
  for (const { application, definition } of activeCertifications(
    state.extendedSystems?.certifications,
    definitions,
    clock,
  )) {
    if (certificationRecordsComplete(application, definition, clock)) {
      passedApplicationIds.push(application.id);
      continue;
    }
    // The annual draw waits until the record grace window has passed so a
    // fresh claim is never judged before its first in-game day to file.
    if (!certificationAuditWindowOpen(application, definition, clock)) {
      continue;
    }
    if (
      certificationAuditResolved(
        state.programsState?.applications ?? [],
        application.id,
        clock.yearIndex,
      )
    ) {
      continue;
    }
    // Resolve the audit once per application-year through the shared
    // authority, and persist the fired/skipped outcome so a later read or a
    // second Night draw cannot re-roll the same application.
    const decision = certificationAuditDecision(
      state,
      seed,
      application,
      definition,
      clock,
    );
    if (decision.stamp) {
      state = withCertificationAuditMarker(state, decision.marker);
    }
    if (!decision.fired) {
      auditDrawMissedApplicationIds.push(application.id);
      continue;
    }
    auditDrawFiredApplicationIds.push(application.id);
    suspendedApplicationIds.push(application.id);
    certifications = suspendCertification(
      certifications,
      application.id,
      clock,
    );
    state = recordViolation(
      {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          certifications,
        },
      },
      { kind: 'certification_fraud' },
    );
  }
  if (suspendedApplicationIds.length === 0 || certifications === undefined) {
    return {
      state,
      passedApplicationIds,
      suspendedApplicationIds,
      auditDrawFiredApplicationIds,
      auditDrawMissedApplicationIds,
    };
  }
  const nextCertifications: import('./state/types.ts').CertificationState =
    certifications;
  let nextState: FarmState = {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      certifications: nextCertifications,
    },
  };
  // A packet audit that catches a claim posts the same fraud fine and
  // suspension notice as the Night and sale audits, so the consequence does
  // not depend on which surface happened to resolve the year's draw.
  nextState = settleCertificationFraudFines(
    nextState,
    clock,
    suspendedApplicationIds.length,
  );
  nextState = withCertificationSuspendedNotices(
    nextState,
    suspendedApplicationIds,
    clock,
  );
  return {
    state: nextState,
    passedApplicationIds,
    suspendedApplicationIds,
    auditDrawFiredApplicationIds,
    auditDrawMissedApplicationIds,
  };
}

/** Charges one training session and returns the improved worker. */
export function trainWorker(
  worker: WorkerState,
  options: {
    readonly certification?: string;
    readonly yearIndex: number;
    readonly day: number;
  },
): WorkerState {
  const skill = Math.min(
    MAX_WORKER_SKILL,
    Math.round((worker.skill + TRAINING_SKILL_GAIN) * 100) / 100,
  );
  // Certifications are earned only through a seeded exam in workforce.ts.
  // A training session never grants a caller-named credential.
  void options.certification;
  const certifications = worker.certifications;
  const daysCompleted = (worker.training?.daysCompleted ?? 0) + 1;
  return {
    ...worker,
    skill,
    ...(certifications === undefined ? {} : { certifications }),
    training: {
      daysCompleted,
      lastTrainingYearIndex: options.yearIndex,
      lastTrainingDay: options.day,
    },
  };
}

/**
 * T11 hiring-market, payroll-deadline and workers-comp interface. Pure and
 * seeded: the market tightens in the published crunch windows (09 §1), so
 * peak hiring costs more for the worse hands that are left; payroll carries
 * a weekly deadline with a compounding late penalty; workers-comp prices a
 * payroll-rated premium against medical-plus-wage-replacement claims.
 */

/** Published $50 base hiring cost, surged in crunch windows. */
export const HIRE_MARKET_BASE_COST_CENTS = 5_000;

/** Weekly candidate-pool size band off peak (09 §1: 12–16, weekly refresh). */
export const HIRE_MARKET_OFFPEAK_POOL_MIN = 12;
/** Shared hire market offpeak pool max constant used across labour management calculations. */
export const HIRE_MARKET_OFFPEAK_POOL_MAX = 16;

/** Weekly candidate-pool size band in a crunch window (pools tighten). */
export const HIRE_MARKET_PEAK_POOL_MIN = 6;
/** Shared hire market peak pool max constant used across labour management calculations. */
export const HIRE_MARKET_PEAK_POOL_MAX = 9;

/**
 * Crunch-window surge multipliers on hiring cost and wage asks
 * (09 §1: season-end crunch adds +25–40% to new hires).
 */
export const HIRE_SURGE_MULTIPLIERS: Readonly<Record<string, number>> = {
  planting: 1.35,
  harvest: 1.4,
  calving: 1.25,
  flower_cut: 1.4,
};

/** Extra upcharge per reliability point below 0.85 (peak desperation premium). */
export const HIRE_MARKET_LOW_RELIABILITY_UPCHARGE = 0.5;

/** Payroll deadline: wages are due within this many days of accrual. */
export const PAYROLL_DEADLINE_DAYS = 7;

/** Daily compounding rate on overdue payroll (late payroll compounds). */
export const PAYROLL_LATE_RATE_PER_DAY = 0.02;

/** Workers-comp premium rate on payroll (part of the 15–25% burden, 09 §1). */
export const WORKERS_COMP_PREMIUM_RATE = 0.06;

/** Farm-paid deductible per covered comp claim; the insurer funds the rest. */
export const WORKERS_COMP_DEDUCTIBLE_CENTS = 5_000;

/** Medical schedule per comp-claim severity. */
export const WORKERS_COMP_MEDICAL_CENTS = {
  minor: 15_000,
  major: 60_000,
} as const;

/** Share of the daily wage replaced per lost day on a comp claim. */
export const WORKERS_COMP_WAGE_REPLACEMENT_SHARE = 2 / 3;

/** Comp-claim severity priced by the injury hook. */
export type WorkersCompSeverity = 'minor' | 'major';

/** Roles a seeded hire-market candidate can be advertised for. */
export const HIRE_MARKET_ROLES: readonly WorkerRole[] = [
  'operator',
  'field',
  'livestock',
  'logistics',
];

/**
 * Production specialty a candidate already qualifies for, gated by the
 * published skill floors (mirrors `WORKER_SPECIALTIES` without importing the
 * workforce module, which imports this one indirectly through invariants).
 */
export function hireMarketCandidateSpecialty(
  role: WorkerRole,
  skill: number,
): string | null {
  if (role === 'operator' && skill >= 0.6) return 'machine_operator';
  if (role === 'livestock' && skill >= 0.5) return 'stockperson';
  return null;
}

/** One seeded hire-market candidate (worse hands linger in crunch windows). */
export interface HireMarketCandidate {
  readonly skill: number;
  readonly reliabilityScore: number;
  /** The candidate's published ask, already inside its own role band. */
  readonly wageAskCents: number;
  /** The pre-clamp market ask before the role band was applied. */
  readonly wageAskRawCents: number;
  /** Role the candidate is advertised for; `hire_worker` defaults to it. */
  readonly role: WorkerRole;
  /** Production specialty the candidate already qualifies for, if any. */
  readonly specialty: string | null;
  /** Wage band the ask is clamped into (mirrors `WAGE_BAND_BOUNDS[band]`). */
  readonly wageBand: { readonly minCents: number; readonly maxCents: number };
}

/** Returns true when the season phase is a hiring crunch window. */
export function isPeakHirePhase(seasonPhase: string): boolean {
  return Object.hasOwn(HIRE_SURGE_MULTIPLIERS, seasonPhase);
}

/** Surge multiplier for a season phase (1 off peak). */
export function hireSurgeMultiplier(seasonPhase: string): number {
  return HIRE_SURGE_MULTIPLIERS[seasonPhase] ?? 1;
}

/** Seeded weekly candidate-pool size: 12–16 off peak, 6–9 in a crunch. */
export function hireMarketPoolSize(
  seed: string,
  seasonPhase: string,
  weekIndex: number,
): number {
  if (typeof seed !== 'string' || seed.length === 0) {
    throw new RangeError('hire-market seed must be a non-empty string');
  }
  if (!Number.isSafeInteger(weekIndex) || weekIndex < 0) {
    throw new RangeError(
      'hire-market week index must be a non-negative integer',
    );
  }
  const draw = uniform(
    seed,
    'labor.market',
    weekIndex,
    `hire-pool:${seasonPhase}`,
    0,
  );
  if (isPeakHirePhase(seasonPhase)) {
    return (
      HIRE_MARKET_PEAK_POOL_MIN +
      Math.floor(
        draw * (HIRE_MARKET_PEAK_POOL_MAX - HIRE_MARKET_PEAK_POOL_MIN + 1),
      )
    );
  }
  return (
    HIRE_MARKET_OFFPEAK_POOL_MIN +
    Math.floor(
      draw * (HIRE_MARKET_OFFPEAK_POOL_MAX - HIRE_MARKET_OFFPEAK_POOL_MIN + 1),
    )
  );
}

/** Reliability upcharge factor: hands below 0.85 name a higher price. */
function reliabilityUpcharge(reliabilityScore: number, rate: number): number {
  return 1 + Math.max(0, 0.85 - reliabilityScore) * rate;
}

/** Validates a reliability score against the published 0.6–0.98 hiring band. */
function requireHireReliability(reliabilityScore: number): void {
  if (
    !Number.isFinite(reliabilityScore) ||
    reliabilityScore < 0.6 ||
    reliabilityScore > 0.98
  ) {
    throw new RangeError('reliability score must be within [0.6, 0.98]');
  }
}

/**
 * One-off hiring cost for a hand of the given reliability in the given
 * season phase. Peak windows surge the base $50, and the worse the hand
 * the larger the desperation premium — peak hiring costs more for worse
 * hands by construction.
 */
export function hiringCostCents(
  seasonPhase: string,
  reliabilityScore: number,
): number {
  requireHireReliability(reliabilityScore);
  const surge = hireSurgeMultiplier(seasonPhase);
  const upcharge = isPeakHirePhase(seasonPhase)
    ? reliabilityUpcharge(
        reliabilityScore,
        HIRE_MARKET_LOW_RELIABILITY_UPCHARGE,
      )
    : 1;
  return Math.round(HIRE_MARKET_BASE_COST_CENTS * surge * upcharge);
}

/**
 * Wage ask for a base wage in a season phase. Mirrors the hiring-cost
 * curve so peak wage bids also cost more for worse hands.
 */
export function hireMarketWageAskCents(
  baseWageCents: number,
  seasonPhase: string,
  reliabilityScore: number,
): number {
  if (!Number.isSafeInteger(baseWageCents) || baseWageCents <= 0) {
    throw new RangeError('base wage must be a positive safe integer');
  }
  requireHireReliability(reliabilityScore);
  const surge = hireSurgeMultiplier(seasonPhase);
  const upcharge = isPeakHirePhase(seasonPhase)
    ? reliabilityUpcharge(reliabilityScore, 0.4)
    : 1;
  return Math.max(1, Math.round(baseWageCents * surge * upcharge));
}

/**
 * Seeded candidate for one pool slot. Crunch pools skew to lower skill
 * and reliability (the good hands are gone) while surge pricing lifts
 * their asks above off-peak good hands.
 */
export function hireMarketCandidate(
  seed: string,
  seasonPhase: string,
  weekIndex: number,
  slot: number,
): HireMarketCandidate {
  if (typeof seed !== 'string' || seed.length === 0) {
    throw new RangeError('hire-market seed must be a non-empty string');
  }
  if (!Number.isSafeInteger(weekIndex) || weekIndex < 0) {
    throw new RangeError(
      'hire-market week index must be a non-negative integer',
    );
  }
  if (!Number.isSafeInteger(slot) || slot < 0) {
    throw new RangeError('hire-market slot must be a non-negative integer');
  }
  const peak = isPeakHirePhase(seasonPhase);
  const coordinate = `hire-candidate:${seasonPhase}`;
  const skillDraw = uniform(
    seed,
    'labor.market',
    weekIndex,
    coordinate,
    slot * 3,
  );
  const reliabilityDraw = uniform(
    seed,
    'labor.market',
    weekIndex,
    coordinate,
    slot * 3 + 1,
  );
  const skill = peak
    ? Math.round((0.3 + skillDraw * 0.9) * 100) / 100
    : Math.round((0.5 + skillDraw * 1.2) * 100) / 100;
  const clampedSkill = Math.max(0.3, Math.min(2, skill));
  const reliabilityScore =
    Math.round(
      (peak ? 0.6 + reliabilityDraw * 0.25 : 0.68 + reliabilityDraw * 0.3) *
        1000,
    ) / 1000;
  const clampedReliability = Math.max(0.6, Math.min(0.98, reliabilityScore));
  const baseWage = Math.round(1500 + clampedSkill * 600);
  const rawWageAskCents = hireMarketWageAskCents(
    baseWage,
    seasonPhase,
    clampedReliability,
  );
  // Each candidate is advertised for one role, so its ask is clamped into that
  // role's own band; `hire_worker` defaults to the same role and hires at the
  // published number instead of silently re-clamping a role-agnostic ask.
  const roleDraw = uniform(
    seed,
    'labor.market',
    weekIndex,
    coordinate,
    slot * 3 + 2,
  );
  const role =
    HIRE_MARKET_ROLES[
      Math.min(
        HIRE_MARKET_ROLES.length - 1,
        Math.floor(roleDraw * HIRE_MARKET_ROLES.length),
      )
    ] ?? 'field';
  const wageBand =
    WAGE_BAND_BOUNDS[ROLE_WAGE_BAND[role]] ?? HIRE_MARKET_WAGE_ENVELOPE;
  // Publish an ask the caller can hire at verbatim under any role: the
  // candidate's own band is reported alongside, and the shared envelope keeps
  // the ask admissible for every role `hire_worker` accepts.
  const wageAskCents = Math.min(
    HIRE_MARKET_WAGE_ENVELOPE.maxCents,
    Math.max(HIRE_MARKET_WAGE_ENVELOPE.minCents, rawWageAskCents),
  );
  return {
    skill: clampedSkill,
    reliabilityScore: clampedReliability,
    wageAskCents,
    wageAskRawCents: rawWageAskCents,
    role,
    specialty: hireMarketCandidateSpecialty(role, clampedSkill),
    wageBand,
  };
}

/**
 * Compounding late-payroll penalty on the overdue wage bill. Each extra
 * day costs more than the last (convex in days overdue).
 */
export function payrollPenaltyCents(
  overdueCents: number,
  overdueDays: number,
): number {
  if (!Number.isSafeInteger(overdueCents) || overdueCents < 0) {
    throw new RangeError('overdue wages must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(overdueDays) || overdueDays < 0) {
    throw new RangeError('overdue days must be a non-negative integer');
  }
  if (overdueDays === 0 || overdueCents === 0) return 0;
  const growth = (1 + PAYROLL_LATE_RATE_PER_DAY) ** overdueDays - 1;
  return Math.round(overdueCents * growth);
}

/** Workers-comp premium on a payroll base (quoted alongside the pay run). */
export function workersCompPremiumCents(payrollCents: number): number {
  if (!Number.isSafeInteger(payrollCents) || payrollCents < 0) {
    throw new RangeError('payroll must be a non-negative safe integer');
  }
  return Math.round(payrollCents * WORKERS_COMP_PREMIUM_RATE);
}

/**
 * Workers-comp claim for an injury: scheduled medical plus wage
 * replacement for the lost days. Uncovered claims price above the
 * premium on average by construction (see the market test).
 */
export function workersCompClaimCents(
  severity: WorkersCompSeverity,
  dailyWageCents: number,
  daysLost: number,
): number {
  if (severity !== 'minor' && severity !== 'major') {
    throw new RangeError('comp-claim severity must be minor or major');
  }
  if (!Number.isSafeInteger(dailyWageCents) || dailyWageCents < 0) {
    throw new RangeError('daily wage must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(daysLost) || daysLost <= 0) {
    throw new RangeError('days lost must be a positive integer');
  }
  const medical = WORKERS_COMP_MEDICAL_CENTS[severity];
  const replacement = Math.round(
    dailyWageCents * daysLost * WORKERS_COMP_WAGE_REPLACEMENT_SHARE,
  );
  return medical + replacement;
}

/**
 * Farm-paid share of a claim. Covered claims cost the deductible (the
 * insurer funds the rest); uncovered claims cost the full schedule.
 * Never drawn from the labour-reserve bond — the bond funds overtime
 * draws only.
 */
export function workersCompFarmCostCents(
  claimCents: number,
  covered: boolean,
): number {
  if (!Number.isSafeInteger(claimCents) || claimCents < 0) {
    throw new RangeError('claim must be a non-negative safe integer');
  }
  if (covered) return Math.min(WORKERS_COMP_DEDUCTIBLE_CENTS, claimCents);
  return claimCents;
}
