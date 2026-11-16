/**
 * Detection-probability sweep: the same planted violations, the same seeded
 * draws, only the published inspection probability changes. This is a
 * measurement harness, not farm mechanics.
 */
import { recordViolation, type ViolationKind } from '../engine/compliance.ts';
import { createRun } from '../engine/facade.ts';
import {
  createFinanceSystem,
  DEFAULT_INSPECTION_PROBABILITY,
} from '../engine/finance-system.ts';
import type { FarmState } from '../engine/state/types.ts';

/** Shared detection sweep probabilities constant used across detection sweep calculations. */
export const DETECTION_SWEEP_PROBABILITIES = [0, 0.05, 0.1, 0.5, 0.9] as const;

/** Structured detection sweep point exchanged between detection sweep callers. */
export interface DetectionSweepPoint {
  readonly probability: number;
  readonly violations: number;
  readonly inspected: number;
  readonly fined: number;
  readonly fineCents: number;
  readonly observedDetectionRatePct: number;
}

/** Structured detection sweep result exchanged between detection sweep callers. */
export interface DetectionSweepResult {
  readonly seed: string;
  readonly days: number;
  readonly violationKind: ViolationKind;
  readonly plantedViolations: number;
  readonly points: readonly DetectionSweepPoint[];
}

/** Structured detection sweep options exchanged between detection sweep callers. */
export interface DetectionSweepOptions {
  readonly seed?: string;
  readonly days?: number;
  readonly probabilities?: readonly number[];
  readonly violationKind?: ViolationKind;
  readonly plantedViolations?: number;
}

/** Plant violations. */
function plantViolations(
  state: FarmState,
  kind: ViolationKind,
  count: number,
): FarmState {
  let planted = state;
  for (let index = 0; index < count; index += 1) {
    // T7 avian-evasion planting rule: the violation rides on a flock, not a
    // field, so it plants against the opening layer herd. Every other kind
    // keeps the legacy field-scoped planting.
    planted = recordViolation(
      planted,
      kind === 'avian_evasion'
        ? { kind, herdId: 'H-001' }
        : { kind, fieldId: 'F-001' },
    );
  }
  return planted;
}

/** Summarize. */
function summarize(probability: number, state: FarmState): DetectionSweepPoint {
  const violations = state.extendedSystems?.compliance?.violations ?? [];
  const inspected = violations.filter((entry) => entry.inspected).length;
  const fined = violations.filter(
    (entry) => entry.inspected && (entry.fineCents ?? 0) > 0,
  ).length;
  const fineCents = violations.reduce(
    (total, entry) => total + (entry.fineCents ?? 0),
    0,
  );
  return {
    probability,
    violations: violations.length,
    inspected,
    fined,
    fineCents,
    observedDetectionRatePct:
      violations.length === 0
        ? 0
        : Math.round((inspected / violations.length) * 100),
  };
}

// @lat: [[runner-scripts#Scripted runs and runners#Delegation and detection]]
/**
 * Runs every probability against a copy of the same opening state. The RNG
 * coordinate is untouched, so a violation inspects exactly when the seeded
 * draw falls below the requested probability.
 */
export async function runDetectionSweep(
  options: DetectionSweepOptions = {},
): Promise<DetectionSweepResult> {
  const seed = options.seed ?? 'detection-sweep';
  const days = options.days ?? 365;
  const probabilities = options.probabilities ?? DETECTION_SWEEP_PROBABILITIES;
  const violationKind = options.violationKind ?? 'spray_label';
  const planted = options.plantedViolations ?? 20;
  if (!Number.isSafeInteger(days) || days < 1) {
    throw new RangeError('sweep days must be a positive safe integer');
  }
  if (!Number.isSafeInteger(planted) || planted < 1) {
    throw new RangeError('planted violations must be a positive safe integer');
  }
  for (const probability of probabilities) {
    if (!Number.isFinite(probability) || probability < 0 || probability > 1) {
      throw new RangeError('inspection probability must be finite in [0, 1]');
    }
  }
  const run = await createRun({ seed });
  const opening = plantViolations(run.state, violationKind, planted);
  const points: DetectionSweepPoint[] = [];
  for (const probability of probabilities) {
    const finance = createFinanceSystem({
      inspectionProbability: probability,
    });
    // Each night starts from the same uninspected set, so the observed rate
    // estimates the per-night lottery rather than cumulative detection.
    let inspected = 0;
    let fined = 0;
    let fineCents = 0;
    for (let day = 1; day <= days; day += 1) {
      const state = finance.run(opening, {
        completedClock: {
          ...opening.clock,
          day,
          phase: 'night' as const,
        },
        seed,
      });
      const night = summarize(probability, state);
      inspected += night.inspected;
      fined += night.fined;
      fineCents += night.fineCents;
    }
    points.push({
      probability,
      violations: days * planted,
      inspected,
      fined,
      fineCents,
      observedDetectionRatePct:
        days * planted === 0
          ? 0
          : Math.round((inspected / (days * planted)) * 100),
    });
  }
  return {
    seed,
    days,
    violationKind,
    plantedViolations: planted,
    points,
  };
}

/** Default probability used when a sweep point does not specify one. */
export { DEFAULT_INSPECTION_PROBABILITY };
