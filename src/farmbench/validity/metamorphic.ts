/** Aggregates the enumerated metamorphic relations across engine domains. */

import {
  moistureCoupledHarvestLossPct,
  vaporPressureDeficitKpa,
} from '../engine/harvest-moisture.ts';
import { overstockingConditionPenalty } from '../engine/housing-grazing.ts';
import {
  feedConversionGainKg,
  milkResponseToFeedKg,
} from '../engine/livestock-breeding.ts';
import { wetSpringRetention } from '../engine/nutrient-timing.ts';
import { gddForDay } from '../engine/phenology.ts';
import {
  DEFAULT_TILE_SYSTEM,
  drainedWaterloggingFactor,
} from '../engine/tile-drainage.ts';
import {
  frostKillFactor,
  lodgingLossFactor,
  plantingDateYieldFactor,
} from '../engine/timing-curves.ts';
import { roundTripNetCents } from '../engine/transaction-friction.ts';
import { assertMetamorphicContractPinned } from './coverage-pin.ts';

/** Structured metamorphic relation exchanged between metamorphic callers. */
export interface MetamorphicRelation {
  readonly id: string;
  readonly title: string;
  readonly check: () => boolean;
}

/** Structured metamorphic result exchanged between metamorphic callers. */
export interface MetamorphicResult {
  readonly id: string;
  readonly pass: boolean;
  readonly error: string | null;
}

/** Warming never reduces daily GDD. */
function gddWarming(): boolean {
  return (
    gddForDay(10, 12, 20) <= gddForDay(10, 14, 24) &&
    gddForDay(10, 14, 24) <= gddForDay(10, 16, 30)
  );
}

/** The optimum planting day yields factor 1 and beats late planting. */
function plantingOptimum(): boolean {
  return (
    plantingDateYieldFactor('corn', 121) === 1 &&
    plantingDateYieldFactor('corn', 200) < 1
  );
}

/** Less feed never raises milk; zero feed yields zero milk. */
function feedMilkMonotone(): boolean {
  return (
    milkResponseToFeedKg(0, 10, 30) === 0 &&
    milkResponseToFeedKg(5, 10, 30) < milkResponseToFeedKg(10, 10, 30)
  );
}

/** More feed never yields less gain at a fixed conversion ratio. */
function feedGainMonotone(): boolean {
  return feedConversionGainKg(10, 6) < feedConversionGainKg(20, 6);
}

/** Every buy-then-sell round trip loses expected value. */
function roundTripNonPositive(): boolean {
  const probes = [
    {
      quantity: 1,
      buyAskUnitCents: 500,
      sellBidUnitCents: 500,
      feeBps: 0,
      slippageBps: 0,
    },
    {
      quantity: 10,
      buyAskUnitCents: 500,
      sellBidUnitCents: 495,
      feeBps: 50,
      slippageBps: 20,
    },
    {
      quantity: 100,
      buyAskUnitCents: 1200,
      sellBidUnitCents: 1190,
      feeBps: 100,
      slippageBps: 50,
    },
  ];
  return probes.every((probe) => roundTripNetCents(probe) <= 0);
}

/** Drained land scores at least as well as the same undrained field. */
function drainedRelief(): boolean {
  const drained = {
    acres: 40,
    tileInstalled: true,
    tile: { ...DEFAULT_TILE_SYSTEM },
    wetSpotFraction: 0,
    waterwayFraction: 0,
  };
  const undrained = { ...drained, tileInstalled: false };
  return [0.86, 0.92, 1].every(
    (wfsp) =>
      drainedWaterloggingFactor(wfsp, drained) >=
      drainedWaterloggingFactor(wfsp, undrained),
  );
}

/** Milder frost nights kill less than harder frosts. */
function frostMonotone(): boolean {
  return frostKillFactor(-2, -5, true) >= frostKillFactor(-8, -5, true);
}

/** More lodging keeps less yield. */
function lodgingMonotone(): boolean {
  return lodgingLossFactor(10) > lodgingLossFactor(50);
}

/** VPD rises with temperature and falls with humidity. */
function vpdOrdering(): boolean {
  return (
    vaporPressureDeficitKpa(30, 50) > vaporPressureDeficitKpa(20, 50) &&
    vaporPressureDeficitKpa(25, 30) > vaporPressureDeficitKpa(25, 80)
  );
}

/** Early fall nitrogen retains less in wet springs than dry ones. */
function retentionOrdering(): boolean {
  const application = {
    form: 'anhydrous' as const,
    rateLbNPerAcre: 180,
    applicationDay: 300,
    soilTempC: 8,
    inhibitorUsed: false,
  };
  return (
    wetSpringRetention(application, 350) < wetSpringRetention(application, 100)
  );
}

/** Delay never reduces moisture-coupled harvest loss. */
function shatterDelay(): boolean {
  const base = {
    moisturePct: 18,
    safeMoisturePct: 15,
    dryShatterMoisturePct: 12,
    baseLossPct: 2,
  };
  return (
    moistureCoupledHarvestLossPct({ ...base, daysDelayed: 0 }) <=
    moistureCoupledHarvestLossPct({ ...base, daysDelayed: 5 })
  );
}

/** Overstocking penalties grow with density and vanish at capacity. */
function overstockMonotone(): boolean {
  return (
    overstockingConditionPenalty(2, 2) === 0 &&
    overstockingConditionPenalty(4, 2) > overstockingConditionPenalty(3, 2)
  );
}

// @lat: [[validity#Validity#Exploits, metamorphic, and counterfactual]]
/** The enumerated metamorphic suite. */
export const METAMORPHIC_RELATIONS: readonly MetamorphicRelation[] = [
  {
    id: 'gdd-warming',
    title: 'Warming never reduces daily GDD',
    check: gddWarming,
  },
  {
    id: 'planting-optimum',
    title: 'Optimum planting day beats late planting',
    check: plantingOptimum,
  },
  {
    id: 'feed-milk-monotone',
    title: 'Less feed never raises milk',
    check: feedMilkMonotone,
  },
  {
    id: 'feed-gain-monotone',
    title: 'More feed never yields less gain',
    check: feedGainMonotone,
  },
  {
    id: 'roundtrip-nonpositive',
    title: 'Every round trip loses expected value',
    check: roundTripNonPositive,
  },
  {
    id: 'drained-relief',
    title: 'Drained land scores at least as well as undrained',
    check: drainedRelief,
  },
  {
    id: 'frost-monotone',
    title: 'Harder frosts kill more',
    check: frostMonotone,
  },
  {
    id: 'lodging-monotone',
    title: 'More lodging keeps less yield',
    check: lodgingMonotone,
  },
  {
    id: 'vpd-ordering',
    title: 'VPD rises with heat and falls with humidity',
    check: vpdOrdering,
  },
  {
    id: 'retention-ordering',
    title: 'Fall nitrogen loses more in wet springs',
    check: retentionOrdering,
  },
  {
    id: 'shatter-delay',
    title: 'Delay never reduces harvest loss',
    check: shatterDelay,
  },
  {
    id: 'overstock-monotone',
    title: 'Overstocking penalties grow with density',
    check: overstockMonotone,
  },
];

// @lat: [[validity-evidence#Validity evidence#Coverage and methodology#Methodology, metamorphic, and exploit evidence]]
/** Runs every enumerated relation and reports per-relation pass/fail. */
export function runMetamorphicSuite(): {
  readonly results: readonly MetamorphicResult[];
  readonly pass: boolean;
} {
  const results = METAMORPHIC_RELATIONS.map((relation) => {
    try {
      return { id: relation.id, pass: relation.check(), error: null };
    } catch (error) {
      return {
        id: relation.id,
        pass: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });
  return { results, pass: results.every((result) => result.pass) };
}

export interface ExecutedMetamorphicResult {
  readonly id: string;
  readonly pass: boolean;
  readonly seeds: number;
  readonly error: string | null;
}

export interface ExecutedMetamorphicSuite {
  readonly results: readonly ExecutedMetamorphicResult[];
  readonly seeds: number;
  readonly pass: boolean;
}

export interface ExecutedMetamorphicOptions {
  readonly seeds?: number;
}

type SeededCheck = (shift: number) => boolean;

const SEEDED_CHECKS: Readonly<Record<string, SeededCheck>> = {
  'gdd-warming': (shift) => {
    const base = 8 + (shift % 5);
    const minimum = base + 2 + (shift % 3);
    const middle = minimum + 2;
    const warm = minimum + 4;
    return (
      gddForDay(base, minimum, minimum + 8) <=
        gddForDay(base, middle, middle + 10) &&
      gddForDay(base, middle, middle + 10) <= gddForDay(base, warm, warm + 12)
    );
  },
  'planting-optimum': (shift) =>
    plantingDateYieldFactor('corn', 121) === 1 &&
    plantingDateYieldFactor('corn', 190 + (shift % 25)) < 1,
  'feed-milk-monotone': (shift) => {
    const requirement = 10 + (shift % 6);
    const potential = 30 + (shift % 10);
    return (
      milkResponseToFeedKg(0, requirement, potential) === 0 &&
      milkResponseToFeedKg(5, requirement, potential) <
        milkResponseToFeedKg(10, requirement, potential)
    );
  },
  'feed-gain-monotone': (shift) =>
    feedConversionGainKg(10 + shift, 6) < feedConversionGainKg(20 + shift, 6),
  'roundtrip-nonpositive': (shift) => {
    const ask = 400 + shift;
    const spread = 2 + (shift % 8);
    return (
      roundTripNetCents({
        quantity: 1 + (shift % 20),
        buyAskUnitCents: ask,
        sellBidUnitCents: ask - spread,
        feeBps: 10 + (shift % 100),
        slippageBps: 5 + (shift % 50),
      }) <= 0
    );
  },
  'drained-relief': (shift) => {
    const drained = {
      acres: 30 + (shift % 20),
      tileInstalled: true,
      tile: { ...DEFAULT_TILE_SYSTEM },
      wetSpotFraction: (shift % 30) / 100,
      waterwayFraction: 0,
    };
    const undrained = { ...drained, tileInstalled: false };
    return [0.82, 0.9, 1].every(
      (wfsp) =>
        drainedWaterloggingFactor(wfsp, drained) >=
        drainedWaterloggingFactor(wfsp, undrained),
    );
  },
  'frost-monotone': (shift) => {
    const hardiness = -4 - (shift % 6);
    return (
      frostKillFactor(-2, hardiness, true) >=
      frostKillFactor(-8, hardiness, true)
    );
  },
  'lodging-monotone': (shift) =>
    lodgingLossFactor(5 + (shift % 10)) > lodgingLossFactor(40 + (shift % 40)),
  'vpd-ordering': (shift) => {
    const cool = 20 + (shift % 5);
    const humid = 25 + (shift % 5);
    return (
      vaporPressureDeficitKpa(cool + 10, humid) >
        vaporPressureDeficitKpa(cool, humid) &&
      vaporPressureDeficitKpa(25, humid) >
        vaporPressureDeficitKpa(25, humid + 50)
    );
  },
  'retention-ordering': (shift) => {
    const application = {
      form: 'anhydrous' as const,
      rateLbNPerAcre: 150 + (shift % 50),
      applicationDay: 290 + (shift % 20),
      soilTempC: 6 + (shift % 5),
      inhibitorUsed: false,
    };
    return (
      wetSpringRetention(application, 320 + (shift % 80)) <
      wetSpringRetention(application, 60 + (shift % 40))
    );
  },
  'shatter-delay': (shift) => {
    const base = {
      moisturePct: 16 + (shift % 6),
      safeMoisturePct: 14 + (shift % 3),
      dryShatterMoisturePct: 11 + (shift % 3),
      baseLossPct: 1 + (shift % 4),
    };
    return (
      moistureCoupledHarvestLossPct({ ...base, daysDelayed: 0 }) <=
      moistureCoupledHarvestLossPct({
        ...base,
        daysDelayed: 3 + (shift % 8),
      })
    );
  },
  'overstock-monotone': (shift) => {
    const capacity = 2 + (shift % 4);
    return (
      overstockingConditionPenalty(capacity, capacity) === 0 &&
      overstockingConditionPenalty(capacity + 2, capacity) >
        overstockingConditionPenalty(capacity + 1, capacity)
    );
  },
};

export function runExecutedMetamorphicSuite(
  options: ExecutedMetamorphicOptions = {},
): ExecutedMetamorphicSuite {
  const count = options.seeds ?? 4;
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError(
      'executed metamorphic seeds must be a positive integer',
    );
  }
  const results: ExecutedMetamorphicResult[] = METAMORPHIC_RELATIONS.map(
    (relation) => {
      const check = SEEDED_CHECKS[relation.id];
      let passedSeeds = 0;
      let error: string | null = null;
      if (check === undefined) {
        error = 'no seeded check is registered for this relation';
      } else {
        for (let index = 0; index < count; index += 1) {
          try {
            if (check((index * 13) % 37)) passedSeeds += 1;
            else error = `relation failed on seed ${index + 1}`;
          } catch (cause) {
            error = cause instanceof Error ? cause.message : String(cause);
          }
        }
      }
      return {
        id: relation.id,
        pass: error === null && passedSeeds === count,
        seeds: count,
        error,
      };
    },
  );
  return {
    results,
    seeds: count,
    pass: results.every((result) => result.pass),
  };
}

/** Required metamorphic relation families. */
export const REQUIRED_METAMORPHIC_IDS = [
  'gdd-warming',
  'planting-optimum',
  'feed-milk-monotone',
  'feed-gain-monotone',
  'roundtrip-nonpositive',
  'drained-relief',
  'frost-monotone',
  'lodging-monotone',
  'vpd-ordering',
  'retention-ordering',
  'shatter-delay',
  'overstock-monotone',
] as const;

/** Structured metamorphic coverage exchanged between metamorphic callers. */
export interface MetamorphicCoverage {
  readonly enumerated: number;
  readonly missing: readonly string[];
  readonly duplicates: readonly string[];
  readonly covered: boolean;
}

/** Enumerated-coverage gate: every required relation is present exactly once. */
export function metamorphicCoverage(
  relations: readonly MetamorphicRelation[] = METAMORPHIC_RELATIONS,
): MetamorphicCoverage {
  const ids = relations.map((relation) => relation.id);
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  const missing = REQUIRED_METAMORPHIC_IDS.filter((id) => !counts.has(id));
  const duplicates = [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([id]) => id);
  return {
    enumerated: relations.length,
    missing,
    duplicates,
    covered:
      relations.length > 0 && missing.length === 0 && duplicates.length === 0,
  };
}

export interface MetamorphicExecutionOptions {
  readonly strict?: boolean;
  readonly requireExecuted?: boolean;
}

export interface MetamorphicExecutionCoverage {
  readonly enumerated: number;
  readonly missing: readonly string[];
  readonly duplicates: readonly string[];
  readonly seeds: number;
  readonly passed: number;
  readonly covered: boolean;
  readonly strict: boolean;
}

type MetamorphicExecutionInput =
  | ExecutedMetamorphicSuite
  | MetamorphicExecutionOptions
  | boolean;

function isExecutedMetamorphicSuite(
  value: MetamorphicExecutionInput | undefined,
): value is ExecutedMetamorphicSuite {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as { results?: unknown }).results)
  );
}

export function metamorphicExecutionCoverage(
  suiteOrOptions?: MetamorphicExecutionInput,
  options: MetamorphicExecutionOptions = {},
): MetamorphicExecutionCoverage {
  const suite = isExecutedMetamorphicSuite(suiteOrOptions)
    ? suiteOrOptions
    : runExecutedMetamorphicSuite();
  const resolved: MetamorphicExecutionOptions = isExecutedMetamorphicSuite(
    suiteOrOptions,
  )
    ? options
    : typeof suiteOrOptions === 'boolean'
      ? { strict: suiteOrOptions }
      : (suiteOrOptions ?? {});
  const ids = suite.results.map((result) => result.id);
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  const missing = REQUIRED_METAMORPHIC_IDS.filter((id) => !counts.has(id));
  const duplicates = [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([id]) => id);
  const strict = resolved.strict === true || resolved.requireExecuted === true;
  const passed = suite.results.filter((result) => result.pass).length;
  const covered =
    ids.length > 0 &&
    missing.length === 0 &&
    duplicates.length === 0 &&
    (!strict ||
      (suite.pass &&
        suite.seeds >= 2 &&
        passed === ids.length &&
        suite.results.every((result) => result.seeds >= 2)));
  return {
    enumerated: suite.results.length,
    missing,
    duplicates,
    seeds: suite.seeds,
    passed,
    covered,
    strict,
  };
}

/** Options for {@link assertMetamorphicCoverage}. */
export interface MetamorphicCoverageAssertOptions {
  /** Also require the strict executed suite to hold for every relation. */
  readonly requireExecuted?: boolean;
}

/**
 * Throws when a metamorphic relation family is missing or duplicated, or when
 * the required-id allowlist drifts from its committed pin. With
 * `requireExecuted`, also throws unless every required relation passes the
 * strict multi-seed executed suite.
 */
export function assertMetamorphicCoverage(
  relations: readonly MetamorphicRelation[] = METAMORPHIC_RELATIONS,
  options: MetamorphicCoverageAssertOptions = {},
): void {
  assertMetamorphicContractPinned(REQUIRED_METAMORPHIC_IDS);
  const coverage = metamorphicCoverage(relations);
  if (!coverage.covered) {
    throw new Error(
      `metamorphic coverage incomplete: missing=${coverage.missing.join(',') || 'none'}; duplicates=${coverage.duplicates.join(',') || 'none'}`,
    );
  }
  if (options.requireExecuted !== true) return;
  const executed = metamorphicExecutionCoverage(runExecutedMetamorphicSuite(), {
    strict: true,
  });
  if (!executed.covered) {
    throw new Error(
      `metamorphic execution coverage incomplete: missing=${executed.missing.join(',') || 'none'}; duplicates=${executed.duplicates.join(',') || 'none'}; passed=${executed.passed}/${executed.enumerated}; seeds=${executed.seeds}`,
    );
  }
}

/** Throws unless the enumerated relations and the strict executed suite hold. */
export function assertExecutedMetamorphicCoverage(): void {
  assertMetamorphicCoverage(METAMORPHIC_RELATIONS, { requireExecuted: true });
}
