/** Defines the scenario library: seeds, drivers, horizons, and loader guards. */
import { DETECTION_SWEEP_PROBABILITIES } from './detection-sweep.ts';
import {
  LIFECYCLE_DRIVERS,
  type LifecycleDriverId,
} from './lifecycle-drivers.ts';
import { isStance, type Stance } from './stance.ts';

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
  /** Difficulty tier label; the engine reads no difficulty physics. */
  readonly difficulty?: 'standard' | 'hard' | 'stress';
  /** Information-fidelity label; the engine reads no observability physics. */
  readonly observability?: 'full' | 'noisy' | 'delayed';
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
  ...detectionSweepScenarios(),
];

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
  }
}
