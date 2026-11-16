/**
 * Genetics and herd-structure helpers (B-12).
 *
 * The engine stores population-level herds, not individual pedigrees. These
 * helpers add the decision layer: EPD-based sire/dam selection, inbreeding
 * avoidance, replacement rate and age-structured herd projection. They are
 * pure so they can be used by tools and by calibration checks without adding
 * large per-animal state.
 */

/** Calibrated maximum acceptable inbreeding coefficient (percent). */
import { compareCodeUnits } from '../core/canonical.ts';

// @lat: [[livestock-systems#Livestock systems#Genetics and breeding]]
export const DEFAULT_MAX_INBREEDING_PCT = 6.25;

/** Calibrated annual replacement rates by enterprise. */
export const DEFAULT_REPLACEMENT_RATES: Readonly<Record<string, number>> = {
  beef_cow_calf: 0.15,
  dairy_cow: 0.3,
  sheep: 0.2,
  swine: 0.4,
};

/** Named genetic trait variant used across livestock genetics. */
export type GeneticTrait =
  | 'birth_weight'
  | 'weaning_weight'
  | 'yearling_weight'
  | 'milk'
  | 'calving_ease'
  | 'marbling'
  | 'feed_efficiency'
  | 'longevity';

/** Structured expected progeny differences exchanged between livestock genetics callers. */
export interface ExpectedProgenyDifferences {
  readonly birth_weight?: number;
  readonly weaning_weight?: number;
  readonly yearling_weight?: number;
  readonly milk?: number;
  readonly calving_ease?: number;
  readonly marbling?: number;
  readonly feed_efficiency?: number;
  readonly longevity?: number;
}

/** Structured breeding candidate exchanged between livestock genetics callers. */
export interface BreedingCandidate {
  readonly id: string;
  readonly role: 'sire' | 'dam';
  readonly speciesId: string;
  readonly ageDays: number;
  readonly conditionScore: number;
  readonly epds: ExpectedProgenyDifferences;
  /** Shared-ancestor IDs used for a lightweight inbreeding estimate. */
  readonly ancestors?: readonly string[];
  readonly inbreedingPct?: number;
}

/** Structured selection goal exchanged between livestock genetics callers. */
export interface SelectionGoal {
  readonly traitWeights: Partial<Record<GeneticTrait, number>>;
  /** Minimum calving-ease EPD that avoids difficult births. */
  readonly minimumCalvingEase?: number;
  /** Maximum acceptable inbreeding coefficient in percent. */
  readonly maxInbreedingPct?: number;
}

/** Structured mating recommendation exchanged between livestock genetics callers. */
export interface MatingRecommendation {
  readonly sireId: string;
  readonly damId: string;
  readonly selectionIndex: number;
  readonly expectedProgeny: ExpectedProgenyDifferences;
  readonly inbreedingPct: number;
  readonly accepted: boolean;
  readonly reasons: readonly string[];
}

/** Provisional default selection goal by enterprise. */
export const DEFAULT_SELECTION_GOALS: Readonly<Record<string, SelectionGoal>> =
  {
    beef_cow_calf: {
      traitWeights: {
        weaning_weight: 0.35,
        yearling_weight: 0.25,
        calving_ease: 0.25,
        milk: 0.15,
      },
      minimumCalvingEase: 0,
      maxInbreedingPct: DEFAULT_MAX_INBREEDING_PCT,
    },
    dairy_cow: {
      traitWeights: {
        milk: 0.45,
        longevity: 0.2,
        calving_ease: 0.15,
        feed_efficiency: 0.2,
      },
      minimumCalvingEase: 1,
      maxInbreedingPct: DEFAULT_MAX_INBREEDING_PCT,
    },
    sheep: {
      traitWeights: {
        weaning_weight: 0.4,
        longevity: 0.2,
        feed_efficiency: 0.2,
        milk: 0.2,
      },
      maxInbreedingPct: DEFAULT_MAX_INBREEDING_PCT,
    },
    swine: {
      traitWeights: {
        weaning_weight: 0.3,
        feed_efficiency: 0.4,
        longevity: 0.15,
        marbling: 0.15,
      },
      maxInbreedingPct: DEFAULT_MAX_INBREEDING_PCT,
    },
  };

/** Reads a trait EPD, defaulting to zero for unrecorded traits. */
export function epdValue(
  epds: ExpectedProgenyDifferences,
  trait: GeneticTrait,
): number {
  return epds[trait] ?? 0;
}

/** Weighted selection index; weights are normalised to sum to one. */
export function selectionIndex(
  epds: ExpectedProgenyDifferences,
  weights: Partial<Record<GeneticTrait, number>>,
): number {
  const entries = Object.entries(weights).filter(
    (entry): entry is [GeneticTrait, number] =>
      typeof entry[1] === 'number' && Number.isFinite(entry[1]),
  );
  const total = entries.reduce((sum, [, weight]) => sum + Math.abs(weight), 0);
  if (total === 0) return 0;
  const score = entries.reduce(
    (sum, [trait, weight]) => sum + epdValue(epds, trait) * weight,
    0,
  );
  return Math.round((score / total) * 1000) / 1000;
}

/**
 * Lightweight inbreeding estimate. Shared recent ancestors increase the
 * coefficient; an explicit recorded coefficient takes precedence.
 */
export function inbreedingCoefficient(
  sireAncestors: readonly string[] = [],
  damAncestors: readonly string[] = [],
  generations = 3,
): number {
  if (!Number.isSafeInteger(generations) || generations < 1) {
    throw new RangeError('generations must be a positive integer');
  }
  const damSet = new Set(damAncestors);
  const shared = sireAncestors.filter((ancestor) => damSet.has(ancestor));
  if (shared.length === 0) return 0;
  const base = 100 / 2 ** generations;
  return Math.round(Math.min(25, shared.length * (base / 2)) * 100) / 100;
}

/** Expected progeny EPD is the mid-parent average. */
export function expectedProgeny(
  sire: ExpectedProgenyDifferences,
  dam: ExpectedProgenyDifferences,
): ExpectedProgenyDifferences {
  const traits: readonly GeneticTrait[] = [
    'birth_weight',
    'weaning_weight',
    'yearling_weight',
    'milk',
    'calving_ease',
    'marbling',
    'feed_efficiency',
    'longevity',
  ];
  const result: Record<string, number> = {};
  for (const trait of traits) {
    const average = (epdValue(sire, trait) + epdValue(dam, trait)) / 2;
    result[trait] = Math.round(average * 100) / 100;
  }
  return result;
}

/** Selects acceptable matings from sire/dam candidates under a goal. */
export function selectMatings(input: {
  readonly sires: readonly BreedingCandidate[];
  readonly dams: readonly BreedingCandidate[];
  readonly goal: SelectionGoal;
  readonly maxPairs?: number;
}): readonly MatingRecommendation[] {
  const maxPairs = input.maxPairs ?? 10;
  if (!Number.isSafeInteger(maxPairs) || maxPairs < 0) {
    throw new RangeError('max pairs must be a non-negative integer');
  }
  const minEase = input.goal.minimumCalvingEase ?? Number.NEGATIVE_INFINITY;
  const maxInbreeding =
    input.goal.maxInbreedingPct ?? DEFAULT_MAX_INBREEDING_PCT;
  const recommendations: MatingRecommendation[] = [];
  for (const sire of input.sires) {
    if (sire.role !== 'sire') continue;
    for (const dam of input.dams) {
      if (dam.role !== 'dam' || sire.speciesId !== dam.speciesId) continue;
      const reasons: string[] = [];
      const progeny = expectedProgeny(sire.epds, dam.epds);
      const inbreeding =
        dam.inbreedingPct ??
        inbreedingCoefficient(sire.ancestors, dam.ancestors);
      if (epdValue(progeny, 'calving_ease') < minEase) {
        reasons.push('calving ease below goal');
      }
      if (inbreeding >= maxInbreeding) {
        reasons.push('inbreeding above ceiling');
      }
      if (dam.ageDays < 365 || dam.conditionScore < 2.5) {
        reasons.push('dam not breeding ready');
      }
      recommendations.push({
        sireId: sire.id,
        damId: dam.id,
        selectionIndex: selectionIndex(progeny, input.goal.traitWeights),
        expectedProgeny: progeny,
        inbreedingPct: inbreeding,
        accepted: reasons.length === 0,
        reasons,
      });
    }
  }
  return recommendations
    .sort(
      (left, right) =>
        Number(right.accepted) - Number(left.accepted) ||
        right.selectionIndex - left.selectionIndex ||
        compareCodeUnits(left.sireId, right.sireId) ||
        compareCodeUnits(left.damId, right.damId),
    )
    .slice(0, maxPairs);
}

/**
 * Replacement rate from culling, mortality and herd growth. Returns the share
 * of the herd that must be retained each year.
 */
export function replacementRate(input: {
  readonly cullRate: number;
  readonly mortalityRate: number;
  readonly growthRate?: number;
}): number {
  const { cullRate, mortalityRate, growthRate = 0 } = input;
  for (const [label, value] of [
    ['cull rate', cullRate],
    ['mortality rate', mortalityRate],
    ['growth rate', growthRate],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(`${label} must be between 0 and 1`);
    }
  }
  return Math.round((cullRate + mortalityRate - growthRate) * 10000) / 10000;
}

/** Structured age cohort exchanged between livestock genetics callers. */
export interface AgeCohort {
  readonly ageYears: number;
  readonly head: number;
}

/**
 * Projects an age-structured herd over time: each year a share of the oldest
 * cohort is culled and replaced from the youngest cohort.
 */
export function projectHerdStructure(input: {
  readonly cohorts: readonly AgeCohort[];
  readonly annualCullRate: number;
  readonly years: number;
  readonly replacementsPerFemale?: number;
}): readonly (readonly AgeCohort[])[] {
  const cull = input.annualCullRate;
  if (!Number.isFinite(cull) || cull < 0 || cull > 1) {
    throw new RangeError('annual cull rate must be between 0 and 1');
  }
  if (!Number.isSafeInteger(input.years) || input.years < 0) {
    throw new RangeError('years must be a non-negative integer');
  }
  const replacementsPerFemale = input.replacementsPerFemale ?? 0.9;
  let cohorts = input.cohorts
    .map((cohort) => ({ ...cohort }))
    .sort((left, right) => left.ageYears - right.ageYears);
  const snapshots: AgeCohort[][] = [];
  for (let year = 0; year <= input.years; year += 1) {
    snapshots.push(cohorts.map((cohort) => ({ ...cohort })));
    const breedingFemales = cohorts
      .filter((cohort) => cohort.ageYears >= 1)
      .reduce((sum, cohort) => sum + cohort.head, 0);
    const replacements = Math.round(
      breedingFemales * cull * replacementsPerFemale,
    );
    cohorts = cohorts.map((cohort, index) => ({
      ageYears: cohort.ageYears + 1,
      head:
        index === cohorts.length - 1
          ? Math.max(0, Math.round(cohort.head * (1 - cull)))
          : Math.round(cohort.head * (1 - cull * 0.5)),
    }));
    if (replacements > 0) {
      const youngest = cohorts[0];
      if (youngest === undefined) {
        cohorts.push({ ageYears: 0, head: replacements });
      } else {
        cohorts[0] = { ...youngest, head: youngest.head + replacements };
      }
    }
  }
  return snapshots;
}
