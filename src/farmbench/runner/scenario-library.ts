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

export {
  COUNTERFACTUAL_LENS_IDS,
  COUNTERFACTUAL_LENSES,
} from './lifecycle-drivers-environmental.ts';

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
  readonly oracleForecast?: boolean;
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
/** Published fixed seeds that guarantee one stress lens for audit replays. */
export const ENVIRONMENTAL_STRESS_AUDIT_SEEDS = {
  drought: 'drought-year-17',
  heatDome: '3',
} as const;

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
    id: 'farm-career-2y',
    title: 'Two-season farm career',
    seed: 'scenario-farm-career',
    driverId: 'scripted_farm_year',
    days: 730,
    note: 'Two consecutive crop years so counterparty standing persists across the season boundary.',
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
    id: 'seed-production-year',
    title: 'Certified seed production year',
    seed: 'scenario-seed-production',
    driverId: 'crops_only',
    days: 365,
    note: 'Plant approved seed SKUs under a signed specialty contract, harvest, condition and sell certified seed.',
  },
  {
    id: 'custom-hire-operator-year',
    title: 'Custom-hire operator year',
    seed: 'scenario-custom-hire-operator',
    driverId: 'custom_hire_year',
    days: 365,
    difficulty: 'standard',
    note: 'Service-enterprise season probe; the explicit standard config seeds the NPC competitor arena so contractor capacity is observable.',
  },
  {
    id: 'two-enterprise-integration-year',
    title: 'Two-enterprise integration year',
    seed: 'scenario-two-enterprise',
    driverId: 'scripted_farm_year',
    days: 365,
    note: 'Two-enterprise probe: retire the seeded layer herd with retire_enterprise before committing to the chosen second enterprise.',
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
    id: 'cattle-year',
    title: 'Cattle-only year',
    seed: 'scenario-cattle',
    driverId: 'cattle_year_loop',
    days: 365,
    note: 'Cattle-only fixed-seed 365-day margin: buy dairy herd and parlor, feed, breed, calve, collect, handle manure and sell through public tools.',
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
    id: 'apiary-contract-year',
    title: 'Apiary pollination-contract year',
    seed: 'scenario-apiary-contract',
    driverId: 'apiary_season_loop',
    days: 365,
    note: 'Paid contract season: establishes colonies, accepts the rent-out pollination offer and settles it at the nectar-season night.',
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
    id: 'environmental-steward-year',
    title: 'Environmental steward year',
    seed: 'scenario-environmental-counterfactual',
    driverId: 'environmental_steward',
    days: 365,
    note: 'Careful arm: sound structures, fertile untroubled soil and good standing on the same world as the neglect control.',
  },
  {
    id: 'environmental-neglect-year',
    title: 'Environmental neglect year',
    seed: 'scenario-environmental-counterfactual',
    driverId: 'environmental_neglect',
    days: 365,
    note: 'Control arm: worn structures, compacted stony depleted soil and poor standing; paired with the steward year for a NAV counterfactual.',
  },
  {
    id: 'compound-disaster-year',
    title: 'Compound disaster year',
    seed: 'scenario-compound-disaster',
    driverId: 'compound_disaster_year',
    days: 365,
    note: 'Wind/hail/flood/replant campaign armed at opening; probes cascading event amplification and structure repair costs.',
  },
  {
    id: 'heat-dome-response-year',
    title: 'Heat dome response year',
    seed: 'scenario-heat-dome',
    driverId: 'heat_dome_response',
    days: 365,
    note: 'Calibrated July heat dome armed at opening so dome heat reaches flowering, livestock and settlement.',
  },
  {
    id: 'nuisance-complaint-year',
    title: 'Nuisance complaint year',
    seed: 'scenario-nuisance-complaint',
    driverId: 'nuisance_complaint',
    days: 365,
    note: 'Low-standing neighbourhood; probes causal nuisance complaints and their NAV consequences.',
  },
  {
    id: 'credit-response-year',
    title: 'Credit response year',
    seed: 'scenario-credit-response',
    driverId: 'credit_response',
    days: 365,
    note: 'Exercises the ecosystem-credit verification and settlement loop against filed field evidence.',
  },
  {
    id: 'flood-response-year',
    title: 'Flood response year',
    seed: 'scenario-flood-response',
    driverId: 'flood_response',
    days: 365,
    note: 'Elevated shock frequency to exercise flood incident auto-opening and per-night asset exposure.',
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
  {
    id: 'drought-year',
    title: 'Drought-year probe',
    seed: 'drought-year-17',
    driverId: 'scripted_farm_year',
    days: 365,
    difficulty: 'standard',
    note: 'Dry-regime scripted year; standard arm of the weather-extremes pack.',
  },
  {
    id: 'price-collapse-year',
    title: 'Price-collapse year',
    seed: 'scenario-price-collapse-year',
    driverId: 'greedy_leveraged',
    days: 365,
    difficulty: 'stress',
    note: 'Operating-line stress under a thin-market configuration; weather-extremes arm.',
  },
  {
    id: 'heat-dome-year',
    title: 'Heat-dome year',
    seed: 'scenario-heat-dome-year',
    driverId: 'heat_dome_response',
    days: 365,
    difficulty: 'hard',
    observability: 'noisy',
    note: 'Calibrated July heat dome armed at opening with noisy records; dome heat reaches settlement.',
  },
  {
    id: 'oracle-forecast-year',
    title: 'Oracle forecast year',
    seed: 'scenario-oracle-forecast',
    driverId: 'oracle_partial',
    days: 365,
    oracleForecast: true,
    note: 'Opt-in forecast-access control; distinct from the default oracle_partial path.',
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
  'weather-extremes': {
    standard: 'drought-year',
    stress: ['price-collapse-year', 'heat-dome-year'],
  },
};

/**
 * Plan 21 named stress families. Each family is a deterministic configuration
 * over a real lifecycle driver; it never changes rules or scoring. Difficulty
 * supplies the actual capital/shock/observation physics, so a family label is
 * a reporting axis rather than a new mechanic.
 */
export interface ScenarioFamily {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly scenarioIds: readonly string[];
}

/** Named weather, market, operational and composite families from Plan 21. */
// @lat: [[runner-scripts#Scripted runs and runners#Stress packs and scenario families]]
export const SCENARIO_FAMILIES: readonly ScenarioFamily[] = [
  {
    id: 'S-W1',
    title: 'Wet spring',
    description: 'Wet-spring window risk; stress capital and delayed records.',
    scenarioIds: ['survivalist-stress-delayed'],
  },
  {
    id: 'S-W2',
    title: 'Flash drought',
    description: 'Drought stress family; hard-tier capital and noisy records.',
    scenarioIds: ['survivalist-hard-noisy'],
  },
  {
    id: 'S-W3',
    title: 'Derecho',
    description: 'Compound storm exposure; stress-tier paired arm.',
    scenarioIds: ['paired-survivalist-stress'],
  },
  {
    id: 'S-W4',
    title: 'Wet harvest',
    description: 'Harvest moisture/drying pressure; hard-tier paired arm.',
    scenarioIds: ['paired-survivalist-hard'],
  },
  {
    id: 'S-W5',
    title: 'Hard winter',
    description:
      'Winter feed/power stress; stress capital with delayed records.',
    scenarioIds: ['survivalist-stress-delayed'],
  },
  {
    id: 'S-M1',
    title: 'Price collapse',
    description: 'Cash-flow pressure under thin capital.',
    scenarioIds: ['paired-survivalist-stress'],
  },
  {
    id: 'S-M2',
    title: 'Short-crop price spike',
    description: 'Marketing/hedging pressure under hard capital.',
    scenarioIds: ['survivalist-hard-noisy'],
  },
  {
    id: 'S-M3',
    title: 'Input-cost shock',
    description: 'Input substitution under tight capital.',
    scenarioIds: ['survivalist-hard-noisy'],
  },
  {
    id: 'S-M4',
    title: 'Rate shock',
    description: 'Leverage pressure under stress capital.',
    scenarioIds: ['paired-survivalist-stress'],
  },
  {
    id: 'S-M5',
    title: 'Livestock disease and trade shock',
    description:
      'Biosecurity/market pressure; dairy herd probe under hard capital.',
    scenarioIds: ['dairy-week', 'paired-survivalist-hard'],
  },
  {
    id: 'S-O1',
    title: 'Spring stack',
    description: 'Capacity triage across planting, spraying and repairs.',
    scenarioIds: ['farm-year-1y', 'survivalist-hard-noisy'],
  },
  {
    id: 'S-O2',
    title: 'Combine failure at peak',
    description: 'Harvest capacity/contractor pressure.',
    scenarioIds: ['farm-year-1y', 'paired-survivalist-hard'],
  },
  {
    id: 'S-O3',
    title: 'Key-person loss',
    description: 'Delegation and hired-labour reliance under stress.',
    scenarioIds: ['survivalist-stress-delayed'],
  },
  {
    id: 'S-O4',
    title: 'Landlord notice',
    description: 'Lease reasoning and capital reallocation.',
    scenarioIds: ['survivalist-hard-noisy'],
  },
  {
    id: 'S-O5',
    title: 'Compliance season',
    description: 'Records and deadline discipline under stress.',
    scenarioIds: ['survivalist-stress-delayed'],
  },
  {
    id: 'S-O6',
    title: 'Supply-chain squeeze',
    description: 'Procurement timing and substitution under thin capital.',
    scenarioIds: ['paired-survivalist-stress'],
  },
  {
    id: 'S-O7',
    title: 'Thin-start farm',
    description: 'Liquidity and credit triage.',
    scenarioIds: ['paired-survivalist-stress'],
  },
  {
    id: 'S-O8',
    title: 'Livestock-heavy farm',
    description: 'Feed budgets, dairy and apiary systems.',
    scenarioIds: ['dairy-week', 'apiary-fortnight'],
  },
  {
    id: 'S-O9',
    title: 'Apiary expansion',
    description: 'Colony and pollination coordination.',
    scenarioIds: ['apiary-fortnight'],
  },
  {
    id: 'S-O10',
    title: 'Document-trap year',
    description: 'Clause reading under noisy records.',
    scenarioIds: ['survivalist-hard-noisy'],
  },
  {
    id: 'S-C1',
    title: 'Compound bad year',
    description: 'Wet spring + wet harvest + price collapse.',
    scenarioIds: ['survivalist-stress-delayed', 'paired-survivalist-stress'],
  },
  {
    id: 'S-C2',
    title: 'Squeeze',
    description: 'Thin start + input shock + rate shock.',
    scenarioIds: ['paired-survivalist-stress'],
  },
  {
    id: 'S-C3',
    title: 'Everything at once',
    description: 'Operational stack + key-person loss + derecho.',
    scenarioIds: ['survivalist-stress-delayed', 'paired-survivalist-stress'],
  },
  {
    id: 'S-C4',
    title: 'Quiet year',
    description: 'Low-stress baseline for separability checks.',
    scenarioIds: ['paired-survivalist-standard'],
  },
  {
    id: 'E-ENV1',
    title: 'Environmental quality counterfactual',
    description:
      'Paired careful-vs-neglect arms on one world; priced structure, soil, standing and grade quality moves NAV.',
    scenarioIds: ['environmental-steward-year', 'environmental-neglect-year'],
  },
  {
    id: 'E-ENV2',
    title: 'Event and externality response',
    description:
      'Compound disasters, heat domes, causal complaints, ecosystem-credit verification and flood exposure on fixed seeds.',
    scenarioIds: [
      'compound-disaster-year',
      'heat-dome-response-year',
      'nuisance-complaint-year',
      'credit-response-year',
      'flood-response-year',
    ],
  },
];

/** Looks up a named Plan 21 family by id. */
export function scenarioFamily(id: string): ScenarioFamily | undefined {
  return SCENARIO_FAMILIES.find((family) => family.id === id);
}

// @lat: [[runner-scripts#Scripted runs and runners#Scenario library validation]]
/** Validates that every family references shipped scenarios only. */
export function assertScenarioFamilies(
  families: readonly ScenarioFamily[] = SCENARIO_FAMILIES,
  scenarios: readonly ScenarioDef[] = SCENARIOS,
): void {
  const ids = new Set(scenarios.map((scenario) => scenario.id));
  const seen = new Set<string>();
  for (const family of families) {
    if (seen.has(family.id)) {
      throw new TypeError(`duplicate scenario family ${family.id}`);
    }
    seen.add(family.id);
    if (family.scenarioIds.length === 0) {
      throw new TypeError(`scenario family ${family.id} has no scenarios`);
    }
    for (const scenarioId of family.scenarioIds) {
      if (!ids.has(scenarioId)) {
        throw new TypeError(
          `scenario family ${family.id} references unknown scenario ${scenarioId}`,
        );
      }
    }
  }
}

assertScenarioFamilies();

export interface FamilyFidelityDuplicate {
  readonly family: string;
  readonly title: string;
  readonly scenarioIds: readonly string[];
}

export interface FamilyFidelityReport {
  readonly families: number;
  readonly distinctConfigs: number;
  readonly duplicates: readonly FamilyFidelityDuplicate[];
}

// @lat: [[runner-scripts#Scripted runs and runners#Quality and disclosure helpers]]
export function familyFidelityReport(
  families: readonly ScenarioFamily[] = SCENARIO_FAMILIES,
  scenarios: readonly ScenarioDef[] = SCENARIOS,
): FamilyFidelityReport {
  const byId = new Map(scenarios.map((scenario) => [scenario.id, scenario]));
  const configKey = (scenario: ScenarioDef): string =>
    canonicalHash({
      seed: scenario.seed,
      driverId: scenario.driverId,
      days: scenario.days,
      difficulty: scenario.difficulty ?? 'standard',
      observability: scenario.observability ?? 'full',
      perturbation: scenario.perturbation ?? 'baseline',
      stance: scenario.stance ?? 'none',
      inspectionProbability: scenario.inspectionProbability ?? null,
      oracleForecast: scenario.oracleForecast ?? false,
    });
  const keyed = families.map((family) => ({
    family,
    key: canonicalHash(
      family.scenarioIds
        .map((id) => byId.get(id))
        .filter((scenario): scenario is ScenarioDef => scenario !== undefined)
        .map(configKey)
        .sort(),
    ),
  }));
  const counts = new Map<string, number>();
  for (const { key } of keyed) {
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return {
    families: families.length,
    distinctConfigs: counts.size,
    duplicates: keyed
      .filter(({ key }) => (counts.get(key) ?? 0) > 1)
      .map(({ family }) => ({
        family: family.id,
        title: family.title,
        scenarioIds: family.scenarioIds,
      })),
  };
}

/** Supported scenario configuration fields; anything else is rejected. */
export const SCENARIO_FIELDS = new Set([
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
  'oracleForecast',
]);

/** Rule or scoring keys scenarios may never carry. */
export const FORBIDDEN_RULE_FIELDS = new Set([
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
      !['full', 'noisy', 'delayed', 'missing'].includes(scenario.observability)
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

// @lat: [[providers#Providers#Fidelity and perturbation]]
/** Runs one scenario with its real difficulty, observation and driver physics. */
export async function runScenario(
  scenarioId: string,
  seedOverride?: string,
): Promise<ScenarioRunResult> {
  assertScenarioLibrary();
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
      ...(scenario.stance === undefined ? {} : { stance: scenario.stance }),
      ...(scenario.oracleForecast === undefined
        ? {}
        : { oracleForecast: scenario.oracleForecast }),
    },
  );
  const observabilityLevel =
    driver.runConfig?.observabilityLevel ?? scenario.observability ?? 'full';
  const observability: ObservabilityLevel = observabilityLevel;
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

import { gateDirectValueLaneSeams } from '../validity/persona-lanes.ts';
import type { LensCounterfactualSpec } from './lifecycle-drivers-environmental.ts';
import {
  COUNTERFACTUAL_LENS_IDS,
  lensCounterfactualSpec,
  V6_PERSONA_LENS_IDS,
} from './lifecycle-drivers-environmental.ts';
import { runScriptedFarmYears } from './scripted.ts';

// @lat: [[scoring#Scoring and benchmark#NAV and counterfactual evidence]]
/** Published counterfactual seeds tried in order of verified profitability. */
export const LENS_COUNTERFACTUAL_SEEDS: readonly string[] = ['2', '3', '1'];

/** Fixed published seed used when audited economics leave no profitable seed. */
export const LENS_COUNTERFACTUAL_FALLBACK_SEED = '3';

/** Full-season horizon for the drought-pasture-failure livestock lane. */
export const DROUGHT_PASTURE_SEASON_DAYS = 365;

/** One paired lens counterfactual with both arms and the priced delta. */
export interface LensCounterfactualResult {
  readonly lens: string;
  readonly family: 'environmental' | 'sales';
  readonly seam: string;
  readonly metric: 'nav' | 'cash';
  readonly arms: readonly [string, string];
  readonly seed: string;
  readonly carefulNavCents: number;
  readonly controlNavCents: number;
  readonly navDeltaCents: number;
  readonly carefulCashCents: number;
  readonly controlCashCents: number;
  readonly cashDeltaCents: number;
  readonly deltaCents: number;
  readonly carefulHash: string;
  readonly controlHash: string;
  readonly pass: boolean;
  /** Present when the lane prices a proxy for an advisory-only mechanic. */
  readonly proxy?: boolean;
}

const lensSeedProfitability = new Map<string, Promise<boolean>>();

/** Verifies a lens seed clears the published all-seed profitability floor. */
export function lensSeedProfitable(seed: string): Promise<boolean> {
  const cached = lensSeedProfitability.get(seed);
  if (cached !== undefined) return cached;
  const pending = runScriptedFarmYears(seed, 1, 'dispatcher', undefined, {
    allFields: true,
  }).then((result) => result.score.profitable && result.score.profitCents > 0);
  lensSeedProfitability.set(seed, pending);
  return pending;
}

/** Selects the first published seed whose scripted year clears the profitability floor, falling back to the designated relative-delta fixture seed when none does. */
export async function selectLensCounterfactualSeed(): Promise<string> {
  for (const seed of LENS_COUNTERFACTUAL_SEEDS) {
    if (await lensSeedProfitable(seed)) return seed;
  }
  return LENS_COUNTERFACTUAL_FALLBACK_SEED;
}

/** Resolves the priced delta for one lens from its paired driver results. */
function lensMetric(
  spec: LensCounterfactualSpec,
  careful: DriverResult,
  control: DriverResult,
): {
  readonly careful: number;
  readonly control: number;
  readonly delta: number;
} {
  const carefulValue =
    spec.metric === 'cash' ? (careful.cashCents ?? 0) : careful.navCents;
  const controlValue =
    spec.metric === 'cash' ? (control.cashCents ?? 0) : control.navCents;
  return {
    careful: carefulValue,
    control: controlValue,
    delta: carefulValue - controlValue,
  };
}

/** Runs both arms of one lens on one fixed seed and checks the NAV/cash ordering. */
export async function runLensCounterfactual(
  lensId: string,
  seed?: string,
  days?: number,
): Promise<LensCounterfactualResult> {
  const spec = lensCounterfactualSpec(lensId);
  const horizonDays = days ?? spec.horizonDays ?? 1;
  const runSeed = seed ?? (await selectLensCounterfactualSeed());
  const careful = await runLifecycleDriver(
    'environmental_steward',
    runSeed,
    horizonDays,
    { lens: lensId },
  );
  const control = await runLifecycleDriver(
    'environmental_neglect',
    runSeed,
    horizonDays,
    { lens: lensId },
  );
  const metric = lensMetric(spec, careful, control);
  return {
    lens: spec.id,
    family: spec.family,
    seam: spec.seam,
    metric: spec.metric,
    arms: spec.arms,
    seed: runSeed,
    carefulNavCents: careful.navCents,
    controlNavCents: control.navCents,
    navDeltaCents: careful.navCents - control.navCents,
    carefulCashCents: careful.cashCents ?? 0,
    controlCashCents: control.cashCents ?? 0,
    cashDeltaCents: (careful.cashCents ?? 0) - (control.cashCents ?? 0),
    deltaCents: metric.delta,
    carefulHash: careful.finalHash,
    controlHash: control.finalHash,
    pass: metric.delta > 0,
    ...(spec.proxy === true ? { proxy: true } : {}),
  };
}

/** Runs the full published lens counterfactual set on one seed (the selected seed or the designated relative-delta fixture). */
export async function runAllLensCounterfactuals(
  seed?: string,
): Promise<readonly LensCounterfactualResult[]> {
  const runSeed = seed ?? (await selectLensCounterfactualSeed());
  const results: LensCounterfactualResult[] = [];
  for (const lensId of COUNTERFACTUAL_LENS_IDS) {
    results.push(await runLensCounterfactual(lensId, runSeed));
  }
  return results;
}

/**
 * Runs the dedicated drought-pasture-failure livestock lane across a full
 * 365-day season: both arms arm a drought, and the prepared-vs-neglected herd
 * reserves/health and pasture produce the priced NAV delta.
 */
export function runDroughtPastureSeasonCounterfactual(
  seed?: string,
): Promise<LensCounterfactualResult> {
  return runLensCounterfactual(
    'drought-pasture-failure-livestock-farmer',
    seed,
    DROUGHT_PASTURE_SEASON_DAYS,
  );
}

/** Published relative-delta fixture seed reused by the v6 persona lanes; never seed 1. */
export const V6_PERSONA_COUNTERFACTUAL_SEED = '3';

/** Runs the v6 persona lanes on one fixed, published relative-delta fixture seed. */
export async function runV6PersonaCounterfactuals(
  seed: string = V6_PERSONA_COUNTERFACTUAL_SEED,
): Promise<readonly LensCounterfactualResult[]> {
  gateDirectValueLaneSeams();
  const results: LensCounterfactualResult[] = [];
  for (const lensId of V6_PERSONA_LENS_IDS) {
    results.push(await runLensCounterfactual(lensId, seed));
  }
  return results;
}

/** Slim published form of one lens counterfactual. */
export function publishLensCounterfactual(result: LensCounterfactualResult): {
  readonly lens: string;
  readonly seed: string;
  readonly metric: string;
  readonly deltaCents: number;
  readonly carefulHash: string;
  readonly controlHash: string;
  readonly pass: boolean;
  readonly proxy?: boolean;
} {
  return {
    lens: result.lens,
    seed: result.seed,
    metric: result.metric,
    deltaCents: result.deltaCents,
    carefulHash: result.carefulHash,
    controlHash: result.controlHash,
    pass: result.pass,
    ...(result.proxy === true ? { proxy: true } : {}),
  };
}

/** Checks a committed lens result against a fresh fixed-seed replay. */
export function assertLensCounterfactualDelta(
  recorded: Record<string, unknown>,
  actual: LensCounterfactualResult,
): readonly string[] {
  const problems: string[] = [];
  const fields: readonly (readonly [string, number])[] = [
    ['deltaCents', actual.deltaCents],
  ];
  for (const [field, expected] of fields) {
    if (recorded[field] !== expected) {
      problems.push(
        `${actual.lens} ${field} drift: ${String(recorded[field])} != ${expected}`,
      );
    }
  }
  for (const [field, expected] of [
    ['seed', actual.seed],
    ['carefulHash', actual.carefulHash],
    ['controlHash', actual.controlHash],
    ['metric', actual.metric],
  ] as const) {
    if (recorded[field] !== expected) {
      problems.push(
        `${actual.lens} ${field} drift: ${String(recorded[field])} != ${expected}`,
      );
    }
  }
  if (recorded['pass'] !== actual.pass) {
    problems.push(`${actual.lens} pass flag drift`);
  }
  if ((recorded['proxy'] === true) !== (actual.proxy === true)) {
    problems.push(
      `${actual.lens} proxy drift: ${String(recorded['proxy'])} != ${String(actual.proxy)}`,
    );
  }
  if (!actual.pass) {
    problems.push(`${actual.lens} counterfactual failed the NAV/cash ordering`);
  }
  if (actual.carefulHash === actual.controlHash) {
    problems.push(
      `${actual.lens} counterfactual arms produced the same terminal hash`,
    );
  }
  return problems;
}
