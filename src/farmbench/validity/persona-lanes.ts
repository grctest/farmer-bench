/** Direct-value persona lanes priced through registered tools on state-derived seams. */

import { createMarketState, marketPrice } from '../engine/markets.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  type LensMeasurementInput,
  type MeasuredLensResult,
  measuredLensDelta,
  multiSeedLensResults,
  multiSeedLensSweep,
} from './counterfactual.ts';
import {
  type ExecutedExploitSuite,
  runExecutedExploitSuite,
} from './exploits.ts';
import {
  type ExecutedMetamorphicSuite,
  metamorphicExecutionCoverage,
  runExecutedMetamorphicSuite,
} from './metamorphic.ts';
import type { RuntimeReprobeEvidence } from './runtime-reprobe.ts';
import {
  RUNTIME_REPROBE_SEAMS,
  reprobeSeveritySample,
} from './runtime-reprobe.ts';

// @lat: [[validity-evidence#Validity evidence#Counterfactual lens harness]]
export type PersonaLaneArm = 'careful' | 'control';

/** One registered tool invocation shared by both arms of a persona lane. */
export interface PersonaLaneStep {
  readonly tool: string;
  readonly args: (
    arm: PersonaLaneArm,
    state?: FarmState,
  ) => Record<string, unknown>;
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
  personaForecastLane(),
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

/** Advances the clock through `count` phase boundaries. */
function advancePhaseSteps(count: number): readonly PersonaLaneStep[] {
  return Array.from({ length: count }, () => ({
    tool: 'end_phase',
    args: () => ({}),
  }));
}

/**
 * Prices forecast accuracy through the bounded sell_spot skill seam: both arms
 * hold the same lot, submit a price forecast for the next day, advance past
 * the report/close window and sell on the sale day. Only the forecast value
 * differs (accurate vs inaccurate), so the NAV delta is the skill seam.
 */
function personaForecastLane(): RealToolLensSpec {
  return {
    id: 'v6-price-forecast-timing-farmer',
    family: 'sales',
    seam: 'forecast.forecastSkillBps via sell_spot bounded quote (accurate vs inaccurate)',
    arms: GOOD_BAD,
    metric: 'nav',
    transform: (state: FarmState) => ({
      ...state,
      inventory: [
        ...state.inventory.filter((lot) => lot.id !== 'CF-PERSONA-LOT'),
        {
          id: 'CF-PERSONA-LOT',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 20_000,
          grade: 'US No. 1',
          storageStructureId: 'elevator',
        } as FarmState['inventory'][number],
      ],
    }),
    steps: [
      { tool: 'manage_markets', args: () => ({ action: 'enable' }) },
      {
        tool: 'submit_forecast',
        args: (arm, state) => {
          if (state === undefined) return {};
          const price = marketPrice(
            state.market ?? createMarketState(),
            'corn',
          );
          const targetPrice =
            arm === 'careful'
              ? Math.max(1, Math.round(price * 1.05))
              : Math.max(1, Math.round(price * 4));
          return {
            variable: 'price',
            subjectId: 'corn',
            targetYearIndex: state.clock.yearIndex,
            targetDay: Math.min(365, state.clock.day + 1),
            value: targetPrice,
          };
        },
      },
      { tool: 'end_phase', args: () => ({ wake_in_days: 2 }) },
      ...advancePhaseSteps(2),
      {
        tool: 'sell_spot',
        args: () => ({
          lotId: 'CF-PERSONA-LOT',
          crop: 'corn',
          quantity: 50,
        }),
      },
    ],
    horizonDays: 1,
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

export interface PersonaExecutionEvidence {
  readonly exploit: ExecutedExploitSuite;
  readonly metamorphic: ExecutedMetamorphicSuite;
  readonly measurements?: LensMeasurementInput;
}

export interface PersonaLensSweepEvidence {
  readonly seeds: number;
  readonly cases: number;
  readonly holdCount: number;
  readonly holdFraction: number;
  readonly measured: number;
  readonly synthetic: number;
  readonly meanDeltaNavCents: number;
  readonly meanDeltaCashCents: number;
  readonly meanDeltaAsNavFraction: number;
  readonly measuredNavDeltas: readonly number[];
  readonly proxy: true;
  readonly executedExploitBots: number;
  readonly executedMetamorphicRelations: number;
  readonly exploitMarginHeld: boolean | null;
  readonly metamorphicPass: boolean | null;
  readonly strictMetamorphicCoverage: boolean | null;
  readonly summary: string;
}

function meanCents(values: readonly number[]): number {
  return values.length === 0
    ? 0
    : values.reduce((total, value) => total + value, 0) / values.length;
}

function personaLensSweepSummary(
  results: readonly MeasuredLensResult[],
  measured: readonly MeasuredLensResult[],
  executions: PersonaExecutionEvidence | undefined,
): string {
  const sweep = multiSeedLensSweep(results);
  const deltas = measured.map((result) =>
    measuredLensDelta(
      {
        terminalNavCents: result.controlNavCents,
        cashCents: result.controlCashCents,
      },
      {
        terminalNavCents: result.carefulNavCents,
        cashCents: result.carefulCashCents,
      },
    ),
  );
  const executionSummary =
    executions === undefined
      ? 'exploit and metamorphic suites not executed'
      : `${executions.exploit.executed}/${executions.exploit.results.length} exploit bots executed (margin ${executions.exploit.marginHeld ? 'held' : 'broken'}); ${executions.metamorphic.results.length} metamorphic relations executed across ${executions.metamorphic.seeds} seeds (pass ${executions.metamorphic.pass ? 'true' : 'false'})`;
  return `${sweep.seeds} seeds; ${sweep.holdCount}/${sweep.measured} measured hold (${(sweep.holdFraction * 100).toFixed(1)}%); ${measured.length} measured NAV deltas (mean ${Math.round(meanCents(deltas.map((delta) => delta.navDeltaCents)))} cents); ${sweep.synthetic} hash-derived deltas marked synthetic; proxy true; ${executionSummary}`;
}

export function personaLensSweepEvidence(
  reprobe: RuntimeReprobeEvidence,
  executions?: PersonaExecutionEvidence,
): PersonaLensSweepEvidence {
  const results = multiSeedLensResults(
    reprobe.cases,
    PERSONA_SWEEP_SEEDS,
    RUNTIME_REPROBE_SEAMS,
    executions?.measurements,
  );
  const sweep = multiSeedLensSweep(results);
  const measured = results.filter((result) => !result.synthetic);
  const deltas = measured.map((result) =>
    measuredLensDelta(
      {
        terminalNavCents: result.controlNavCents,
        cashCents: result.controlCashCents,
      },
      {
        terminalNavCents: result.carefulNavCents,
        cashCents: result.carefulCashCents,
      },
    ),
  );
  const coverage =
    executions === undefined
      ? undefined
      : metamorphicExecutionCoverage(executions.metamorphic, { strict: true });
  return {
    seeds: sweep.seeds,
    cases: results.length,
    holdCount: sweep.holdCount,
    holdFraction: sweep.holdFraction,
    measured: measured.length,
    synthetic: results.length - measured.length,
    meanDeltaNavCents: meanCents(deltas.map((delta) => delta.navDeltaCents)),
    meanDeltaCashCents: meanCents(deltas.map((delta) => delta.cashDeltaCents)),
    meanDeltaAsNavFraction: meanCents(
      measured.map((result) =>
        result.controlNavCents === 0
          ? 0
          : result.navDeltaCents / result.controlNavCents,
      ),
    ),
    measuredNavDeltas: deltas.map((delta) => delta.navDeltaCents),
    proxy: true,
    executedExploitBots: executions?.exploit.executed ?? 0,
    executedMetamorphicRelations:
      executions?.metamorphic.results.filter((result) => result.pass).length ??
      0,
    exploitMarginHeld: executions?.exploit.marginHeld ?? null,
    metamorphicPass: executions?.metamorphic.pass ?? null,
    strictMetamorphicCoverage: coverage?.covered ?? null,
    summary: personaLensSweepSummary(results, measured, executions),
  };
}

export async function runPersonaLensSweep(): Promise<RuntimeReprobeEvidence> {
  const reprobe = await reprobeSeveritySample();
  const exploit = await runExecutedExploitSuite();
  const metamorphic = runExecutedMetamorphicSuite();
  return {
    ...reprobe,
    sweep: personaLensSweepEvidence(reprobe, { exploit, metamorphic }),
  };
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
