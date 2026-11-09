/** Models breeding readiness, gestation, calving, culling, and feed conversion. */
// NOTE (audit 2026-11-09): believed-unused dead code in this file, kept
// intentionally. breedingReady, advanceGestation, and cullValueCents have no
// engine/tool callers (the live tick advances gestation via
// advanceHerdGestation in livestock.ts, and sales take caller-set prices).

export type BreedingStatus = 'open' | 'bred' | 'dry' | 'lactating';

/** Species with modeled breeding windows. */
export type BreedingSpecies = 'cow' | 'ewe' | 'doe' | 'sow';

export interface BreedingFemale {
  readonly id: string;
  readonly ageDays: number;
  readonly conditionScore: number;
  readonly status: BreedingStatus;
  readonly daysBred: number;
}

export interface BreedingWindow {
  readonly minAgeDays: number;
  readonly minConditionScore: number;
  readonly gestationDays: number;
}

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
