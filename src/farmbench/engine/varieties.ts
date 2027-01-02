/** Models seed varieties, relative maturity, and trait tradeoffs. */

import type { VarietyCatalog } from '../catalog/schemas.ts';
import {
  rankCatalogVarieties,
  varietiesForCropFromCatalog,
} from '../catalog/varieties.ts';
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import { sensitivitiesForCrop } from './phenology.ts';
import { type ForecastFieldOptions, forecastWeather } from './weather.ts';

/**
 * Per-field stress signals that change a variety's expected yield fit. Every
 * field is 0..1 (or a boolean); absent values are neutral. The ranker uses the
 * traits it already carries (drought tolerance, disease resistance) to decide
 * which variety loses least under the field's actual stress.
 */
export interface VarietyFieldStress {
  readonly compaction?: number;
  readonly stoneLoad?: number;
  readonly limeStale?: boolean;
  readonly waterShortfall?: number;
  readonly diseasePressure?: number;
}

/**
 * Market destination fit: the specialty programme a variety would be sold
 * under, its approved variety list and the premium it pays. Approved
 * varieties are weighted by the premium, and every row discloses whether it
 * is approved so a caller can see the match instead of inferring it.
 */
export interface VarietyDestinationFit {
  readonly programmeId?: string;
  readonly approvedVarietyIds?: readonly string[];
  readonly premiumPct?: number;
}

/** Traits used to reweight field stress for one variety. */
export interface VarietyStressTraits {
  readonly droughtTolerance: number;
  readonly diseaseResistance: number;
}

/**
 * Scales crop stress sensitivity by variety traits exactly once, shared by the
 * whole-field stand creation and the zoned planting path so a variety behaves
 * the same on both field shapes.
 */
export function varietyStressSensitivities(
  cropId: string,
  traits: VarietyStressTraits | undefined,
): readonly [number, number, number, number, number, number] {
  const base = sensitivitiesForCrop(cropId);
  const waterWeight = 1 - 0.3 * (traits?.droughtTolerance ?? 0);
  const pestWeight = 1 - 0.3 * (traits?.diseaseResistance ?? 0);
  const scaled = [
    base[0] * waterWeight,
    base[1],
    base[2],
    base[3] * pestWeight,
    base[4],
    base[5],
  ] as const;
  const total = scaled.reduce((sum, weight) => sum + weight, 0);
  if (!(total > 0)) {
    return base;
  }
  return [
    scaled[0] / total,
    scaled[1] / total,
    scaled[2] / total,
    scaled[3] / total,
    scaled[4] / total,
    scaled[5] / total,
  ];
}

export interface Variety {
  readonly id: string;
  readonly cropId: string;
  readonly relativeMaturityDays: number;
  readonly gddToMaturity: number;
  readonly coldTolerance: number;
  readonly droughtTolerance: number;
  readonly diseaseResistance: number;
  readonly seedCostCentsPerAcre: number;
  readonly yieldPotentialFactor: number;
}

/** Structured variety choice exchanged between varieties callers. */
export interface VarietyChoice {
  readonly variety: Variety;
  readonly expectedYieldFactor: number;
  readonly coldRiskFactor: number;
  readonly reason: string;
}

/** Representative commercial maturities; ratings are provisional magnitudes. */
export const VARIETIES: readonly Variety[] = [
  {
    id: 'corn-95rm',
    cropId: 'corn',
    relativeMaturityDays: 95,
    gddToMaturity: 1250,
    coldTolerance: 0.7,
    droughtTolerance: 0.5,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 9800,
    yieldPotentialFactor: 0.92,
  },
  {
    id: 'corn_early_95rm',
    cropId: 'corn_early',
    relativeMaturityDays: 92,
    gddToMaturity: 1150,
    coldTolerance: 0.75,
    droughtTolerance: 0.5,
    diseaseResistance: 0.55,
    seedCostCentsPerAcre: 9408,
    yieldPotentialFactor: 0.96,
  },
  {
    id: 'corn-105rm',
    cropId: 'corn',
    relativeMaturityDays: 105,
    gddToMaturity: 1400,
    coldTolerance: 0.5,
    droughtTolerance: 0.6,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 10500,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'corn-115rm',
    cropId: 'corn',
    relativeMaturityDays: 115,
    gddToMaturity: 1550,
    coldTolerance: 0.35,
    droughtTolerance: 0.65,
    diseaseResistance: 0.55,
    seedCostCentsPerAcre: 11200,
    yieldPotentialFactor: 1.06,
  },
  {
    id: 'soybean-2.0mg',
    cropId: 'soybean',
    relativeMaturityDays: 105,
    gddToMaturity: 1300,
    coldTolerance: 0.55,
    droughtTolerance: 0.55,
    diseaseResistance: 0.65,
    seedCostCentsPerAcre: 6200,
    yieldPotentialFactor: 0.95,
  },
  {
    id: 'soybean-2.8mg',
    cropId: 'soybean',
    relativeMaturityDays: 118,
    gddToMaturity: 1450,
    coldTolerance: 0.4,
    droughtTolerance: 0.6,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 6600,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'oats-1100gdd',
    cropId: 'oats',
    relativeMaturityDays: 92,
    // Matches the catalog to_maturity_c_days so a caller-supplied target can
    // be reconciled against the same authority as other small grains.
    gddToMaturity: 1100,
    coldTolerance: 0.85,
    droughtTolerance: 0.5,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 5400,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'winter-wheat-early',
    cropId: 'winter_wheat',
    relativeMaturityDays: 300,
    // Matches the catalog to_maturity_c_days for winter wheat; the planting
    // completion clamps any caller-supplied target around this authority.
    gddToMaturity: 1650,
    coldTolerance: 0.9,
    droughtTolerance: 0.5,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 3800,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'sorghum-1300gdd',
    cropId: 'sorghum',
    relativeMaturityDays: 115,
    // Matches the catalog to_maturity_c_days so a caller-supplied sorghum
    // variety target reconciles against the same authority as other crops.
    gddToMaturity: 1300,
    coldTolerance: 0.45,
    droughtTolerance: 0.9,
    diseaseResistance: 0.65,
    seedCostCentsPerAcre: 7000,
    yieldPotentialFactor: 1.0,
  },
  // Provisional oilseed rows (estimate/low): maturities bracket the sunflower
  // catalog target of 1200 C-days; the early row trades yield for cold/aerial
  // disease escape, the full-season row carries higher yield potential.
  {
    id: 'sunflower-early-1100gdd',
    cropId: 'sunflower',
    relativeMaturityDays: 100,
    gddToMaturity: 1100,
    coldTolerance: 0.7,
    droughtTolerance: 0.65,
    diseaseResistance: 0.7,
    seedCostCentsPerAcre: 6200,
    yieldPotentialFactor: 0.94,
  },
  {
    id: 'sunflower-full-1250gdd',
    cropId: 'sunflower',
    relativeMaturityDays: 115,
    gddToMaturity: 1250,
    coldTolerance: 0.45,
    droughtTolerance: 0.75,
    diseaseResistance: 0.55,
    seedCostCentsPerAcre: 7400,
    yieldPotentialFactor: 1.0,
  },
  // Provisional spring-canola rows (estimate/low) around the catalog 1100
  // C-day target: the early row buys cold/heat escape at lower yield potential,
  // the full-season row carries the higher ceiling.
  {
    id: 'canola-early-1000gdd',
    cropId: 'canola',
    relativeMaturityDays: 95,
    gddToMaturity: 1000,
    coldTolerance: 0.75,
    droughtTolerance: 0.55,
    diseaseResistance: 0.65,
    seedCostCentsPerAcre: 6400,
    yieldPotentialFactor: 0.92,
  },
  {
    id: 'canola-full-1100gdd',
    cropId: 'canola',
    relativeMaturityDays: 105,
    gddToMaturity: 1100,
    coldTolerance: 0.5,
    droughtTolerance: 0.6,
    diseaseResistance: 0.55,
    seedCostCentsPerAcre: 7600,
    yieldPotentialFactor: 1.0,
  },
  // Provisional rows for the crops that had no variety choice (S-1): each
  // matches the catalog to_maturity_c_days for its crop.
  {
    id: 'barley-1100gdd',
    cropId: 'barley',
    relativeMaturityDays: 95,
    gddToMaturity: 1100,
    coldTolerance: 0.8,
    droughtTolerance: 0.55,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 4600,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'dry-bean-1100gdd',
    cropId: 'dry_bean',
    relativeMaturityDays: 100,
    gddToMaturity: 1100,
    coldTolerance: 0.35,
    droughtTolerance: 0.55,
    diseaseResistance: 0.55,
    seedCostCentsPerAcre: 6800,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'pumpkin-1100gdd',
    cropId: 'pumpkin',
    relativeMaturityDays: 105,
    gddToMaturity: 1100,
    coldTolerance: 0.35,
    droughtTolerance: 0.5,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 7200,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'sugar-beet-1550gdd',
    cropId: 'sugar_beet',
    relativeMaturityDays: 150,
    gddToMaturity: 1550,
    coldTolerance: 0.6,
    droughtTolerance: 0.5,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 7400,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'potato_russet_standard',
    cropId: 'potato',
    relativeMaturityDays: 100,
    gddToMaturity: 1350,
    coldTolerance: 0.5,
    droughtTolerance: 0.5,
    diseaseResistance: 0.5,
    seedCostCentsPerAcre: 9000,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'potato_blight_resistant',
    cropId: 'potato',
    relativeMaturityDays: 102,
    gddToMaturity: 1350,
    coldTolerance: 0.5,
    droughtTolerance: 0.5,
    diseaseResistance: 0.85,
    seedCostCentsPerAcre: 9720,
    yieldPotentialFactor: 0.96,
  },
  {
    id: 'cover-mix-750gdd',
    cropId: 'cover_mix',
    relativeMaturityDays: 70,
    gddToMaturity: 750,
    coldTolerance: 0.75,
    droughtTolerance: 0.65,
    diseaseResistance: 0.7,
    seedCostCentsPerAcre: 2600,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'cut_flowers_mixed_early',
    cropId: 'cut_flowers',
    relativeMaturityDays: 94,
    gddToMaturity: 282,
    coldTolerance: 0.55,
    droughtTolerance: 0.5,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 349_200,
    yieldPotentialFactor: 0.94,
  },
  {
    id: 'cut_flowers_mixed_full',
    cropId: 'cut_flowers',
    relativeMaturityDays: 100,
    gddToMaturity: 300,
    coldTolerance: 0.5,
    droughtTolerance: 0.5,
    diseaseResistance: 0.5,
    seedCostCentsPerAcre: 374_400,
    yieldPotentialFactor: 1.04,
  },
  {
    id: 'sunflower_flowers_ornamental_early',
    cropId: 'sunflower_flowers',
    relativeMaturityDays: 110,
    gddToMaturity: 331,
    coldTolerance: 0.55,
    droughtTolerance: 0.55,
    diseaseResistance: 0.65,
    seedCostCentsPerAcre: 211_680,
    yieldPotentialFactor: 0.93,
  },
  {
    id: 'sunflower_flowers_ornamental_tall',
    cropId: 'sunflower_flowers',
    relativeMaturityDays: 118,
    gddToMaturity: 371,
    coldTolerance: 0.45,
    droughtTolerance: 0.6,
    diseaseResistance: 0.55,
    seedCostCentsPerAcre: 226_800,
    yieldPotentialFactor: 1.06,
  },
];

// @lat: [[enterprise-economics#Enterprise economics#Varieties and soil grading]]
/** Lists varieties registered for a crop. */
export function varietiesForCrop(cropId: string): Variety[] {
  return VARIETIES.filter((variety) => variety.cropId === cropId);
}

/**
 * One authoritative variety list for a crop, merging the engine table with the
 * catalog varieties `plant_field` also accepts. A duplicated id with
 * conflicting GDD or yield values is a validation error rather than a silent
 * override, and the published guide and planting validator both read this list
 * so no accepted variety can be missing from `get_crop_guide`.
 */
export interface CanonicalCropVariety {
  readonly id: string;
  readonly gddToMaturity: number;
  readonly yieldPotentialFactor: number;
  readonly source: 'engine' | 'catalog';
}

export function canonicalVarietiesForCrop(input: {
  readonly cropId: string;
  readonly cropGddToMaturity: number;
  readonly catalog?: VarietyCatalog;
}): readonly CanonicalCropVariety[] {
  if (
    !Number.isFinite(input.cropGddToMaturity) ||
    input.cropGddToMaturity <= 0
  ) {
    throw new RangeError('crop GDD to maturity must be finite and positive');
  }
  const byId = new Map<string, CanonicalCropVariety>();
  for (const variety of varietiesForCrop(input.cropId)) {
    byId.set(variety.id, {
      id: variety.id,
      gddToMaturity: variety.gddToMaturity,
      yieldPotentialFactor: variety.yieldPotentialFactor,
      source: 'engine',
    });
  }
  if (input.catalog === undefined) return [...byId.values()];
  for (const variety of varietiesForCropFromCatalog(
    input.catalog,
    input.cropId,
  )) {
    const gddToMaturity = Math.round(
      input.cropGddToMaturity * (1 + variety.maturity_offset_days / 100),
    );
    const yieldPotentialFactor = variety.yield_potential_pct / 100;
    const existing = byId.get(variety.id);
    if (existing !== undefined) {
      // Engine rows are the planting authority; a catalog row for the same id
      // may differ only within rounding/calibration tolerance. A genuine
      // conflict is a validation error rather than a silent override.
      const gddSkew =
        Math.abs(existing.gddToMaturity - gddToMaturity) /
        Math.max(1, gddToMaturity);
      if (
        gddSkew > 0.05 ||
        Math.abs(existing.yieldPotentialFactor - yieldPotentialFactor) > 0.02
      ) {
        throw new TypeError(
          `variety ${variety.id} conflicts: engine gdd ${existing.gddToMaturity} yield ${existing.yieldPotentialFactor} vs catalog gdd ${gddToMaturity} yield ${yieldPotentialFactor}`,
        );
      }
      continue;
    }
    byId.set(variety.id, {
      id: variety.id,
      gddToMaturity,
      yieldPotentialFactor,
      source: 'catalog',
    });
  }
  return [...byId.values()];
}

/**
 * Full-season versus late/cold-stress tradeoff: ranks varieties by expected
 * yield after discounting frost risk against remaining season GDD.
 */
export function rankVarieties(
  cropId: string,
  remainingSeasonGdd: number,
  frostRisk: number,
): VarietyChoice[] {
  if (!Number.isFinite(remainingSeasonGdd) || remainingSeasonGdd < 0) {
    throw new RangeError(
      'remaining season GDD must be finite and non-negative',
    );
  }
  if (!Number.isFinite(frostRisk) || frostRisk < 0 || frostRisk > 1) {
    throw new RangeError('frost risk must be between 0 and 1');
  }
  return varietiesForCrop(cropId)
    .map((variety) => {
      const maturityShortfall = Math.max(
        0,
        (variety.gddToMaturity - remainingSeasonGdd) / variety.gddToMaturity,
      );
      const coldRisk = frostRisk * (1 - variety.coldTolerance);
      const expectedYieldFactor =
        variety.yieldPotentialFactor *
        (1 - maturityShortfall) *
        (1 - coldRisk * 0.5);
      return {
        variety,
        expectedYieldFactor,
        coldRiskFactor: coldRisk,
        reason:
          maturityShortfall > 0
            ? 'late maturity discounted against remaining GDD'
            : coldRisk > 0.2
              ? 'cold tolerance discounted under frost risk'
              : 'full-season potential retained',
      };
    })
    .sort(
      (firstVariety, secondVariety) =>
        secondVariety.expectedYieldFactor - firstVariety.expectedYieldFactor,
    );
}

/**
 * One season-GDD multiplier for every variety/replant read. The replant advice
 * path and the ranking path must not publish different remaining-GDD figures.
 */
export const SEASON_GDD_PER_DAY = 12;

/** Remaining season GDD from the current crop-year day (one canonical path). */
export function remainingSeasonGddForDay(
  day: number,
  daysPerYear = DAYS_PER_CROP_YEAR,
): number {
  if (!Number.isFinite(day) || day < 1 || day > daysPerYear) {
    throw new RangeError('day must be within the crop year');
  }
  return Math.max(0, Math.round((daysPerYear - day) * SEASON_GDD_PER_DAY));
}

/** Frost risk derived from the seeded same-day forecast when not supplied. */
export function seededFrostRiskForDay(
  seed: string,
  day: number,
  field?: ForecastFieldOptions,
): number {
  const forecast = forecastWeather(seed, day, 0, day, field);
  return Math.max(0, Math.min(1, Math.max(0, 2 - forecast.tMinC) / 10));
}

/** One ranked variety entry from the canonical engine+catalog ranker. */
export interface RankedVarietyChoice {
  readonly id: string;
  readonly cropId: string;
  readonly expectedYieldFactor: number;
  readonly coldRiskFactor: number;
  readonly reason: string;
  readonly source: 'engine' | 'catalog';
  /** Yield discount from field stress (compaction/stone/lime/water/disease). */
  readonly stressPenalty?: number;
  /** True/false when a destination programme's approved list was supplied. */
  readonly destinationApproved?: boolean;
}

const clampUnit = (value: number | undefined): number => {
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
};

function varietyStressPenalty(
  traits: VarietyStressTraits,
  stress: VarietyFieldStress | undefined,
): number {
  if (stress === undefined) return 0;
  const water = clampUnit(stress.waterShortfall);
  const disease = clampUnit(stress.diseasePressure);
  const compaction = clampUnit(stress.compaction);
  const stone = clampUnit(stress.stoneLoad);
  const lime = stress.limeStale === true ? 1 : 0;
  return Math.min(
    0.6,
    water * 0.25 * (1 - traits.droughtTolerance) +
      disease * 0.25 * (1 - traits.diseaseResistance) +
      compaction * 0.05 +
      stone * 0.05 +
      lime * 0.03,
  );
}

function fitAdjustedChoice<T extends RankedVarietyChoice>(
  choice: T,
  traits: VarietyStressTraits,
  fieldStress: VarietyFieldStress | undefined,
  destination: VarietyDestinationFit | undefined,
): T {
  const penalty = varietyStressPenalty(traits, fieldStress);
  const approved = destination?.approvedVarietyIds;
  const destinationApproved =
    approved === undefined ? undefined : approved.includes(choice.id);
  const premiumPct = Math.max(0, destination?.premiumPct ?? 0);
  const premiumFactor = destinationApproved === true ? 1 + premiumPct / 100 : 1;
  const adjusted =
    Math.round(
      choice.expectedYieldFactor * (1 - penalty) * premiumFactor * 1000,
    ) / 1000;
  return {
    ...choice,
    expectedYieldFactor: Math.max(0, adjusted),
    ...(penalty > 0
      ? { stressPenalty: Math.round(penalty * 1000) / 1000 }
      : {}),
    ...(destinationApproved === undefined ? {} : { destinationApproved }),
  };
}

/**
 * Canonical variety/crop ranking path. Engine maturities and purchasable
 * catalog SKUs are ranked together, with remaining GDD and frost risk derived
 * from the calendar and seeded forecast unless an explicit assumption is
 * supplied. Optional field stress and destination fit fold into every row so
 * one call expresses field-and-market fit. Returns an empty list only when
 * neither source knows the crop.
 */
export function rankVarietiesCanonical(input: {
  readonly cropId: string;
  readonly catalog?: VarietyCatalog;
  readonly seed?: string;
  readonly day?: number;
  readonly remainingSeasonGdd?: number;
  readonly frostRisk?: number;
  readonly latePlantingDays?: number;
  readonly field?: ForecastFieldOptions;
  readonly fieldStress?: VarietyFieldStress;
  readonly destination?: VarietyDestinationFit;
}): readonly RankedVarietyChoice[] {
  const day = input.day ?? DAYS_PER_CROP_YEAR;
  const remainingSeasonGdd =
    input.remainingSeasonGdd ?? remainingSeasonGddForDay(day);
  const frostRisk =
    input.frostRisk ??
    seededFrostRiskForDay(input.seed ?? 'farmbench', day, input.field);
  const engineTraitsById = new Map(
    varietiesForCrop(input.cropId).map((variety) => [
      variety.id,
      {
        droughtTolerance: variety.droughtTolerance,
        diseaseResistance: variety.diseaseResistance,
      },
    ]),
  );
  const engine = rankVarieties(input.cropId, remainingSeasonGdd, frostRisk).map(
    (choice) =>
      fitAdjustedChoice(
        {
          id: choice.variety.id,
          cropId: choice.variety.cropId,
          expectedYieldFactor:
            Math.round(choice.expectedYieldFactor * 1000) / 1000,
          coldRiskFactor: Math.round(choice.coldRiskFactor * 1000) / 1000,
          reason: choice.reason,
          source: 'engine' as const,
        },
        {
          droughtTolerance: choice.variety.droughtTolerance,
          diseaseResistance: choice.variety.diseaseResistance,
        },
        input.fieldStress,
        input.destination,
      ),
  );
  const catalog =
    input.catalog === undefined
      ? []
      : rankCatalogVarieties({
          catalog: input.catalog,
          cropId: input.cropId,
          remainingGdd: remainingSeasonGdd,
          frostRisk,
          ...(input.latePlantingDays === undefined
            ? {}
            : { latePlantingDays: input.latePlantingDays }),
        }).map((choice) => {
          const engineTraits = engineTraitsById.get(choice.variety.id);
          return fitAdjustedChoice(
            {
              id: choice.variety.id,
              cropId: choice.variety.crop_id,
              expectedYieldFactor: choice.expectedYieldFactor,
              coldRiskFactor: Math.round(frostRisk * 1000) / 1000,
              reason: choice.reason,
              source: 'catalog' as const,
            },
            {
              droughtTolerance: engineTraits?.droughtTolerance ?? 0.5,
              diseaseResistance: choice.variety.disease_resistance_pct / 100,
            },
            input.fieldStress,
            input.destination,
          );
        });
  // S-3: engine and catalog share ids; keep one row per id, preferring the
  // purchasable catalog SKU when a catalog is supplied.
  const merged = new Map<string, RankedVarietyChoice>();
  for (const choice of engine) merged.set(choice.id, choice);
  for (const choice of catalog) merged.set(choice.id, choice);
  return [...merged.values()].sort(
    (left, right) =>
      right.expectedYieldFactor - left.expectedYieldFactor ||
      compareCodeUnits(left.id, right.id),
  );
}

/**
 * Shared seed-lot planting check for scheduler/activation. Trait seed that is
 * unlicensed, or a lot whose seed chain cannot be established, is refused
 * before a planting work order books land.
 */
export function seedLotPlantingEligibility(input: {
  readonly traitSeed: boolean;
  readonly traitLicensed: boolean | undefined;
  readonly seedChainEstablished: boolean;
}): {
  readonly ok: boolean;
  readonly code: string;
  readonly enablingTool: string;
} {
  if (input.traitSeed && input.traitLicensed !== true) {
    return {
      ok: false,
      code: 'SEED_LICENSE_REQUIRED',
      enablingTool: 'relicense_seed',
    };
  }
  if (!input.seedChainEstablished) {
    return {
      ok: false,
      code: 'SEED_CHAIN_REQUIRED',
      enablingTool: 'order_input',
    };
  }
  return { ok: true, code: 'OK', enablingTool: 'plant_field' };
}

/** Germination factor from soil temperature and seed vigor. */
export function germinationFactor(
  soilTempC: number,
  minGerminationTempC: number,
  seedVigor = 1,
): number {
  if (!Number.isFinite(soilTempC) || !Number.isFinite(minGerminationTempC)) {
    throw new RangeError('germination temperatures must be finite');
  }
  if (!Number.isFinite(seedVigor) || seedVigor < 0 || seedVigor > 1) {
    throw new RangeError('seed vigor must be between 0 and 1');
  }
  if (soilTempC < minGerminationTempC) return 0;
  const warmth = Math.min(1, (soilTempC - minGerminationTempC) / 8 + 0.5);
  return Math.max(0, Math.min(1, warmth)) * seedVigor;
}

/** Maturity day for a planting day and relative maturity length. */
export function maturityDay(
  plantingDay: number,
  relativeMaturityDays: number,
): number {
  if (!Number.isInteger(plantingDay) || plantingDay < 1 || plantingDay > 365) {
    throw new RangeError('planting day must be an integer within 1-365');
  }
  if (!Number.isFinite(relativeMaturityDays) || relativeMaturityDays <= 0) {
    throw new RangeError('relative maturity must be finite and positive');
  }
  return ((plantingDay - 1 + Math.round(relativeMaturityDays)) % 365) + 1;
}
