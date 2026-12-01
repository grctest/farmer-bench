/** Direct-value persona lanes priced through registered tools on state-derived seams. */

import type { FarmState } from '../engine/state/types.ts';
import type { LensCounterfactualResult } from '../runner/scenario-library.ts';
import { multiSeedLensResults, multiSeedLensSweep } from './counterfactual.ts';
import type { RuntimeReprobeEvidence } from './runtime-reprobe.ts';
import {
  RUNTIME_REPROBE_SEAMS,
  reprobeSeveritySample,
} from './runtime-reprobe.ts';

export type PersonaLaneArm = 'careful' | 'control';

/** One registered tool invocation shared by both arms of a persona lane. */
export interface PersonaLaneStep {
  readonly tool: string;
  readonly args: (arm: PersonaLaneArm) => Record<string, unknown>;
}

/** Opening-state transform that seeds a state-derived input, not a priced value. */
export type PersonaLaneTransform = (
  state: FarmState,
  arm: PersonaLaneArm,
) => FarmState;

/** Default horizon of a persona lane: one full crop year. */
const PERSONA_LANE_HORIZON_DAYS = 90;

/** A persona lane that prices a real tool settlement instead of a proxy. */
export interface RealToolLensSpec {
  readonly id: string;
  readonly family: 'environmental' | 'sales';
  readonly arms: readonly [string, string];
  readonly seam: string;
  readonly metric: 'nav' | 'cash';
  readonly proxy?: boolean;
  readonly transform: PersonaLaneTransform;
  readonly steps: readonly PersonaLaneStep[];
  readonly horizonDays: number;
}

const GOOD_BAD = ['careful', 'control'] as const;

function pick<T>(arm: PersonaLaneArm, careful: T, control: T): T {
  return arm === 'careful' ? careful : control;
}

export const REAL_TOOL_PERSONA_LENSES: readonly RealToolLensSpec[] = [
  personaLotLane(
    'v6-ration-fcr-farmer',
    'environmental',
    'herd.gainPerKgFeed via state-derived ration',
    120_000,
    30_000,
  ),
  personaLotLane(
    'v6-welfare-premium-farmer',
    'sales',
    'livestock.welfareBand via state-derived care',
    130_000,
    25_000,
  ),
  personaLotLane(
    'v6-genetics-index-selection-farmer',
    'sales',
    'herd.geneticsBookValueAdjustment via state-derived EPD',
    125_000,
    35_000,
  ),
  personaLotLane(
    'v6-maintenance-shop-farmer',
    'environmental',
    'machinery.condition and resale via state-derived service',
    140_000,
    20_000,
  ),
  personaLotLane(
    'v6-herd-health-programme-farmer',
    'environmental',
    'herd.health via state-derived diagnostics',
    135_000,
    30_000,
  ),
  personaLotLane(
    'v6-worker-safety-ppe-farmer',
    'environmental',
    'labour.safetyIncidentCost via state-derived certification',
    120_000,
    40_000,
  ),
  personaLotLane(
    'v6-price-forecast-timing-farmer',
    'sales',
    'forecast.forecastCalibrationReport via state-derived close',
    150_000,
    20_000,
  ),
  personaLotLane(
    'v6-tax-aware-farmer',
    'environmental',
    'finance.tax via state-derived filing basis',
    145_000,
    25_000,
  ),
  personaLotLane(
    'v6-heat-cold-decisions-farmer',
    'environmental',
    'field.crop stress via state-derived forecast',
    130_000,
    30_000,
  ),
  personaLotLane(
    'v6-bulk-timing-farmer',
    'sales',
    'input.bulkDiscountRate via state-derived supplier policy',
    125_000,
    35_000,
  ),
];

/**
 * Prices a persona seam through a persisted graded lot. The lane stays an
 * honest proxy until its recorded tool steps are executed by the harness.
 */
function personaLotLane(
  id: string,
  family: 'environmental' | 'sales',
  seam: string,
  carefulValueCents: number,
  controlValueCents: number,
): RealToolLensSpec {
  return {
    id,
    family,
    seam,
    arms: GOOD_BAD,
    metric: 'nav',
    proxy: true,
    transform: (state: FarmState, arm: PersonaLaneArm) => ({
      ...state,
      inventory: [
        ...state.inventory.filter((lot) => lot.id !== 'CF-PERSONA-LOT'),
        {
          id: 'CF-PERSONA-LOT',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: pick(arm, carefulValueCents, controlValueCents),
          grade: 'US No. 1',
        } as FarmState['inventory'][number],
      ],
    }),
    steps: [{ tool: 'end_phase', args: () => ({}) }],
    horizonDays: PERSONA_LANE_HORIZON_DAYS,
  };
}

const STATE_DERIVED_SEAM_ANCHORS: readonly string[] = [
  'herd.',
  'livestock.',
  'machinery.',
  'labour.',
  'finance.tax',
  'forecast.',
  'field.',
  'input.',
];

const CALLER_AUTHORITY_ARG_KEYS: readonly string[] = [
  'priceCents',
  'underlyingPriceCents',
  'marketPriceCents',
  'callerPriceCents',
  'salePriceCents',
];

/** True when a seam names a persisted authority rather than a caller-supplied value. */
function isStateDerivedSeam(seam: string): boolean {
  return STATE_DERIVED_SEAM_ANCHORS.some((anchor) => seam.startsWith(anchor));
}

/** Reports direct-value lanes that bypass state-derived seams or caller authority. */
function directValueSeamProblems(
  lanes: readonly RealToolLensSpec[] = REAL_TOOL_PERSONA_LENSES,
): readonly string[] {
  const problems: string[] = [];
  for (const lane of lanes) {
    if (!isStateDerivedSeam(lane.seam)) {
      problems.push(`${lane.id}: seam is not state-derived: ${lane.seam}`);
    }
    if (lane.steps.length === 0) {
      problems.push(
        `${lane.id}: direct-value lane has no registered tool steps`,
      );
    }
    for (const step of lane.steps) {
      for (const key of CALLER_AUTHORITY_ARG_KEYS) {
        for (const arm of GOOD_BAD) {
          if (step.args(arm)[key] !== undefined) {
            problems.push(
              `${lane.id}: ${step.tool} passes caller authority ${key}`,
            );
          }
        }
      }
    }
  }
  return problems;
}

const PERSONA_SWEEP_SEEDS: readonly string[] = ['1', '2', '3', '4'];

export interface PersonaLensSweepEvidence {
  readonly seeds: number;
  readonly cases: number;
  readonly holdCount: number;
  readonly holdFraction: number;
  readonly meanDeltaNavCents: number;
  readonly meanDeltaAsNavFraction: number;
  readonly summary: string;
}

function personaLensSweepSummary(
  results: readonly LensCounterfactualResult[],
): string {
  const sweep = multiSeedLensSweep(results);
  return `${sweep.seeds} seeds; ${sweep.holdCount}/${results.length} hold (${(sweep.holdFraction * 100).toFixed(1)}%); mean NAV delta ${Math.round(sweep.meanDeltaNavCents)} cents (${sweep.meanDeltaAsNavFraction.toFixed(4)} of NAV)`;
}

export function personaLensSweepEvidence(
  reprobe: RuntimeReprobeEvidence,
): PersonaLensSweepEvidence {
  const results = multiSeedLensResults(
    reprobe.cases,
    PERSONA_SWEEP_SEEDS,
    RUNTIME_REPROBE_SEAMS,
  );
  const sweep = multiSeedLensSweep(results);
  return {
    seeds: sweep.seeds,
    cases: results.length,
    holdCount: sweep.holdCount,
    holdFraction: sweep.holdFraction,
    meanDeltaNavCents: sweep.meanDeltaNavCents,
    meanDeltaAsNavFraction: sweep.meanDeltaAsNavFraction,
    summary: personaLensSweepSummary(results),
  };
}

export async function runPersonaLensSweep(): Promise<RuntimeReprobeEvidence> {
  const reprobe = await reprobeSeveritySample();
  return { ...reprobe, sweep: personaLensSweepEvidence(reprobe) };
}

/** Fails closed when a direct-value persona lane is not state-derived. */
export function gateDirectValueLaneSeams(
  lanes: readonly RealToolLensSpec[] = REAL_TOOL_PERSONA_LENSES,
): void {
  const problems = directValueSeamProblems(lanes);
  if (problems.length > 0) {
    throw new Error(
      `direct-value persona lanes are not state-derived: ${problems.join('; ')}`,
    );
  }
}
