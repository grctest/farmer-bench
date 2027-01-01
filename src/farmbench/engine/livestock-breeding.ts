/** Models breeding readiness, gestation, calving, culling, and feed conversion. */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  CALIBRATED_DAIRY,
  DAIRY_DRY_OFF_LACTATION_DAY,
} from './calibrated-livestock.ts';
import { shouldDryOff } from './dairy-operations.ts';
import {
  REPRODUCTION_CURVES,
  SPECIES_GROWTH_CURVES,
} from './livestock-growth.ts';
import { heatFertilityFactor } from './livestock-ration.ts';
import type { HerdState } from './state/types.ts';

/** Named breeding status variant used across livestock breeding. */
export type BreedingStatus = 'open' | 'bred' | 'dry' | 'lactating';

/** Species with modeled breeding windows. */
export type BreedingSpecies = 'cow' | 'ewe' | 'doe' | 'sow';

/** Structured breeding female exchanged between livestock breeding callers. */
export interface BreedingFemale {
  readonly id: string;
  readonly ageDays: number;
  readonly conditionScore: number;
  readonly status: BreedingStatus;
  readonly daysBred: number;
}

/** Structured breeding window exchanged between livestock breeding callers. */
export interface BreedingWindow {
  readonly minAgeDays: number;
  readonly minConditionScore: number;
  readonly gestationDays: number;
}

// @lat: [[livestock-systems#Livestock systems#Genetics and breeding]]
/** Breeding windows by species class. */
export const BREEDING_WINDOWS: Readonly<Record<string, BreedingWindow>> = {
  cow: { minAgeDays: 450, minConditionScore: 2.5, gestationDays: 283 },
  ewe: { minAgeDays: 240, minConditionScore: 2.5, gestationDays: 147 },
  doe: { minAgeDays: 240, minConditionScore: 2.5, gestationDays: 150 },
  sow: { minAgeDays: 240, minConditionScore: 2.5, gestationDays: 114 },
};

export const FEEDLOT_NOT_BREEDABLE = 'FEEDLOT_NOT_BREEDABLE';

/** True when a female is ready to breed in this cycle. */
export function breedingReady(
  female: BreedingFemale,
  species: keyof typeof BREEDING_WINDOWS,
): boolean {
  const window = BREEDING_WINDOWS[species];
  if (window === undefined) {
    throw new RangeError(`unknown breeding species: ${String(species)}`);
  }
  assertFemale(female);
  return (
    female.status === 'open' &&
    female.ageDays >= window.minAgeDays &&
    female.conditionScore >= window.minConditionScore
  );
}

/** Advances gestation by one day, reporting calving when the window closes. */
export function advanceGestation(
  female: BreedingFemale,
  species: keyof typeof BREEDING_WINDOWS,
): { readonly female: BreedingFemale; readonly calved: boolean } {
  const window = BREEDING_WINDOWS[species];
  if (window === undefined) {
    throw new RangeError(`unknown breeding species: ${String(species)}`);
  }
  assertFemale(female);
  if (female.status !== 'bred') return { female, calved: false };
  const daysBred = female.daysBred + 1;
  if (daysBred < window.gestationDays) {
    return { female: { ...female, daysBred }, calved: false };
  }
  return {
    female: { ...female, status: 'lactating', daysBred: 0 },
    calved: true,
  };
}

/** Cull value in cents from weight, price, and condition discount. */
export function cullValueCents(
  weightKg: number,
  priceCentsPerKg: number,
  conditionScore: number,
): number {
  if (!Number.isFinite(weightKg) || weightKg < 0) {
    throw new RangeError('cull weight must be finite and non-negative');
  }
  if (!Number.isFinite(priceCentsPerKg) || priceCentsPerKg < 0) {
    throw new RangeError('cull price must be finite and non-negative');
  }
  if (
    !Number.isFinite(conditionScore) ||
    conditionScore < 1 ||
    conditionScore > 5
  ) {
    throw new RangeError('condition score must be within 1-5');
  }
  const conditionFactor = 0.6 + ((conditionScore - 1) / 4) * 0.4;
  return Math.round(weightKg * priceCentsPerKg * conditionFactor);
}

/**
 * Provisional default live weights (kg/head) for cull pricing when the herd
 * carries no weighed average. Mirrors the processing-payout defaults.
 */
export const DEFAULT_CULL_WEIGHT_KG: Readonly<Record<string, number>> = {
  dairy_cow: 600,
  beef_cow_calf: 600,
  feedlot: 500,
  sheep: 80,
  swine: 100,
  broiler: 2,
  layer: 2,
  // Working adult guardian dog; a dog is not a meat enterprise but the weigh
  // baseline must still be species-specific rather than a 80 kg fallback.
  guardian_dog: 25,
};

/**
 * Provisional default cull price (cents/kg) by species, anchored to catalog
 * meat/cull prices (cull-cow per head over 600 kg; graded carcass, pork,
 * lamb and meat-chicken per lb; spent hens per head over 2 kg).
 */
export const DEFAULT_CULL_PRICE_CENTS_PER_KG: Readonly<Record<string, number>> =
  {
    dairy_cow: 233,
    beef_cow_calf: 233,
    // Live basis must not out-pay the graded-carcass finishing outlet at
    // finished weight: 345 c/kg live (after condition, commission and shrink)
    // sits below the 210 c/lb prime carcass payout at 650 kg while still
    // paying a light pen more than its standard carcass grade.
    feedlot: 345,
    sheep: 397,
    swine: 165,
    // Live-weight basis: the 130 c/lb meat-chicken carcass quote times the
    // published 72% broiler dressing share (~206 c/kg live). The old 287 was a
    // dressed-meat price applied to live kilograms, paying more than the meat
    // outlet for the same bird.
    broiler: 206,
    layer: 75,
  };

/**
 * Default per-head cull/sale price from the cull value: weighed average (or
 * the species default weight) at the caller or species-default price per kg
 * with the herd condition discount. Unknown species price at zero, which
 * callers reject through their normal price validation.
 */
export function defaultCullPriceCentsPerHead(input: {
  readonly speciesId: string;
  readonly avgWeightKg?: number;
  readonly priceCentsPerKg?: number;
  readonly conditionScore?: number;
}): number {
  const weightKg =
    Number.isFinite(input.avgWeightKg) && (input.avgWeightKg ?? 0) > 0
      ? (input.avgWeightKg ?? 0)
      : (DEFAULT_CULL_WEIGHT_KG[input.speciesId] ?? 0);
  const priceCentsPerKg =
    Number.isFinite(input.priceCentsPerKg) && (input.priceCentsPerKg ?? 0) >= 0
      ? (input.priceCentsPerKg ?? 0)
      : (DEFAULT_CULL_PRICE_CENTS_PER_KG[input.speciesId] ?? 0);
  const conditionScore = Number.isFinite(input.conditionScore)
    ? Math.max(1, Math.min(5, input.conditionScore ?? 3))
    : 3;
  if (!(weightKg > 0) || !(priceCentsPerKg >= 0)) return 0;
  return cullValueCents(weightKg, priceCentsPerKg, conditionScore);
}

/**
 * Feed conversion: gain per unit feed, monotone in ration quality so less
 * feed never yields more gain.
 */
export function feedConversionGainKg(
  feedKg: number,
  conversionRatio: number,
  rationQuality = 1,
): number {
  if (!Number.isFinite(feedKg) || feedKg < 0) {
    throw new RangeError('feed must be finite and non-negative');
  }
  if (!Number.isFinite(conversionRatio) || conversionRatio <= 0) {
    throw new RangeError('conversion ratio must be finite and positive');
  }
  if (
    !Number.isFinite(rationQuality) ||
    rationQuality < 0 ||
    rationQuality > 1
  ) {
    throw new RangeError('ration quality must be between 0 and 1');
  }
  return (feedKg / conversionRatio) * rationQuality;
}

/** Milk response to feed: monotone so less feed never raises milk. */
export function milkResponseToFeedKg(
  feedKgPerHead: number,
  requirementKgPerHead: number,
  geneticPotentialKg: number,
): number {
  if (
    !Number.isFinite(feedKgPerHead) ||
    feedKgPerHead < 0 ||
    !Number.isFinite(requirementKgPerHead) ||
    requirementKgPerHead <= 0 ||
    !Number.isFinite(geneticPotentialKg) ||
    geneticPotentialKg < 0
  ) {
    throw new RangeError('milk response inputs are out of range');
  }
  const sufficiency = Math.max(
    0,
    Math.min(1, feedKgPerHead / requirementKgPerHead),
  );
  return geneticPotentialKg * sufficiency;
}

/** Rejects breeding records with impossible age or condition. */
function assertFemale(female: BreedingFemale): void {
  if (!Number.isFinite(female.ageDays) || female.ageDays < 0) {
    throw new RangeError('female age must be finite and non-negative');
  }
  if (
    !Number.isFinite(female.conditionScore) ||
    female.conditionScore < 1 ||
    female.conditionScore > 5
  ) {
    throw new RangeError('condition score must be within 1-5');
  }
  if (!Number.isSafeInteger(female.daysBred) || female.daysBred < 0) {
    throw new RangeError('days bred must be a non-negative integer');
  }
}

/**
 * Expected litter for one calving, carrying the fractional remainder so
 * repeated herd lambings converge on the published curve.
 */
export function herdCalvingLitter(
  breedingSpecies: string,
  accumulator = 0,
): { readonly litter: number; readonly remainder: number } {
  const expectedLitter = REPRODUCTION_CURVES[breedingSpecies]?.litterSize ?? 1;
  const running = Math.max(0, accumulator) + expectedLitter;
  const litter = Math.floor(running);
  return {
    litter,
    remainder: Math.round((running - litter) * 1000) / 1000,
  };
}

/**
 * Advances one bred herd by a day at the night tick: calving adds head,
 * reopens the group, and a dry dairy cow's lactation clock holds at dry-off.
 * `advanceGestation` is the single due-date authority; calving never rewrites
 * the dam's `daysSinceBirth`/`avgWeightKg` (the herd clock belongs to dams).
 */
export function advanceHerdGestation(
  herd: HerdState,
  phase: string,
  context: {
    readonly seed?: string;
    readonly yearIndex: number;
    readonly day: number;
    readonly tMaxC?: number;
    readonly rhPct?: number;
  } = { yearIndex: 0, day: 0 },
): Partial<
  Pick<
    HerdState,
    | 'breeding'
    | 'head'
    | 'lactationDay'
    | 'litterAccumulator'
    | 'lastFarrowingYearIndex'
    | 'lastFarrowingDay'
    | 'embryoDonorGenetics'
  >
> {
  if (phase !== 'night') return {};
  if (herd.speciesId === 'feedlot') {
    return herd.breeding?.status === 'bred'
      ? {
          breeding: {
            status: 'open',
            daysBred: 0,
            species: herd.breeding.species,
          },
        }
      : {};
  }
  if (
    herd.speciesId === 'dairy_cow' &&
    herd.breeding?.status !== 'bred' &&
    shouldDryOff(herd.lactationDay ?? 0, CALIBRATED_DAIRY.dryPeriodDays)
  ) {
    return { lactationDay: DAIRY_DRY_OFF_LACTATION_DAY };
  }
  if (herd.breeding?.status !== 'bred') return {};
  const window = BREEDING_WINDOWS[herd.breeding.species];
  if (window === undefined) return {};
  const advanced = advanceGestation(
    {
      id: herd.id,
      ageDays: window.minAgeDays + 1,
      conditionScore: Math.max(2.5, Math.min(5, (herd.healthPct ?? 100) / 20)),
      status: 'bred',
      daysBred: herd.breeding.daysBred,
    },
    herd.breeding.species,
  );
  if (advanced.calved) {
    const lossChance = gestationLossProbability(
      herd,
      context.tMaxC,
      context.rhPct,
    );
    const loss =
      lossChance > 0 &&
      uniform(
        context.seed ?? 'farmbench',
        'livestock',
        context.day,
        rngPhaseCoordinate(context.yearIndex, 'night', 'gestation', herd.id),
        0,
      ) < lossChance;
    // Carry the fractional part of a litter (ewe litters average 1.5) across
    // calvings so repeated herd lambings converge on the published curve
    // instead of rounding 1.5 up to 2 every time. The accumulator lives on the
    // herd seam so it survives every breed/rebreed path.
    if (loss) {
      // A lost pregnancy is not a calving: reopen the dam but mint no
      // newborn, reset no age/lactation, and bank no colostrum. The ET donor
      // stamp dies with the pregnancy.
      return {
        breeding: {
          status: 'open',
          daysBred: 0,
          species: herd.breeding.species,
        },
        embryoDonorGenetics: undefined,
      };
    }
    const { litter, remainder } = herdCalvingLitter(
      herd.breeding.species,
      herd.litterAccumulator ?? 0,
    );
    return {
      breeding: { status: 'open', daysBred: 0, species: herd.breeding.species },
      head: herd.head + litter,
      litterAccumulator: remainder,
      embryoDonorGenetics: undefined,
      ...(herd.speciesId === 'swine'
        ? {
            lastFarrowingYearIndex: context.yearIndex,
            lastFarrowingDay: context.day,
          }
        : {}),
      ...(herd.speciesId === 'dairy_cow' ? { lactationDay: 0 } : {}),
    };
  }
  return { breeding: { ...herd.breeding, daysBred: advanced.female.daysBred } };
}

/**
 * THI-driven conception and embryonic-loss penalty on the same fertility
 * curve as conception, bounded to the published 0.15 gestation-loss cap.
 */
export function thiConceptionPenalty(tMaxC: number, rhPct: number): number {
  if (!Number.isFinite(tMaxC) || !Number.isFinite(rhPct)) return 0;
  const loss = 1 - heatFertilityFactor(tMaxC, rhPct);
  return Math.round(Math.min(0.15, loss * 0.3) * 1000) / 1000;
}

/**
 * Seeded gestation-loss chance from the condition and health the herd already
 * carries. Thin/overconditioned, sick or heat-stressed dams lose the pregnancy;
 * a managed herd in thermoneutral conditions keeps the published low baseline.
 */
export function gestationLossProbability(
  herd: HerdState,
  tMaxC?: number,
  rhPct?: number,
): number {
  const condition = herd.conditionScore;
  let chance = 0.01;
  if (condition !== undefined && (condition < 2.5 || condition > 4.5)) {
    chance += 0.06;
  }
  if ((herd.healthPct ?? 100) < 70) chance += 0.04;
  if (herd.disease !== undefined) chance += 0.05;
  if (tMaxC !== undefined && rhPct !== undefined) {
    chance += thiConceptionPenalty(tMaxC, rhPct);
  }
  return Math.round(Math.min(0.25, chance) * 1000) / 1000;
}

/**
 * Catalog-birth-weight default for a sire when no individual weight was
 * supplied. Derived from the published species growth curve so dystocia rolls
 * without a caller-supplied sire weight use the same authority as growth.
 */
export function defaultSireBirthWeightKg(speciesId: string): number {
  const curve = SPECIES_GROWTH_CURVES[speciesId];
  if (curve === undefined) return 0;
  return Math.round(curve.birthWeightKg * 1.1 * 10) / 10;
}

/** Maps a herd species to its breeding-species tag for rebreeding pressure. */
export function herdBreedingSpecies(
  speciesId: string,
): 'cow' | 'ewe' | 'sow' | null {
  switch (speciesId) {
    case 'beef_cow_calf':
    case 'dairy_cow':
      return 'cow';
    case 'sheep':
      return 'ewe';
    case 'swine':
      return 'sow';
    default:
      return null;
  }
}
