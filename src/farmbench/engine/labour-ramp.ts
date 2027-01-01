/** Worker onboarding ramp primitives with no engine back-edges. */
import type { WorkerState } from './labor.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Hiring, morale, and comp]]
/** Default onboarding ramp window in days. */
export const ONBOARDING_RAMP_DAYS = 14;

/**
 * Minimum skill for a field chore or field work-order binding.
 * Purpose: one published floor so chore gating and scheduler qualification
 * cannot drift apart when policy changes. Owner: engine/labour-ramp.ts.
 * Sync: re-exported by scheduler/index.ts and consumed by task assignments.
 */
export const FIELD_WORK_MIN_SKILL = 0.5;

/**
 * Extra hours charged for a still-ramping hand, shared by chore pricing and
 * crew-capacity derivation. Owner: engine/labour-ramp.ts. Sync: the capacity
 * factor is the reciprocal of this multiplier, so changing it moves both.
 */
export const ONBOARDING_HOURS_MULTIPLIER = 1.25;

/** Extra ramp days during peak field phases. */
export const ONBOARDING_RAMP_PEAK_EXTRA_DAYS = 2;

/** Peak labour phases where onboarding is slowed by training demand. */
export const ONBOARDING_PEAK_PHASES: readonly string[] = [
  'planting',
  'harvest',
  'calving',
  'flower_cut',
];

/** Crop-calendar day window for the peak planting onboarding phase. */
const PLANTING_ONBOARDING_WINDOW: readonly [number, number] = [60, 150];
/** Crop-calendar day window for the peak harvest onboarding phase. */
const HARVEST_ONBOARDING_WINDOW: readonly [number, number] = [240, 300];
/** Crop-calendar day window for the peak calving onboarding phase. */
const CALVING_ONBOARDING_WINDOW: readonly [number, number] = [1, 40];
/**
 * Crop-calendar cut windows for annual ornamentals (`cut_flowers` June–September
 * 1–20). Purpose: the cut-flower crunch is a hired-labour peak even though it
 * falls outside the grain harvest phase, so peak pricing and the 16-day ramp
 * cover it too. Owner: engine/labour-ramp.ts. Sync: mirrors the catalog
 * `cutting.windows` contract in `src/farmbench/catalog/data/crops/cut_flowers.json`.
 */
const FLOWER_CUT_ONBOARDING_WINDOWS: readonly (readonly [number, number])[] = [
  [93, 112],
  [123, 142],
  [154, 173],
  [185, 204],
];

/**
 * Maps a crop-year day to the onboarding phase used for ramp planning.
 * Purpose: one calendar authority shared by capacity, chore pricing and the
 * observation ramp readout. Owner: engine/labour-ramp.ts. Sync: the flower
 * cut windows are checked before the broad planting window so the ornamental
 * crunch is not swallowed by April–May planting preparation.
 */
export function onboardingPhaseForDay(day: number): string {
  if (
    day >= CALVING_ONBOARDING_WINDOW[0] &&
    day <= CALVING_ONBOARDING_WINDOW[1]
  ) {
    return 'calving';
  }
  if (
    FLOWER_CUT_ONBOARDING_WINDOWS.some(
      ([start, end]) => day >= start && day <= end,
    )
  ) {
    return 'flower_cut';
  }
  if (
    day >= PLANTING_ONBOARDING_WINDOW[0] &&
    day <= PLANTING_ONBOARDING_WINDOW[1]
  ) {
    return 'planting';
  }
  if (
    day >= HARVEST_ONBOARDING_WINDOW[0] &&
    day <= HARVEST_ONBOARDING_WINDOW[1]
  ) {
    return 'harvest';
  }
  return 'field';
}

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

/**
 * Hours multiplier for one worker's ramp state: >1 while onboarding, else 1.
 * Purpose: single state-derived lever shared by chore pricing and the crew
 * hours factor, so a new hand is visibly slower in both paths. Owner:
 * engine/labour-ramp.ts. Sync: driven by persisted hire stamps, never a caller
 * label; the capacity helper consumes the reciprocal of this value.
 */
export function onboardingHoursFactorForWorker(
  worker: WorkerState,
  phase: string,
  clock: { readonly yearIndex: number; readonly day: number },
): number {
  return onboardingRampDaysRemaining(worker, phase, clock) > 0
    ? ONBOARDING_HOURS_MULTIPLIER
    : 1;
}
