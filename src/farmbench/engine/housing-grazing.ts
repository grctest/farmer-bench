/** Models housing capacity, pasture growth, stocking density, and forage chains. */
import { acresToHectares } from '../core/units.ts';
import type { FarmState } from './state/types.ts';

/** Published standing-forage ceiling for a grazed paddock or pasture acre. */
export const PASTURE_FORAGE_CEILING_KG_HA = 4_000;

/** Structured pasture state exchanged between housing grazing callers. */
export interface PastureState {
  readonly acres: number;
  readonly forageKgHa: number;
  readonly growthStage: 'dormant' | 'early' | 'peak' | 'late';
}

/** Structured grazing herd exchanged between housing grazing callers. */
export interface GrazingHerd {
  readonly head: number;
  readonly animalUnitPerHead: number;
  readonly dailyForageKgPerAu: number;
}

/** Average animal-unit equivalents by species class. */
export const ANIMAL_UNITS: Readonly<Record<string, number>> = {
  cow_calf: 1.0,
  stocker: 0.6,
  ewe: 0.2,
  doe: 0.15,
  sow: 0.4,
  layer_flock_100: 0.05,
};

/**
 * Per-head animal units by livestock species. Ruminant classes mirror the
 * legacy tick mapping exactly; poultry is refined from the per-100-bird
 * flock unit to a per-bird share (the legacy mapping charged every layer
 * 100x its pasture draw). Provisional estimate pending M13-10 review.
 */
export const AU_PER_HEAD_BY_SPECIES: Readonly<Record<string, number>> = {
  beef_cow_calf: 1.0,
  dairy_cow: 1.0,
  feedlot: 0.6,
  sheep: 0.2,
  swine: 0.4,
  layer: 0.005,
  broiler: 0.004,
};

/** Per-head animal units for a livestock species (unknown species: 1.0). */
export function auPerHeadForSpecies(speciesId: string): number {
  return AU_PER_HEAD_BY_SPECIES[speciesId] ?? 1.0;
}

// @lat: [[livestock-systems#Livestock systems#Housing and grazing]]
/** Daily pasture regrowth in kg/ha from rain and nitrogen. */
export function pastureGrowthKgHa(
  rainMm: number,
  nitrogenKgHa: number,
  stage: PastureState['growthStage'],
  forageFactor = 1,
): number {
  if (!Number.isFinite(rainMm) || rainMm < 0) {
    throw new RangeError('rain must be finite and non-negative');
  }
  if (!Number.isFinite(nitrogenKgHa) || nitrogenKgHa < 0) {
    throw new RangeError('nitrogen must be finite and non-negative');
  }
  const stageFactor =
    stage === 'peak' ? 1 : stage === 'early' ? 0.6 : stage === 'late' ? 0.4 : 0;
  const water = Math.min(1, rainMm / 25);
  const nitrogen = Math.min(1, 0.4 + nitrogenKgHa / 100);
  return 45 * stageFactor * Math.min(water, nitrogen) * forageFactor;
}

/** Grazing days available before the standing forage is exhausted. */
export function grazingDaysAvailable(
  pasture: PastureState,
  herd: GrazingHerd,
  utilizationPct = 50,
): number {
  assertPasture(pasture);
  assertHerd(herd);
  if (
    !Number.isFinite(utilizationPct) ||
    utilizationPct <= 0 ||
    utilizationPct > 100
  ) {
    throw new RangeError('utilization must be within 0-100');
  }
  const usableKg =
    acresToHectares(pasture.acres) *
    pasture.forageKgHa *
    (utilizationPct / 100);
  const dailyNeedKg =
    herd.head * herd.animalUnitPerHead * herd.dailyForageKgPerAu;
  if (dailyNeedKg <= 0) return Number.POSITIVE_INFINITY;
  return usableKg / dailyNeedKg;
}

/** Sustainable stocking density (animal units per hectare) by species. */
export const SUSTAINABLE_AU_PER_HA: Readonly<Record<string, number>> = {
  beef_cow_calf: 2,
  dairy_cow: 2,
  feedlot: 2,
  sheep: 3,
  layer: 4,
  broiler: 4,
  swine: 3,
};

/** Sustainable animal-unit density for a species (unknown species: 2). */
export function sustainableAuPerHaForSpecies(speciesId: string): number {
  return SUSTAINABLE_AU_PER_HA[speciesId] ?? 2;
}

/**
 * Grazeable pasture acres: acres assigned to pasture that still carry standing
 * forage, falling back to the assigned total when every acre is eaten bare so
 * a herd cannot escape the overstock penalty by exhausting the grass.
 */
export function grazeablePastureAcres(
  fields: readonly {
    readonly pastureAcres?: number;
    readonly forageKgHa?: number;
  }[],
): number {
  const assigned = fields.reduce(
    (total, field) => total + Math.max(0, field.pastureAcres ?? 0),
    0,
  );
  const grazeable = fields.reduce(
    (total, field) =>
      total +
      ((field.pastureAcres ?? 0) > 0 && (field.forageKgHa ?? 0) > 0
        ? (field.pastureAcres ?? 0)
        : 0),
    0,
  );
  return grazeable > 0 ? grazeable : assigned;
}

/** Species whose ration draws on standing pasture forage. */
export const PASTURE_SPECIES: readonly string[] = [
  'beef_cow_calf',
  'feedlot',
  'sheep',
  'dairy_cow',
];

/** True when a herd is a pasture species that can draw on grazed ground. */
export function isPastureGrazingSpecies(speciesId: string): boolean {
  return PASTURE_SPECIES.includes(speciesId);
}

/** A grazing herd's shared pasture denominator key. */
export type GrazingGroupKey = string;

/** One shared pasture group: the acreage and aggregate animal units. */
export interface GrazingGroup {
  readonly key: GrazingGroupKey;
  readonly acres: number;
  readonly animalUnits: number;
}

/**
 * Resolves the shared pasture/paddock denominator for every grazing herd.
 * Purpose: two herds on the same pasture or paddock must share one density
 * denominator rather than each seeing the full acreage; confined non-grazing
 * herds are excluded. Owner: engine/housing-grazing.ts.
 */
export function pastureGrazingGroups(input: {
  readonly herds: readonly {
    readonly id: string;
    readonly head: number;
    readonly speciesId: string;
    readonly paddockId?: string;
    readonly housing?: string;
  }[];
  readonly paddocks?:
    | readonly { readonly id: string; readonly acres: number }[]
    | undefined;
  readonly pastureAcres: number;
}): {
  readonly byHerdId: ReadonlyMap<string, GrazingGroup>;
  readonly groups: ReadonlyMap<GrazingGroupKey, GrazingGroup>;
} {
  const paddockAcres = new Map<string, number>();
  for (const paddock of input.paddocks ?? []) {
    paddockAcres.set(paddock.id, paddock.acres);
  }
  const totals = new Map<
    GrazingGroupKey,
    { acres: number; animalUnits: number }
  >();
  for (const herd of input.herds) {
    if (!(herd.head > 0)) continue;
    if (!isPastureGrazingSpecies(herd.speciesId)) continue;
    const hasPaddock = herd.paddockId !== undefined;
    const range = (herd.housing ?? 'confined') === 'range';
    if (!hasPaddock && !(range && input.pastureAcres > 0)) continue;
    const key: GrazingGroupKey = herd.paddockId ?? '__field__';
    const acres = hasPaddock
      ? (paddockAcres.get(herd.paddockId as string) ?? 0)
      : input.pastureAcres;
    if (!(acres > 0)) continue;
    const existing = totals.get(key) ?? { acres, animalUnits: 0 };
    existing.animalUnits += herd.head * auPerHeadForSpecies(herd.speciesId);
    totals.set(key, existing);
  }
  const groups = new Map<GrazingGroupKey, GrazingGroup>();
  for (const [key, value] of totals) {
    groups.set(key, {
      key,
      acres: value.acres,
      animalUnits: value.animalUnits,
    });
  }
  const byHerdId = new Map<string, GrazingGroup>();
  for (const herd of input.herds) {
    const key: GrazingGroupKey = herd.paddockId ?? '__field__';
    const group = groups.get(key);
    if (group !== undefined) byHerdId.set(herd.id, group);
  }
  return { byHerdId, groups };
}

/** Stocking density in animal units per hectare. */
export function stockingDensityAuHa(
  herd: GrazingHerd,
  pastureAcres: number,
): number {
  assertHerd(herd);
  if (!Number.isFinite(pastureAcres) || pastureAcres <= 0) {
    throw new RangeError('pasture acres must be finite and positive');
  }
  return (herd.head * herd.animalUnitPerHead) / (pastureAcres * 0.404686);
}

/** Hard ceiling on the overstocking condition penalty, in condition points. */
export const OVERSTOCKING_CONDITION_PENALTY_CAP = 2;
/** Hard ceiling on the daily mortality uplift from sustained overstocking. */
export const OVERSTOCKING_MORTALITY_UPLIFT_CAP = 0.05;

/**
 * Overstocking penalty in condition-score points: zero at or below the
 * sustainable density, rising linearly to 2 points at double stocking.
 */
export function overstockingConditionPenalty(
  densityAuHa: number,
  sustainableAuHa: number,
): number {
  if (
    !Number.isFinite(densityAuHa) ||
    densityAuHa < 0 ||
    !Number.isFinite(sustainableAuHa) ||
    sustainableAuHa <= 0
  ) {
    throw new RangeError('stocking densities must be finite and positive');
  }
  if (densityAuHa <= sustainableAuHa) return 0;
  return Math.min(
    OVERSTOCKING_CONDITION_PENALTY_CAP,
    ((densityAuHa - sustainableAuHa) / sustainableAuHa) * 2,
  );
}

/** Additional daily mortality probability under sustained overstocking. */
export function overstockingMortalityUplift(
  densityAuHa: number,
  sustainableAuHa: number,
): number {
  const penalty = overstockingConditionPenalty(densityAuHa, sustainableAuHa);
  return Math.min(OVERSTOCKING_MORTALITY_UPLIFT_CAP, penalty * 0.01);
}

/** Hay yield in kg from rainfall and nitrogen over the cutting acres. */
export function hayYieldKg(
  rainMm: number,
  nitrogenKgHa: number,
  acres: number,
): number {
  if (!Number.isFinite(rainMm) || rainMm < 0) {
    throw new RangeError('rain must be finite and non-negative');
  }
  if (!Number.isFinite(nitrogenKgHa) || nitrogenKgHa < 0) {
    throw new RangeError('nitrogen must be finite and non-negative');
  }
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('hay acres must be finite and positive');
  }
  const water = Math.min(1, rainMm / 300);
  const nitrogen = Math.min(1, 0.5 + nitrogenKgHa / 120);
  return acres * 0.404686 * 4000 * Math.min(water, nitrogen);
}

/** Silage quality score 0–100 from harvest moisture and fermentation days. */
export function silageQualityScore(
  moisturePct: number,
  fermentationDays: number,
): number {
  if (
    !Number.isFinite(moisturePct) ||
    moisturePct < 0 ||
    moisturePct > 100 ||
    !Number.isFinite(fermentationDays) ||
    fermentationDays < 0
  ) {
    throw new RangeError('silage inputs are out of range');
  }
  const moistureScore =
    moisturePct >= 60 && moisturePct <= 70
      ? 100
      : Math.max(0, 100 - Math.abs(moisturePct - 65) * 6);
  const fermentScore = Math.min(100, fermentationDays * 5);
  return Math.round(moistureScore * 0.7 + fermentScore * 0.3);
}

export interface GrazingReserveView {
  readonly pastureAcres: number;
  readonly estimatedHayKg: number;
  readonly silageQualityScore: number;
  readonly basis: string;
}

export function grazingReserveView(state: FarmState): GrazingReserveView {
  const pastureFields = state.fields.filter(
    (field) => (field.pastureAcres ?? 0) > 0,
  );
  if (pastureFields.length === 0) {
    return {
      pastureAcres: 0,
      estimatedHayKg: 0,
      silageQualityScore: 0,
      basis: 'no pasture seam',
    };
  }
  const acres = pastureFields.reduce(
    (sum, field) => sum + Math.max(0, field.pastureAcres ?? 0),
    0,
  );
  if (acres <= 0) {
    return {
      pastureAcres: 0,
      estimatedHayKg: 0,
      silageQualityScore: 0,
      basis: 'no pasture seam',
    };
  }
  const rainMm =
    pastureFields.reduce(
      (sum, field) => sum + Math.max(0, field.soil.waterMm),
      0,
    ) / pastureFields.length;
  const nitrogenKgHa =
    pastureFields.reduce(
      (sum, field) => sum + Math.max(0, field.soil.nitrateNitrogenKgHa),
      0,
    ) / pastureFields.length;
  const estimatedHayKg = Math.round(hayYieldKg(rainMm, nitrogenKgHa, acres));
  const silageLots = state.inventory.filter(
    (lot) =>
      lot.productId === 'silage' ||
      (lot.storageQuality?.cropId ?? '') === 'corn_silage',
  );
  const moisturePct =
    silageLots.length === 0
      ? 65
      : silageLots.reduce(
          (sum, lot) => sum + Math.min(100, Math.max(0, lot.moisturePct ?? 65)),
          0,
        ) / silageLots.length;
  const fermentationDays =
    silageLots.length === 0
      ? 0
      : silageLots.reduce(
          (sum, lot) => sum + Math.max(0, lot.storageQuality?.curingDays ?? 0),
          0,
        ) / silageLots.length;
  return {
    pastureAcres: Math.round(acres * 100) / 100,
    estimatedHayKg,
    silageQualityScore: silageQualityScore(moisturePct, fermentationDays),
    basis: 'pasture soil water/nitrogen and persisted silage lots',
  };
}

/** Daily bedding requirement in kg for housed animals. */
export function dailyBeddingKg(head: number, kgPerHead = 0.5): number {
  if (!Number.isSafeInteger(head) || head < 0) {
    throw new RangeError('head must be a non-negative safe integer');
  }
  if (!Number.isFinite(kgPerHead) || kgPerHead < 0) {
    throw new RangeError('bedding rate must be finite and non-negative');
  }
  return head * kgPerHead;
}

/** Rejects pasture records with impossible areas or forage. */
function assertPasture(pasture: PastureState): void {
  if (!Number.isFinite(pasture.acres) || pasture.acres <= 0) {
    throw new RangeError('pasture acres must be finite and positive');
  }
  if (!Number.isFinite(pasture.forageKgHa) || pasture.forageKgHa < 0) {
    throw new RangeError('standing forage must be finite and non-negative');
  }
}

/** Rejects herd records with impossible head counts or intake. */
function assertHerd(herd: GrazingHerd): void {
  if (!Number.isSafeInteger(herd.head) || herd.head < 0) {
    throw new RangeError('herd head must be a non-negative safe integer');
  }
  if (
    !Number.isFinite(herd.animalUnitPerHead) ||
    herd.animalUnitPerHead <= 0 ||
    !Number.isFinite(herd.dailyForageKgPerAu) ||
    herd.dailyForageKgPerAu < 0
  ) {
    throw new RangeError('herd intake parameters are out of range');
  }
}

/**
 * Free-range vs confinement welfare rates (POST-exported drift guards).
 * Provisional estimates pending M13-10 external review — see
 * `catalog/data/realism/calibration.json` + source-register rows.
 */
export const FOX_RAID_TAKE_SHARE = 0.03;
/** Shared confined outbreak mortality per day constant used across housing grazing calculations. */
export const CONFINED_OUTBREAK_MORTALITY_PER_DAY = 0.02 / 365;
/** Shared range health bonus constant used across housing grazing calculations. */
export const RANGE_HEALTH_BONUS = 0.25;

/**
 * Feed-multiplier band per housing kind, shared by the housing guide matrix and
 * the daily care-need calculation so a range herd's extra ration is priced the
 * same way in readiness and the Night tick.
 */
export const HOUSING_FEED_MULTIPLIER: Readonly<Record<string, number>> = {
  freerange: 1.08,
  pasture: 0.9,
  confinement: 1,
  freestall: 1,
  brooder: 1,
  pen: 1,
};
