/** Worker onboarding ramp primitives with no engine back-edges. */
import type { WorkerState } from './labor.ts';

/** Default onboarding ramp window in days. */
export const ONBOARDING_RAMP_DAYS = 14;

/** Extra ramp days during peak field phases. */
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
