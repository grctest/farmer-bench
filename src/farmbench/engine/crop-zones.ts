/** Per-zone multicrop stands, strips, phenology, lots and rotation.

Operates on the `ZoneState` contract shape through {@link ZoneWithCrop}.
Lot rules: one `CommodityLot` per harvested zone (`L-{fieldId}-{zoneId}-{cropId}-Y{yearIndex}[-cutN]`),
quantity from yield x acres x quality, the grade ladder (PHI, moisture, test weight,
cracked grain, then `harvestGrade()`), and value at reference price minus dockage.
 */

import coverMixCatalog from '../catalog/data/crops/cover_mix.json' with {
  type: 'json',
};
import {
  daylightHoursForRunDay,
  janDayOfYearFromRunDay,
} from '../core/calendar.ts';
import { ToolInputError } from '../core/errors.ts';
import { resistanceFactorAfterSpray } from './application-constraints.ts';
import { AMES_ANCHOR } from './calibrated-weather.ts';
import {
  nightChillHoursForSoilTemp,
  SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS,
  WINTER_WHEAT_CRITICAL_DAY_HOURS,
  WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
} from './chill-photoperiod.ts';
import { resolveVarietyTraits } from './crop-completion.ts';
import {
  evaluateCropKillGates,
  type FloweringHeatGroup,
  hailReplantRecommendedForStand,
} from './crop-kill-gates.ts';
import { PROVISIONAL_HARVEST_COST_RATE } from './crop-valuation.ts';
import {
  type FieldHistoryRecord,
  hasHistoryRecordForCropYear,
  rotationAcceptance,
  type ZoneHistoryContribution,
  zoneHistoryContributionsFromZones,
} from './field-history.ts';
import { rollupZoneScalars, type ZoneScalarRollup } from './field-zones.ts';
import {
  createFlowerCuttingState,
  FLOWER_GRADES,
  FLOWER_HANDLING_CLASS,
  FLOWER_SALE_UNIT,
  type FlowerCuttingState,
  type FlowerCutWindow,
  isFlowerCropId,
} from './flower-contract.ts';
import { type FlowerQualityState, isFlowerGrade } from './flower-quality.ts';
import {
  DEFAULT_GRADE_DISCOUNT,
  GRADE_DISCOUNTS,
  worstGrade,
} from './grade-discounts.ts';
import {
  harvestGrade,
  harvestToInventory,
  type InventoryLot,
} from './harvest.ts';
import {
  diseaseInfectionPressure,
  leafWetnessHours,
  type PestKind,
  profileForCropState,
} from './pests.ts';
import {
  advanceCropStandTick,
  COVER_MIX_FULL_BIOMASS_KG_HA,
  type CropStand,
  coverMixBiomassKgHa,
  createCropStand,
  type DailyQualityInputs,
  effectiveGddForDay,
  flowerCutCycleForYear,
  flowerStandHarvestReady,
  gddForDay,
  VERNALIZATION_REQUIRED_CHILLING_HOURS,
  vernalizationProgress,
} from './phenology.ts';
import { soilClassYieldMultiplier } from './soil-grading.ts';
import { productMode } from './sprayer-hygiene.ts';
import type { ZoneState } from './state/realism-contracts.ts';
import type { InventoryStorageQualityState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import {
  CRUSTING_EMERGENCE,
  calibratedPlantingCropForCrop,
  calibratedPlantingSoilTempGate,
  crustingEmergenceLossFraction,
  FINAL_PLANTING_VOID_FACTOR,
  FLOWERING_HEAT_RULES,
  finalPlantingCoverage,
  floweringHeatRecordedFactor,
  hasReplantTriggerForCrop,
  plantingDateFitnessFactor,
  populationYieldFactor,
  type REPLANT_TRIGGERS,
  replantEconomics,
  replantTargetForCrop,
  replantTriggered,
  soilTemperatureGate,
  timingSlopeForCrop,
} from './timing-curves.ts';
import { varietyStressSensitivities } from './varieties.ts';
import {
  type DailyWeather,
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  NEUTRAL_RELATIVE_HUMIDITY_PCT,
} from './weather.ts';
import {
  biologicalYield,
  continuousCornFactorForHistory,
  hailDamageFactor,
  yieldPotential,
} from './yield.ts';

/**
 * Per-zone planting/management params owned by per-zone cropping.
 * RFC 0003: folded verbatim into `ZoneState`; this alias is kept so existing
 * imports keep compiling (shape-identical Pick).
 */
export type ZoneCropExtension = Pick<
  ZoneState,
  | 'cropStand'
  | 'plantingDay'
  | 'plantingYear'
  | 'populationFactor'
  | 'seedSkuId'
  | 'seedLotId'
  | 'rowSpacingM'
  | 'stripWidthM'
  | 'companionZoneId'
  | 'standStatus'
  | 'pesticidePhiUntilDay'
  | 'pesticidePhiUntilYear'
  | 'soilTempCAtPlant'
  | 'priorCropHistory'
>;

/** A realism zone carrying D's per-zone crop truth (RFC 0003: === ZoneState). */
export type ZoneWithCrop = ZoneState;

/** Zone-scoped tool error codes (C wires these into registry tools). */
export type ZoneCropErrorCode =
  | 'ZONE_NOT_FOUND'
  | 'ZONE_OCCUPIED'
  | 'ZONE_NOT_MATURE'
  | 'ZONE_PHI_BLOCKED'
  | 'ZONE_FAILED'
  | 'NO_REPLANT_WINDOW'
  | 'TRAIT_CHEMISTRY_MISMATCH'
  | 'SOIL_TEMP_TOO_COLD'
  | 'PLANT_BACK_BLOCKED'
  | 'MIXED_FIELD_USE_ZONE_TOOL'
  | 'VALIDATION_ERROR';

/** Canonical per-crop GDD targets (°C-days). */
export const ZONE_GDD_TARGETS: Readonly<Record<string, number>> = {
  corn: 1425,
  corn_early: 1250,
  soybean: 1200,
  winter_wheat: 1650,
  oats: 1100,
  sorghum: 1300,
  sunflower: 1200,
  canola: 1100,
  pumpkin: 1100,
  dry_bean: 1100,
  barley: 1100,
  potato: 1350,
  sugar_beet: 1550,
  alfalfa: 1000,
  cover_mix: 750,
  cut_flowers: 650,
  sunflower_flowers: 720,
};

/** Base temperatures (°C). */
export const ZONE_GDD_BASE_C: Readonly<Record<string, number>> = {
  corn: 10,
  corn_early: 10,
  soybean: 10,
  winter_wheat: 0,
  oats: 5,
  sorghum: 10,
  sunflower: 6,
  canola: 5,
  pumpkin: 10,
  dry_bean: 10,
  barley: 5,
  potato: 7,
  sugar_beet: 5,
  alfalfa: 5,
  cover_mix: 0,
  cut_flowers: 5,
  sunflower_flowers: 6.7,
};

/** Legume N credits (lb/ac) for rotation planning. Soybean mirrors the catalog's published 40 lb/ac credit. */
export const LEGUME_N_CREDIT_LB_AC: Readonly<Record<string, number>> = {
  soybean: 40,
  alfalfa: 60,
  cover_mix: 38,
  dry_bean: 15,
};

/** Catalog max yields (bu/ac) for the row crops in strip demos. */
export const ZONE_CATALOG_MAX_YIELD_BU_AC: Readonly<Record<string, number>> = {
  corn: 220,
  corn_early: 200,
  soybean: 70,
};

/** Safe storage moisture (%) ceiling used for grade gating. */
export const ZONE_SAFE_MOISTURE_PCT = 15.5;
/** Frost-kill day ordinal default for replant-window math (mid-Oct). */
export const DEFAULT_FROST_DAY = 290;
/** Mean late-season GDD per day used when no weather path is provided. */
export const DEFAULT_GDD_PER_DAY = 12;

/** Structured strip spec exchanged between crop zones callers. */
export interface StripSpec {
  readonly cropId?: string;
  readonly acres?: number;
  readonly widthM?: number;
}

/** Result of splitting a field into narrow intercrop strips. */
export interface StripBuildResult {
  readonly zones: readonly ZoneWithCrop[];
}

/**
 * Splits a field into 2..6 adjacent strips. Each strip links its neighbour
 * via `companionZoneId` and records `stripWidthM`. True within-row mixing is
 * explicitly deferred as a non-goal: adjacency is the V1
 * representation. Acres must sum to <= fieldAcres; the remainder is headland.
 */
export function buildStripField(input: {
  readonly fieldId: string;
  readonly fieldAcres: number;
  readonly strips: readonly StripSpec[];
  readonly defaultWidthM?: number;
}): StripBuildResult {
  const { fieldAcres, strips } = input;
  if (!Number.isFinite(fieldAcres) || fieldAcres <= 0) {
    throw new RangeError('field acres must be finite and positive');
  }
  if (strips.length < 2 || strips.length > 6) {
    throw new RangeError('strip intercropping requires 2..6 strips');
  }
  const perStripFallback = fieldAcres / strips.length;
  const zones: ZoneWithCrop[] = strips.map((strip, index) => {
    const acres = strip.acres ?? perStripFallback;
    if (!Number.isFinite(acres) || acres <= 0) {
      throw new RangeError(`strip ${index} acres must be positive`);
    }
    const widthM = strip.widthM ?? input.defaultWidthM ?? 12;
    if (!Number.isFinite(widthM) || widthM <= 0) {
      throw new RangeError(`strip ${index} width must be positive`);
    }
    const companionZoneId = `Z-${String(((index + 1) % strips.length) + 1).padStart(2, '0')}`;
    return {
      id: `Z-${String(index + 1).padStart(2, '0')}`,
      acres: Math.round(acres * 100) / 100,
      stripWidthM: widthM,
      ...(strip.cropId === undefined ? {} : { cropId: strip.cropId }),
      companionZoneId,
    };
  });
  const total = zones.reduce((sum, zone) => sum + zone.acres, 0);
  if (total > fieldAcres + 0.01) {
    throw new RangeError('strip acres exceed field acres');
  }
  return { zones };
}

/** Guide text for `get_crop_guide` describing the strip layout. */
export function stripGuideText(zones: readonly ZoneWithCrop[]): string {
  const parts = zones.map((zone) => {
    const crop = zone.cropStand?.cropId ?? zone.cropId ?? 'fallow';
    const link =
      zone.companionZoneId === undefined
        ? 'no companion'
        : `companion ${zone.companionZoneId}`;
    return `${zone.id} (${zone.acres} ac, ${crop}, width ${zone.stripWidthM ?? '?'}m, ${link})`;
  });
  return (
    'Strip intercrop: adjacent narrow zones with companion links. ' +
    'Manage, spray and harvest each zone separately; true within-row mixing is not modeled. ' +
    parts.join(' | ')
  );
}

/** Structured zone plant input exchanged between crop zones callers. */
export interface ZonePlantInput {
  readonly fieldId: string;
  readonly zoneId: string;
  readonly cropId: string;
  readonly varietyId?: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly zoneAcres: number;
  readonly soilTempC: number;
  readonly soilClass?: string;
  readonly catalogMaxYield: number;
  readonly yieldUnit?: string;
  /**
   * Stand kind/stand life/cut count from the crop definition. The zone commit
   * derives these exactly as the whole-field planter does; absent seams keep
   * the legacy annual, one-cut valuation so existing callers stay comparable.
   */
  readonly kind?: 'annual' | 'perennial';
  readonly standLifeYears?: number;
  readonly establishmentCostCentsPerAcre?: number;
  readonly expectedCutsPerYear?: number;
  readonly referencePriceCentsPerUnit?: number;
  readonly seedQuality?: number;
  readonly varietyYieldFactor?: number;
  readonly populationFactor?: number;
  /**
   * True when the population factor is a cell-scaled transplant stand rather
   * than a direct-seeded rate; transplant batches are bounded by nursery tray
   * capacity, so their factor may legitimately sit below the seed floor.
   */
  readonly transplantScaled?: boolean;
  /**
   * Catalog establishment share (typical_final_stand_fraction) applied to the
   * realised yield ceiling exactly as the whole-field planting path does.
   * Omitted means a full stand.
   */
  readonly finalStandFraction?: number;
  readonly targetPopulationPerAcre?: number;
  readonly planterDepthIn?: number;
  readonly downForcePsi?: number;
  /**
   * Establishment multiplier from the planter setup (seedbed/down-force factor
   * × plate/meter/tender setup factor), computed by the zone commit so a zoned
   * stand is priced with the same establishment terms as a whole-field stand.
   */
  readonly establishmentFactor?: number;
  readonly rowSpacingM?: number;
  readonly seedSkuId?: string;
  readonly seedLotId?: string;
  readonly stripWidthM?: number;
  readonly companionZoneId?: string;
  readonly yieldPotentialPct?: number;
  readonly gddTarget?: number;
  readonly baseTempC?: number;
  readonly upperTempC?: number;
  /** Catalog `gdd.vernalization_included` flag, mirrored from the whole-field path. */
  readonly vernalizationIncluded?: boolean;
  /** Catalog `gdd.photoperiod_response`, mirrored from the whole-field path. */
  readonly photoperiodResponseClass?: 'long_day' | 'day_neutral';
  /** Catalog cutting plan for repeat-cut flowers; never caller-authored. */
  readonly cuttingPlan?: {
    readonly expected_cuts_per_year: number;
    readonly windows: readonly FlowerCutWindow[];
  };
  readonly priorHistory?: readonly FieldHistoryRecord[];
  readonly plantBackUntilDay?: number;
  readonly plantBackUntilYear?: number;
  /** Replace an active zone stand whose `replantRecommended` trigger fired. */
  readonly replant?: boolean;
}

/** Structured zone plant result exchanged between crop zones callers. */
export interface ZonePlantResult {
  readonly zone: ZoneWithCrop;
  readonly error?: undefined;
  /** Non-blocking agronomic advisories (e.g. `cold_seedbed:<T>C`). */
  readonly warnings?: readonly string[];
}

/** Structured zone plant error exchanged between crop zones callers. */
export interface ZonePlantError {
  readonly zone?: undefined;
  readonly error: ZoneCropErrorCode;
  readonly detail: string;
}

/** Validates soil-temp + occupancy + plant-back gates for a zone planting. */
export function validateZonePlant(
  zones: readonly ZoneWithCrop[],
  input: ZonePlantInput,
): ZonePlantResult | ZonePlantError {
  const zone = zones.find((candidate) => candidate.id === input.zoneId);
  if (zone === undefined) {
    return {
      error: 'ZONE_NOT_FOUND',
      detail: `zone ${input.zoneId} not found`,
    };
  }
  if (Math.abs(input.zoneAcres - zone.acres) > 0.01) {
    return {
      error: 'VALIDATION_ERROR',
      detail: `zone order acres ${input.zoneAcres} must equal zone acres ${zone.acres}`,
    };
  }
  const active =
    zone.cropStand !== undefined &&
    zone.standStatus !== 'failed' &&
    zone.standStatus !== 'fallow' &&
    zone.standStatus !== 'terminated' &&
    !(input.replant === true && zone.cropStand.replantRecommended === true);
  if (active) {
    return {
      error: 'ZONE_OCCUPIED',
      detail: `zone ${input.zoneId} already carries ${zone.cropStand?.cropId}`,
    };
  }
  // Cold seedbed warns-and-books (mirrors the field path's `cold_seedbed`
  // vocabulary); only a non-finite temperature is a validation error.
  if (!Number.isFinite(input.soilTempC)) {
    return { error: 'VALIDATION_ERROR', detail: 'soil temperature invalid' };
  }
  const timingCrop = timingSlopeForCrop(input.cropId);
  const calibratedCrop = calibratedPlantingCropForCrop(input.cropId);
  const warnings: string[] = [];
  const seedbedTooCold =
    calibratedCrop !== null
      ? !calibratedPlantingSoilTempGate(calibratedCrop, input.soilTempC)
      : timingCrop !== null &&
        !soilTemperatureGate(timingCrop.crop, input.soilTempC);
  if (seedbedTooCold) {
    warnings.push(`cold_seedbed:${input.soilTempC.toFixed(1)}C`);
  }
  if (
    input.plantBackUntilYear !== undefined &&
    input.plantBackUntilDay !== undefined
  ) {
    const blocked =
      input.yearIndex < input.plantBackUntilYear ||
      (input.yearIndex === input.plantBackUntilYear &&
        input.day < input.plantBackUntilDay);
    if (blocked) {
      return {
        error: 'PLANT_BACK_BLOCKED',
        detail: `plant-back restriction until day ${input.plantBackUntilDay} year ${input.plantBackUntilYear}`,
      };
    }
  }
  if (
    input.varietyYieldFactor !== undefined &&
    (!Number.isFinite(input.varietyYieldFactor) ||
      input.varietyYieldFactor <= 0 ||
      input.varietyYieldFactor > 2)
  ) {
    return {
      error: 'VALIDATION_ERROR',
      detail: 'varietyYieldFactor must be within (0, 2]',
    };
  }
  if (input.populationFactor !== undefined) {
    const minimumPopulationFactor = input.transplantScaled === true ? 0 : 0.2;
    if (
      !Number.isFinite(input.populationFactor) ||
      input.populationFactor < minimumPopulationFactor ||
      input.populationFactor > 1.5
    ) {
      return {
        error: 'VALIDATION_ERROR',
        detail:
          input.transplantScaled === true
            ? 'populationFactor must be within 0..1.5'
            : 'populationFactor must be within 0.2..1.5',
      };
    }
  }
  if (
    input.finalStandFraction !== undefined &&
    (!Number.isFinite(input.finalStandFraction) ||
      input.finalStandFraction < 0 ||
      input.finalStandFraction > 1)
  ) {
    return {
      error: 'VALIDATION_ERROR',
      detail: 'finalStandFraction must be within 0..1',
    };
  }
  if (input.rowSpacingM !== undefined) {
    if (
      !Number.isFinite(input.rowSpacingM) ||
      input.rowSpacingM < 0.15 ||
      input.rowSpacingM > 1.0
    ) {
      return {
        error: 'VALIDATION_ERROR',
        detail: 'rowSpacingM must be within 0.15..1.0',
      };
    }
  }
  return {
    zone: {
      ...zone,
      cropId: input.cropId,
      ...(input.yieldPotentialPct === undefined
        ? {}
        : { yieldPotentialPct: input.yieldPotentialPct }),
      ...(input.companionZoneId === undefined
        ? {}
        : { companionZoneId: input.companionZoneId }),
      ...(input.stripWidthM === undefined
        ? {}
        : { stripWidthM: input.stripWidthM }),
    },
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}

// @lat: [[spatial-realism#Spatial realism#Field zones]]
/**
 * Priced valuation terms attached at zone planting. Tool-planted zone stands
 * previously carried none, so `zoneCropValues` returned null and the entire
 * zonal growing book marked at zero. The caller's catalog reference price
 * (already on `ZonePlantInput`) is the single source; harvest cost follows the
 * provisional rate shared with the whole-field planter.
 */
function zoneValuationFor(input: ZonePlantInput, expectedCutsPerYear = 1) {
  const referencePriceCentsPerUnit = Number.isFinite(
    input.referencePriceCentsPerUnit,
  )
    ? (input.referencePriceCentsPerUnit ?? 0)
    : 0;
  // A perennial zone keeps the same establishment economics and stand life as
  // the whole-field stand (which divides the catalog ceiling by cut count and
  // books half the first-year gross as establishment cost). Legacy callers
  // that pass no definition-derived seams stay annual, one cut, one year.
  const kind = input.kind ?? 'annual';
  return {
    kind,
    referencePriceCentsPerUnit,
    harvestCostCentsPerUnit: Math.round(
      referencePriceCentsPerUnit * PROVISIONAL_HARVEST_COST_RATE,
    ),
    expectedCutsPerYear,
    standLifeYears: input.standLifeYears ?? (kind === 'perennial' ? 6 : 1),
    establishmentCostCentsPerAcre: input.establishmentCostCentsPerAcre ?? 0,
  };
}

/**
 * Plants a zone stand. Zone-scoped `ZONE_OCCUPIED` replaces the legacy
 * whole-field `FIELD_OCCUPIED`; a neighbor zone planting never blocks this
 * zone. Yield potential folds catalog max × soil fitness × planting date ×
 * seed quality × population × zone yield factor.
 */
export function plantZone(
  zones: readonly ZoneWithCrop[],
  input: ZonePlantInput,
): ZoneWithCrop[] {
  const validated = validateZonePlant(zones, input);
  if (validated.error !== undefined) {
    throw new TypeError(`${validated.error}: ${validated.detail}`);
  }
  // Timing tables are Jan-based extension dates; zone inputs carry
  // March-based run days, so convert before pricing. The whole-field and zoned
  // paths share the single planting-date authority so field shape cannot change
  // the date fitness.
  const plantingJanDay = janDayOfYearFromRunDay(input.day);
  const plantingFitness = plantingDateFitnessFactor(
    input.cropId,
    plantingJanDay,
  );
  // Planting after the published final date voids coverage on the zoned path
  // exactly as on the whole-field path: the same 0.7x fitness penalty applies
  // and there is no caller override.
  const lateInsuranceFactor =
    finalPlantingCoverage(input.cropId, plantingJanDay) === 'void_uninsured'
      ? FINAL_PLANTING_VOID_FACTOR
      : 1;
  const seedQuality = input.seedQuality ?? 1;
  const varietyYieldFactor = input.varietyYieldFactor ?? 1;
  const populationFactor = input.populationFactor ?? 1;
  // The catalog's typical final-stand share prices realised yield on the
  // whole-field path too; a zone must not escape that haircut by field shape.
  // It scales the yield ceiling only - the stand keeps the planted population.
  const finalStandFraction = input.finalStandFraction ?? 1;
  const zoneFactor =
    (input.yieldPotentialPct ?? validated.zone.yieldPotentialPct ?? 100) / 100;
  // Population response: flat inside the optimum band, falling outside it.
  // populationFactor here is already a ratio to the catalog rate.
  const populationResponse =
    populationFactor >= 0.9 && populationFactor <= 1.1
      ? 1
      : populationYieldFactor({
          populationPerAcre: populationFactor * 100,
          optimalPopulationPerAcre: 100,
        });
  const soilClassMultiplier = soilClassYieldMultiplier(
    validated.zone.soilClass ?? input.soilClass,
  );
  const potential =
    yieldPotential({
      catalogMaxYield: input.catalogMaxYield,
      soilClassMultiplier,
      plantingFitness: plantingFitness * lateInsuranceFactor,
      seedQuality,
      populationFactor:
        populationFactor * populationResponse * finalStandFraction,
    }) * Math.max(0, Math.min(2, zoneFactor));
  const varietyAdjustedPotential =
    potential * varietyYieldFactor * (input.establishmentFactor ?? 1);
  // A zoned stand must resolve the same variety stress traits as the
  // whole-field path: drought tolerance dulls water stress and disease
  // resistance dulls pest stress on both field shapes.
  const varietyTraits = resolveVarietyTraits(input.varietyId, input.cropId);
  const zoneSensitivities = varietyStressSensitivities(
    input.cropId,
    varietyTraits,
  );
  const gddTarget = input.gddTarget ?? ZONE_GDD_TARGETS[input.cropId] ?? 1200;
  const baseTempC = input.baseTempC ?? ZONE_GDD_BASE_C[input.cropId] ?? 10;
  // Purpose: a repeat-cut flower zone carries the same catalog cutting plan and
  // per-cut yield division as a whole-field stand, so zone cuts count and open
  // on identical terms. Owner: zone planting. Sync: plan comes from the catalog
  // cutting contract, never from a caller's work-order arguments.
  const cuttingPlan = input.cuttingPlan;
  const flowerCutting =
    cuttingPlan === undefined
      ? undefined
      : createFlowerCuttingState({
          expectedCutsPerYear: cuttingPlan.expected_cuts_per_year,
          windows: cuttingPlan.windows,
          yearIndex: input.yearIndex,
          day: input.day,
        });
  // Catalog cut count (perennial harvest months or a flower cutting plan) wins
  // over the legacy single-cut default so a zoned alfalfa stand divides its
  // annual ceiling and prices its cuts on whole-field terms.
  const cutsPerYear =
    input.expectedCutsPerYear ?? flowerCutting?.expectedCutsPerYear ?? 1;
  // Publish the replant target at planting so the first agronomy tick (and a
  // crusting event before it) has a live population baseline.
  const targetPlantsPerAcre =
    input.targetPopulationPerAcre ?? replantTargetForCrop(input.cropId);
  const stand = createCropStand({
    cropId: input.cropId,
    ...(input.varietyId === undefined ? {} : { varietyId: input.varietyId }),
    baseTempC,
    ...(input.upperTempC === undefined ? {} : { upperTempC: input.upperTempC }),
    gddTarget,
    plantingDay: input.day,
    plantingYear: input.yearIndex,
    ...(input.vernalizationIncluded === true ||
    (input.vernalizationIncluded === undefined &&
      input.cropId === 'winter_wheat')
      ? { vernalizationIncluded: true }
      : {}),
    ...(input.photoperiodResponseClass === undefined
      ? {}
      : { photoperiodResponseClass: input.photoperiodResponseClass }),
    populationFactor,
    ...(targetPlantsPerAcre === undefined ? {} : { targetPlantsPerAcre }),
    ...(input.planterDepthIn === undefined
      ? {}
      : { planterDepthIn: input.planterDepthIn }),
    ...(input.downForcePsi === undefined
      ? {}
      : { downForcePsi: input.downForcePsi }),
    seedQuality,
    soilClassMultiplier,
    plantingFitness,
    sensitivities: zoneSensitivities,
    yieldPotentialPerAcre:
      Math.round((varietyAdjustedPotential / cutsPerYear) * 1000) / 1000,
    yieldUnit: input.yieldUnit ?? 'bu',
    ...(flowerCutting === undefined ? {} : { flowerCutting }),
    valuation: zoneValuationFor(input, cutsPerYear),
  });
  // The planted stand must carry the same planter settings the booking asked
  // for; a mismatch would silently discard a caller's custom population/depth
  // or down-force before the first agronomy tick.
  if (
    !zoneStandPlanterParity({
      stand,
      expected: {
        ...(input.targetPopulationPerAcre === undefined
          ? {}
          : { targetPopulationPerAcre: input.targetPopulationPerAcre }),
        ...(input.planterDepthIn === undefined
          ? {}
          : { planterDepthIn: input.planterDepthIn }),
        ...(input.downForcePsi === undefined
          ? {}
          : { downForcePsi: input.downForcePsi }),
      },
    })
  ) {
    throw new TypeError(`PLANTER_PARITY_MISMATCH: zone ${input.zoneId}`);
  }
  return zones.map((zone) =>
    zone.id !== input.zoneId
      ? zone
      : {
          ...validated.zone,
          cropStand: stand,
          plantingDay: input.day,
          plantingYear: input.yearIndex,
          populationFactor,
          ...(input.seedSkuId === undefined
            ? {}
            : { seedSkuId: input.seedSkuId }),
          ...(input.seedLotId === undefined
            ? {}
            : { seedLotId: input.seedLotId }),
          ...(input.rowSpacingM === undefined
            ? {}
            : { rowSpacingM: input.rowSpacingM }),
          ...(input.transplantScaled === true
            ? { transplantScaled: true }
            : {}),
          soilTempCAtPlant: input.soilTempC,
          standStatus: 'active' as const,
          ...(input.priorHistory === undefined
            ? {}
            : { priorCropHistory: input.priorHistory }),
        },
  );
}

export function zoneStandPlanterParity(input: {
  readonly stand: Pick<
    CropStand,
    'targetPlantsPerAcre' | 'planterDepthIn' | 'downForcePsi'
  >;
  readonly expected: {
    readonly targetPopulationPerAcre?: number;
    readonly planterDepthIn?: number;
    readonly downForcePsi?: number;
  };
}): boolean {
  const matches = (actual: number | undefined, wanted: number | undefined) =>
    wanted === undefined ||
    (actual !== undefined && Math.abs(actual - wanted) <= 1e-6);
  return (
    matches(
      input.stand.targetPlantsPerAcre,
      input.expected.targetPopulationPerAcre,
    ) &&
    matches(input.stand.planterDepthIn, input.expected.planterDepthIn) &&
    matches(input.stand.downForcePsi, input.expected.downForcePsi)
  );
}

/**
 * Trait × chemistry gate.
 * Spraying a non-tolerant stand with its blocked chemistry destroys the zone
 * stand (returns failed); tolerant stands pass through unaffected.
 */
export function checkTraitChemistryGate(input: {
  readonly tolerantTraits: readonly string[];
  readonly herbicideMode: string;
  readonly requiredTrait: string;
}):
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly error: ZoneCropErrorCode;
      readonly detail: string;
    } {
  const mode = input.herbicideMode.toLowerCase();
  const need = input.requiredTrait.toLowerCase();
  const tolerant = input.tolerantTraits.some(
    (trait) => trait.toLowerCase() === need,
  );
  const hitsBlockedChemistry = mode.includes(need);
  if (hitsBlockedChemistry && !tolerant) {
    return {
      ok: false,
      error: 'TRAIT_CHEMISTRY_MISMATCH',
      detail: `non-tolerant stand sprayed with ${input.herbicideMode}: stand destroyed`,
    };
  }
  return { ok: true };
}

/** Applies a catastrophic chemistry hit to exactly one zone. */
export function applyTraitChemistryKill(
  zones: readonly ZoneWithCrop[],
  zoneId: string,
  cause: 'drought' | 'frost' | 'hail' | 'heat' | 'drown' = 'heat',
): ZoneWithCrop[] {
  return zones.map((zone) =>
    zone.id !== zoneId || zone.cropStand === undefined
      ? zone
      : {
          ...zone,
          cropStand: {
            ...zone.cropStand,
            stage: 'failed' as const,
            deathCause: cause,
          },
          standStatus: 'failed' as const,
        },
  );
}

/**
 * Per-zone quality inputs plus the drought telemetry the agronomy tick writes
 * onto the zone stand so the live Ky water channel is observable per zone.
 */
export type ZoneQualityPatch = Partial<
  Omit<DailyQualityInputs, 'sensitivities'>
> & {
  readonly waterStressKyStage?: string;
  readonly etDeficitFactor?: number;
  /** Per-zone weather-stress telemetry written onto the zone stand. */
  readonly standTelemetry?: CropStandTelemetry;
};

/**
 * Advances one zone stand by a single tick (GDD + quality sample), sharing the
 * whole-field kill-gate precedence. The drought kill arms from caller-supplied
 * quality; the field's settled hail, ponding and soil water apply to every
 * zone on it.
 */
export function advanceZoneTick(
  zone: ZoneWithCrop,
  input: {
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: 'morning' | 'afternoon' | 'evening' | 'night';
    readonly tMinC: number;
    readonly tMaxC: number;
    /** Fraction of the day's GDD to apply for one tick (default 1 = one day). */
    readonly gddScale?: number;
    /** Realized solar radiation (MJ/m2/day) scaling thermal time for this tick. */
    readonly solarMj?: number;
    readonly quality?: ZoneQualityPatch;
    /**
     * Soil temperature for this tick's chilling band (°C). When supplied
     * without an explicit delta, a Night credits the same 24 h x band rate as
     * the whole-field path.
     */
    readonly soilTempC?: number;
    /** Chilling hours credited at Night; takes precedence over `soilTempC`. */
    readonly vernalizationHoursDelta?: number;
    /** Frost-adjusted minimum temperature (°C); absent skips the frost gate. */
    readonly frostMinC?: number;
    /** Shelter/protection buffer added to the frost minimum (°C). */
    readonly protectedBufferC?: number;
    /** True when a frost-protection pass guarded the previous night. */
    readonly guardedLastNight?: boolean;
    readonly frostGuardSurvivalFactor?: number;
    /** Field pre-drain water-filled pore space (0..1). */
    readonly wfps?: number;
    readonly pondDepthMm?: number;
    readonly floodActive?: boolean;
    /** Field hail intensity (0..1). */
    readonly hailIntensity?: number;
    readonly droughtActive?: boolean;
    /** Heat-dome daily impact band (0..1), when a dome is active. */
    readonly domeLossPerDay?: number;
  },
): ZoneWithCrop {
  const stand = zone.cropStand;
  if (stand === undefined || stand.stage === 'failed') return zone;
  // Mirrors the whole-field Night rule: an aged-out perennial stand retires on
  // the crop-year boundary instead of regrowing forever after each cut.
  if (
    input.phase === 'night' &&
    input.day === 365 &&
    stand.valuation?.kind === 'perennial' &&
    input.yearIndex - stand.plantingYear + 1 >= stand.valuation.standLifeYears
  ) {
    const { cropStand: _expired, ...retired } = zone;
    void _expired;
    return { ...retired, standStatus: 'fallow' };
  }
  const heatGroup = floweringHeatGroup(stand.cropId);
  const kill = evaluateCropKillGates({
    stage: stand.stage,
    cropId: stand.cropId,
    phase: input.phase,
    ...(input.frostMinC === undefined ? {} : { frostMinC: input.frostMinC }),
    ...(input.protectedBufferC === undefined
      ? {}
      : { protectedBufferC: input.protectedBufferC }),
    guardedLastNight: input.guardedLastNight === true,
    ...(input.frostGuardSurvivalFactor === undefined
      ? {}
      : { frostGuardSurvivalFactor: input.frostGuardSurvivalFactor }),
    ...(input.wfps === undefined ? {} : { wfps: input.wfps }),
    ...(input.pondDepthMm === undefined
      ? {}
      : { pondDepthMm: input.pondDepthMm }),
    ...(input.floodActive === true ? { floodActive: true } : {}),
    ...(input.hailIntensity === undefined
      ? {}
      : { hailIntensity: input.hailIntensity }),
    daysSincePlanting:
      (input.yearIndex - stand.plantingYear) * 365 +
      (input.day - stand.plantingDay),
    ...(input.droughtActive === true ? { droughtActive: true } : {}),
    recentWaterQuality: stand.qualityHistory
      .slice(-5)
      .map((record) => record.waterQuality),
    tMaxC: input.tMaxC,
    ...(heatGroup === undefined ? {} : { heatGroup }),
    floweringHotDays: stand.floweringHotDays ?? 0,
    ...(input.domeLossPerDay === undefined
      ? {}
      : { domeLossPerDay: input.domeLossPerDay }),
  });
  if (kill.killCause !== null) {
    // Mirror the whole-field kill settlement: the stand keeps its history for
    // audit but stops accruing and is valued at ~0.
    return {
      ...zone,
      standStatus: 'failed',
      cropStand: {
        ...stand,
        stage: 'failed',
        dailyQuality: 0,
        deathCause: kill.killCause,
        cumulativeQuality: Math.min(stand.cumulativeQuality, 0.02),
      },
    };
  }
  const thermalGdd =
    gddForDay(stand.baseTempC, input.tMinC, input.tMaxC, stand.upperTempC) *
    (input.gddScale ?? 1);
  // Mirrors agronomy's photoperiodResponseClassForStand: catalog response class
  // wins, with the vernalization flag and winter-wheat id as legacy fallbacks.
  const responseClass =
    stand.photoperiodResponseClass ??
    ((stand.vernalizationIncluded ?? stand.cropId === 'winter_wheat')
      ? 'long_day'
      : 'day_neutral');
  const longDay = responseClass === 'long_day';
  const vernalizing =
    stand.vernalizationIncluded ?? stand.cropId === 'winter_wheat';
  const solar =
    input.solarMj === undefined
      ? undefined
      : {
          solarMj: input.solarMj,
          baselineSolarMj: AMES_ANCHOR.solarMjPerM2PerDay,
          sensitivity: SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS[responseClass],
        };
  const gdd =
    effectiveGddForDay(
      thermalGdd,
      undefined,
      longDay
        ? {
            dayLengthHours: daylightHoursForRunDay(input.day),
            criticalDayLengthHours: WINTER_WHEAT_CRITICAL_DAY_HOURS,
            sensitivity: WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
            allowCeiling: true,
          }
        : undefined,
      solar,
    ) *
    (vernalizing
      ? vernalizationProgress(
          stand.vernalizationHours ?? 0,
          VERNALIZATION_REQUIRED_CHILLING_HOURS,
        )
      : 1);
  const chillHoursDelta =
    input.vernalizationHoursDelta ??
    (input.soilTempC === undefined ||
    input.phase !== 'night' ||
    stand.vernalizationIncluded !== true
      ? undefined
      : nightChillHoursForSoilTemp(input.soilTempC));
  const zoneHailQualityFactor =
    input.hailIntensity !== undefined && input.hailIntensity > 0
      ? hailDamageFactor({
          intensity: input.hailIntensity,
          ...(stand.stage === undefined ? {} : { stage: stand.stage }),
        })
      : 1;
  const zoneHailYieldFactor =
    zoneHailQualityFactor < 1
      ? stand.hailYieldFactorDay === input.day
        ? (stand.hailYieldFactor ?? 1)
        : Math.max(
            0,
            Math.min(1, (stand.hailYieldFactor ?? 1) * zoneHailQualityFactor),
          )
      : undefined;
  const quality: DailyQualityInputs = {
    waterQuality: input.quality?.waterQuality ?? 1,
    nutrientQuality: input.quality?.nutrientQuality ?? 1,
    thermalQuality: Math.max(
      0,
      Math.min(
        1,
        (input.quality?.thermalQuality ?? 1) *
          kill.frostSurvivalFactor *
          kill.gradedFrostFactor *
          kill.floweringHeatFactor,
      ),
    ),
    pestQuality: input.quality?.pestQuality ?? 1,
    physicalQuality:
      (input.quality?.physicalQuality ?? 1) * zoneHailQualityFactor,
    managementQuality: input.quality?.managementQuality ?? 1,
    ...(input.quality?.pollinationFactor === undefined
      ? {}
      : { pollinationFactor: input.quality.pollinationFactor }),
    sensitivities: stand.sensitivities,
  };
  const advanced = advanceCropStandTick(stand, {
    day: input.day,
    yearIndex: input.yearIndex,
    phase: input.phase,
    gdd,
    ...(chillHoursDelta === undefined
      ? {}
      : { vernalizationHoursDelta: chillHoursDelta }),
    quality,
  });
  // ZO-H2: seed the zone's stress channels from this zone's own pest-quality
  // integral. The per-zone quality passed by the agronomy tick already carries
  // crop/pest/weather/rotation truth, so a zoned stand has a live pressure
  // producer without any field-mean shadow. A scouted or spilled-over level is
  // never lowered: take the greater of the persisted reading and the seed.
  const seededStress = Math.max(0, Math.min(1, 1 - quality.pestQuality));
  const pestLevel = Math.max(
    0,
    Math.min(1, Math.max(zone.pestLevel ?? 0, seededStress)),
  );
  const diseaseLevel = Math.max(
    0,
    Math.min(1, Math.max(zone.diseaseLevel ?? 0, seededStress)),
  );
  return {
    ...zone,
    ...(pestLevel > 0 || zone.pestLevel !== undefined ? { pestLevel } : {}),
    ...(diseaseLevel > 0 || zone.diseaseLevel !== undefined
      ? { diseaseLevel }
      : {}),
    cropStand: {
      ...advanced,
      ...(input.quality?.standTelemetry ?? {}),
      // Persist the counter even when 0 so stage exit and cool days clear it.
      floweringHotDays: kill.floweringHotDays,
      ...(stand.stage === 'flowering'
        ? {
            floweringHeatYieldFactor: Math.min(
              stand.floweringHeatYieldFactor ?? 1,
              kill.floweringHeatFactor,
            ),
          }
        : {}),
      ...(kill.gradedFrostFactor < 1
        ? { frostDamagePct: (1 - kill.gradedFrostFactor) * 100 }
        : {}),
      ...(zoneHailQualityFactor < 1
        ? {
            hailDamagePct: 1 - zoneHailQualityFactor,
            ...(zoneHailYieldFactor === undefined
              ? {}
              : {
                  hailYieldFactor: zoneHailYieldFactor,
                  hailYieldFactorDay: input.day,
                }),
            hailReplantRecommended: hailReplantRecommendedForStand({
              hailDamagePct: 1 - zoneHailQualityFactor,
            }),
          }
        : {}),
      ...(input.quality?.waterStressKyStage === undefined
        ? {}
        : { waterStressKyStage: input.quality.waterStressKyStage }),
      ...(input.quality?.etDeficitFactor === undefined
        ? {}
        : { etDeficitFactor: input.quality.etDeficitFactor }),
    },
  };
}

/**
 * Advances every zone with a stand; failed/fallow zones are skipped. Supplies
 * the per-Night chilling delta from soil temperature; zones carry no soil
 * state, so an absent `soilTempC` falls back to the air-temperature band
 * midpoint. Kill-gate inputs are forwarded verbatim; absent channels skip their gate.
 */
export function advanceAllZones(
  zones: readonly ZoneWithCrop[],
  input: Parameters<typeof advanceZoneTick>[1] & {
    /**
     * Per-zone stress/rotation/pollination channels. A zone's quality integral
     * must come from its own stand and history, never from a field mean; the
     * whole-field tick supplies the same channels from its own field state.
     */
    readonly qualityForZone?: (
      zone: ZoneWithCrop,
    ) => ZoneQualityPatch | undefined;
    /**
     * Per-zone hail intensity (0..1) resolved from each strip's own centroid,
     * so two zones straddling a swath band do not share one field value.
     */
    readonly hailIntensityForZone?: (zone: ZoneWithCrop) => number;
    /**
     * Per-zone weather overrides (temperature, frost floor, WFPS, ponding).
     * Purpose: a zone's own microclimate must replace the shared field reading
     * so adjacent zones can differ in frost, heat and waterlogging. Owner:
     * crop zones. Sync: values come from `weather.ts#zoneWeatherForZone` and
     * the zone's own soil, never from a field mean.
     */
    readonly weatherForZone?: (zone: ZoneWithCrop) => {
      readonly tMinC?: number;
      readonly tMaxC?: number;
      readonly frostMinC?: number;
      readonly wfps?: number;
      readonly pondDepthMm?: number;
    };
  },
): ZoneWithCrop[] {
  const { qualityForZone, hailIntensityForZone, weatherForZone, ...tickInput } =
    input;
  const soilTempC =
    tickInput.soilTempC ?? (tickInput.tMinC + tickInput.tMaxC) / 2;
  const vernalizationHoursDelta =
    tickInput.vernalizationHoursDelta ??
    (tickInput.phase === 'night'
      ? nightChillHoursForSoilTemp(soilTempC)
      : undefined);
  return zones.map((zone) => {
    const quality = qualityForZone?.(zone);
    const zoneHailIntensity = hailIntensityForZone?.(zone);
    const zoneWeather = weatherForZone?.(zone);
    const zoneSoilTempC =
      zoneWeather === undefined
        ? soilTempC
        : ((zoneWeather.tMinC ?? tickInput.tMinC) +
            (zoneWeather.tMaxC ?? tickInput.tMaxC)) /
          2;
    const zoneVernalizationHoursDelta =
      zoneWeather === undefined
        ? vernalizationHoursDelta
        : (tickInput.vernalizationHoursDelta ??
          (tickInput.phase === 'night'
            ? nightChillHoursForSoilTemp(zoneSoilTempC)
            : undefined));
    return advanceZoneTick(zone, {
      ...tickInput,
      ...(zoneWeather?.tMinC === undefined ? {} : { tMinC: zoneWeather.tMinC }),
      ...(zoneWeather?.tMaxC === undefined ? {} : { tMaxC: zoneWeather.tMaxC }),
      ...(zoneWeather?.frostMinC === undefined
        ? {}
        : { frostMinC: zoneWeather.frostMinC }),
      ...(zoneWeather?.wfps === undefined ? {} : { wfps: zoneWeather.wfps }),
      ...(zoneWeather?.pondDepthMm === undefined
        ? {}
        : { pondDepthMm: zoneWeather.pondDepthMm }),
      soilTempC: zoneWeather === undefined ? soilTempC : zoneSoilTempC,
      ...(zoneHailIntensity === undefined
        ? {}
        : { hailIntensity: zoneHailIntensity }),
      ...(zoneVernalizationHoursDelta === undefined ||
      zone.cropStand?.vernalizationIncluded !== true
        ? {}
        : { vernalizationHoursDelta: zoneVernalizationHoursDelta }),
      ...(quality === undefined ? {} : { quality }),
    });
  });
}

/**
 * True when a zone stand has completed GDD and reached mature stage.
 * Vernalizing stands must actually reach `mature`: stage is held at
 * `vegetative` until chilling is satisfied, so the 95% GDD fallback would
 * otherwise declare an un-vernalized winter stand harvest-ready. Non-
 * vernalizing crops keep the fallback so zoned corn behavior is unchanged.
 */
export function isZoneMature(zone: ZoneWithCrop): boolean {
  const stand = zone.cropStand;
  if (stand === undefined) return false;
  if (stand.vernalizationIncluded === true) {
    return stand.stage === 'mature';
  }
  return stand.stage === 'mature' || stand.gddAccrued >= stand.gddTarget * 0.95;
}

/**
 * Shared per-zone harvest gate. Purpose: repeat-cut flower zones open only at
 * `flowering` inside a catalog cut window with cuts remaining, while every other
 * zone keeps the canonical maturity rule. Owner: crop zones. Sync: delegates
 * to the whole-field `flowerStandHarvestReady` helper so zoned and
 * whole-field bookings can never disagree on the same stand.
 */
export function isZoneHarvestReady(
  zone: ZoneWithCrop,
  day: number,
  yearIndex: number,
): boolean {
  const stand = zone.cropStand;
  if (stand === undefined) return false;
  if (isFlowerCropId(stand.cropId)) {
    return flowerStandHarvestReady(stand, day, yearIndex);
  }
  return isZoneMature(zone);
}

/** True when a spray PHI still blocks harvest on the given day. */
export function isZonePhiBlocked(
  zone: ZoneWithCrop,
  day: number,
  yearIndex: number,
): boolean {
  if (
    zone.pesticidePhiUntilYear === undefined ||
    zone.pesticidePhiUntilDay === undefined
  ) {
    return false;
  }
  if (yearIndex < zone.pesticidePhiUntilYear) return true;
  if (yearIndex > zone.pesticidePhiUntilYear) return false;
  return day < zone.pesticidePhiUntilDay;
}

/** Records a spray PHI block on exactly one zone. */
export function applyZonePhi(
  zones: readonly ZoneWithCrop[],
  zoneId: string,
  untilDay: number,
  untilYear: number,
): ZoneWithCrop[] {
  return zones.map((zone) =>
    zone.id !== zoneId
      ? zone
      : {
          ...zone,
          pesticidePhiUntilDay: untilDay,
          pesticidePhiUntilYear: untilYear,
        },
  );
}

/** Remaining season GDD from a day until frost (replant-window math). */
export function remainingSeasonGdd(
  currentDay: number,
  frostDay: number = DEFAULT_FROST_DAY,
  avgGddPerDay: number = DEFAULT_GDD_PER_DAY,
): number {
  if (
    !Number.isFinite(currentDay) ||
    !Number.isFinite(frostDay) ||
    !Number.isFinite(avgGddPerDay)
  ) {
    throw new RangeError('replant window inputs must be finite');
  }
  return Math.max(0, frostDay - currentDay) * Math.max(0, avgGddPerDay);
}

/** True when enough season remains for `gddTarget` before frost. */
export function canReplantZone(
  gddTarget: number,
  currentDay: number,
  frostDay: number = DEFAULT_FROST_DAY,
  avgGddPerDay: number = DEFAULT_GDD_PER_DAY,
): boolean {
  if (!Number.isFinite(gddTarget) || gddTarget <= 0) {
    throw new RangeError('GDD target must be positive');
  }
  return replantEconomics({
    remainingSeasonGdd: remainingSeasonGdd(currentDay, frostDay, avgGddPerDay),
    cropGddToMaturity: gddTarget,
    expectedYieldPerAcre: 1,
    survivingStandFraction: 0,
    replantYieldFraction: 1,
    priceCentsPerUnit: 1,
    replantCostCentsPerAcre: 0,
  }).feasible;
}

/**
 * Biomass-scaled cover-mix nitrogen credit (lb/ac) for one zone stand.
 * Sync: mirrors the whole-field `applyCoverTermination` scaling so a zoned and
 * a whole-field stand of the same biomass bank the same nitrogen.
 */
export function coverMixZoneNitrogenCreditLbAc(stand: CropStand): number {
  if (stand.stage === 'failed' || !(COVER_MIX_FULL_BIOMASS_KG_HA > 0)) {
    return 0;
  }
  const catalogCredit = coverMixCatalog.nitrogen_credit_lb_ac ?? 0;
  const fraction = Math.max(
    0,
    Math.min(1, coverMixBiomassKgHa(stand) / COVER_MIX_FULL_BIOMASS_KG_HA),
  );
  return Math.round(catalogCredit * fraction);
}

/**
 * Terminates a cover stand on one zone: clears the stand, credits
 * soil nitrogen, and marks the zone terminated. Neighbor zones are untouched.
 * The history row records the biomass-scaled nitrogen credit in its own slot
 * and keys the year to the termination crop year, not the planting year.
 */
export function terminateZoneCover(
  zones: readonly ZoneWithCrop[],
  zoneId: string,
  optionsOrNitrogenCredit:
    | {
        readonly yearIndex?: number;
        readonly nitrogenCreditLbAc?: number;
      }
    | number = {},
): ZoneWithCrop[] {
  const options =
    typeof optionsOrNitrogenCredit === 'number'
      ? { nitrogenCreditLbAc: optionsOrNitrogenCredit }
      : optionsOrNitrogenCredit;
  return zones.map((zone) => {
    if (zone.id !== zoneId || zone.cropStand === undefined) return zone;
    const stand = zone.cropStand;
    const { cropStand: _removed, ...rest } = zone;
    void _removed;
    const nitrogenCreditLbAc =
      options.nitrogenCreditLbAc ?? coverMixZoneNitrogenCreditLbAc(stand);
    return {
      ...rest,
      standStatus: 'terminated' as const,
      priorCropHistory: [
        ...(zone.priorCropHistory ?? []),
        {
          cropId: 'cover_mix',
          yearIndex: options.yearIndex ?? zone.plantingYear ?? 0,
          nitrogenCreditLbAc,
        },
      ].slice(-4),
    };
  });
}

/**
 * Abandons a failed zone: the crop scores harvested-at-zero, sunk
 * cost stays sunk, and the zone goes fallow with N/plow state persisting in
 * `priorCropHistory`. Other zones continue growing.
 */
export function abandonZone(
  zones: readonly ZoneWithCrop[],
  zoneId: string,
): ZoneWithCrop[] {
  return zones.map((zone) => {
    if (zone.id !== zoneId) return zone;
    const cropId = zone.cropStand?.cropId;
    const { cropStand: _removed, ...rest } = zone;
    void _removed;
    return {
      ...rest,
      standStatus: 'fallow' as const,
      ...(cropId === undefined
        ? {}
        : {
            priorCropHistory: [
              ...(zone.priorCropHistory ?? []),
              { cropId, yearIndex: zone.plantingYear ?? 0, yieldPerAcre: 0 },
            ].slice(-4),
          }),
    };
  });
}

/**
 * Replants a failed/terminated/fallow zone while neighbors continue.
 * Refuses with `NO_REPLANT_WINDOW` when remaining GDD cannot finish the crop
 *.
 */
export function replantZone(
  zones: readonly ZoneWithCrop[],
  input: ZonePlantInput & {
    readonly frostDay?: number;
    readonly avgGddPerDay?: number;
  },
): ZoneWithCrop[] {
  const zone = zones.find((candidate) => candidate.id === input.zoneId);
  if (zone === undefined) {
    throw new TypeError(`ZONE_NOT_FOUND: zone ${input.zoneId} not found`);
  }
  const replantable =
    zone.cropStand === undefined ||
    zone.standStatus === 'failed' ||
    zone.standStatus === 'terminated' ||
    zone.standStatus === 'fallow' ||
    zone.cropStand.replantRecommended === true;
  if (!replantable) {
    throw new TypeError(`ZONE_OCCUPIED: zone ${input.zoneId} is still active`);
  }
  const gddTarget = input.gddTarget ?? ZONE_GDD_TARGETS[input.cropId] ?? 1200;
  if (
    !canReplantZone(
      gddTarget,
      input.day,
      input.frostDay ?? DEFAULT_FROST_DAY,
      input.avgGddPerDay ?? DEFAULT_GDD_PER_DAY,
    )
  ) {
    throw new TypeError(
      `NO_REPLANT_WINDOW: ${input.cropId} needs ${gddTarget} GDD but the season is too short`,
    );
  }
  const cleared = zones.map((candidate) => {
    if (candidate.id !== input.zoneId) return candidate;
    const { cropStand: _removed, standStatus: _status, ...rest } = candidate;
    void _removed;
    void _status;
    return { ...rest };
  });
  return plantZone(cleared, input);
}

/** Structured zone harvest input exchanged between crop zones callers. */
export interface ZoneHarvestInput {
  readonly fieldId: string;
  readonly zoneId: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly referencePriceCentsPerUnit: number;
  /** Field rotation history for the continuous-corn harvest ceiling. */
  readonly fieldHistory?: readonly FieldHistoryRecord[];
  readonly flowerQuality?: FlowerQualityState;
  readonly flowerGrade?: string | null;
  readonly moisturePct?: number | null;
  readonly testWeight?: number | null;
  readonly harvestEfficiency?: number;
  readonly delaySpoilageBuPerDay?: number;
  readonly daysDelayed?: number;
  readonly crackedGrainPct?: number;
  readonly combineLossPct?: number;
  /** Moisture-coupled field loss share (percent); applied once in the yield formula. */
  readonly fieldLossPct?: number;
  /** Stone-bruise dockage share (fraction) applied to the harvested quantity. */
  readonly stoneDockage?: number;
  /** Grid season quality residual for this zone; scales stand quality/yield. */
  readonly gridQualityFactor?: number;
  /** Protected-cultivation yield lift for the covered share; absent keeps 1. */
  readonly protectedYieldFactor?: number;
  /** Persisted field stone load, stamped on the zoned lot's harvest report. */
  readonly stoneLoad?: number;
  /** Handled/stone bruise sample (percent) stamped on the zoned lot. */
  readonly bruisePct?: number;
  /** Rock-ingestion downtime days stamped on the zoned lot's harvest report. */
  readonly rockIngestionDowntimeDays?: number;
  /** Crop-aware harvest-grade ceiling (percent moisture); defaults to the zone constant. */
  readonly gradeCeilingPct?: number;
  /** Crop-aware minimum test weight for the grade ladder; defaults to 54. */
  readonly minTestWeightLbPerBu?: number;
  /** Crop-aware US No. 1 test-weight floor; defaults to 58. */
  readonly topGradeFloorLbPerBu?: number;
  /** Worst-wins grade from settlement overlay, disease and sprout ceilings. */
  readonly gradeCeiling?: string | null;
  /** Multiplier from harvest quality, disease, sprout and contract settlement. */
  readonly valueFactor?: number;
  /** State-derived multiplier persisted on the lot for settlement (root crops). */
  readonly settledValueFactor?: number;
  /** Cracked-grain dockage charged against the per-unit value, cents. */
  readonly dockageCentsPerUnit?: number;
  /** Persisted holding tier stamped on an ornamental lot at harvest. */
  readonly holdingMode?: 'cooler' | 'no_cooler';
  /** Immutable storage-quality snapshot stamped on the lot. */
  readonly storageQuality?: InventoryStorageQualityState;
  /** Wet-harvest sprout damage persisted on the lot. */
  readonly sproutDamagePct?: number;
  /** Fusarium/DON risk persisted on the lot. */
  readonly donRiskPct?: number;
  /** Malting-barley protein/germination and refusal stamped on the lot. */
  readonly proteinPct?: number;
  readonly germinationPct?: number;
  readonly fusariumRejected?: boolean;
  /** Perennial-forage maturity and disease-timing settlement readouts. */
  readonly forageFeedFactor?: number;
  readonly diseasePressure?: number;
  readonly sprayedAtHead?: boolean;
  readonly sprayedProtectant?: boolean;
  readonly beeHazardLoss?: boolean;
  /** Calibrated shatter readout stamped on the zoned harvest report. */
  readonly shatterFactor?: number;
  /** Acknowledged wrong-header pass: shells and cracks like the field path. */
  readonly headerMismatch?: boolean;
  /** Legume N credit banked at this harvest, kg/ha (settlement authority). */
  readonly nitrogenCreditKgHa?: number;
  /** Crop whose fixed N produced the banked legume credit. */
  readonly nitrogenCreditSource?: string;
}

/** A per-zone commodity lot with grade/moisture/dock provenance. */
export interface ZoneCommodityLot extends InventoryLot {
  readonly fieldId: string;
  readonly zoneId: string;
  readonly storageQuality?: InventoryStorageQualityState;
  readonly cutNumber?: number;
}

/**
 * Day-365/730 rollover pin for the cut-cycle caller: a replay of the same
 * harvest must not reset the counter twice or lose the plan, cull grade and
 * cut-indexed settlement keys. The reset rule stays in `flowerCutCycleForYear`;
 * this assertion only pins the caller's replay.
 */
function assertFlowerCutRolloverReplay(
  cutting: FlowerCuttingState,
  yearIndex: number,
  day: number,
  cycle: FlowerCuttingState,
): void {
  const replay = flowerCutCycleForYear(cutting, yearIndex, day);
  if (
    replay.cutsThisYear !== cycle.cutsThisYear ||
    replay.cycleStartYearIndex !== cycle.cycleStartYearIndex ||
    replay.cycleStartDay !== cycle.cycleStartDay ||
    replay.expectedCutsPerYear !== cycle.expectedCutsPerYear ||
    replay.maturityStage !== cycle.maturityStage ||
    replay.windows.length !== cycle.windows.length
  ) {
    throw new TypeError('FLOWER_CUT_REPLAY_DIVERGED');
  }
  if (yearIndex <= cutting.cycleStartYearIndex) {
    if (cycle !== cutting) {
      throw new TypeError('FLOWER_CUT_DUPLICATE_RESET');
    }
    return;
  }
  if (
    cycle.cutsThisYear !== 0 ||
    cycle.cycleStartYearIndex !== yearIndex ||
    cycle.cycleStartDay !== day ||
    !Number.isInteger(cycle.cutsThisYear)
  ) {
    throw new TypeError('FLOWER_CUT_ROLLOVER_INVALID');
  }
  if (
    cycle.expectedCutsPerYear !== cutting.expectedCutsPerYear ||
    cycle.windows !== cutting.windows
  ) {
    throw new TypeError('FLOWER_CUT_PLAN_LOST');
  }
  if (
    !FLOWER_GRADES.includes('cull') ||
    GRADE_DISCOUNTS['cull'] === undefined
  ) {
    throw new TypeError('FLOWER_CULL_SETTLEMENT_LOST');
  }
}

/**
 * Per-zone harvested yield shared by the lot mint and the settlement helper.
 * Purpose: moisture-coupled loss, combine loss and delay spoilage must be
 * applied exactly once on the same numbers whether the caller is minting the
 * lot or reconciling its nutrient export. Owner: crop zones; Sync: keep this
 * the only yield formula for the zoned harvest path.
 */
export function zoneHarvestYieldPerAcre(
  stand: CropStand,
  input: {
    readonly harvestEfficiency?: number;
    readonly delaySpoilageBuPerDay?: number;
    readonly daysDelayed?: number;
    readonly combineLossPct?: number;
    readonly fieldLossPct?: number;
    /** Crop history for the continuous-corn ceiling; absent keeps it at 1. */
    readonly fieldHistory?: readonly FieldHistoryRecord[];
    /** Explicit crop id override when the stand is not the rotation subject. */
    readonly cropId?: string;
    /** Protected-cultivation yield lift for the covered share; absent keeps 1. */
    readonly protectedYieldFactor?: number;
  } = {},
): {
  readonly biologicalYieldPerAcre: number;
  readonly harvestedYieldPerAcre: number;
} {
  // Ornamental flower lots are hand-cut bunches, not combine-harvested grain:
  // the whole-field flower path applies no machine efficiency, so the zoned
  // path must not haircut a bunch count by the 0.97 combine factor either.
  const efficiency =
    input.harvestEfficiency ?? (isFlowerCropId(stand.cropId) ? 1 : 0.97);
  const spoilage = isFlowerCropId(stand.cropId)
    ? 0
    : (input.delaySpoilageBuPerDay ?? 0.5) *
      Math.max(0, input.daysDelayed ?? 0);
  const biologicalYieldPerAcre =
    (stand.biologicalYieldPerAcre ??
      biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)) *
    harvestFloweringHeatFactor(stand) *
    Math.max(0, Math.min(1, stand.hailYieldFactor ?? 1));
  const keepFactor =
    (1 - Math.max(0, Math.min(100, input.combineLossPct ?? 0)) / 100) *
    (1 - Math.max(0, Math.min(100, input.fieldLossPct ?? 0)) / 100);
  const continuousCornFactor = continuousCornFactorForHistory(
    input.fieldHistory,
    input.cropId ?? stand.cropId,
  );
  const protectedFactor = Math.max(0, input.protectedYieldFactor ?? 1);
  const harvestedYieldPerAcre = Math.max(
    0,
    Math.round(
      (biologicalYieldPerAcre *
        efficiency *
        keepFactor *
        continuousCornFactor *
        protectedFactor -
        spoilage) *
        1000,
    ) / 1000,
  );
  return { biologicalYieldPerAcre, harvestedYieldPerAcre };
}

// @lat: [[flowers#Ornamental flower enterprise#Repeat-cut lifecycle]]
/** Drops a zone's persisted cut-skip explanation once a cut actually settles. */
export function withoutZoneFlowerCutSkip<T extends ZoneWithCrop>(zone: T): T {
  if (zone.flowerCutSkip === undefined) return zone;
  const { flowerCutSkip: _skip, ...rest } = zone;
  void _skip;
  return rest as T;
}

/** Persists an explained single-zone cut skip on one zone. */
export function withZoneFlowerCutSkip(
  zones: readonly ZoneWithCrop[],
  zoneId: string,
  skip: {
    readonly yearIndex: number;
    readonly cut: number;
    readonly code: string;
    readonly detail?: string;
  },
): readonly ZoneWithCrop[] {
  return zones.map((zone) =>
    zone.id === zoneId ? { ...zone, flowerCutSkip: skip } : zone,
  );
}

/**
 * Harvests one zone into its own lot. Gates: stand must exist and be mature
 * (`ZONE_NOT_MATURE`), PHI must have cleared (`ZONE_PHI_BLOCKED`), failed
 * stands must be terminated/replanted first (`ZONE_FAILED`). Grade and value
 * derive from that zone's integral only — never a field mean.
 */
export function harvestZone(
  zones: readonly ZoneWithCrop[],
  input: ZoneHarvestInput,
): {
  readonly zones: readonly ZoneWithCrop[];
  readonly lot: ZoneCommodityLot;
  readonly zoneHistoryContributions: readonly ZoneHistoryContribution[];
} {
  const zone = zones.find((candidate) => candidate.id === input.zoneId);
  if (zone === undefined) {
    throw new TypeError(`ZONE_NOT_FOUND: zone ${input.zoneId} not found`);
  }
  const rawStand = zone.cropStand;
  if (
    rawStand?.cropId === 'cover_mix' ||
    input.referencePriceCentsPerUnit <= 0
  ) {
    throw new ToolInputError(
      `UNSELLABLE_CROP: zone ${input.zoneId} has no saleable grain crop`,
    );
  }
  if (
    rawStand === undefined ||
    zone.standStatus === 'fallow' ||
    zone.standStatus === 'terminated'
  ) {
    throw new TypeError(
      `ZONE_NOT_MATURE: zone ${input.zoneId} has no standing crop`,
    );
  }
  if (rawStand.stage === 'failed' || zone.standStatus === 'failed') {
    throw new TypeError(
      `ZONE_FAILED: zone ${input.zoneId} stand failed; terminate or replant first`,
    );
  }
  if (!isZoneHarvestReady(zone, input.day, input.yearIndex)) {
    throw new TypeError(
      `ZONE_NOT_MATURE: zone ${input.zoneId} stage ${rawStand.stage} gdd ${Math.round(rawStand.gddAccrued)}/${rawStand.gddTarget}`,
    );
  }
  // Grid truth: a burned zone mints a smaller, lower-quality lot. The caller
  // supplies the residual factor so the minted quantity and the settlement
  // numbers price the same stand.
  const gridQualityFactor = input.gridQualityFactor;
  const stand =
    gridQualityFactor === undefined || gridQualityFactor === 1
      ? rawStand
      : {
          ...rawStand,
          cumulativeQuality: Math.max(
            0,
            Math.min(1, rawStand.cumulativeQuality * gridQualityFactor),
          ),
          ...(rawStand.biologicalYieldPerAcre === undefined
            ? {}
            : {
                biologicalYieldPerAcre:
                  rawStand.biologicalYieldPerAcre * gridQualityFactor,
              }),
        };
  // PHI residue check: harvesting inside a spray's pre-harvest interval
  // downgrades the lot to sample grade and records a label violation, matching
  // the whole-field harvest path instead of a hard block.
  const phiViolated = isZonePhiBlocked(zone, input.day, input.yearIndex);
  const isFlower = isFlowerCropId(stand.cropId);
  const isPerennial = stand.valuation?.kind === 'perennial';
  // Same stand-life rule as whole-field: a perennial keeps regrowing until the
  // crop year in which it would exceed its catalog stand life.
  const standExpired =
    isPerennial &&
    stand.valuation !== undefined &&
    input.yearIndex - stand.plantingYear + 1 >= stand.valuation.standLifeYears;
  const flowerCycle =
    stand.flowerCutting === undefined
      ? undefined
      : flowerCutCycleForYear(stand.flowerCutting, input.yearIndex, input.day);
  if (flowerCycle !== undefined && stand.flowerCutting !== undefined) {
    assertFlowerCutRolloverReplay(
      stand.flowerCutting,
      input.yearIndex,
      input.day,
      flowerCycle,
    );
  }
  const cutNumber =
    flowerCycle === undefined ? undefined : flowerCycle.cutsThisYear + 1;
  if (
    flowerCycle !== undefined &&
    cutNumber !== undefined &&
    cutNumber > flowerCycle.expectedCutsPerYear
  ) {
    throw new TypeError(
      `ZONE_NOT_MATURE: zone ${input.zoneId} has completed all ${flowerCycle.expectedCutsPerYear} cuts`,
    );
  }
  const flowerQuality = input.flowerQuality;
  if (
    isFlower &&
    (flowerCycle === undefined || !isFlowerGrade(input.flowerGrade))
  ) {
    throw new TypeError(
      `FLOWER_QUALITY_MISSING: zone ${input.zoneId} has no state-derived ornamental grade`,
    );
  }
  if (isFlower && flowerQuality === undefined) {
    throw new TypeError(
      `FLOWER_QUALITY_MISSING: zone ${input.zoneId} has no flower quality snapshot`,
    );
  }
  const daysDelayed = input.daysDelayed ?? 0;
  const {
    biologicalYieldPerAcre: bioYield,
    harvestedYieldPerAcre: yieldPerAcre,
  } = zoneHarvestYieldPerAcre(stand, {
    ...(zone.priorCropHistory === undefined && input.fieldHistory === undefined
      ? {}
      : {
          fieldHistory: zone.priorCropHistory ?? input.fieldHistory ?? [],
        }),
    ...(input.harvestEfficiency === undefined
      ? {}
      : { harvestEfficiency: input.harvestEfficiency }),
    ...(input.delaySpoilageBuPerDay === undefined
      ? {}
      : { delaySpoilageBuPerDay: input.delaySpoilageBuPerDay }),
    daysDelayed,
    ...(input.combineLossPct === undefined
      ? {}
      : { combineLossPct: input.combineLossPct }),
    ...(input.fieldLossPct === undefined
      ? {}
      : { fieldLossPct: input.fieldLossPct }),
    ...(input.protectedYieldFactor === undefined
      ? {}
      : { protectedYieldFactor: input.protectedYieldFactor }),
  });
  const testWeight =
    input.testWeight === undefined
      ? 54 + 6 * Math.max(0, Math.min(1, stand.cumulativeQuality))
      : input.testWeight;
  const moisture = input.moisturePct ?? null;
  const cracked = input.crackedGrainPct ?? 0;
  // An ornamental bunch carries the quality agent's florist grade and no grain
  // moisture/test weight; the immutable snapshot rides on the lot so a later
  // sale cannot regrade it. Grade discounts use the shared published ladder.
  const flowerStorageQuality: InventoryStorageQualityState | undefined =
    isFlower
      ? {
          cropId: stand.cropId,
          storedYearIndex: input.yearIndex,
          storedDay: input.day,
          handlingClass: FLOWER_HANDLING_CLASS,
          storageLossPct: 0,
          ...(input.holdingMode === undefined
            ? {}
            : { holdingMode: input.holdingMode }),
          ...(flowerQuality === undefined ? {} : { flowerQuality }),
        }
      : undefined;
  let grade: string | null;
  let dockRate: number;
  if (isFlower) {
    grade = input.flowerGrade ?? null;
    dockRate = GRADE_DISCOUNTS[grade ?? ''] ?? 0;
  } else {
    const gradeCeilingPct = input.gradeCeilingPct ?? ZONE_SAFE_MOISTURE_PCT;
    const minTestWeight = input.minTestWeightLbPerBu ?? 54;
    const topGradeFloor = input.topGradeFloorLbPerBu ?? 58;
    let ladderGrade: string | null;
    if (cracked > 0.08) {
      ladderGrade = 'sample';
    } else if (moisture !== null && moisture > gradeCeilingPct) {
      ladderGrade = 'high moisture';
    } else if (testWeight !== null && testWeight < minTestWeight) {
      ladderGrade = 'light test weight';
    } else {
      ladderGrade = harvestGrade(
        moisture ?? 13.5,
        testWeight ?? minTestWeight,
        gradeCeilingPct,
        minTestWeight,
        topGradeFloor,
      );
    }
    // Settlement ceilings (sprout/DON/overlay) are worst-wins over the ladder;
    // a PHI breach forces the sample grade like the whole-field path.
    grade = phiViolated
      ? 'sample'
      : worstGrade([ladderGrade, input.gradeCeiling ?? null]);
    dockRate = GRADE_DISCOUNTS[grade ?? ''] ?? DEFAULT_GRADE_DISCOUNT;
  }
  const valueFactor = Math.max(0, input.valueFactor ?? 1);
  const valueCentsPerUnit = Math.max(
    0,
    Math.round(
      input.referencePriceCentsPerUnit * (1 - dockRate) * valueFactor,
    ) - Math.max(0, Math.round(input.dockageCentsPerUnit ?? 0)),
  );
  const cutSuffix = cutNumber === undefined ? '' : `-cut${cutNumber}`;
  // Ornamental flower lots carry the disjoint `FL-` namespace on the zoned path
  // too, matching the whole-field `FL-${order.id}` lot, so flower ids stay
  // disjoint from oilseed `L-` grain lots.
  const lotId = isFlower
    ? `FL-${input.fieldId}-${input.zoneId}-Y${input.yearIndex}${cutSuffix}`
    : `L-${input.fieldId}-${input.zoneId}-${stand.cropId}-Y${input.yearIndex}${cutSuffix}`;
  const storageQuality = input.storageQuality ?? flowerStorageQuality;
  const stoneDockageFactor =
    1 - Math.max(0, Math.min(1, input.stoneDockage ?? 0));
  const base = harvestToInventory({
    id: lotId,
    cropId: stand.cropId,
    fieldId: input.fieldId,
    harvestedQuantity: yieldPerAcre * zone.acres * stoneDockageFactor,
    unit: isFlower ? FLOWER_SALE_UNIT : stand.yieldUnit,
    ...(stand.seedLotId === undefined ? {} : { seedLotId: stand.seedLotId }),
    ...(isFlower
      ? { moisturePct: null, testWeight: null }
      : {
          ...(moisture === null ? {} : { moisturePct: moisture }),
          testWeight:
            testWeight === null ? null : Math.round(testWeight * 10) / 10,
        }),
    grade,
    valueCentsPerUnit,
    ...(input.settledValueFactor === undefined ||
    !Number.isFinite(input.settledValueFactor) ||
    input.settledValueFactor <= 0
      ? {}
      : { settledValueFactor: input.settledValueFactor }),
    ...(input.bruisePct === undefined || input.bruisePct <= 0
      ? {}
      : { bruisePct: input.bruisePct }),
    ...(input.combineLossPct === undefined ? {} : { combineLossApplied: true }),
    ...(input.headerMismatch === true ? { headerMismatch: true } : {}),
    ...(storageQuality === undefined ? {} : { storageQuality }),
    ...(input.sproutDamagePct === undefined
      ? {}
      : { sproutDamagePct: input.sproutDamagePct }),
    ...(input.donRiskPct === undefined ? {} : { donRiskPct: input.donRiskPct }),
    ...(input.germinationPct === undefined
      ? {}
      : { germinationPct: input.germinationPct }),
    ...(input.fusariumRejected === true ? { fusariumRejected: true } : {}),
    harvestReport: {
      yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
      biologicalYieldPerAcre: bioYield,
      harvestedYieldPerAcre: yieldPerAcre,
      cumulativeDailyQuality: stand.cumulativeQuality,
      qualityHistory: stand.qualityHistory,
      harvestYearIndex: input.yearIndex,
      soilClassMultiplier: stand.soilClassMultiplier,
      ...(input.stoneDockage === undefined || input.stoneDockage <= 0
        ? {}
        : { stoneDockage: input.stoneDockage }),
      ...(input.stoneLoad === undefined ? {} : { stoneLoad: input.stoneLoad }),
      ...(input.rockIngestionDowntimeDays === undefined ||
      input.rockIngestionDowntimeDays <= 0
        ? {}
        : { rockIngestionDowntimeDays: input.rockIngestionDowntimeDays }),
      ...(input.proteinPct === undefined
        ? {}
        : { proteinPct: input.proteinPct }),
      ...(input.germinationPct === undefined
        ? {}
        : { germinationPct: input.germinationPct }),
      ...(input.forageFeedFactor === undefined
        ? {}
        : { forageFeedFactor: input.forageFeedFactor }),
      ...(input.diseasePressure === undefined || input.diseasePressure <= 0
        ? {}
        : { diseasePressure: input.diseasePressure }),
      ...(input.sprayedAtHead === true ? { sprayedAtHead: true } : {}),
      ...(input.sprayedProtectant === true ? { sprayedProtectant: true } : {}),
      ...(input.beeHazardLoss === true ? { beeHazardLoss: true } : {}),
      ...(input.shatterFactor === undefined || input.shatterFactor >= 1
        ? {}
        : {
            shatterFactor: Math.round(input.shatterFactor * 1000) / 1000,
            shatterLossPct:
              Math.round((1 - input.shatterFactor) * 100 * 100) / 100,
          }),
      ...(input.combineLossPct === undefined || input.combineLossPct <= 0
        ? {}
        : { rotorLossPct: input.combineLossPct }),
      ...(cracked <= 0 ? {} : { crackedGrainPct: cracked }),
      ...(phiViolated ? { phiViolated: true } : {}),
      ...(input.nitrogenCreditKgHa === undefined
        ? {}
        : { nitrogenCreditKgHa: input.nitrogenCreditKgHa }),
      ...(input.nitrogenCreditSource === undefined
        ? {}
        : { nitrogenCreditSource: input.nitrogenCreditSource }),
    },
  });
  const lot: ZoneCommodityLot = {
    ...base,
    fieldId: input.fieldId,
    zoneId: input.zoneId,
    ...(cutNumber === undefined ? {} : { cutNumber }),
  };
  const finalFlowerCut =
    flowerCycle === undefined ||
    flowerCycle.cutsThisYear + 1 >= flowerCycle.expectedCutsPerYear;
  const nextZones = zones
    .map((candidate) => {
      if (candidate.id !== input.zoneId) return candidate;
      return appendZoneHistory(
        candidate,
        stand.cropId,
        input.yearIndex,
        yieldPerAcre,
      );
    })
    .map((candidate) => {
      if (candidate.id !== input.zoneId) return candidate;
      // Purpose: an earlier flower cut resets the zone's thermal cycle and
      // quality integral but keeps its own cut counter; only the final cut
      // returns the zone to fallow. Owner: per-zone harvest settlement. Sync:
      // the counter comes from the same yearly-normalized cycle used by gates.
      if (isFlower && flowerCycle !== undefined && !finalFlowerCut) {
        return {
          ...withoutZoneFlowerCutSkip(candidate),
          standStatus: 'active' as const,
          cropStand: {
            ...stand,
            stage: 'planted' as const,
            gddAccrued: 0,
            dailyQuality: 1,
            cumulativeQuality: 1,
            biologicalYieldPerAcre: 0,
            soilNutrientUptakeKgHa: {
              nitrogenKgHa: 0,
              phosphorusKgHa: 0,
              potassiumKgHa: 0,
            },
            qualityAccumulator: null,
            qualityHistory: [],
            floweringHotDays: 0,
            flowerCutting: {
              ...flowerCycle,
              cutsThisYear: flowerCycle.cutsThisYear + 1,
              // Regrowth starts at this cut day so the next-bloom projection
              // is measured from the new cycle rather than the planting day.
              cycleStartDay: input.day,
            },
          },
        };
      }
      // Purpose: a perennial forage zone regrows after every cut exactly as a
      // whole-field perennial does; only an aged-out stand returns to fallow.
      // Owner: per-zone harvest settlement. Sync: stand life and cut count come
      // from the catalog-derived valuation stamped at planting.
      if (isPerennial && !standExpired) {
        return {
          ...candidate,
          standStatus: 'active' as const,
          cropStand: {
            ...stand,
            stage: 'planted' as const,
            gddAccrued: 0,
            dailyQuality: 1,
            cumulativeQuality: 1,
            biologicalYieldPerAcre: 0,
            soilNutrientUptakeKgHa: {
              nitrogenKgHa: 0,
              phosphorusKgHa: 0,
              potassiumKgHa: 0,
            },
            qualityAccumulator: null,
            qualityHistory: [],
            cutIndex: (stand.cutIndex ?? 0) + 1,
            cutsThisYear:
              (stand.cutsYearIndex === input.yearIndex
                ? (stand.cutsThisYear ?? 0)
                : 0) + 1,
            cutsYearIndex: input.yearIndex,
          },
        };
      }
      const {
        cropStand: _removed,
        standStatus: _status,
        ...rest
      } = withoutZoneFlowerCutSkip(candidate);
      void _removed;
      void _status;
      return { ...rest, standStatus: 'fallow' as const };
    });
  return {
    zones: nextZones,
    lot,
    zoneHistoryContributions: zoneHistoryContributionsFromZones(nextZones),
  };
}

/** Appends a rotation record to one zone only (keyed fieldId+zoneId). */
export function appendZoneHistory(
  zone: ZoneWithCrop,
  cropId: string,
  yearIndex: number,
  yieldPerAcre?: number,
): ZoneWithCrop {
  // Repeat cuts on one zone must not count as consecutive seasons: keep one
  // row per (cropId, yearIndex), matching the deduped field zone store.
  if (hasHistoryRecordForCropYear(zone.priorCropHistory, cropId, yearIndex)) {
    return zone;
  }
  return {
    ...zone,
    priorCropHistory: [
      ...(zone.priorCropHistory ?? []),
      {
        cropId,
        yearIndex,
        ...(yieldPerAcre === undefined ? {} : { yieldPerAcre }),
      },
    ].slice(-4),
  };
}

/** Rotation penalty isolated to a single zone's history. */
export function rotationPenaltyForZone(
  zone: ZoneWithCrop,
  cropId: string,
  currentYearIndex: number,
): {
  readonly penaltyFactor: number;
  readonly consecutiveYears: number;
  readonly reasons: readonly string[];
} {
  const acceptance = rotationAcceptance({
    history: zone.priorCropHistory,
    cropId,
    currentYearIndex,
  });
  return {
    penaltyFactor: acceptance.penaltyFactor,
    consecutiveYears: acceptance.consecutiveYears,
    reasons: acceptance.reasons,
  };
}

// @lat: [[crops#Crops and soil#Nutrients and fertilizer]]
/** Legume N credit (lb/ac) for the preceding crop on a zone. */
export function legumeNCreditForCrop(cropId: string): number {
  return LEGUME_N_CREDIT_LB_AC[cropId] ?? 0;
}

/**
 * Field roll-up: heterogeneous zone crops => null (observers must use zone
 * stands). Homogeneous zones => the shared cropId.
 */
export function fieldRollupCropId(
  zones: readonly ZoneWithCrop[],
): string | null {
  const crops = new Set(
    zones.flatMap((zone) => {
      const crop = zone.cropStand?.cropId ?? zone.cropId;
      return crop === undefined ? [] : [crop];
    }),
  );
  if (crops.size === 0) return null;
  if (crops.size > 1) return null;
  const [only] = crops;
  return only ?? null;
}

/** True when zones carry more than one crop (mixed-field guard). */
export function isHeterogeneousField(zones: readonly ZoneWithCrop[]): boolean {
  const rollup = fieldRollupCropId(zones);
  const anyCrop = zones.some(
    (zone) => zone.cropStand !== undefined || zone.cropId !== undefined,
  );
  return (
    anyCrop &&
    rollup === null &&
    zones.filter(
      (zone) => zone.cropStand !== undefined || zone.cropId !== undefined,
    ).length > 1
  );
}

/**
 * Legacy-tool guard: whole-field plant/harvest on a heterogeneous field must
 * redirect to zone tools (`MIXED_FIELD_USE_ZONE_TOOL`).
 */
export function legacyToolGuard(
  zones: readonly ZoneWithCrop[],
): ZoneCropErrorCode | null {
  return isHeterogeneousField(zones) ? 'MIXED_FIELD_USE_ZONE_TOOL' : null;
}

/** One management-zone row reported by either state seam. */
export interface DescribedManagementZone {
  readonly id: string;
  readonly acres: number;
  readonly source: 'zones' | 'managementZones';
  readonly yieldPotentialPct: number;
  readonly soilClass: string | null;
  readonly cropId: string | null;
  /** Realism zone stand, when the zone carries one (precision zones have none). */
  readonly cropStand?: CropStand;
  readonly prescriptions: readonly {
    readonly id: string;
    readonly zoneId: string;
    readonly productId: string;
    readonly ratePerAcre: number;
    readonly status: string;
  }[];
}

/**
 * Read-side seam for `get_management_zones`. Unions realism `zones` and the
 * precision-written `managementZones` (deduplicated by id), so a field with
 * either or both seams reports every zone.
 */
export function describeManagementZoneSeam(
  state: FarmState,
  fieldId?: string,
): {
  readonly fields: readonly {
    readonly fieldId: string;
    readonly fieldAcres: number;
    readonly zoneCount: number;
    readonly source: 'zones' | 'managementZones';
    readonly scalars: ZoneScalarRollup;
    readonly zones: readonly DescribedManagementZone[];
  }[];
} {
  const fields = (
    fieldId === undefined
      ? state.fields
      : state.fields.filter((field) => field.id === fieldId)
  ).map((field) => {
    const seen = new Set<string>();
    const zones: {
      id: string;
      acres: number;
      source: 'zones' | 'managementZones';
      yieldPotentialPct: number;
      soilClass: string | null;
      cropId: string | null;
      cropStand?: CropStand;
    }[] = [];
    for (const zone of field.zones ?? []) {
      if (seen.has(zone.id)) continue;
      seen.add(zone.id);
      zones.push({
        id: zone.id,
        acres: zone.acres,
        source: 'zones',
        yieldPotentialPct: zone.yieldPotentialPct ?? 100,
        soilClass: zone.soilClass ?? field.soilClass ?? null,
        cropId: zone.cropId ?? field.cropStand?.cropId ?? null,
        ...(zone.cropStand === undefined ? {} : { cropStand: zone.cropStand }),
      });
    }
    for (const zone of field.managementZones ?? []) {
      if (seen.has(zone.id)) continue;
      seen.add(zone.id);
      zones.push({
        id: zone.id,
        acres: zone.acres,
        source: 'managementZones',
        yieldPotentialPct: zone.yieldPotentialPct ?? 100,
        soilClass: zone.soilClass ?? field.soilClass ?? null,
        cropId: zone.cropId ?? field.cropStand?.cropId ?? null,
      });
    }
    const prescriptions = (field.prescriptions ?? []).map((prescription) => ({
      ...prescription,
    }));
    const source: 'zones' | 'managementZones' = zones.some(
      (zone) => zone.source === 'zones',
    )
      ? 'zones'
      : 'managementZones';
    return {
      fieldId: field.id,
      fieldAcres: field.acres,
      zoneCount: zones.length,
      source,
      scalars: rollupZoneScalars((field.zones ?? []) as readonly ZoneState[]),
      zones: zones.map((zone) => ({
        ...zone,
        prescriptions: prescriptions.filter(
          (prescription) => prescription.zoneId === zone.id,
        ),
      })),
    };
  });
  return { fields };
}

/** One active zone crop stand keyed by the zone it lives on. */
export interface FieldZoneStand {
  readonly zoneId: string;
  readonly stand: CropStand;
}

/**
 * Active zoned crop stands on a field. Purpose: the default realism farm keeps
 * its crop stand on `field.zones[].cropStand`, not `field.cropStand`, so every
 * agent-facing read and alert must project zone stands instead of treating the
 * field as fallow. Owner: crop-zones; Sync: reads the same zones the planting
 * and harvest fan-out writes.
 */
export function fieldZoneStands(field: {
  readonly zones?: readonly ZoneState[];
}): readonly FieldZoneStand[] {
  const stands: FieldZoneStand[] = [];
  for (const zone of field.zones ?? []) {
    if (zone.cropStand !== undefined) {
      stands.push({ zoneId: zone.id, stand: zone.cropStand });
    }
  }
  return stands;
}

export function harvestFloweringHeatFactor(stand: CropStand): number {
  if (stand.floweringHeatYieldFactor !== undefined) {
    return Math.max(0, Math.min(1, stand.floweringHeatYieldFactor));
  }
  const group = floweringHeatGroup(stand.cropId);
  return group === undefined
    ? 1
    : Math.max(
        0,
        floweringHeatRecordedFactor(group.crop, stand.floweringHotDays ?? 0),
      );
}

/**
 * Representative stand for field-level reads: the whole-field stand when one
 * exists, otherwise the first active zone stand so the default zoned farm is
 * not reported as fallow.
 */
export function representativeFieldStand(field: {
  readonly cropStand?: CropStand;
  readonly zones?: readonly ZoneState[];
}): CropStand | undefined {
  if (field.cropStand !== undefined) return field.cropStand;
  return fieldZoneStands(field)[0]?.stand;
}

/** Severity of the active event with the given id, if any. */
export function activeEventSeverity(
  events: FarmState['events'] | undefined,
  eventId: string,
  tick: number,
): 'low' | 'medium' | 'high' | undefined {
  const active = (events ?? []).find(
    (event) =>
      event.eventId === eventId &&
      event.startTick <= tick &&
      tick < event.expiresAtTick,
  );
  const severity = active?.severity;
  return severity === 'low' || severity === 'medium' || severity === 'high'
    ? severity
    : undefined;
}

/** Regional hail intensity band from an active event's severity. */
export const HAIL_EVENT_INTENSITY: Readonly<Record<string, number>> = {
  low: 0.45,
  medium: 0.7,
  high: 1,
};

/** Water-filled pore space from stored water, defensively clamped to 0..1. */
export function dynamicWaterFilledPoreSpace(soil: {
  readonly waterMm: number;
  readonly saturation: number;
}): number {
  const capacityMm = Math.max(
    1,
    (Number.isFinite(soil.saturation) ? soil.saturation : 0.463) * 1000,
  );
  const water = Number.isFinite(soil.waterMm) ? Math.max(0, soil.waterMm) : 0;
  return Math.max(0, Math.min(1, water / capacityMm));
}

// @lat: [[flowers#Ornamental flower enterprise#Quality, storage, and postharvest]]
/** Calibrated flowering-heat crop group and target stage for a catalog id. */
export function floweringHeatGroup(
  cropId: string,
): FloweringHeatGroup | undefined {
  if (cropId === 'corn' || cropId === 'corn_early') {
    return { crop: 'corn', stage: FLOWERING_HEAT_RULES.corn.stage };
  }
  if (cropId === 'soybean') {
    return { crop: 'soybean', stage: FLOWERING_HEAT_RULES.soybean.stage };
  }
  if (cropId === 'sorghum') {
    return { crop: 'sorghum', stage: FLOWERING_HEAT_RULES.sorghum.stage };
  }
  if (cropId === 'sunflower') {
    return { crop: 'sunflower', stage: FLOWERING_HEAT_RULES.sunflower.stage };
  }
  if (cropId === 'pumpkin') {
    return { crop: 'pumpkin', stage: FLOWERING_HEAT_RULES.pumpkin.stage };
  }
  if (cropId === 'canola') {
    return { crop: 'canola', stage: FLOWERING_HEAT_RULES.canola.stage };
  }
  if (
    cropId === 'winter_wheat' ||
    cropId === 'barley' ||
    cropId === 'oats' ||
    cropId === 'spring_wheat'
  ) {
    return {
      crop: 'small_grain',
      stage: FLOWERING_HEAT_RULES.small_grain.stage,
    };
  }
  if (isFlowerCropId(cropId)) {
    return { crop: cropId, stage: FLOWERING_HEAT_RULES[cropId].stage };
  }
  return undefined;
}

/** Crop-stand telemetry written by the agronomy tick. */
export type CropStandTelemetry = Partial<
  Pick<
    CropStand,
    | 'emergedPlantsPerAcre'
    | 'targetPlantsPerAcre'
    | 'crustLossPct'
    | 'crustEventLossPct'
    | 'crustEventPeakMm'
    | 'crustEventDay'
    | 'crustRain48hMm'
    | 'lodgingPct'
    | 'replantRecommended'
    | 'floweringHotDays'
    | 'floweringHeatYieldFactor'
    | 'infectionPressure'
    | 'leafWetnessHours'
    | 'blightPressure'
    | 'hailDamagePct'
    | 'hailYieldFactor'
    | 'hailYieldFactorDay'
    | 'hailReplantRecommended'
    | 'frostDamagePct'
    | 'waterStressKyStage'
    | 'etDeficitFactor'
    | 'soilLostKgHa'
    | 'soilNutrientUptakeKgHa'
    | 'fixedNitrogenKgHa'
  >
>;

/** Writes defined telemetry fields onto a field's stand without touching others. */
export function withStandTelemetry(
  field: FarmState['fields'][number],
  patch: CropStandTelemetry,
): FarmState['fields'][number] {
  const defined = (
    Object.keys(patch) as readonly (keyof CropStandTelemetry)[]
  ).filter((key) => patch[key] !== undefined);
  if (defined.length === 0 || field.cropStand === undefined) return field;
  const standPatch: Record<string, unknown> = {};
  for (const key of defined) standPatch[key] = patch[key];
  return { ...field, cropStand: { ...field.cropStand, ...standPatch } };
}

/** Weather-driven crop stresses computed once per field tick. */
export interface CropWeatherStress {
  readonly crustRain48hMm: number;
  /** Emergence-loss fraction applied by a new crusting event this tick. */
  readonly crustLossFraction: number;
  /** Cumulative emergence loss on the stand, percent (1 - emerged/target). */
  readonly crustLossPct: number;
  /** Latest single-event emergence loss, percent. */
  readonly crustEventLossPct: number | undefined;
  readonly crustEventPeakMm: number | undefined;
  readonly crustEventDay: number | undefined;
  readonly emergedPlants: number | undefined;
  readonly replantTarget: number | undefined;
  readonly crustEmergenceFactor: number;
  readonly replantRecommended: boolean;
  readonly hailReplantRecommended: boolean;
  readonly leafWetnessHoursValue: number;
  readonly infectionPressure: number;
  readonly recentFungicide: boolean;
}

/**
 * Stage share of canopy susceptibility for disease infection. A closed,
 * flowering canopy intercepts and holds far more inoculum than a seedling or
 * a finished stand, so the term the pressure model defaulted to 1 follows the
 * stand's own stage. Owner: crop-zones; Sync: bounded 0..1 keyed by CropStage.
 */
const CANOPY_SUSCEPTIBILITY_BY_STAGE: Readonly<Record<string, number>> = {
  planted: 0,
  emergence: 0.35,
  vegetative: 0.65,
  flowering: 1,
  grain_fill: 0.9,
  mature: 0.45,
  failed: 0,
};

/** Canopy susceptibility share for a stand stage, bounded 0..1. */
export function canopySusceptibilityForStage(
  stage: string | undefined,
): number {
  if (stage === undefined) return 0.65;
  return CANOPY_SUSCEPTIBILITY_BY_STAGE[stage] ?? 0.65;
}

/**
 * Same-mode resistance accumulated by the field's completed fungicide passes.
 * Purpose: a resistant field keeps less of a fungicide's published efficacy,
 * so the treated remainder must not be the same as a clean field.
 */
function fungicideResistanceFactor(
  workOrders: FarmState['workOrders'],
  fieldId: string,
): number {
  let resistance = 0;
  let lastMode: string | undefined;
  let streak = 0;
  const completed = workOrders
    .filter(
      (order) =>
        order.fieldId === fieldId &&
        order.status === 'complete' &&
        order.operation === 'spray' &&
        order.effectData?.kind === 'spray_field',
    )
    .sort(
      (left, right) =>
        (left.lastProgressTick ?? 0) - (right.lastProgressTick ?? 0),
    );
  for (const order of completed) {
    const effect = order.effectData as {
      readonly productId: string;
      readonly modeOfAction?: string;
    };
    if (productMode(effect.productId) !== 'fungicide') continue;
    const mode = effect.modeOfAction ?? 'fungicide';
    streak = mode === lastMode ? streak + 1 : 1;
    lastMode = mode;
    resistance = resistanceFactorAfterSpray(resistance, {
      underDosed: false,
      sameModeStreak: streak,
      tankMixConflict: false,
    });
  }
  return resistance;
}

// @lat: [[precision-agronomy#Precision agronomy#Pest pressure]]
/**
 * Per-stand crusting/replant stress. Purpose: the whole-field branch and each
 * zoned stand share one implementation so a default zoned field receives the
 * same calibrated crusting loss and replant trigger as a legacy field.
 * Owner: crop-zones; Sync: reads the zone's own stand and texture, never a
 * field mean.
 */
export function cropWeatherStressForStand(input: {
  readonly field: FarmState['fields'][number];
  readonly stand: CropStand | undefined;
  readonly soilTexture: string;
  readonly rainMmLast24h: number | undefined;
  readonly weather: DailyWeather;
  readonly drought: boolean;
  readonly workOrders: FarmState['workOrders'];
  readonly ticks: number;
  readonly hailDamagePct?: number;
}): CropWeatherStress {
  const { field, stand, soilTexture, weather, drought, workOrders, ticks } =
    input;
  const dayRainMm = drought ? 0 : weather.precipMm;
  const crustRain48hMm = Math.max(
    0,
    input.rainMmLast24h === undefined
      ? (stand?.crustRain48hMm ?? 0) * 0.875 + dayRainMm / 4
      : input.rainMmLast24h + dayRainMm,
  );
  const preEmergence =
    stand !== undefined &&
    (stand.stage === 'planted' || stand.stage === 'emergence');
  const priorRain48hMm = stand?.crustRain48hMm ?? 0;
  const potentialLoss = preEmergence
    ? crustingEmergenceLossFraction(crustRain48hMm, soilTexture)
    : 0;
  // One 48-hour rain window is one crusting event: only start a new event once
  // the rolling window has reset below the threshold or no event was applied.
  const priorEventPeakMm = stand?.crustEventPeakMm;
  const windowReset =
    priorEventPeakMm === undefined ||
    priorRain48hMm <= CRUSTING_EMERGENCE.rainThresholdMm;
  const newCrustEvent = preEmergence && potentialLoss > 0 && windowReset;
  const crustLossFraction = newCrustEvent ? potentialLoss : 0;
  const replantTarget =
    stand === undefined
      ? undefined
      : (stand.targetPlantsPerAcre ?? replantTargetForCrop(stand.cropId));
  const priorEmerged =
    stand === undefined || replantTarget === undefined
      ? undefined
      : (stand.emergedPlantsPerAcre ?? replantTarget * stand.populationFactor);
  const emergedPlants =
    priorEmerged === undefined
      ? undefined
      : Math.max(0, priorEmerged * (1 - crustLossFraction));
  const crustEmergenceFactor =
    crustLossFraction > 0 && priorEmerged !== undefined && priorEmerged > 0
      ? Math.max(0.25, 1 - crustLossFraction)
      : 1;
  const cumulativeLossFraction =
    replantTarget !== undefined &&
    replantTarget > 0 &&
    emergedPlants !== undefined
      ? Math.max(0, Math.min(1, 1 - emergedPlants / replantTarget))
      : Math.max(0, Math.min(1, (stand?.crustLossPct ?? 0) / 100));
  const crustEventPeakMm = newCrustEvent
    ? crustRain48hMm
    : preEmergence && priorEventPeakMm !== undefined
      ? Math.max(priorEventPeakMm, crustRain48hMm)
      : priorEventPeakMm;
  const crustEventDay = newCrustEvent ? weather.day : stand?.crustEventDay;
  const crustEventLossPct = newCrustEvent
    ? Math.round(crustLossFraction * 1000) / 10
    : stand?.crustEventLossPct;
  const replantRecommended =
    stand !== undefined &&
    (stand.stage === 'failed' ||
      (emergedPlants !== undefined &&
        hasReplantTriggerForCrop(stand.cropId) &&
        replantTriggered(
          stand.cropId as keyof typeof REPLANT_TRIGGERS,
          emergedPlants,
          janDayOfYearFromRunDay(stand.plantingDay),
        )));
  const hailReplantRecommended = hailReplantRecommendedForStand({
    ...(stand?.deathCause === undefined
      ? {}
      : { deathCause: stand.deathCause }),
    ...(input.hailDamagePct === undefined
      ? {}
      : { hailDamagePct: input.hailDamagePct }),
  });
  const leafWetnessHoursValue =
    stand === undefined
      ? 0
      : leafWetnessHours({
          precipMm: drought ? 0 : weather.precipMm,
          tMinC: weather.tMinC,
          tMaxC: weather.tMaxC,
          humidityPct:
            weather.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT,
        });
  // Disease infection must bootstrap from weather and inoculum even when the
  // persisted pressure is still zero; other pest guilds cannot shadow it.
  const candidateProfile =
    stand === undefined
      ? undefined
      : profileForCropState(
          stand.cropId,
          { weeds: 0, insects: 0, disease: 1 },
          {
            stage: stand.stage,
            includeProvisional: true,
            degreeDays: stand.gddAccrued,
            leafWetnessHours: leafWetnessHoursValue,
          },
        );
  const diseaseProfile =
    candidateProfile?.kind === 'disease' ? candidateProfile : undefined;
  // A fungicide completed inside the 21-day control window cuts the disease
  // pressure in proportion to its stamped application efficacy (a rained-off
  // pass retains less control). Unstamped legacy orders count as full.
  const fungicideEfficacy = recentSprayControlEfficacy(
    workOrders,
    field.id,
    ticks,
    'disease',
  );
  const recentFungicide = fungicideEfficacy !== undefined;
  // Publish the profile efficacy rather than a fixed 0.3 remainder so the
  // treated stand, `pestTreatmentDecision` and `pestLossBand` agree. A
  // resistant field retains less control than a clean one.
  const diseaseEfficacy = Math.max(
    0,
    Math.min(
      1,
      (diseaseProfile?.treatmentEfficacy ?? 0.55) *
        (fungicideEfficacy ?? 0) *
        (1 - fungicideResistanceFactor(workOrders, field.id)),
    ),
  );
  const diseaseControl = 1 - diseaseEfficacy;
  const dailyPressure =
    diseaseProfile === undefined || stand === undefined
      ? 0
      : diseaseInfectionPressure({
          profile: diseaseProfile,
          degreeDays: stand.gddAccrued,
          leafWetnessHours: leafWetnessHoursValue,
          canopySusceptibility:
            CANOPY_SUSCEPTIBILITY_BY_STAGE[stand.stage] ?? 0.65,
          inoculum: Math.min(
            1,
            (field.fieldHistory ?? []).filter(
              (record) => record.cropId === stand.cropId,
            ).length / 3,
          ),
        });
  // Bounded daily accumulator: an outbreak builds over consecutive wet days
  // and decays on a dry one instead of resetting or freezing the last value.
  const priorPressure = Math.max(0, Math.min(1, stand?.infectionPressure ?? 0));
  const infectionPressure = Math.max(
    0,
    Math.min(
      1,
      (INFECTION_PRESSURE_DAILY_DECAY * priorPressure + dailyPressure) *
        diseaseControl,
    ),
  );
  return {
    crustRain48hMm,
    crustLossFraction,
    crustLossPct: Math.round(cumulativeLossFraction * 1000) / 10,
    crustEventLossPct,
    crustEventPeakMm,
    crustEventDay,
    emergedPlants,
    replantTarget,
    crustEmergenceFactor,
    replantRecommended,
    hailReplantRecommended,
    leafWetnessHoursValue,
    infectionPressure,
    recentFungicide,
  };
}

/** Whole-field crusting/replant stress (legacy stand on `field.cropStand`). */
export function cropWeatherStress(input: {
  readonly field: FarmState['fields'][number];
  readonly weather: DailyWeather;
  readonly drought: boolean;
  readonly workOrders: FarmState['workOrders'];
  readonly ticks: number;
  readonly hailDamagePct?: number;
}): CropWeatherStress {
  const field = input.field;
  return cropWeatherStressForStand({
    field,
    stand: field.cropStand,
    soilTexture: field.soil.texture,
    rainMmLast24h: (
      field as FarmState['fields'][number] & {
        readonly rainMmLast24h?: number;
      }
    ).rainMmLast24h,
    weather: input.weather,
    drought: input.drought,
    workOrders: input.workOrders,
    ticks: input.ticks,
    ...(input.hailDamagePct === undefined
      ? {}
      : { hailDamagePct: input.hailDamagePct }),
  });
}

/** Advisory forecast of the 25 mm / 48 h crusting band for one field. */
export interface CrustRiskAdvisory {
  readonly advisory: true;
  readonly thresholdMm: number;
  readonly windowHours: number;
  readonly soilTexture: string;
  readonly affectedSoil: boolean;
  readonly forecastRain48hP50Mm: number;
  readonly forecastRain48hP90Mm: number;
  readonly risk: 'low' | 'moderate' | 'high';
  readonly enablingTool: 'get_weather_forecast';
  readonly note: string;
}

/**
 * Forecast crusting risk using the same calibrated 25 mm / 48 h band as the
 * settlement curve. Advisory only; never applies loss.
 */
export function crustRiskAdvisoryForField(input: {
  readonly seed: string | undefined;
  readonly field: FarmState['fields'][number];
  readonly yearIndex: number;
  readonly day: number;
  readonly climate?: FarmState['climate'];
}): CrustRiskAdvisory {
  const { field, day } = input;
  const soilTexture = field.soil.texture;
  const affectedSoil = CRUSTING_EMERGENCE.affectedSoils.includes(soilTexture);
  const profile = fieldWeatherProfileForField(field);
  const seed = input.seed ?? 'farmbench';
  let p50 = 0;
  let p90 = 0;
  for (let offset = 0; offset <= 2; offset += 1) {
    const targetDay = ((day - 1 + offset) % 365) + 1;
    const forecast = forecastWeatherWithConfidence(
      seed,
      targetDay,
      offset,
      day,
      {
        fieldId: field.id,
        profile,
        ...(input.climate === undefined ? {} : { climate: input.climate }),
        yearIndex: input.yearIndex,
      },
    );
    p50 += forecast.confidence.precipMm.p50;
    p90 += forecast.confidence.precipMm.p90;
  }
  const threshold = CRUSTING_EMERGENCE.rainThresholdMm;
  const risk = !affectedSoil
    ? 'low'
    : p90 > threshold * 1.5
      ? 'high'
      : p90 > threshold || p50 > threshold
        ? 'moderate'
        : 'low';
  return {
    advisory: true,
    thresholdMm: threshold,
    windowHours: CRUSTING_EMERGENCE.windowHours,
    soilTexture,
    affectedSoil,
    forecastRain48hP50Mm: Math.round(p50 * 10) / 10,
    forecastRain48hP90Mm: Math.round(p90 * 10) / 10,
    risk,
    enablingTool: 'get_weather_forecast',
    note: affectedSoil
      ? `heavy rain over ${threshold} mm in 48 h on ${soilTexture} crusts the surface and cuts emergence 20-35%; check get_weather_forecast before planting`
      : `${soilTexture} is outside the calibrated crusting band (${CRUSTING_EMERGENCE.affectedSoils.join('/')})`,
  };
}

/**
 * Share of the previous day's infection pressure that carries into today when
 * no new infection occurs. Purpose: a real outbreak builds over consecutive
 * wet days and fades after dry weather, instead of a same-day-only reading.
 */
export const INFECTION_PRESSURE_DAILY_DECAY = 0.8;

/** True when a recent, timestamped spray matches the active pest profile. */
export function sprayControlRecently(
  workOrders: FarmState['workOrders'],
  fieldId: string,
  ticks: number,
  pestKind: PestKind,
): boolean {
  return (
    recentSprayControlEfficacy(workOrders, fieldId, ticks, pestKind) !==
    undefined
  );
}

/**
 * Application efficacy (0..1) of the newest completed spray matching `pestKind`
 * within the 21-day control window, or `undefined` when none is active. A
 * completed pass stamps its `efficacyFactor` at completion; an unstamped legacy
 * order counts as a full pass.
 */
export function recentSprayControlEfficacy(
  workOrders: FarmState['workOrders'],
  fieldId: string,
  ticks: number,
  pestKind: PestKind,
): number | undefined {
  let latest: { readonly tick: number; readonly efficacy: number } | undefined;
  for (const order of workOrders) {
    const effectData = order.effectData;
    if (
      order.fieldId !== fieldId ||
      order.operation !== 'spray' ||
      order.status !== 'complete' ||
      effectData?.kind !== 'spray_field'
    ) {
      continue;
    }
    const mode = productMode(effectData.productId);
    const targetsPest =
      pestKind === 'weed'
        ? mode === 'broadleaf' || mode === 'grass'
        : pestKind === 'insect'
          ? mode === 'insecticide'
          : mode === 'fungicide';
    const completedTick = order.lastProgressTick;
    if (
      !targetsPest ||
      typeof completedTick !== 'number' ||
      !Number.isSafeInteger(completedTick)
    ) {
      continue;
    }
    const ageTicks = ticks - completedTick;
    if (ageTicks < 0 || ageTicks > 21 * 4) continue;
    const raw =
      typeof effectData.efficacyFactor === 'number' &&
      Number.isFinite(effectData.efficacyFactor)
        ? effectData.efficacyFactor
        : 1;
    const efficacy = Math.max(0, Math.min(1, raw));
    if (latest === undefined || completedTick > latest.tick) {
      latest = { tick: completedTick, efficacy };
    }
  }
  return latest?.efficacy;
}
