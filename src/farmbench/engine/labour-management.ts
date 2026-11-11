/** Implements workforce actions such as hiring, assignment, training, and dismissal. */

import { uniform } from '../core/rng.ts';
import {
  activeCertifications,
  type CertificationDefinition,
  certificationExpectedRecords,
  certificationRecordsComplete,
  suspendCertification,
} from './certifications.ts';
import type { SimClock } from './clock.ts';
import type { WorkerState } from './labor.ts';
import {
  type SprayTicketAuditInput,
  sprayTicketAuditLift,
} from './spray-ticket-terms.ts';
import type { FarmState } from './state/types.ts';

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

/** Estimates the likelihood that a worker will resign under current conditions. */
export function resignationRisk(fatigue: number, payLate: boolean): number {
  const base = fatigue / 100;
  return payLate ? Math.min(1, base + 0.25) : base;
}

/** Published onboarding ramp, in days, before a new worker is productive. */
export const ONBOARDING_RAMP_DAYS = 14;

/** Extra ramp days added when the farm is in a peak labour phase. */
export const ONBOARDING_RAMP_PEAK_EXTRA_DAYS = 2;

/** Peak labour phases where onboarding is slowed by training demand. */
export const ONBOARDING_PEAK_PHASES: readonly string[] = [
  'planting',
  'harvest',
  'calving',
];

/** Ramp remaining for a worker: zero once skilled, otherwise the ramp window. */
export function onboardingRampDays(worker: WorkerState, phase: string): number {
  if (!Number.isFinite(worker.skill) || worker.skill < 0) {
    throw new RangeError('worker skill must be finite and non-negative');
  }
  const skilled = worker.skill >= 0.8;
  if (skilled) return 0;
  const extra = ONBOARDING_PEAK_PHASES.includes(phase)
    ? ONBOARDING_RAMP_PEAK_EXTRA_DAYS
    : 0;
  return ONBOARDING_RAMP_DAYS + extra;
}

/** Job satisfaction from fatigue and stress, bounded to [0, 1]. */
export function jobSatisfaction(
  _worker: WorkerState,
  wellbeing: { readonly fatigue: number; readonly stress: number },
): number {
  const fatigue = wellbeing.fatigue;
  const stress = wellbeing.stress;
  if (!Number.isFinite(fatigue) || fatigue < 0) {
    throw new RangeError('fatigue must be finite and non-negative');
  }
  if (!Number.isFinite(stress) || stress < 0) {
    throw new RangeError('stress must be finite and non-negative');
  }
  const score = 1 - (fatigue + stress) / 200;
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

/** Morale band surfaced to the agent. */
export type MoraleBand = 'engaged' | 'steady' | 'strained' | 'quit-risk';

/** Maps a 0..100 morale score to its published band. */
export function moraleBand(morale: number): MoraleBand {
  if (morale >= 70) return 'engaged';
  if (morale >= 45) return 'steady';
  if (morale >= 20) return 'strained';
  return 'quit-risk';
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
  const productLostUnits = Math.max(
    0,
    Math.floor(
      loss.productLostUnits ?? (input.kind === 'cooler_failure' ? 1 : 0),
    ),
  );
  const repairBillCents = Math.max(
    0,
    Math.floor(
      loss.repairBillCents ?? (input.kind === 'burst_pipe' ? 45_000 : 0),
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

/** Applies a deterministic inspection: incomplete claims are suspended. */
export function applyCertificationInspection(
  state: FarmState,
  definitions: readonly CertificationDefinition[],
  clock: SimClock,
): {
  readonly state: FarmState;
  readonly passedApplicationIds: readonly string[];
  readonly suspendedApplicationIds: readonly string[];
} {
  const passedApplicationIds: string[] = [];
  const suspendedApplicationIds: string[] = [];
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
    suspendedApplicationIds.push(application.id);
    certifications = suspendCertification(
      certifications,
      application.id,
      clock,
    );
  }
  if (suspendedApplicationIds.length === 0 || certifications === undefined) {
    return { state, passedApplicationIds, suspendedApplicationIds };
  }
  const nextCertifications: import('./state/types.ts').CertificationState =
    certifications;
  return {
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        certifications: nextCertifications,
      },
    },
    passedApplicationIds,
    suspendedApplicationIds,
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
  const certifications =
    options.certification === undefined ||
    (worker.certifications ?? []).includes(options.certification)
      ? worker.certifications
      : [...(worker.certifications ?? []), options.certification];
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
