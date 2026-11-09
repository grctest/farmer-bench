/** Implements workforce actions such as hiring, assignment, training, and dismissal. */
import type { WorkerState } from './labor.ts';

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
