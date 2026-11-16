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

/** Throws when a metamorphic relation family is missing or duplicated. */
export function assertMetamorphicCoverage(
  relations: readonly MetamorphicRelation[] = METAMORPHIC_RELATIONS,
): void {
  const coverage = metamorphicCoverage(relations);
  if (!coverage.covered) {
    throw new Error(
      `metamorphic coverage incomplete: missing=${coverage.missing.join(',') || 'none'}; duplicates=${coverage.duplicates.join(',') || 'none'}`,
    );
  }
}
