/**
 * Genetics and herd-structure helpers over population-level herds (no pedigrees):
 * EPD-based selection, inbreeding avoidance, replacement rate and age-structured
 * projection. Pure, so tools and calibration can share them without per-animal state.
 */

/** Calibrated maximum acceptable inbreeding coefficient (percent). */
import type { GeneticsCatalog } from '../catalog/schemas.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import { conceptionProbability } from './livestock-ration.ts';
import type { GeneticsRecordState } from './state/advanced-systems-state.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[livestock-systems#Livestock systems#Genetics and breeding]]
export const DEFAULT_MAX_INBREEDING_PCT = 6.25;
export const PEDIGREE_DEPTH_CAP = 4;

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

/** Pounds-to-kilograms factor for catalog EPDs published in imperial units. */
const KG_PER_LB = 0.453_592_37;

/** Maximum share of a published body weight an EPD may move. */
export const EPD_WEIGHT_EFFECT_CAP_SHARE = 0.1;

/**
 * Converts a published EPD to kilograms using the catalog's declared unit.
 * Purpose: the genetics catalog records beef growth traits in pounds while the
 * growth curve is metric; every consumer must share this one conversion.
 * Owner: livestock genetics. Sync: `*_lb` trait suffixes in genetics.json.
 */
export function epdKg(
  value: number | undefined,
  unit: 'kg' | 'lb' = 'kg',
): number {
  if (value === undefined || !Number.isFinite(value)) return 0;
  return unit === 'lb' ? value * KG_PER_LB : value;
}

/**
 * Resolves a sire's growth EPD from the catalog by id, converting published
 * pound traits to kilograms. Purpose: sire choice must reach production, not
 * only the genetics ledger. Owner: livestock genetics.
 * Sync: trait keys and units must match catalog/data/genetics/genetics.json.
 */
export function sireGrowthEpdKg(
  referenceAnimals: readonly {
    readonly id: string;
    readonly role: string;
    readonly species_id: string;
    readonly epds: Readonly<Record<string, number>>;
  }[],
  sireId: string | undefined,
  speciesId: string,
  trait: 'birth_weight' | 'weaning_weight' | 'yearling_weight' | 'marbling',
): number {
  const animal = referenceAnimals.find(
    (candidate) =>
      candidate.id === sireId &&
      candidate.role === 'sire' &&
      candidate.species_id === speciesId,
  );
  if (animal === undefined) return 0;
  const metric = animal.epds[trait];
  if (typeof metric === 'number' && Number.isFinite(metric)) return metric;
  const imperial = animal.epds[`${trait}_lb`];
  return trait === 'marbling'
    ? 0
    : epdKg(typeof imperial === 'number' ? imperial : undefined, 'lb');
}

/**
 * Newborn weight shifted by the sire's birth-weight EPD, bounded to a share of
 * the published species birth weight. Purpose: gives EPDs a production effect.
 * Owner: livestock genetics. Sync: EPD is kg; keep the cap inside the published
 * curve's uncertainty so no sire can mint an arbitrarily heavy calf.
 */
export function epdAdjustedBirthWeightKg(
  baseBirthWeightKg: number,
  birthWeightEpdKg: number,
): number {
  if (!Number.isFinite(baseBirthWeightKg) || baseBirthWeightKg <= 0) {
    return baseBirthWeightKg;
  }
  if (!Number.isFinite(birthWeightEpdKg)) return baseBirthWeightKg;
  const cap = baseBirthWeightKg * EPD_WEIGHT_EFFECT_CAP_SHARE;
  const delta = Math.max(-cap, Math.min(cap, birthWeightEpdKg));
  return Math.round((baseBirthWeightKg + delta) * 100) / 100;
}

/**
 * Bounded growth multiplier from weaning/yearling EPDs on the published curve.
 * Purpose: frame genetics changes gain without escaping the curve ceiling.
 * Owner: livestock genetics. Sync: weights are kg; the +/-10% band is the
 * published-curve tolerance, not a new production calibration.
 */
export function epdGrowthMultiplier(
  curve: { readonly weanWeightKg: number; readonly marketWeightKg: number },
  epds: ExpectedProgenyDifferences,
): number {
  const weanTerm =
    curve.weanWeightKg > 0
      ? epdValue(epds, 'weaning_weight') / curve.weanWeightKg
      : 0;
  const yearlingTerm =
    curve.marketWeightKg > 0
      ? epdValue(epds, 'yearling_weight') / curve.marketWeightKg
      : 0;
  const raw = 1 + (weanTerm + yearlingTerm) / 2;
  return (
    Math.round(
      Math.max(
        1 - EPD_WEIGHT_EFFECT_CAP_SHARE,
        Math.min(1 + EPD_WEIGHT_EFFECT_CAP_SHARE, raw),
      ) * 1000,
    ) / 1000
  );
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
  readonly inbreedingForPair?: (
    sireId: string,
    damId: string,
  ) => number | undefined;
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
      // The pairwise pedigree coefficient describes this mating; a per-animal
      // coefficient is only a fallback when no pair calculation exists.
      const inbreeding =
        input.inbreedingForPair?.(sire.id, dam.id) ??
        sire.inbreedingPct ??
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

export function pedigreeAncestors(
  records: readonly GeneticsRecordState[],
  animalId: string,
  depth: number = PEDIGREE_DEPTH_CAP,
): readonly string[] {
  const byId = new Map(records.map((record) => [record.id, record]));
  const out: string[] = [];
  let frontier = [animalId];
  for (
    let depthLevel = 0;
    depthLevel < Math.min(depth, PEDIGREE_DEPTH_CAP);
    depthLevel += 1
  ) {
    const next: string[] = [];
    for (const id of frontier) {
      const rec = byId.get(id);
      if (rec === undefined) continue;
      if (rec.sireId !== undefined) {
        out.push(rec.sireId);
        next.push(rec.sireId);
      }
      if (rec.damId !== undefined) {
        out.push(rec.damId);
        next.push(rec.damId);
      }
    }
    frontier = next;
    if (frontier.length === 0) break;
  }
  return [...new Set(out)].slice(0, 64);
}

// @lat: [[livestock-systems#Livestock systems#Disease and health]]
export function pedigreeInbreedingPct(
  records: readonly GeneticsRecordState[],
  sireId: string,
  damId: string,
): number {
  const sireAnc = new Set(pedigreeAncestors(records, sireId));
  const damAnc = pedigreeAncestors(records, damId);
  const shared = damAnc.filter((ancestorId) => sireAnc.has(ancestorId));
  if (shared.length === 0) return 0;
  const base = 100 / 2 ** PEDIGREE_DEPTH_CAP;
  return Math.round(Math.min(25, shared.length * (base / 2)) * 100) / 100;
}

const CALVING_EPD_TRAITS: readonly string[] = [
  'birth_weight',
  'birth_weight_lb',
  'weaning_weight',
  'weaning_weight_lb',
  'milk',
  'milk_lb',
  'yearling_weight',
  'yearling_weight_lb',
  'calving_ease',
  'marbling',
  'feed_efficiency',
  'longevity',
];

function numericEpd(
  epds: Readonly<Record<string, number>> | undefined,
): number {
  if (epds === undefined) return 0;
  for (const trait of CALVING_EPD_TRAITS) {
    const value = epds[trait];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return 0;
}

export function resolveCalvingGenetics(
  records: readonly GeneticsRecordState[],
  sireId: string | undefined,
  damId: string,
  overrides: {
    readonly sireEpds?: ExpectedProgenyDifferences;
    readonly damEpds?: ExpectedProgenyDifferences;
  } = {},
): {
  readonly sireEpd: number;
  readonly damEpd: number;
  readonly inbreedingPct: number;
} {
  const byId = new Map(records.map((record) => [record.id, record]));
  const sireRecord = sireId === undefined ? undefined : byId.get(sireId);
  const damRecord =
    byId.get(damId) ??
    records.find(
      (record) =>
        record.herdId === damId &&
        (record.role === 'dam' ||
          record.role === 'offspring' ||
          record.role === 'replacement'),
    );
  const sireEpd =
    overrides.sireEpds === undefined
      ? numericEpd(sireRecord?.epds)
      : numericEpd(overrides.sireEpds as Readonly<Record<string, number>>);
  const damEpd =
    overrides.damEpds === undefined
      ? numericEpd(damRecord?.epds)
      : numericEpd(overrides.damEpds as Readonly<Record<string, number>>);
  const recordedInbreeding = Math.max(
    sireRecord?.inbreedingCoefficient ?? 0,
    damRecord?.inbreedingCoefficient ?? 0,
  );
  const pedigree =
    sireId === undefined
      ? 0
      : pedigreeInbreedingPct(records, sireId, damRecord?.id ?? damId);
  return {
    sireEpd,
    damEpd,
    inbreedingPct:
      Math.round(Math.max(pedigree, recordedInbreeding) * 100) / 100,
  };
}

export function ledgerBreedingCandidates(input: {
  readonly records: readonly GeneticsRecordState[];
  readonly speciesId: string;
  readonly clock: { readonly yearIndex: number; readonly day: number };
  readonly overrides?: {
    readonly sires?: readonly BreedingCandidate[];
    readonly dams?: readonly BreedingCandidate[];
  };
}): {
  readonly sires: BreedingCandidate[];
  readonly dams: BreedingCandidate[];
  readonly hypotheticalSires: BreedingCandidate[];
  readonly hypotheticalDams: BreedingCandidate[];
  readonly source: 'ledger';
} {
  // Caller-declared candidates are hypothetical only: their self-reported
  // EPDs can never shift a recommendation away from ledger truth.
  const hypotheticalSires = [...(input.overrides?.sires ?? [])];
  const hypotheticalDams = [...(input.overrides?.dams ?? [])];
  const sires: BreedingCandidate[] = [];
  const dams: BreedingCandidate[] = [];
  const clockOrdinal = input.clock.yearIndex * 365 + input.clock.day;
  for (const record of input.records) {
    if (
      record.role !== 'sire' &&
      record.role !== 'dam' &&
      record.role !== 'replacement'
    ) {
      continue;
    }
    const role = record.role === 'sire' ? 'sire' : 'dam';
    const target = role === 'sire' ? sires : dams;
    if (target.some((candidate) => candidate.id === record.id)) continue;
    const bornOrdinal =
      record.bornYearIndex === undefined || record.bornDay === undefined
        ? undefined
        : record.bornYearIndex * 365 + record.bornDay;
    target.push({
      id: record.id,
      role,
      speciesId: record.speciesId || input.speciesId,
      ageDays:
        bornOrdinal === undefined
          ? 730
          : Math.max(0, clockOrdinal - bornOrdinal),
      conditionScore: 3,
      epds: (record.epds as ExpectedProgenyDifferences | undefined) ?? {},
    });
  }
  return {
    sires,
    dams,
    hypotheticalSires,
    hypotheticalDams,
    source: 'ledger',
  };
}

export function replacementTargetForHerd(input: {
  readonly speciesId: string;
  readonly head: number;
  readonly cullRate?: number;
  readonly mortalityRate?: number;
  readonly growthRate?: number;
}): {
  readonly replacementRate: number;
  readonly replacementTargetHead: number;
  readonly replacementDue: boolean;
} {
  const rate = replacementRate({
    cullRate: input.cullRate ?? DEFAULT_REPLACEMENT_RATES[input.speciesId] ?? 0,
    mortalityRate: input.mortalityRate ?? 0,
    growthRate: input.growthRate ?? 0,
  });
  const replacementTargetHead = Math.min(
    Math.max(0, input.head),
    Math.round(Math.max(0, input.head) * rate),
  );
  return {
    replacementRate: rate,
    replacementTargetHead,
    replacementDue: replacementTargetHead > 0,
  };
}

export interface ReplacementPressureView {
  readonly projectedHead: number;
  readonly replacementRate: number;
  readonly replacementTargetHead: number;
  readonly breedingFemales: number;
  readonly speciesCount: number;
  readonly basis: string;
}

export function replacementPressureView(
  state: FarmState,
): ReplacementPressureView {
  const records = state.genetics?.records ?? [];
  const active = records.filter((record) => record.status === 'active');
  if (active.length === 0) {
    return {
      projectedHead: 0,
      replacementRate: 0,
      replacementTargetHead: 0,
      breedingFemales: 0,
      speciesCount: 0,
      basis: 'no active genetics ledger',
    };
  }
  const speciesIds = [
    ...new Set(active.map((record) => record.speciesId)),
  ].sort();
  let projectedHead = 0;
  let replacementTargetHead = 0;
  let breedingFemales = 0;
  let weightedRate = 0;
  let headTotal = 0;
  let speciesCount = 0;
  for (const speciesId of speciesIds) {
    const herds = state.livestock.filter(
      (herd) => herd.speciesId === speciesId,
    );
    if (herds.length === 0) continue;
    const cullRate = DEFAULT_REPLACEMENT_RATES[speciesId] ?? 0;
    const rate = replacementRate({ cullRate, mortalityRate: 0 });
    const cohorts = herds.flatMap((herd): AgeCohort[] => {
      const ageYears =
        herd.ageDays === undefined
          ? 1
          : Math.max(0, Math.round(herd.ageDays / 365));
      const seam = (herd.cohorts ?? []).map((cohort) => ({
        ageYears,
        head: Math.max(0, cohort.head),
      }));
      return seam.length > 0
        ? seam
        : [{ ageYears, head: Math.max(0, herd.head) }];
    });
    const head = cohorts.reduce((sum, cohort) => sum + cohort.head, 0);
    if (head <= 0) continue;
    const snapshots = projectHerdStructure({
      cohorts,
      annualCullRate: cullRate,
      years: 1,
    });
    const final = snapshots[snapshots.length - 1] ?? cohorts;
    projectedHead += final.reduce(
      (sum, cohort) => sum + Math.max(0, cohort.head),
      0,
    );
    replacementTargetHead += Math.round(head * rate);
    breedingFemales += cohorts
      .filter((cohort) => cohort.ageYears >= 1)
      .reduce((sum, cohort) => sum + cohort.head, 0);
    weightedRate += rate * head;
    headTotal += head;
    speciesCount += 1;
  }
  return {
    projectedHead,
    replacementRate:
      headTotal > 0
        ? Math.round((weightedRate / headTotal) * 10000) / 10000
        : 0,
    replacementTargetHead,
    breedingFemales,
    speciesCount,
    basis: 'active genetics ledger with persisted herd cohorts',
  };
}

export function geneticsBookValueAdjustment(
  records: readonly GeneticsRecordState[],
  catalog: GeneticsCatalog | undefined,
  speciesId: string,
): { readonly premiumPct: number; readonly discountPct: number } {  const reference = (catalog?.reference_animals ?? []).filter(
    (animal) => animal.species_id === speciesId,
  );
  const active = records.filter(
    (record) => record.status === 'active' && record.speciesId === speciesId,
  );
  if (reference.length === 0 || active.length === 0) {
    return { premiumPct: 0, discountPct: 0 };
  }
  const epdTotal = (
    epds: Readonly<Record<string, number>> | undefined,
  ): number =>
    Object.values(epds ?? {})
      .filter((value) => typeof value === 'number' && Number.isFinite(value))
      .reduce((sum, value) => sum + value, 0);
  const referenceEpd =
    reference.reduce((sum, animal) => sum + epdTotal(animal.epds), 0) /
    reference.length;
  const herdEpd =
    active.reduce((sum, record) => sum + epdTotal(record.epds), 0) /
    active.length;
  const referenceInbreeding =
    reference.reduce((sum, animal) => sum + animal.inbreeding_coefficient, 0) /
    reference.length;
  const herdInbreeding =
    active.reduce(
      (sum, record) => sum + (record.inbreedingCoefficient ?? 0),
      0,
    ) / active.length;
  const ceiling = DEFAULT_MAX_INBREEDING_PCT / 100;
  const premiumPct =
    referenceEpd > 0
      ? Math.round(Math.min(1, Math.max(0, herdEpd / referenceEpd - 1)) * 100)
      : 0;
  const discountPct =
    herdInbreeding > referenceInbreeding && ceiling > referenceInbreeding
      ? Math.round(
          Math.min(
            1,
            (herdInbreeding - referenceInbreeding) /
              (ceiling - referenceInbreeding),
          ) * 100,
        )
      : 0;
  return { premiumPct, discountPct };
}

/**
 * Applies the published genetics premium/discount to a base live-head price so
 * every outlet (live sale, cull, auction, processor) values the same animal on
 * one genetic-merit basis.
 */
export function geneticsAdjustedHeadPriceCents(
  baseCentsPerHead: number,
  records: readonly GeneticsRecordState[],
  catalog: GeneticsCatalog | undefined,
  speciesId: string,
): number {
  if (!Number.isSafeInteger(baseCentsPerHead) || baseCentsPerHead <= 0) {
    return baseCentsPerHead;
  }
  const adjustment = geneticsBookValueAdjustment(records, catalog, speciesId);
  if (adjustment.premiumPct === 0 && adjustment.discountPct === 0) {
    return baseCentsPerHead;
  }
  return Math.max(
    1,
    Math.round(
      baseCentsPerHead *
        (1 + adjustment.premiumPct / 100 - adjustment.discountPct / 100),
    ),
  );
}

/**
 * Catalog milk-EPD reference (lb) normalising dairy genetic merit, the midpoint
 * of the catalog's dairy reference animals. Keep in step with genetics.json; a
 * loaded catalog passed explicitly wins over this fallback.
 */
export const DAIRY_MILK_EPD_REFERENCE_LB = 1050;

/**
 * Maximum share of calibrated peak yield a milk EPD may move.
 * Purpose: keeps genetically superior herds inside the published Wood-curve
 * uncertainty so no forged EPD can mint unbounded milk. Owner: livestock
 * genetics. Sync: mirrors the +/-10% band used by `epdGrowthMultiplier`.
 */
export const DAIRY_MILK_EPD_YIELD_CAP_SHARE = 0.1;

/** Reads a milk EPD in pounds from either the metric or imperial catalog key. */
export function dairyMilkEpdLb(
  epds: Readonly<Record<string, number>> | undefined,
): number {
  if (epds === undefined) return 0;
  const metric = epds['milk'];
  if (typeof metric === 'number' && Number.isFinite(metric))
    return metric / KG_PER_LB;
  const imperial = epds['milk_lb'];
  return typeof imperial === 'number' && Number.isFinite(imperial)
    ? imperial
    : 0;
}

/**
 * Resolves the catalog milk-EPD reference for dairy, falling back to the
 * published value when the tick has no loaded genetics catalog.
 */
export function dairyMilkEpdReferenceLb(
  catalog?: Pick<GeneticsCatalog, 'reference_animals'>,
): number {
  const dairy = (catalog?.reference_animals ?? []).filter(
    (animal) => animal.species_id === 'dairy_cow',
  );
  if (dairy.length === 0) return DAIRY_MILK_EPD_REFERENCE_LB;
  const total = dairy.reduce(
    (sum, animal) => sum + dairyMilkEpdLb(animal.epds),
    0,
  );
  return total > 0 ? total / dairy.length : DAIRY_MILK_EPD_REFERENCE_LB;
}

/**
 * Per-herd peak lactation yield from active dairy EPDs, bounded by
 * `DAIRY_MILK_EPD_YIELD_CAP_SHARE` and derived only from persisted state, so a
 * high-merit herd actually yields more milk.
 */
export function dairyPeakYieldKgForHerd(input: {
  readonly records: readonly GeneticsRecordState[];
  readonly basePeakYieldKg: number;
  /** When present, averages only this herd's active dairy records. */
  readonly herdId?: string;
  readonly catalog?: Pick<GeneticsCatalog, 'reference_animals'>;
}): number {
  const base = Number.isFinite(input.basePeakYieldKg)
    ? Math.max(0, input.basePeakYieldKg)
    : 0;
  const active = input.records.filter(
    (record) =>
      record.status === 'active' &&
      record.speciesId === 'dairy_cow' &&
      (input.herdId === undefined || record.herdId === input.herdId),
  );
  if (active.length === 0 || base === 0) return base;
  const herdEpd =
    active.reduce((sum, record) => sum + dairyMilkEpdLb(record.epds), 0) /
    active.length;
  if (herdEpd <= 0) return base;
  const reference = dairyMilkEpdReferenceLb(input.catalog);
  if (reference <= 0) return base;
  const cap = DAIRY_MILK_EPD_YIELD_CAP_SHARE;
  const factor = Math.min(
    1 + cap,
    Math.max(1 - cap, 1 + cap * (herdEpd / reference - 1)),
  );
  return Math.round(base * factor * 10000) / 10000;
}

export function syncProtocolSireSelection(input: {
  readonly sireId?: unknown;
  readonly sire_id?: unknown;
  readonly semenSku?: unknown;
  readonly semen_sku?: unknown;
}): { readonly sireId: string; readonly semenSku: string } {
  const read = (...values: readonly unknown[]): string => {
    for (const value of values) {
      if (typeof value === 'string' && value.length > 0) return value;
    }
    return '';
  };
  return {
    sireId: read(input.sireId, input.sire_id),
    semenSku: read(input.semenSku, input.semen_sku, 'standard'),
  };
}

// @lat: [[livestock#Livestock and apiary#Detail levels]]
export interface SyncConceptionInput {
  readonly sireId?: string;
  readonly semenSku?: string;
  readonly nitrogenTankLevelPct?: number;
}

export function syncProtocolConception(input: {
  readonly args: {
    readonly sireId?: unknown;
    readonly sire_id?: unknown;
    readonly semenSku?: unknown;
    readonly semen_sku?: unknown;
  };
  readonly tMaxC?: number;
  readonly rhPct?: number;
  readonly nitrogenTankLevelPct?: number;
  readonly insemination?: SyncConceptionInput;
}): {
  readonly sireId: string;
  readonly semenSku: string;
  readonly probability: number;
  readonly heatDetection: string;
} {
  const selection = syncProtocolSireSelection({
    ...input.args,
    ...(input.insemination?.sireId === undefined
      ? {}
      : { sireId: input.insemination.sireId }),
    ...(input.insemination?.semenSku === undefined
      ? {}
      : { semenSku: input.insemination.semenSku }),
  });
  const nitrogenTankLevelPct =
    input.insemination?.nitrogenTankLevelPct ?? input.nitrogenTankLevelPct;
  const heatDetection = 'synchronized';
  return {
    ...selection,
    ...conceptionProbability({
      semenSku: selection.semenSku,
      heatDetection,
      ...(input.tMaxC === undefined ? {} : { tMaxC: input.tMaxC }),
      ...(input.rhPct === undefined ? {} : { rhPct: input.rhPct }),
      ...(nitrogenTankLevelPct === undefined ? {} : { nitrogenTankLevelPct }),
    }),
    heatDetection,
  };
}
