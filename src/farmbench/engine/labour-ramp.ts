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

/** Elapsed whole hire days, in crop-year days; zero when no hire stamp exists. */
export function elapsedHireDays(
  hiredYearIndex: number | undefined,
  hiredDay: number | undefined,
  clock: { readonly yearIndex: number; readonly day: number },
): number {
  if (
    hiredYearIndex === undefined ||
    hiredDay === undefined ||
    !Number.isFinite(hiredYearIndex) ||
    !Number.isFinite(hiredDay) ||
    !Number.isFinite(clock.yearIndex) ||
    !Number.isFinite(clock.day)
  ) {
    return 0;
  }
  const elapsed =
    (clock.yearIndex - hiredYearIndex) * 365 + clock.day - hiredDay;
  return Number.isFinite(elapsed) ? Math.max(0, Math.floor(elapsed)) : 0;
}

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

/** Interpolated ramp days left after the worker's elapsed hire days. */
export function onboardingRampDaysRemaining(
  worker: WorkerState,
  phase: string,
  clock: { readonly yearIndex: number; readonly day: number },
): number {
  const total = onboardingRampDays(worker, phase);
  return Math.max(
    0,
    total - elapsedHireDays(worker.hiredYearIndex, worker.hiredDay, clock),
  );
}
