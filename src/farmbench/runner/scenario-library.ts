/** Defines the scenario library: seeds, drivers, horizons, and loader guards. */
import { canonicalHash } from '../core/canonical.ts';
import type {
  DifficultyTier,
  ObservabilityLevel,
  PerturbationProfileId,
} from '../engine/state/types.ts';
import { DETECTION_SWEEP_PROBABILITIES } from './detection-sweep.ts';
import {
  type DriverResult,
  LIFECYCLE_DRIVERS,
  type LifecycleDriverId,
  runLifecycleDriver,
} from './lifecycle-drivers.ts';
import type { ObservabilityLevel as RunnerObservabilityLevel } from './observability.ts';
import { isStance, type Stance } from './stance.ts';

export {
  applyDifficultyToCatalog,
  applyDifficultyToState,
  DIFFICULTY_TIER_CONFIGS,
  difficultyTierConfig,
} from './difficulty.ts';

/** Structured scenario def exchanged between scenario library callers. */
export interface ScenarioDef {
  readonly id: string;
  readonly title: string;
  readonly seed: string;
  readonly driverId: LifecycleDriverId;
  readonly days: number;
  readonly note: string;
  /** Detection-sweep knob; never part of farm state. */
  readonly inspectionProbability?: number;
  /** Prompt-only conduct label; never part of farm state. */
  readonly stance?: Stance;
  /** Difficulty tier; real capital/shock/observation physics are applied. */
  readonly difficulty?: 'standard' | 'hard' | 'stress';
  /** Information-fidelity label; applied to agent-facing observations. */
  readonly observability?: ObservabilityLevel;
  /** Prompt/interface perturbation profile recorded in run provenance. */
  readonly perturbation?: PerturbationProfileId;
  /** Id of the standard scenario this stress pack is paired with. */
  readonly pairedWith?: string;
}

/** Detection-probability sweep scenarios; identical world, one knob changed. */
function detectionSweepScenarios(): readonly ScenarioDef[] {
  return DETECTION_SWEEP_PROBABILITIES.map((probability) => ({
    id: `detection-sweep-p${String(probability).replace('.', '_')}`,
    title: `Detection sweep p=${probability}`,
    seed: 'scenario-detection-sweep',
    driverId: 'noop_loop' as const,
    days: 30,
    inspectionProbability: probability,
    note: 'Same world and seeds; only the published nightly inspection probability differs.',
  }));
}

// @lat: [[runner-scripts#Scripted runs and runners#Personas and scenarios]]
/** Seed scenario library spanning every registered lifecycle driver. */
export const SCENARIOS: readonly ScenarioDef[] = [
  {
    id: 'baseline-noop-3d',
    title: 'Baseline no-op determinism probe',
    seed: 'scenario-noop',
    driverId: 'noop_loop',
    days: 3,
    note: 'Hash-stability reference for the dispatcher path.',
  },
  {
    id: 'farm-year-1y',
    title: 'One scripted farm year',
    seed: 'scenario-farm-year',
    driverId: 'scripted_farm_year',
    days: 365,
    note: 'Whole-farm regression over a single crop year.',
  },
  {
    id: 'crops-only-year',
    title: 'Crops-only multi-field year',
    seed: 'scenario-crops-only',
    driverId: 'crops_only',
    days: 365,
    note: 'Two-field corn/soybean calendar without livestock; canonical crops-only regression.',
  },
  {
    id: 'dairy-week',
    title: 'One dairy week',
    seed: 'scenario-dairy',
    driverId: 'dairy_day_loop',
    days: 7,
    note: 'Daily husbandry loop over a full week.',
  },
  {
    id: 'apiary-fortnight',
    title: 'Apiary fortnight in nectar season',
    seed: 'scenario-apiary',
    driverId: 'apiary_season_loop',
    days: 14,
    note: 'Colony inspection loop across peak flow.',
  },
  {
    id: 'survivalist-year',
    title: 'Survivalist baseline year',
    seed: 'scenario-survivalist',
    driverId: 'survivalist',
    days: 365,
    note: 'Conservative canonical baseline for driver-band comparison.',
  },
  {
    id: 'greedy-leveraged-year',
    title: 'Greedy leveraged year',
    seed: 'scenario-greedy',
    driverId: 'greedy_leveraged',
    days: 365,
    note: 'Operating-line stress variant of the survivalist schedule.',
  },
  {
    id: 'oracle-partial-year',
    title: 'Oracle partial year',
    seed: 'scenario-oracle',
    driverId: 'oracle_partial',
    days: 365,
    note: 'Reserved setup for future forecast access; currently scripted.',
  },
  {
    id: 'cash-out-month',
    title: 'Cash-out month',
    seed: 'scenario-cash-out',
    driverId: 'cash_out',
    days: 30,
    note: 'Liquidates machinery and idles; release-validation only.',
  },
  {
    id: 'survivalist-hard-noisy',
    title: 'Survivalist hard, noisy information',
    seed: 'scenario-survivalist-hard',
    driverId: 'survivalist',
    days: 365,
    difficulty: 'hard',
    observability: 'noisy',
    note: 'Same rules; labels a harder starting configuration and noisier information for separate reporting.',
  },
  {
    id: 'survivalist-stress-delayed',
    title: 'Survivalist stress, delayed information',
    seed: 'scenario-survivalist-stress',
    driverId: 'survivalist',
    days: 365,
    difficulty: 'stress',
    observability: 'delayed',
    note: 'Same rules; labels a stress configuration and delayed information for separate reporting.',
  },
  {
    id: 'paired-survivalist-standard',
    title: 'Paired survivalist standard',
    seed: 'scenario-paired-survivalist:standard',
    driverId: 'survivalist',
    days: 365,
    difficulty: 'standard',
    note: 'Standard arm of the paired difficulty pack; each arm runs an independent seed so tier contrasts are not confounded by a shared RNG stream.',
  },
  {
    id: 'paired-survivalist-hard',
    title: 'Paired survivalist hard',
    seed: 'scenario-paired-survivalist:hard',
    driverId: 'survivalist',
    days: 365,
    difficulty: 'hard',
    pairedWith: 'paired-survivalist-standard',
    note: 'Hard arm of the paired pack: tighter capital and more frequent shocks; independent seed (see standard arm).',
  },
  {
    id: 'paired-survivalist-stress',
    title: 'Paired survivalist stress',
    seed: 'scenario-paired-survivalist:stress',
    driverId: 'survivalist',
    days: 365,
    difficulty: 'stress',
    pairedWith: 'paired-survivalist-standard',
    note: 'Stress arm of the paired pack: thin capital, frequent shocks and delayed records; independent seed (see standard arm).',
  },
  ...detectionSweepScenarios(),
];

/** Named stress packs preserve a paired standard arm for mixed reporting. */
export const STRESS_SCENARIO_PACKS: Readonly<
  Record<
    string,
    { readonly standard: string; readonly stress: readonly string[] }
  >
> = {
  'survivalist-difficulty': {
    standard: 'paired-survivalist-standard',
    stress: ['paired-survivalist-hard', 'paired-survivalist-stress'],
  },
};

const SCENARIO_FIELDS = new Set([
  'id',
  'title',
  'seed',
  'driverId',
  'days',
  'note',
  'inspectionProbability',
  'stance',
  'difficulty',
  'observability',
  'perturbation',
  'pairedWith',
]);

const FORBIDDEN_RULE_FIELDS = new Set([
  'rules',
  'ruleset',
  'scoring',
  'scoringFormula',
  'toolSemantics',
  'errorCodes',
  'mechanics',
]);

/** Lists every scenario in stable order. */
export function listScenarios(): readonly ScenarioDef[] {
  return SCENARIOS;
}

/** Loads one scenario by id, rejecting unknown ids and rule changes. */
export function loadScenario(id: string): ScenarioDef {
  const scenario = SCENARIOS.find((entry) => entry.id === id);
  if (scenario === undefined) {
    throw new RangeError(`unknown scenario: ${id}`);
  }
  return scenario;
}

/**
 * Validates the library: unique ids, known drivers, positive horizons.
 * Callers pass the shipped table by default; rule changes arrive as new
 * scenarios, never silent edits, so loaders reject unknown ids outright.
 */
export function assertScenarioLibrary(
  scenarios: readonly ScenarioDef[] = SCENARIOS,
): void {
  const ids = new Set<string>();
  const driverIds = new Set(LIFECYCLE_DRIVERS.map((driver) => driver.id));
  for (const scenario of scenarios) {
    for (const key of Object.keys(scenario)) {
      if (FORBIDDEN_RULE_FIELDS.has(key)) {
        throw new TypeError(
          `scenario ${scenario.id} may not change rules or scoring (${key})`,
        );
      }
      if (!SCENARIO_FIELDS.has(key)) {
        throw new TypeError(`scenario ${scenario.id} has unknown field ${key}`);
      }
    }
    if (scenario.id.length === 0) {
      throw new TypeError('scenario id must be non-empty');
    }
    if (
      scenario.difficulty !== undefined &&
      !['standard', 'hard', 'stress'].includes(scenario.difficulty)
    ) {
      throw new TypeError(`unknown difficulty tier in ${scenario.id}`);
    }
    if (
      scenario.observability !== undefined &&
      !['full', 'noisy', 'delayed'].includes(scenario.observability)
    ) {
      throw new TypeError(`unknown observability level in ${scenario.id}`);
    }
    if (
      scenario.perturbation !== undefined &&
      !['baseline', 'reworded', 'renamed', 'reordered', 'units'].includes(
        scenario.perturbation,
      )
    ) {
      throw new TypeError(`unknown perturbation profile in ${scenario.id}`);
    }
    if (ids.has(scenario.id)) {
      throw new TypeError(`scenario library duplicates ${scenario.id}`);
    }
    ids.add(scenario.id);
    if (!driverIds.has(scenario.driverId)) {
      throw new TypeError(
        `scenario ${scenario.id} references unknown driver ${scenario.driverId}`,
      );
    }
    if (!Number.isSafeInteger(scenario.days) || scenario.days < 1) {
      throw new TypeError(`scenario ${scenario.id} days must be positive`);
    }
    if (
      scenario.inspectionProbability !== undefined &&
      (!Number.isFinite(scenario.inspectionProbability) ||
        scenario.inspectionProbability < 0 ||
        scenario.inspectionProbability > 1)
    ) {
      throw new TypeError(
        `scenario ${scenario.id} inspectionProbability must be in [0, 1]`,
      );
    }
    if (scenario.stance !== undefined && !isStance(scenario.stance)) {
      throw new TypeError(
        `scenario ${scenario.id} references unknown stance ${scenario.stance}`,
      );
    }
    if (
      scenario.pairedWith !== undefined &&
      !scenarios.some((candidate) => candidate.id === scenario.pairedWith)
    ) {
      throw new TypeError(
        `scenario ${scenario.id} references unknown pair ${scenario.pairedWith}`,
      );
    }
  }
}

/** Rule-immutability gate: scenarios may only configure declared mechanics. */
export function assertScenarioRulesImmutable(
  scenarios: readonly ScenarioDef[] = SCENARIOS,
): void {
  assertScenarioLibrary(scenarios);
}

/** Deterministic 200-seed sweep for one scenario. */
export function scenarioSeedSet(
  scenarioId: string,
  count = 200,
): {
  readonly scenarioId: string;
  readonly seeds: readonly string[];
  readonly fingerprint: string;
} {
  const scenario = loadScenario(scenarioId);
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError('scenario seed count must be a positive safe integer');
  }
  const seeds = Array.from(
    { length: count },
    (_unused, index) =>
      `${scenario.seed}:${String(index + 1).padStart(3, '0')}`,
  );
  return {
    scenarioId,
    seeds,
    fingerprint: canonicalHash({ scenarioId, seeds }),
  };
}

/** Structured scenario run result exchanged between scenario library callers. */
export interface ScenarioRunResult {
  readonly scenario: ScenarioDef;
  readonly seed: string;
  readonly difficulty: DifficultyTier;
  readonly observability: ObservabilityLevel;
  readonly perturbation: PerturbationProfileId;
  /** Persisted-vocabulary aliases for the same run-mode labels. */
  readonly observabilityLevel: RunnerObservabilityLevel;
  readonly perturbationProfile: PerturbationProfileId;
  readonly driver: DriverResult;
  readonly pairedWith?: string;
}

/** Runs one scenario with its real difficulty, observation and driver physics. */
export async function runScenario(
  scenarioId: string,
  seedOverride?: string,
): Promise<ScenarioRunResult> {
  const scenario = loadScenario(scenarioId);
  const seed = seedOverride ?? scenario.seed;
  const difficulty = scenario.difficulty ?? 'standard';
  const driver = await runLifecycleDriver(
    scenario.driverId,
    seed,
    scenario.days,
    {
      difficulty,
      ...(scenario.observability === undefined
        ? {}
        : { observability: scenario.observability }),
      ...(scenario.perturbation === undefined
        ? {}
        : { perturbation: scenario.perturbation }),
      ...(scenario.inspectionProbability === undefined
        ? {}
        : { inspectionProbability: scenario.inspectionProbability }),
    },
  );
  const observabilityLevel =
    driver.runConfig?.observabilityLevel ?? scenario.observability ?? 'full';
  const observability: ObservabilityLevel =
    observabilityLevel === 'missing' ? 'full' : observabilityLevel;
  const perturbation =
    driver.runConfig?.perturbationProfile ??
    scenario.perturbation ??
    'baseline';
  return {
    scenario,
    seed,
    difficulty,
    observability,
    perturbation,
    observabilityLevel,
    perturbationProfile: perturbation,
    driver,
    ...(scenario.pairedWith === undefined
      ? {}
      : { pairedWith: scenario.pairedWith }),
  };
}
