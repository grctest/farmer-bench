/**
 * Species growth curves, age classes and reproduction transitions.
 *
 * Growth-species batches previously used inline start/cap weights and a flat
 * feed-conversion ratio. This module centralises the published species curve
 * so the tick, cohort readout and agent tools share one age-structured model.
 */

import {
  calibratedFeedConversionRatio,
  livestockRoleForHerd,
  resolveLivestockRoleBaseline,
} from './calibrated-livestock.ts';

export type AgeClass =
  | 'neonate'
  | 'juvenile'
  | 'grower'
  | 'finisher'
  | 'mature';

/** Structured species growth curve exchanged between livestock growth callers. */
export interface SpeciesGrowthCurve {
  readonly speciesId: string;
  readonly birthWeightKg: number;
  readonly weanWeightKg: number;
  readonly marketWeightKg: number;
  readonly matureWeightKg: number;
  /** Days from birth to market weight. */
  readonly daysToMarket: number;
  /** Biological ceiling on daily gain at the grower stage (kg/head/day). */
  readonly peakDailyGainKg: number;
  /** Best-case feed conversion (kg feed per kg gain). */
  readonly feedConversionRatio: number;
  /** Annual replacement rate used for age-structured herd projection. */
  readonly replacementRate: number;
  /** Productive lifespan before culling (days). */
  readonly lifespanDays: number;
  /** Days from birth to weaning (swine two-stage curve). */
  readonly weanAgeDays?: number;
  /** Days from weaning to nursery exit (swine two-stage curve). */
  readonly nurseryDays?: number;
  /** Live weight at nursery exit / finisher entry (kg). */
  readonly nurseryWeightKg?: number;
}

// @lat: [[livestock-systems#Livestock systems#Nutrition and growth]]
/**
 * Feeder-cattle placement weight (kg/head) at finishing-contract start: one
 * shared purchase weight for tick, cohort readout and buy handler (380 -> 650
 * kg in 180 days at 1.5 kg/day). Must match COHORT_START_WEIGHT_KG in
 * livestock-health.ts and persisted avgWeightKg; weanWeightKg is not this.
 */
export const FEEDLOT_PURCHASE_WEIGHT_KG = 380;

/**
 * Feeder-cattle placement age (days from birth) when bought into a feedlot.
 * A bought-in feeder is placed after weaning; days on feed are measured from
 * this placement age. Kept separate from WEAN_MIN_AGE_DAYS because feedlot
 * stock is never weaned on-farm.
 */
export const FEEDLOT_PLACEMENT_AGE_DAYS = 180;

/** Shared species growth curves constant used across livestock growth calculations. */
export const SPECIES_GROWTH_CURVES: Readonly<
  Record<string, SpeciesGrowthCurve>
> = {
  broiler: {
    speciesId: 'broiler',
    birthWeightKg: 0.04,
    weanWeightKg: 0.4,
    marketWeightKg: 3.5,
    matureWeightKg: 4.2,
    daysToMarket: 63,
    peakDailyGainKg: 0.06,
    feedConversionRatio: 1.8,
    replacementRate: 1,
    lifespanDays: 63,
  },
  feedlot: {
    speciesId: 'feedlot',
    birthWeightKg: 40,
    weanWeightKg: 250,
    marketWeightKg: 650,
    matureWeightKg: 750,
    daysToMarket: 180,
    peakDailyGainKg: 1.5,
    feedConversionRatio: 6,
    replacementRate: 0.9,
    lifespanDays: 540,
  },
  swine: {
    speciesId: 'swine',
    birthWeightKg: 1.5,
    weanWeightKg: 7,
    marketWeightKg: 140,
    matureWeightKg: 220,
    // Two-stage swine cycle: 1.5 -> 7 kg by weaning (day 21), 7 -> 25 kg over
    // the 42-day nursery, 25 -> 140 kg over the 120-day finishing stage.
    daysToMarket: 183,
    peakDailyGainKg: 0.85,
    feedConversionRatio: 3,
    replacementRate: 0.4,
    lifespanDays: 900,
    weanAgeDays: 21,
    nurseryDays: 42,
    nurseryWeightKg: 25,
  },
  // Stage-scoped swine roles: the nursery grows 15-55 lb stock to finisher
  // entry, while a breeding sow is already mature and cycles on the 160-day
  // farrowing interval. Both keep the swine species for housing and rations.
  swine_nursery: {
    speciesId: 'swine_nursery',
    birthWeightKg: 7,
    weanWeightKg: 7,
    marketWeightKg: 25,
    matureWeightKg: 30,
    daysToMarket: 42,
    peakDailyGainKg: 0.45,
    feedConversionRatio: 1.8,
    replacementRate: 1,
    lifespanDays: 60,
  },
  swine_sow: {
    speciesId: 'swine_sow',
    birthWeightKg: 135,
    weanWeightKg: 140,
    marketWeightKg: 220,
    matureWeightKg: 240,
    daysToMarket: 160,
    peakDailyGainKg: 0.3,
    feedConversionRatio: 6,
    replacementRate: 0.4,
    lifespanDays: 900,
  },
  sheep: {
    speciesId: 'sheep',
    birthWeightKg: 4,
    weanWeightKg: 25,
    marketWeightKg: 55,
    matureWeightKg: 80,
    daysToMarket: 150,
    peakDailyGainKg: 0.3,
    feedConversionRatio: 5,
    replacementRate: 0.2,
    lifespanDays: 2_190,
  },
  beef_cow_calf: {
    speciesId: 'beef_cow_calf',
    birthWeightKg: 35,
    weanWeightKg: 250,
    marketWeightKg: 550,
    matureWeightKg: 650,
    daysToMarket: 540,
    peakDailyGainKg: 1.2,
    feedConversionRatio: 6,
    replacementRate: 0.15,
    lifespanDays: 2_920,
  },
  dairy_cow: {
    speciesId: 'dairy_cow',
    birthWeightKg: 40,
    weanWeightKg: 180,
    marketWeightKg: 600,
    matureWeightKg: 680,
    daysToMarket: 730,
    peakDailyGainKg: 0.9,
    feedConversionRatio: 6.5,
    replacementRate: 0.3,
    lifespanDays: 2_190,
  },
  layer: {
    speciesId: 'layer',
    birthWeightKg: 0.04,
    weanWeightKg: 0.5,
    marketWeightKg: 2,
    matureWeightKg: 2,
    daysToMarket: 126,
    peakDailyGainKg: 0.02,
    feedConversionRatio: 2.2,
    replacementRate: 1,
    lifespanDays: 540,
  },
};

/** Age-class boundaries as a share of the species time to market. */
export function ageClassForAge(speciesId: string, ageDays: number): AgeClass {
  const curve = SPECIES_GROWTH_CURVES[speciesId];
  if (curve === undefined) return 'mature';
  if (!Number.isFinite(ageDays) || ageDays < 0) {
    throw new RangeError('age must be finite and non-negative');
  }
  const share = ageDays / curve.daysToMarket;
  if (share < 0.05) return 'neonate';
  if (share < 0.25) return 'juvenile';
  if (share < 0.75) return 'grower';
  if (share < 1) return 'finisher';
  return 'mature';
}

/** Normalised Gompertz-like progress from 0 to 1 over a stage. */
function stageProgress(progress: number): number {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  return (1 - Math.exp(-3.2 * progress)) / (1 - Math.exp(-3.2));
}

/** Weight on the species curve at a given age. */
export function weightAtAgeKg(speciesId: string, ageDays: number): number {
  const curve = SPECIES_GROWTH_CURVES[speciesId];
  if (curve === undefined) return 0;
  if (!Number.isFinite(ageDays) || ageDays < 0) {
    throw new RangeError('age must be finite and non-negative');
  }
  if (ageDays <= 0) return curve.birthWeightKg;
  // Two-stage swine curve: honour the weaning and nursery waypoints instead of
  // folding the whole birth-to-market span into one early surge.
  if (
    curve.weanAgeDays !== undefined &&
    curve.nurseryDays !== undefined &&
    curve.nurseryWeightKg !== undefined
  ) {
    const weanAge = curve.weanAgeDays;
    const nurseryEnd = weanAge + curve.nurseryDays;
    if (ageDays <= weanAge) {
      const share = Math.min(1, ageDays / Math.max(1, weanAge));
      return (
        curve.birthWeightKg + (curve.weanWeightKg - curve.birthWeightKg) * share
      );
    }
    if (ageDays <= nurseryEnd) {
      const share = Math.min(
        1,
        (ageDays - weanAge) / Math.max(1, curve.nurseryDays),
      );
      return (
        curve.weanWeightKg +
        (curve.nurseryWeightKg - curve.weanWeightKg) * share
      );
    }
    if (ageDays <= curve.daysToMarket) {
      const growDays = Math.max(1, curve.daysToMarket - nurseryEnd);
      const share = Math.min(1, (ageDays - nurseryEnd) / growDays);
      return (
        curve.nurseryWeightKg +
        (curve.marketWeightKg - curve.nurseryWeightKg) * share
      );
    }
  }
  const progress = Math.min(1, ageDays / curve.daysToMarket);
  if (ageDays <= curve.daysToMarket) {
    // Normalised Gompertz-like curve that reaches market weight exactly.
    const growth = stageProgress(progress);
    const marketGain = curve.marketWeightKg - curve.birthWeightKg;
    return curve.birthWeightKg + marketGain * growth;
  }
  const matureProgress = Math.min(
    1,
    (ageDays - curve.daysToMarket) /
      Math.max(1, curve.lifespanDays - curve.daysToMarket),
  );
  return (
    curve.marketWeightKg +
    (curve.matureWeightKg - curve.marketWeightKg) * matureProgress
  );
}

/**
 * Single live-weight authority for a persisted herd: the weighed average when
 * one exists, otherwise the species age curve for a herd that records its age.
 * Every outlet (grade, payout, weigh default, status, weight advice) reads this
 * so an unweighed herd cannot be graded at 0 kg while priced at another basis.
 */
export function resolvedHerdWeightKg(herd: {
  readonly speciesId: string;
  readonly avgWeightKg?: number;
  readonly daysSinceBirth?: number;
}): number | undefined {
  if (
    typeof herd.avgWeightKg === 'number' &&
    Number.isFinite(herd.avgWeightKg) &&
    herd.avgWeightKg > 0
  ) {
    return herd.avgWeightKg;
  }
  if (
    typeof herd.daysSinceBirth !== 'number' ||
    !Number.isFinite(herd.daysSinceBirth)
  ) {
    return undefined;
  }
  const curveWeight = weightAtAgeKg(
    herd.speciesId,
    Math.max(0, herd.daysSinceBirth),
  );
  return curveWeight > 0 ? curveWeight : undefined;
}

/** Daily gain ceiling at the animal's current weight and age. */
export function dailyGainCeilingKg(
  speciesId: string,
  currentWeightKg: number,
): number {
  const curve = SPECIES_GROWTH_CURVES[speciesId];
  if (curve === undefined) return 0;
  const remaining = Math.max(0, curve.marketWeightKg - currentWeightKg);
  // Peak gain is reached near mid-growth; young/old animals gain less.
  const share = currentWeightKg / Math.max(1, curve.marketWeightKg);
  const ageFactor = Math.max(0.25, 1 - Math.abs(share - 0.55) * 0.8);
  return Math.min(curve.peakDailyGainKg * ageFactor, remaining);
}

/** Feed needed to add one kilogram of gain at the current weight. */
export function feedConversionAtWeight(
  speciesId: string,
  currentWeightKg: number,
): number {
  const curve = SPECIES_GROWTH_CURVES[speciesId];
  if (curve === undefined) return Number.POSITIVE_INFINITY;
  const share = Math.max(
    0,
    Math.min(1, currentWeightKg / Math.max(1, curve.marketWeightKg)),
  );
  return curve.feedConversionRatio * (0.8 + share * 0.4);
}

/** Estimated age from a live weight on the species curve. */
export function ageFromWeightDays(
  speciesId: string,
  weightKg: number,
): number | null {
  const curve = SPECIES_GROWTH_CURVES[speciesId];
  if (curve === undefined) return null;
  if (!Number.isFinite(weightKg) || weightKg < 0) {
    throw new RangeError('weight must be finite and non-negative');
  }
  if (weightKg <= curve.birthWeightKg) return 0;
  if (weightKg >= curve.marketWeightKg) return curve.daysToMarket;
  let low = 0;
  let high = curve.daysToMarket;
  for (let step = 0; step < 40; step += 1) {
    const mid = (low + high) / 2;
    if (weightAtAgeKg(speciesId, mid) < weightKg) low = mid;
    else high = mid;
  }
  return Math.round((low + high) / 2);
}

/** Minimum age (days) before a calf can be weaned onto a saleable product. */
export const WEAN_MIN_AGE_DAYS: Readonly<Record<string, number>> = {
  beef_cow_calf: 180,
  dairy_cow: 180,
  sheep: 90,
  swine: 21,
};

/** Share of market weight a calf must reach before weaning. */
export const WEAN_MIN_WEIGHT_SHARE = 0.35;

// @lat: [[livestock-systems#Livestock systems#Weaning and young-stock sale]]
/** Catalog product used when a weaned young animal is processed for sale. */
export function weanedSaleProductId(
  speciesId: string,
  herd?: {
    readonly sowHead?: number;
    readonly avgWeightKg?: number;
    readonly daysSinceBirth?: number;
  },
): string | null {
  // Swine roles share the species but not the outlet: nursery and finisher
  // stock wean as piglets, while a breeding sow is culled, never weaned.
  // A persisted sow herd resolves to `swine_sow` (not the species baseline),
  // so it must not be offered the piglet outlet.
  const roleId =
    herd === undefined
      ? resolveLivestockRoleBaseline(speciesId)?.roleId
      : livestockRoleForHerd({ speciesId, ...herd });
  if (roleId === 'swine_nursery' || roleId === 'swine_finish') return 'piglet';
  if (roleId === 'swine_sow') return null;
  switch (speciesId) {
    case 'beef_cow_calf':
    case 'dairy_cow':
      return 'beef-calf';
    case 'sheep':
      return 'lamb';
    default:
      return null;
  }
}

/** Seeded-independent gate for weaning one cohort of young stock. */
export function weanEligibility(input: {
  readonly speciesId: string;
  readonly ageDays: number;
  readonly weightKg: number;
  readonly head: number;
}): {
  readonly eligible: boolean;
  readonly reason: string;
  readonly minAgeDays: number;
  readonly minWeightKg: number;
} {
  const curve = SPECIES_GROWTH_CURVES[input.speciesId];
  const minAgeDays = WEAN_MIN_AGE_DAYS[input.speciesId] ?? 90;
  const minWeightKg = curve
    ? Math.round(curve.weanWeightKg * WEAN_MIN_WEIGHT_SHARE * 10) / 10
    : 0;
  if (
    input.speciesId === 'feedlot' ||
    !Object.hasOwn(WEAN_MIN_AGE_DAYS, input.speciesId)
  ) {
    return {
      eligible: false,
      reason: 'species is not eligible for weaning',
      minAgeDays,
      minWeightKg,
    };
  }
  if (!Number.isFinite(input.ageDays) || input.ageDays < 0) {
    return { eligible: false, reason: 'invalid age', minAgeDays, minWeightKg };
  }
  if (!Number.isFinite(input.weightKg) || input.weightKg < 0) {
    return {
      eligible: false,
      reason: 'invalid weight',
      minAgeDays,
      minWeightKg,
    };
  }
  if (!Number.isSafeInteger(input.head) || input.head <= 0) {
    return {
      eligible: false,
      reason: 'invalid head count',
      minAgeDays,
      minWeightKg,
    };
  }
  if (input.ageDays < minAgeDays) {
    return {
      eligible: false,
      reason: 'below weaning age',
      minAgeDays,
      minWeightKg,
    };
  }
  if (input.weightKg < minWeightKg) {
    return {
      eligible: false,
      reason: 'below weaning weight',
      minAgeDays,
      minWeightKg,
    };
  }
  return { eligible: true, reason: 'eligible', minAgeDays, minWeightKg };
}

/**
 * Weaned-head premium in cents. Derived from the published growth curve and
 * paid only on weaned head; the sale gate and NAV consume this one authority.
 */
export function weanedHeadPremiumCents(
  speciesId: string,
  head: number,
): number {
  // A breeding sow has no weaned outlet (see weanedSaleProductId), so she
  // earns no weaned premium even when head is tagged as weaned. Feedlot stock
  // is bought in after weaning and never has a weaned young-stock outlet.
  if (resolveLivestockRoleBaseline(speciesId)?.roleId === 'swine_sow') return 0;
  if (speciesId === 'feedlot') return 0;
  const curve = SPECIES_GROWTH_CURVES[speciesId];
  if (curve === undefined || !Number.isSafeInteger(head) || head <= 0) return 0;
  return Math.round(curve.weanWeightKg * head * 20);
}

/** Age-structured stage readout for the cohort/observation tools. */
export function speciesStageReport(
  speciesId: string,
  ageDays: number,
  weightKg: number,
): {
  readonly ageClass: AgeClass;
  readonly daysToMarket: number;
  readonly dailyGainKg: number;
  readonly feedConversionRatio: number;
  readonly matureWeightKg: number;
} {
  const curve = SPECIES_GROWTH_CURVES[speciesId];
  if (curve === undefined) {
    return {
      ageClass: 'mature',
      daysToMarket: 0,
      dailyGainKg: 0,
      feedConversionRatio: 0,
      matureWeightKg: 0,
    };
  }
  const gain = dailyGainCeilingKg(speciesId, weightKg);
  return {
    ageClass: ageClassForAge(speciesId, ageDays),
    daysToMarket:
      gain <= 0 ? 0 : Math.ceil((curve.marketWeightKg - weightKg) / gain),
    dailyGainKg: Math.round(gain * 1000) / 1000,
    // The night tick converts feed with the calibrated lifecycle ratio, so
    // the growth readout must publish that same authority rather than the
    // weight-scaled helper (which remains for the broiler grade ladder).
    feedConversionRatio:
      Math.round(
        (calibratedFeedConversionRatio(speciesId) ??
          feedConversionAtWeight(speciesId, weightKg)) * 100,
      ) / 100,
    matureWeightKg: curve.matureWeightKg,
  };
}

/** Named reproduction stage variant used across livestock growth. */
export type ReproductionStage =
  | 'open'
  | 'bred'
  | 'pregnant'
  | 'calving'
  | 'lactating'
  | 'dry';

/** Species-specific gestation and breeding window. */
export interface ReproductionCurve {
  readonly gestationDays: number;
  readonly voluntaryWaitDays: number;
  readonly targetCalvingIntervalDays: number;
  readonly litterSize: number;
}

/** Shared reproduction curves constant used across livestock growth calculations. */
export const REPRODUCTION_CURVES: Readonly<Record<string, ReproductionCurve>> =
  {
    cow: {
      gestationDays: 283,
      voluntaryWaitDays: 60,
      targetCalvingIntervalDays: 343,
      litterSize: 1,
    },
    ewe: {
      gestationDays: 147,
      voluntaryWaitDays: 45,
      targetCalvingIntervalDays: 197,
      litterSize: 1.5,
    },
    sow: {
      gestationDays: 114,
      voluntaryWaitDays: 5,
      targetCalvingIntervalDays: 160,
      litterSize: 10,
    },
    doe: {
      gestationDays: 150,
      voluntaryWaitDays: 45,
      targetCalvingIntervalDays: 200,
      litterSize: 1.8,
    },
  };

// @lat: [[livestock#Livestock and apiary#Detail levels]]
/**
 * Advances one reproduction transition. Calving produces litter-size head at
 * term, reopens the female and starts lactation; early returns keep the stage.
 */
export function advanceReproduction(input: {
  readonly species: string;
  readonly stage: ReproductionStage;
  readonly daysBred: number;
  readonly ageDays: number;
  readonly conditionScore: number;
  readonly seed?: number;
}): {
  readonly stage: ReproductionStage;
  readonly daysBred: number;
  readonly calvedHead: number;
  readonly conception: boolean;
  readonly reason: string;
} {
  const curve = REPRODUCTION_CURVES[input.species];
  if (curve === undefined) {
    throw new RangeError(`unknown reproduction species: ${input.species}`);
  }
  if (!Number.isFinite(input.daysBred) || input.daysBred < 0) {
    throw new RangeError('days bred must be finite and non-negative');
  }
  if (
    !Number.isFinite(input.conditionScore) ||
    input.conditionScore < 1 ||
    input.conditionScore > 5
  ) {
    throw new RangeError('condition score must be between 1 and 5');
  }
  if (input.stage === 'open') {
    const mature = input.ageDays >= curve.gestationDays;
    const ready = mature && input.conditionScore >= 2.5;
    return {
      stage: ready ? 'bred' : 'open',
      daysBred: 0,
      calvedHead: 0,
      conception: ready,
      reason: ready
        ? 'conceived'
        : mature
          ? 'condition below breeding threshold'
          : 'too young to breed',
    };
  }
  if (input.stage === 'bred' || input.stage === 'pregnant') {
    const daysBred = input.daysBred + 1;
    if (daysBred < curve.gestationDays) {
      return {
        stage: 'pregnant',
        daysBred,
        calvedHead: 0,
        conception: true,
        reason: 'gestating',
      };
    }
    const litter = Math.max(1, Math.round(curve.litterSize));
    return {
      stage: 'lactating',
      daysBred: 0,
      calvedHead: litter,
      conception: true,
      reason: `calved ${litter} head`,
    };
  }
  return {
    stage: input.stage,
    daysBred: input.daysBred,
    calvedHead: 0,
    conception: false,
    reason: 'no transition',
  };
}

/** Age-structure projection for a breeding herd or flock. */
export function projectAgeStructure(input: {
  readonly speciesId: string;
  readonly breedingFemales: number;
  readonly replacementRate: number;
  readonly years: number;
}): readonly { readonly year: number; readonly breedingFemales: number }[] {
  const curve = SPECIES_GROWTH_CURVES[input.speciesId];
  if (curve === undefined) {
    throw new RangeError(`unknown species: ${input.speciesId}`);
  }
  if (!Number.isFinite(input.breedingFemales) || input.breedingFemales < 0) {
    throw new RangeError('breeding females must be finite and non-negative');
  }
  if (
    !Number.isFinite(input.replacementRate) ||
    input.replacementRate < 0 ||
    input.replacementRate > 1
  ) {
    throw new RangeError('replacement rate must be between 0 and 1');
  }
  if (!Number.isSafeInteger(input.years) || input.years < 0) {
    throw new RangeError('years must be a non-negative integer');
  }
  const rows: { year: number; breedingFemales: number }[] = [];
  let breedingFemales = input.breedingFemales;
  for (let year = 0; year <= input.years; year += 1) {
    rows.push({ year, breedingFemales: Math.round(breedingFemales) });
    const replacements = breedingFemales * input.replacementRate;
    breedingFemales = breedingFemales - replacements + replacements * 0.9;
  }
  return rows;
}
