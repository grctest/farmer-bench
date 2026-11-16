/** Models breeding readiness, gestation, calving, culling, and feed conversion. */
// NOTE (audit 2026-11-09): believed-unused dead code, kept intentionally.
// advanceGestation has no engine/tool callers (the live tick advances
// gestation via advanceHerdGestation in livestock.ts). breedingReady gates
// the breed tool, cullValueCents (via defaultCullPriceCentsPerHead) prices
// the default cull/sale path, and sales take caller-set prices otherwise.
import {
  advanceReproduction,
  REPRODUCTION_CURVES,
} from './livestock-growth.ts';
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
    feedlot: 463,
    sheep: 397,
    swine: 165,
    broiler: 287,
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
 * Advances one bred herd by a day at the night tick; calving adds head and
 * reopens the group. Day-only herds and open groups pass through. (Moved
 * from livestock.ts; the live tick calls it from there.)
 */
export function advanceHerdGestation(
  herd: HerdState,
  phase: string,
): Partial<Pick<HerdState, 'breeding' | 'head' | 'daysSinceBirth'>> {
  if (phase !== 'night' || herd.breeding?.status !== 'bred') return {};
  const window = BREEDING_WINDOWS[herd.breeding.species];
  if (window === undefined) return {};
  const curve = REPRODUCTION_CURVES[herd.breeding.species];
  if (curve === undefined) {
    const daysBred = herd.breeding.daysBred + 1;
    if (daysBred < window.gestationDays) {
      return { breeding: { ...herd.breeding, daysBred } };
    }
    return {
      breeding: { status: 'open', daysBred: 0, species: herd.breeding.species },
      head: herd.head + 1,
      daysSinceBirth: 0,
    };
  }
  const transition = advanceReproduction({
    species: herd.breeding.species,
    stage: 'pregnant',
    daysBred: herd.breeding.daysBred,
    ageDays: window.minAgeDays + 1,
    conditionScore: Math.max(2.5, Math.min(5, (herd.healthPct ?? 100) / 20)),
  });
  if (transition.calvedHead > 0) {
    return {
      breeding: { status: 'open', daysBred: 0, species: herd.breeding.species },
      head: herd.head + transition.calvedHead,
      daysSinceBirth: 0,
    };
  }
  return { breeding: { ...herd.breeding, daysBred: transition.daysBred } };
}

/** Maps a herd species to its breeding-species tag for rebreeding pressure. */
export function herdBreedingSpecies(
  speciesId: string,
): 'cow' | 'ewe' | 'sow' | null {
  switch (speciesId) {
    case 'beef_cow_calf':
    case 'feedlot':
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
