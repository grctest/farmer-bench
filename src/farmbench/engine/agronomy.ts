/** Advances field soil, weather exposure, crop growth, and nutrient uptake each tick. */

import { daylightHoursForRunDay } from '../core/calendar.ts';
import { uniform } from '../core/rng.ts';
import { settleAgronomyCharges } from './agronomy-charges.ts';
import {
  canonicalPollinationFactor,
  POLLINATION_FORAGE_OVERRIDE_KEYS,
  type PollinationForageWeatherInput,
  type PollinationForageWeatherResolution,
  pollinationForageWeather,
  resolvePollinationForageWeather,
  settleFieldWeatherAndSoil,
} from './agronomy-field-weather.ts';
import { sprayEfficacyForField } from './agronomy-spray-efficacy.ts';
import {
  CROP_PROTECTION_LABELS,
  DEFAULT_HERBICIDE_CARRYOVER,
  DEFAULT_WEED_SEEDBANK,
  firstTankMixConflict,
  isRootWeightLot,
  resistanceFactorAfterSpray,
  subLabelRateOutcome,
  type WeedTool,
  weedPassChargeCents,
  weedToolForOrder,
} from './application-constraints.ts';
import {
  activePollinationContractColonyIds,
  effectiveHivesForField,
  rentedHivesForField,
} from './bees.ts';
import {
  type beneficialSuppression,
  cropRelevantBeneficialSuppression,
} from './beneficials.ts';
import {
  AMES_ANCHOR,
  LIVE_NORMAL_ANNUAL_PRECIP_MM,
  majorFloodYieldFactor,
} from './calibrated-weather.ts';
import {
  CHILLING_SOIL_TEMP_C,
  type CropPhotoperiodResponseClass,
  dayLengthHours,
  nightChillHoursForSoilTemp,
  SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS,
  WARM_NIGHT_CHILL_SHARE,
  WINTER_WHEAT_CRITICAL_DAY_HOURS,
  WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
} from './chill-photoperiod.ts';
import { clockAtTick } from './clock.ts';
import { advanceFieldCrop, resolveVarietyTraits } from './crop-completion.ts';
import {
  DROWN_POND_MM,
  DROWN_WFPS,
  evaluateCropKillGates,
  FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT,
  floweringHeatMinimumHotDays,
  frostKillGate,
  HAIL_BACKGROUND_INTENSITY_SHARE,
  HAIL_KILL_THRESHOLD,
  hailReplantRecommendedForStand,
} from './crop-kill-gates.ts';
import {
  amendmentNitrogenCreditPerTick,
  applyCropNutrientUptake,
} from './crop-nutrients.ts';
import {
  advanceStoredCropQuality,
  alfalfaStandAgeFactor,
  applyRootFrostExposure,
  fieldCropQuality,
  potatoBlightPressure,
  potatoBlightQuality,
  refinedRotationQualityFactor,
} from './crop-quality.ts';
import {
  activeEventSeverity,
  advanceAllZones,
  type CropStandTelemetry,
  cropWeatherStress,
  cropWeatherStressForStand,
  dynamicWaterFilledPoreSpace,
  floweringHeatGroup,
  HAIL_EVENT_INTENSITY,
  sprayControlRecently,
  withStandTelemetry,
} from './crop-zones.ts';
import {
  compoundLossFactor,
  droughtActiveForState,
  isEventActive,
} from './events.ts';
import { readFieldConditionsCache } from './field-conditions.ts';
import {
  greenhouseFrostBufferC,
  greenhouseSettlementDiseaseFactor,
} from './greenhouse-climate.ts';
import { FIELD_INFRASTRUCTURE_SERVICE_UPLIFT } from './infrastructure-service.ts';
import {
  INTERCROP_PROFILES,
  type IntercropId,
  intercropFactor,
} from './intercropping.ts';
import { croppingAcresForLandEnterprise } from './land-enterprises.ts';
import { postRootStorageRealizedLoss } from './market-system.ts';
import {
  chillStampedField,
  diseasePressureStampedField,
  perennialBlockFactor,
  skippedYearMarkedField,
  winterInjuryStampedField,
} from './perennial-blocks.ts';
import {
  advancePestPressure,
  PEST_PROFILES,
  type PestKind,
  type PestProfile,
  type PestWeatherGrowthInput,
  persistedProfileIdForGuild,
  pestDegreeDayShare,
  pestGuildForProduct,
  pestProfileIdsForPressure,
  pestQuality,
  pestQualityFloor,
  pestTreatmentChargeCents,
  pestWeatherGrowthFactor,
  profileForCropState,
  treatmentProfileForGuild,
} from './pests.ts';
import {
  COVER_MIX_GDD_TO_MATURITY_C_DAYS,
  type CropStand,
  coverMixBiomassKgHa,
  effectiveGddForDay,
  gddForDay,
  type SolarGddInput,
  VERNALIZATION_REQUIRED_CHILLING_HOURS,
} from './phenology.ts';
import { protectedCoverShare } from './protected-cultivation.ts';
import {
  highestWorkOrderSequence,
  type WorkOrderState,
} from './scheduler/work-orders.ts';
import {
  advanceWeedSeedbank,
  applyErosionSoilDebit,
  applyNutrientFlux,
  decayHerbicideCarryover,
  erosionLossKgHaPerYear,
  phQualityFactor,
  plantAvailableWaterFraction,
  preDrainPlantAvailableWaterFraction,
  preDrainWaterFilledPoreSpace,
  updatePhosphorusStratification,
  waterStress,
} from './soil.ts';
import {
  amendmentUptakeFactor,
  amendmentWaterFactor,
} from './soil-amendments.ts';
import { deepCompactionCarryover } from './soil-grading.ts';
import { applyGridTickToState, type GridWorld } from './spatial/grid-tick.ts';
import { hailSwathIntensityForField } from './spatial/weather-field.ts';
import { productMode } from './sprayer-hygiene.ts';
import type { FarmState, NoticeState } from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem } from './tick.ts';
import {
  derivedDrainageGeometry,
  drainedWaterloggingFactor,
  fieldTrafficableForWork,
  waterwaySedimentLossForField,
} from './tile-drainage.ts';
import {
  tillagePolicyFor,
  tillageStratifiesPhosphorus,
} from './tillage-policy.ts';
import {
  floweringHeatRecordedFactor,
  greenSnapFactor,
} from './timing-curves.ts';

import {
  advanceWaterOpsNight,
  FROST_GUARD_BUFFER_C,
} from './water-operations.ts';
import {
  applyBurstToField,
  type BurstRepairRecord,
  droughtSeverityForState,
  frostGuardActiveOn,
} from './water-rights.ts';
import {
  cropCoefficient,
  type DailyWeather,
  fieldLocationFromId,
  fieldWeather,
  fieldWeatherProfileForField,
  nextFieldRainAccumulator,
  weatherForRunDay,
  zoneWeatherForZone,
  zoneWeatherOffsetForZone,
} from './weather.ts';
import { wildlifeFieldFactor } from './wildlife.ts';
import { effectiveWorkWindowSmokeIndex } from './work-windows.ts';
import {
  etDeficitYieldFactor,
  hailDamageFactor,
  heatStressFactor,
  kyForCropStage,
  lodgingPercentFromWeather,
  lodgingStressFactor,
  soilMemoryYieldFactor,
  WATERLOGGING_PRE_DRAIN_FULL_FRACTION,
  WATERLOGGING_PRE_DRAIN_ONSET_FRACTION,
  waterloggingStressFactor,
  waterStressCropIdFor,
  waterStressStageFor,
} from './yield.ts';
import { zonesWithinCroppingAcres } from './zone-fanout.ts';

/**
 * Peak gust (km/h) implied by an active wind-type weather event. Purpose: the
 * seeded daily wind stays below the green-snap threshold, so a storm/derecho
 * event is the only weather path that can reach the published 90 km/h band.
 * Owner: agronomy weather fold; Sync: severity bands are provisional.
 */
export function windEventGustKmh(
  events: FarmState['events'] | undefined,
  tick: number,
): number {
  const bands: Record<string, Record<'low' | 'medium' | 'high', number>> = {
    wind: { low: 95, medium: 110, high: 125 },
    derecho: { low: 105, medium: 120, high: 140 },
    storm: { low: 95, medium: 105, high: 120 },
  };
  let gust = 0;
  for (const eventId of Object.keys(bands)) {
    const severity = activeEventSeverity(events, eventId, tick);
    if (severity === undefined) continue;
    gust = Math.max(gust, bands[eventId]![severity]);
  }
  return gust;
}

/** Water-quality channel with a stage-weighted Ky ET-deficit overlay for all stands. */
export function etWaterQualityFactor(input: {
  readonly cropId: string | undefined;
  readonly stage: string | undefined;
  readonly legacyWaterQuality: number;
  readonly etActualMm: number;
  readonly etPotentialMm: number;
  readonly irrigated?: boolean | undefined;
  /**
   * When false the calibrated Ky ET-deficit curve governs and the legacy linear
   * water-stress term only serves as the crop-unknown fallback. Zone callers
   * keep it binding because their legacy term carries waterlogging quality.
   */
  readonly legacyBinds?: boolean | undefined;
}): number {
  const counterfactual = etWaterQualityCounterfactual(input);
  const factor =
    input.irrigated === true
      ? counterfactual.irrigatedFactor
      : counterfactual.rainfedFactor;
  return input.legacyBinds === false
    ? factor
    : Math.min(input.legacyWaterQuality, factor);
}

/**
 * Single agent-facing drought readout over the calibrated Ky table.
 * Live water stress is priced by `etDeficitYieldFactor`; the legacy
 * `waterStressFactor` helper is advisory only and must not be applied as a
 * second multiplier.
 */
export function waterStressKyDiagnostics(input: {
  readonly cropId: string | undefined;
  readonly stage: string | undefined;
}): { readonly ky: number; readonly kyStageFallback: boolean } {
  const wsCrop = waterStressCropIdFor(input.cropId);
  if (wsCrop === undefined) return { ky: 0, kyStageFallback: true };
  const stage = waterStressStageFor(wsCrop, input.stage);
  return {
    ky: kyForCropStage(wsCrop, stage),
    kyStageFallback: stage === undefined,
  };
}

export function etWaterQualityCounterfactual(input: {
  readonly cropId: string | undefined;
  readonly stage: string | undefined;
  readonly legacyWaterQuality: number;
  readonly etActualMm: number;
  readonly etPotentialMm: number;
}): {
  readonly rainfedFactor: number;
  readonly irrigatedFactor: number;
  readonly ky: number;
  readonly kyStageFallback: boolean;
} {
  const diagnostics = waterStressKyDiagnostics(input);
  const wsCrop = waterStressCropIdFor(input.cropId);
  if (
    wsCrop === undefined ||
    !Number.isFinite(input.etPotentialMm) ||
    input.etPotentialMm <= 0
  ) {
    return {
      rainfedFactor: input.legacyWaterQuality,
      irrigatedFactor: input.legacyWaterQuality,
      ky: diagnostics.ky,
      kyStageFallback: diagnostics.kyStageFallback,
    };
  }
  const stage = waterStressStageFor(wsCrop, input.stage);
  const rainfedFactor = etDeficitYieldFactor(
    wsCrop,
    input.etActualMm,
    input.etPotentialMm,
    stage,
  );
  return {
    rainfedFactor,
    // Irrigation is modelled as soil water, which already lifts the actual ET
    // used by `etDeficitYieldFactor`; the counterfactual keeps the same curve
    // rather than applying an undocumented 15% demand discount.
    irrigatedFactor: rainfedFactor,
    ky: diagnostics.ky,
    kyStageFallback: diagnostics.kyStageFallback,
  };
}

/**
 * Kill-gate constants and helpers are owned by crop-kill-gates.ts and
 * re-exported here so existing whole-field consumers keep the same surface.
 */
export {
  DROWN_POND_MM,
  DROWN_WFPS,
  FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT,
  floweringHeatMinimumHotDays,
  frostKillGate,
  HAIL_BACKGROUND_INTENSITY_SHARE,
  HAIL_KILL_THRESHOLD,
  hailReplantRecommendedForStand,
};

/** Vernalization chilling hours required by winter wheat (phenology owns the value). */
export const WINTER_WHEAT_CHILLING_HOURS =
  VERNALIZATION_REQUIRED_CHILLING_HOURS;

/** Latitude for the day-length model in degrees (the calibrated Iowa anchor). */
export const DAYLIGHT_LATITUDE_DEG = AMES_ANCHOR.latitudeDeg;

export type { CropPhotoperiodResponseClass };
/** Critical day length for winter wheat photoperiod response in hours. */
/** Photoperiod sensitivity for winter wheat (provisional, pending M13-10 review). */
export {
  CHILLING_SOIL_TEMP_C,
  WINTER_WHEAT_CRITICAL_DAY_HOURS,
  WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
};

export function photoperiodResponseClassForStand(
  stand: Pick<
    CropStand,
    'cropId' | 'vernalizationIncluded' | 'photoperiodResponseClass'
  >,
): CropPhotoperiodResponseClass {
  if (stand.photoperiodResponseClass !== undefined) {
    return stand.photoperiodResponseClass;
  }
  return (stand.vernalizationIncluded ?? stand.cropId === 'winter_wheat')
    ? 'long_day'
    : 'day_neutral';
}

export interface CropSolarInput {
  readonly seed?: string;
  readonly solarMj?: number;
  readonly baselineSolarMj?: number;
  readonly solarSensitivity?: number;
}

export function cropSolarForDay(
  seed: string,
  day: number,
  responseClass: CropPhotoperiodResponseClass,
  solarMj?: number,
  baselineSolarMj: number = AMES_ANCHOR.solarMjPerM2PerDay,
  sensitivity: number = SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS[responseClass],
): SolarGddInput {
  const realizedSolarMj =
    solarMj ??
    baselineSolarMj *
      (0.7 +
        0.6 *
          uniform(
            seed.length > 0 ? seed : 'farmbench',
            'weather',
            day,
            'crop-solar',
            0,
          ));
  return { solarMj: realizedSolarMj, baselineSolarMj, sensitivity };
}

// Pollination forage-weather resolution lives in `agronomy-field-weather.ts` so
// the live `canonicalPollinationFactor` seam and this prompt-cited helper share
// one implementation. Re-exported here for existing callers and tests.
export {
  POLLINATION_FORAGE_OVERRIDE_KEYS,
  type PollinationForageWeatherInput,
  type PollinationForageWeatherResolution,
  pollinationForageWeather,
  resolvePollinationForageWeather,
};

/** Days since planting on the 365-day crop-year calendar. */
function daysSincePlanting(
  plantingDay: number,
  plantingYear: number,
  day: number,
  yearIndex: number,
): number {
  return (yearIndex - plantingYear) * 365 + (day - plantingDay);
}

/** Days a completed mechanical weed pass suppresses seedbank escape. */
export const WEED_CONTROL_FRESHNESS_DAYS = 21;
/** Minimum stamped efficacy for a completed herbicide to suppress escape. */
export const WEED_SPRAY_CONTROL_MIN_EFFICACY = 0.85;
/** Agronomy tick cadence used to convert absolute ticks to crop days. */
export const AGRONOMY_TICKS_PER_DAY = 4;

/**
 * Thermal quality for one crop tick. Frost is owned by the night kill gate
 * (`gradedFrostFactor`) and flowering heat by `floweringHeatFactor`, so only
 * the generic heat band remains here; one hazard is never priced twice.
 */
export function cropThermalQuality(input: {
  readonly stage: CropStand['stage'] | undefined;
  readonly tMaxC: number;
  readonly upperTempC: number | undefined;
}): number {
  if (input.stage === undefined || input.stage === 'flowering') return 1;
  return heatStressFactor(input.tMaxC, input.upperTempC ?? 32);
}

/**
 * True when a mechanical weed-control pass completed on this field within the
 * freshness window of the supplied completed-work clock. A stale pass never
 * suppresses escape forever.
 */
export function weededRecently(
  workOrders: readonly {
    readonly fieldId: string;
    readonly operation: string;
    readonly status: string;
    readonly lastProgressTick?: number | null;
  }[],
  fieldId: string,
  clock: { readonly ticks: number },
): boolean {
  const maxAgeTicks = WEED_CONTROL_FRESHNESS_DAYS * AGRONOMY_TICKS_PER_DAY;
  return workOrders.some((order) => {
    if (
      order.fieldId !== fieldId ||
      order.operation !== 'weed' ||
      order.status !== 'complete'
    ) {
      return false;
    }
    const completedTick = order.lastProgressTick;
    if (completedTick === undefined || completedTick === null) return false;
    const ageTicks = clock.ticks - completedTick;
    return ageTicks >= 0 && ageTicks <= maxAgeTicks;
  });
}

/**
 * True when a completed full-rate weed-guild herbicide pass happened on this
 * field within the freshness window. Under-dosed or weak-effect passes leave
 * the escape growth standing, so only a legal, effective pass suppresses it.
 */
export function sprayedWeedRecently(
  workOrders: readonly WorkOrderState[],
  fieldId: string,
  clock: { readonly ticks: number },
): boolean {
  const maxAgeTicks = WEED_CONTROL_FRESHNESS_DAYS * AGRONOMY_TICKS_PER_DAY;
  return workOrders.some((order) => {
    if (
      order.fieldId !== fieldId ||
      order.operation !== 'spray' ||
      order.status !== 'complete'
    ) {
      return false;
    }
    const effect = order.effectData;
    if (effect?.kind !== 'spray_field') return false;
    if (pestGuildForProduct(effect.productId) !== 'weed') return false;
    const label = CROP_PROTECTION_LABELS[effect.productId];
    if (
      label !== undefined &&
      subLabelRateOutcome(effect.rateLPerAcre, label.maxRateLPerAcre).underDosed
    ) {
      return false;
    }
    const efficacy = effect.efficacyFactor ?? 1;
    if (
      !Number.isFinite(efficacy) ||
      efficacy < WEED_SPRAY_CONTROL_MIN_EFFICACY
    ) {
      return false;
    }
    const completedTick = order.lastProgressTick;
    if (completedTick === undefined || completedTick === null) return false;
    const ageTicks = clock.ticks - completedTick;
    return ageTicks >= 0 && ageTicks <= maxAgeTicks;
  });
}

/** Mode of action stored on a spray effect, falling back to the product label. */
export function sprayModeOfAction(effectData: {
  readonly productId: string;
  readonly modeOfAction?: string | undefined;
}): string {
  return (
    effectData.modeOfAction ??
    productMode(effectData.productId) ??
    effectData.productId
  );
}

/**
 * Per-pass relief a completed mechanical weed pass grants against accumulated
 * spray resistance. Purpose: cultivation removes resistant survivors without
 * selecting a new chemistry mode, so the documented treadmill can be walked
 * back. Owner: agronomy resistance accounting. Sync: bounded to 0 so a pass
 * on a clean field can never manufacture a negative or free quality credit.
 */
export const MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1;

type SprayEffectData = Extract<
  NonNullable<WorkOrderState['effectData']>,
  { readonly kind: 'spray_field' }
>;

function sprayResistanceFlags(effectData: SprayEffectData): {
  readonly underDosed: boolean;
  readonly tankMixConflict: boolean;
  readonly advisory?: string;
} {
  const label = CROP_PROTECTION_LABELS[effectData.productId];
  const underDosed =
    label === undefined
      ? false
      : subLabelRateOutcome(effectData.rateLPerAcre, label.maxRateLPerAcre)
          .underDosed;
  const tankMixConflict =
    firstTankMixConflict(effectData.productId, effectData.tankMixIds) !== null;
  const missing: string[] = [];
  if (label === undefined) missing.push('unlabeled product rate');
  if (
    effectData.tankMixIds === undefined ||
    effectData.tankMixIds.length === 0
  ) {
    missing.push('absent tank mix record');
  }
  return {
    underDosed,
    tankMixConflict,
    ...(missing.length === 0 ? {} : { advisory: missing.join('; ') }),
  };
}

function priorYearSpraysByMode(
  workOrders: readonly WorkOrderState[],
  fieldId: string,
): {
  readonly currentYear: number;
  readonly orders: readonly WorkOrderState[];
  readonly byMode: ReadonlyMap<string, readonly SprayEffectData[]>;
} {
  const completedOrders = workOrders.filter(
    (order) =>
      order.fieldId === fieldId &&
      order.status === 'complete' &&
      typeof order.lastProgressTick === 'number',
  );
  const completionYears = completedOrders.map(
    (order) => clockAtTick(order.lastProgressTick as number).yearIndex,
  );
  const currentYear = Math.max(-1, ...completionYears);
  const orders = completedOrders
    .filter(
      (order) =>
        currentYear >= 0 &&
        clockAtTick(order.lastProgressTick as number).yearIndex < currentYear,
    )
    .sort(
      (left, right) =>
        (left.lastProgressTick ?? 0) - (right.lastProgressTick ?? 0),
    );
  const byMode = new Map<string, SprayEffectData[]>();
  for (const order of orders) {
    const effect = order.effectData;
    if (effect?.kind !== 'spray_field') continue;
    const mode = sprayModeOfAction(effect);
    byMode.set(mode, [...(byMode.get(mode) ?? []), effect]);
  }
  return { currentYear, orders, byMode };
}

export interface PriorYearResistanceAdvisory {
  readonly fieldId: string;
  readonly currentYear: number;
  readonly modes: readonly {
    readonly mode: string;
    readonly uses: number;
    readonly underDosed: boolean;
    readonly tankMixConflict: boolean;
    readonly advisory?: string;
  }[];
}

// @lat: [[precision-agronomy#Precision agronomy#Pest pressure]]
export function priorYearResistanceAdvisory(
  workOrders: readonly WorkOrderState[],
  fieldId: string,
): PriorYearResistanceAdvisory {
  const { currentYear, byMode } = priorYearSpraysByMode(workOrders, fieldId);
  return {
    fieldId,
    currentYear,
    modes: [...byMode.entries()].flatMap(([mode, sprays]) => {
      if (sprays.length === 0) return [];
      const flags = sprays.map(sprayResistanceFlags);
      const advisories = [
        ...new Set(
          flags.flatMap((entry) =>
            entry.advisory === undefined ? [] : [entry.advisory],
          ),
        ),
      ];
      return [
        {
          mode,
          uses: sprays.length,
          underDosed: flags.some((entry) => entry.underDosed),
          tankMixConflict: flags.some((entry) => entry.tankMixConflict),
          ...(advisories.length === 0
            ? {}
            : { advisory: advisories.join('; ') }),
        },
      ];
    }),
  };
}

// @lat: [[tools#Agent tools#Observations]]
/**
 * Peak per-mode resistance from the consecutive same-mode streak of completed
 * sprays, reduced by completed mechanical weed passes on the same field.
 * Streak count and accumulated resistance are tracked separately so
 * consecutive uses of one mode compound; rotating to another mode resets the
 * streak so an alternating program cannot trip the gate.
 */
export function fieldMoaResistance(
  workOrders: readonly WorkOrderState[],
  fieldId: string,
): number {
  return fieldMoaResistanceDetail(workOrders, fieldId).peak;
}

/** Peak resistance plus the trailing same-mode streak that moves it. */
export interface FieldMoaResistanceDetail {
  readonly peak: number;
  /** Per-mode resistance factors, so the gate can judge the incoming mode. */
  readonly modes: Readonly<Record<string, number>>;
  /** Last completed spray mode on the field, when any exists. */
  readonly lastMode?: string;
  /** Consecutive completed passes of `lastMode` in the current crop year. */
  readonly sameModeStreak: number;
  /** Current resistance factor for `lastMode`. */
  readonly lastModeResistance: number;
}

export function fieldMoaResistanceDetail(
  workOrders: readonly WorkOrderState[],
  fieldId: string,
): FieldMoaResistanceDetail {
  const resistance = new Map<string, number>();
  const { currentYear, orders: priorOrders } = priorYearSpraysByMode(
    workOrders,
    fieldId,
  );
  if (currentYear >= 0) {
    let priorYear: number | undefined;
    let lastPriorMode: string | undefined;
    let priorStreak = 0;
    for (const order of priorOrders) {
      const tick = order.lastProgressTick;
      if (typeof tick !== 'number') continue;
      const year = clockAtTick(tick).yearIndex;
      if (year !== priorYear) {
        priorYear = year;
        lastPriorMode = undefined;
        priorStreak = 0;
      }
      if (order.operation === 'weed') {
        for (const [mode, factor] of resistance) {
          resistance.set(
            mode,
            Math.max(
              0,
              Math.round(
                (factor - MECHANICAL_RESISTANCE_RELIEF_PER_PASS) * 1000,
              ) / 1000,
            ),
          );
        }
        continue;
      }
      const effect = order.effectData;
      if (order.operation !== 'spray' || effect?.kind !== 'spray_field') {
        continue;
      }
      const mode = sprayModeOfAction(effect);
      priorStreak = mode === lastPriorMode ? priorStreak + 1 : 1;
      lastPriorMode = mode;
      const flags = sprayResistanceFlags(effect);
      resistance.set(
        mode,
        resistanceFactorAfterSpray(resistance.get(mode) ?? 0, {
          ...flags,
          sameModeStreak: priorStreak,
        }),
      );
    }
  }
  let lastMode: string | undefined;
  let streak = 0;
  const currentOrders = workOrders
    .filter(
      (order) =>
        order.fieldId === fieldId &&
        order.status === 'complete' &&
        typeof order.lastProgressTick === 'number' &&
        (currentYear < 0 ||
          clockAtTick(order.lastProgressTick).yearIndex >= currentYear),
    )
    .sort(
      (left, right) =>
        (left.lastProgressTick ?? 0) - (right.lastProgressTick ?? 0),
    );
  for (const order of currentOrders) {
    if (order.operation === 'weed') {
      for (const [mode, factor] of resistance) {
        resistance.set(
          mode,
          Math.max(
            0,
            Math.round(
              (factor - MECHANICAL_RESISTANCE_RELIEF_PER_PASS) * 1000,
            ) / 1000,
          ),
        );
      }
      continue;
    }
    if (
      order.operation !== 'spray' ||
      order.effectData?.kind !== 'spray_field'
    ) {
      continue;
    }
    const mode = sprayModeOfAction(order.effectData);
    streak = mode === lastMode ? streak + 1 : 1;
    lastMode = mode;
    const { underDosed, tankMixConflict } = sprayResistanceFlags(
      order.effectData,
    );
    resistance.set(
      mode,
      resistanceFactorAfterSpray(resistance.get(mode) ?? 0, {
        underDosed,
        sameModeStreak: streak,
        tankMixConflict,
      }),
    );
  }
  let peak = 0;
  for (const factor of resistance.values()) {
    peak = Math.max(peak, factor);
  }
  return {
    peak,
    modes: Object.fromEntries(
      [...resistance.entries()].sort(([left], [right]) =>
        left.localeCompare(right),
      ),
    ),
    ...(lastMode === undefined ? {} : { lastMode }),
    sameModeStreak: streak,
    lastModeResistance:
      lastMode === undefined ? 0 : (resistance.get(lastMode) ?? 0),
  };
}

declare module './ledger.ts' {
  interface LedgerPosting {
    readonly orderIds?: readonly string[];
  }
}

export function weedChargeOrderTag(orderId: string): string {
  return `weed-pass-order:${orderId}`;
}

export function ledgerRecordsWeedOrder(
  ledger: FarmState['ledger'],
  orderId: string,
): boolean {
  const tag = weedChargeOrderTag(orderId);
  return ledger.postings.some(
    (posting) => posting.orderIds?.includes(tag) === true,
  );
}

export function withWeedOrderTags(
  ledger: FarmState['ledger'],
  beforeCount: number,
  orderIds: readonly string[],
): FarmState['ledger'] {
  if (orderIds.length === 0 || ledger.postings.length === beforeCount) {
    return ledger;
  }
  const tags = orderIds.map(weedChargeOrderTag);
  return {
    ...ledger,
    postings: ledger.postings.map((posting, index) =>
      index >= beforeCount ? { ...posting, orderIds: tags } : posting,
    ),
  };
}

/**
 * Prices completed treatment orders not yet in the ledger through one guild
 * resolver: mechanical weed by implement ladder, chemical weed by weed-kind
 * profile, spray by controlled guild. The order tag is the dedupe key.
 */
export function weedCompletionCharges(
  state: FarmState,
  completedClock: FarmState['clock'],
): readonly { readonly orderId: string; readonly cents: number }[] {
  const charges: { readonly orderId: string; readonly cents: number }[] = [];
  for (const order of state.workOrders) {
    if (order.status !== 'complete') continue;
    if (
      order.lastProgressTick != null &&
      order.lastProgressTick > completedClock.ticks
    ) {
      continue;
    }
    if (ledgerRecordsWeedOrder(state.ledger, order.id)) {
      continue;
    }
    const field = state.fields.find(
      (candidate) => candidate.id === order.fieldId,
    );
    const cropId = field?.cropStand?.cropId;
    const stage = field?.cropStand?.stage;
    const settledProfileId = field?.cropQuality?.settledPestProfileId;
    const profileForGuild = (guild: PestKind): PestProfile | undefined =>
      cropId === undefined
        ? undefined
        : treatmentProfileForGuild({
            cropId,
            guild,
            ...(stage === undefined ? {} : { stage }),
            ...(settledProfileId === undefined ? {} : { settledProfileId }),
          });
    let cents: number;
    if (order.operation === 'weed') {
      // Hand weeding is paid in operator hours, not a per-acre implement or
      // chemical charge.
      if (order.configuredAttachmentId?.toLowerCase() === 'hand') continue;
      // Charge from the same resolved implement completion uses, so a row hoe
      // bound through the owned fleet is not billed as a cheap weeder. Only a
      // chemical pass may be priced by a profile, and only a weed profile.
      const chemistry =
        order.effectData?.kind === 'spray_field' ||
        (order.configuredAttachmentId ?? '')
          .toLowerCase()
          .includes('herbicide');
      const tool: WeedTool = chemistry
        ? 'herbicide'
        : weedToolForOrder(state, order);
      const profile = chemistry ? profileForGuild('weed') : undefined;
      cents =
        profile === undefined
          ? weedPassChargeCents(tool, order.acres)
          : pestTreatmentChargeCents(profile, order.acres);
    } else if (
      order.operation === 'spray' &&
      order.effectData?.kind === 'spray_field' &&
      order.effectData.rateLPerAcre > 0
    ) {
      const guild = pestGuildForProduct(order.effectData.productId);
      const profile = guild === undefined ? undefined : profileForGuild(guild);
      if (profile === undefined) continue;
      // The applied chemistry is expensed to `crop_protection` when the pass
      // consumes the inventory lot (crop-operations completion). The profile
      // `treatmentCostCentsPerAcre` is product + application, so only the
      // application share is billed here: one cost authority, charged once.
      const productCentsPerAcre =
        (order.effectData.sprayUnitValueCentsPerL ?? 0) *
        order.effectData.rateLPerAcre;
      const applicationCentsPerAcre = Math.max(
        0,
        profile.treatmentCostCentsPerAcre - productCentsPerAcre,
      );
      cents = Math.round(applicationCentsPerAcre * order.acres);
    } else {
      continue;
    }
    if (cents > 0) charges.push({ orderId: order.id, cents });
  }
  return charges;
}

export function fieldPestSuppression(
  field: FarmState['fields'][number],
  cropIdOrClock: string | Parameters<typeof beneficialSuppression>[2],
  clock?: Parameters<typeof beneficialSuppression>[2],
  activePestIds?: readonly string[],
): number {
  const cropId =
    typeof cropIdOrClock === 'string'
      ? cropIdOrClock
      : (field.cropStand?.cropId ?? '');
  const effectiveClock =
    clock ?? (cropIdOrClock as Parameters<typeof beneficialSuppression>[2]);
  return cropRelevantBeneficialSuppression(
    field,
    cropId,
    effectiveClock,
    activePestIds,
  );
}

/** True when a drift-flagged spray went on this field in the last 21 days. */
function driftRecently(
  violations:
    | readonly {
        readonly kind: string;
        readonly fieldId?: string;
        readonly yearIndex: number;
        readonly day: number;
      }[]
    | undefined,
  fieldId: string,
  yearIndex: number,
  day: number,
): boolean {
  if (violations === undefined) return false;
  const now = yearIndex * 365 + day;
  return violations.some(
    (entry) =>
      entry.kind === 'spray_drift' &&
      entry.fieldId === fieldId &&
      now - (entry.yearIndex * 365 + entry.day) <= 21,
  );
}

/** Seeded per-day pest pressure components (weeds/insects/disease). */
export function pestPressureComponents(
  seed: string,
  day: number,
  fieldId: string,
  cropId: string,
  daysPlanted: number,
  profile?: PestProfile | undefined,
  stage?: string | undefined,
  options?: {
    readonly degreeDays?: number;
    readonly advisory?: boolean;
    readonly weather?: PestWeatherGrowthInput;
    readonly pressureOverride?: {
      readonly weeds: number;
      readonly insects: number;
      readonly disease: number;
    };
  },
): {
  readonly weeds: number;
  readonly insects: number;
  readonly disease: number;
  readonly degreeDayShare?: number;
} {
  // Seeded daily pressure: use a deterministic hash-free drift from day + field.
  let hash = 0;
  const key = `${seed}:${fieldId}:${cropId}`;
  for (let charIndex = 0; charIndex < key.length; charIndex += 1) {
    hash = (hash * 31 + key.charCodeAt(charIndex)) >>> 0;
  }
  // The hash addresses both the weed and insect growth terms: two fields on
  // the same crop and day diverge from their own seed/field signature instead
  // of sharing one pest pressure trajectory.
  const insectGrowth = Math.min(
    0.4,
    0.015 +
      (day / 365) * 0.04 +
      Math.max(0, daysPlanted) * 0.0015 +
      ((hash >>> 4) % 50) / 10_000,
  );
  const diseaseGrowth = Math.min(
    0.35,
    0.01 + (day / 365) * 0.03 + Math.max(0, daysPlanted) * 0.001,
  );
  const weather = options?.weather;
  const sharedWeather =
    weather === undefined
      ? undefined
      : {
          ...weather,
          ...(weather.degreeDays === undefined &&
          options?.degreeDays !== undefined
            ? { degreeDays: options.degreeDays }
            : {}),
        };
  const pressure =
    options?.pressureOverride ??
    advancePestPressure(
      { weeds: 0.1, insects: 0.08, disease: 0.05 },
      {
        untreatedWeedGrowth: Math.min(
          0.5,
          0.02 +
            (hash % 10) / 1000 +
            (day / 365) * 0.05 +
            Math.max(0, daysPlanted) * 0.002,
        ),
        untreatedInsectGrowth:
          sharedWeather === undefined
            ? insectGrowth
            : Math.min(
                0.4,
                insectGrowth *
                  pestWeatherGrowthFactor(profile, 'insect', sharedWeather),
              ),
        untreatedDiseaseGrowth:
          sharedWeather === undefined
            ? diseaseGrowth
            : Math.min(
                0.35,
                diseaseGrowth *
                  pestWeatherGrowthFactor(profile, 'disease', sharedWeather),
              ),
        herbicideEfficacy: 0,
        insecticideEfficacy: 0,
        fungicideEfficacy: 0,
      },
    );
  if (profile === undefined) return pressure;
  // A live pressure read is now profile-aware: only the selected guild counts,
  // and a stage outside `susceptibleStages` contributes no damage at all.
  const susceptible =
    stage === undefined ||
    profile.susceptibleStages === undefined ||
    profile.susceptibleStages.includes(stage);
  const relevant =
    profile.kind === 'weed'
      ? pressure.weeds
      : profile.kind === 'insect'
        ? pressure.insects
        : pressure.disease;
  const value = susceptible ? relevant : 0;
  const share =
    typeof options?.degreeDays === 'number' &&
    Number.isFinite(options.degreeDays)
      ? pestDegreeDayShare(profile, Math.max(0, options.degreeDays))
      : undefined;
  const thermalValue = share === undefined ? value : value * share;
  return {
    weeds: profile.kind === 'weed' ? thermalValue : 0,
    insects: profile.kind === 'insect' ? thermalValue : 0,
    disease: profile.kind === 'disease' ? thermalValue : 0,
    ...(share === undefined ? {} : { degreeDayShare: share }),
  };
}

/**
 * Daily weather projected onto the pest growth input. Purpose: settlement
 * callers pass the field's own weather so disease and insect growth respond
 * to the day instead of a weather-blind baseline. Owner: agronomy; Sync: keep
 * the mapped fields aligned with `PestWeatherGrowthInput`.
 */
export function pestWeatherInputFor(
  weather: Pick<
    DailyWeather,
    'tMinC' | 'tMaxC' | 'precipMm' | 'relativeHumidityPct'
  >,
): PestWeatherGrowthInput {
  return {
    tMinC: weather.tMinC,
    tMaxC: weather.tMaxC,
    precipMm: weather.precipMm,
    relativeHumidityPct: weather.relativeHumidityPct,
  };
}

/**
 * Pressure options shared by the whole-field and zoned pest-quality reads.
 * Purpose: the degree-day share gate and the seeded weather growth must reach
 * both paths or a zone and its field disagree on the same stand. Owner:
 * agronomy; Sync: keep every `fieldPestQuality` call site using this helper
 * with its own stand's `gddAccrued` and weather.
 */
export function pestQualityOptionsFor(
  degreeDays: number,
  weather: Pick<
    DailyWeather,
    'tMinC' | 'tMaxC' | 'precipMm' | 'relativeHumidityPct'
  >,
): { readonly degreeDays: number; readonly weather: PestWeatherGrowthInput } {
  return { degreeDays, weather: pestWeatherInputFor(weather) };
}

// @lat: [[precision-agronomy#Precision agronomy#Beneficial insects]]
/** Pest quality from seeded pressure, reduced to ~0.55 without spray, 1.0 within 21d of spray. */
export function fieldPestQuality(
  seed: string,
  day: number,
  fieldId: string,
  cropId: string,
  daysPlanted: number,
  recentlySprayed: boolean,
  recentlyWeeded = false,
  pestOutbreakActive = false,
  driftBlown = false,
  sprayResistance = 0,
  weedSeedbank = 0,
  beneficialFactor = 1,
  wildlifeFactor = 1,
  diseaseFactor = 1,
  sprayEfficacy = 1,
  profile?: PestProfile | undefined,
  stage?: string | undefined,
  pressureOptions?: {
    readonly degreeDays?: number;
    readonly advisory?: boolean;
    readonly weather?: PestWeatherGrowthInput;
    readonly pressureOverride?: {
      readonly weeds: number;
      readonly insects: number;
      readonly disease: number;
    };
  },
): number {
  if (
    !Number.isFinite(wildlifeFactor) ||
    wildlifeFactor < 0 ||
    wildlifeFactor > 1
  ) {
    throw new RangeError('wildlife factor must be between 0 and 1');
  }
  const withDisease = (quality: number): number =>
    Math.max(0, Math.min(1, quality / Math.max(1, diseaseFactor)));
  const seedbankPenalty = 0.2 * Math.max(0, Math.min(1, weedSeedbank));
  const withBeneficials = (quality: number): number =>
    beneficialFactor === 1
      ? quality
      : Math.max(0, 1 - (1 - quality) * beneficialFactor);
  const withWildlife = (quality: number): number =>
    Math.max(0, Math.min(1, quality * wildlifeFactor));
  const selectedProfile =
    profile ??
    profileForCropState(
      cropId,
      undefined,
      stage === undefined ? {} : { stage },
    );
  if (recentlySprayed || recentlyWeeded) {
    // Mechanical control resets weed pressure like chemistry; under an active
    // outbreak the ceiling drops (resistance narrative; provisional).
    // Drifted sprays lose part of the canopy deposit. Repeated chemistry
    // selects for resistance, dragging the reset toward the untreated floor.
    const floor = pestQualityFloor(selectedProfile, pestOutbreakActive);
    const ceiling = pestOutbreakActive ? 0.85 : 1;
    const efficacy = recentlySprayed
      ? Math.max(0.5, 1 - Math.max(0, Math.min(0.5, sprayResistance))) *
        Math.max(0, Math.min(1, sprayEfficacy)) *
        Math.max(0, Math.min(1, selectedProfile?.treatmentEfficacy ?? 1))
      : 1;
    const reset = floor + (ceiling - floor) * efficacy;
    const controlled = driftBlown
      ? Math.min(reset, pestOutbreakActive ? 0.6 : 0.9)
      : reset;
    return withDisease(
      withWildlife(withBeneficials(Math.max(0, controlled - seedbankPenalty))),
    );
  }
  const pressure = pestPressureComponents(
    seed,
    day,
    fieldId,
    cropId,
    daysPlanted,
    selectedProfile,
    stage,
    pressureOptions,
  );
  const floor = pestQualityFloor(selectedProfile, pestOutbreakActive);
  return withDisease(
    withWildlife(
      withBeneficials(
        Math.max(0, Math.max(floor, pestQuality(pressure)) - seedbankPenalty),
      ),
    ),
  );
}

// @lat: [[crops#Crops and soil#Crop development]]
/** Day length in hours from day of year at a latitude. */
export { dayLengthHours, SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS };

/** Chilling hours since planting from elapsed days and current soil cold. */
export function chillingHoursSincePlanting(
  plantingDay: number,
  currentDay: number,
  soilTempC: number,
  plantingYearIndex = 0,
  currentYearIndex = plantingYearIndex,
): number {
  if (
    !Number.isInteger(plantingDay) ||
    plantingDay < 1 ||
    plantingDay > 365 ||
    !Number.isInteger(currentDay) ||
    currentDay < 1 ||
    currentDay > 365
  ) {
    throw new RangeError('planting and current days must be within 1-365');
  }
  if (
    !Number.isSafeInteger(plantingYearIndex) ||
    plantingYearIndex < 0 ||
    !Number.isSafeInteger(currentYearIndex) ||
    currentYearIndex < plantingYearIndex
  ) {
    throw new RangeError(
      'year indices must be non-negative integers, current not before planting',
    );
  }
  if (!Number.isFinite(soilTempC)) {
    throw new RangeError('soil temperature must be finite');
  }
  const yearsElapsed = currentYearIndex - plantingYearIndex;
  // Same-year calls keep the wrap-around season reading; once a year boundary
  // is known, count whole years instead of reducing elapsed days modulo 365.
  const elapsedDays =
    yearsElapsed === 0
      ? (((currentDay - plantingDay) % 365) + 365) % 365
      : yearsElapsed * 365 + currentDay - plantingDay;
  const hourlyRate =
    soilTempC < CHILLING_SOIL_TEMP_C ? 1 : WARM_NIGHT_CHILL_SHARE;
  return elapsedDays * 24 * hourlyRate;
}

// @lat: [[weather#Weather and climate#Climate regimes]]
/**
 * Quarterly GDD for one tick: thermal time times seeded solar, with
 * vernalization and catalog-declared photoperiod gating only for the
 * long-day response class. Callers without a solar input keep plain thermal
 * GDD (winter wheat keeps its gated path). Exported for the maturity sweep.
 */
export function quarterlyCropGdd(
  stand: CropStand,
  tMinC: number,
  tMaxC: number,
  day: number,
  soilTempC: number,
  growingSeasonShiftDays = 0,
  solar?: CropSolarInput,
  yearIndex?: number,
): number {
  const thermal =
    gddForDay(
      stand.baseTempC,
      tMinC,
      tMaxC,
      stand.upperTempC,
      growingSeasonShiftDays,
    ) / 4;
  const responseClass = photoperiodResponseClassForStand(stand);
  const longDay = responseClass === 'long_day';
  const vernalizing =
    stand.vernalizationIncluded ?? stand.cropId === 'winter_wheat';
  const solarGdd =
    solar === undefined
      ? undefined
      : cropSolarForDay(
          solar.seed ?? 'farmbench',
          day,
          responseClass,
          solar.solarMj,
          solar.baselineSolarMj,
          solar.solarSensitivity,
        );
  return (
    effectiveGddForDay(
      thermal * 4,
      vernalizing
        ? {
            // Cumulative, irreversible chill is the authority once a stand has
            // night ticks; the elapsed-day proxy remains the fallback for stands
            // built by older callers without the persisted counter.
            chillingHours:
              stand.vernalizationHours ??
              chillingHoursSincePlanting(
                stand.plantingDay,
                day,
                soilTempC,
                stand.plantingYear,
                yearIndex ?? stand.plantingYear,
              ),
            requiredChillingHours: WINTER_WHEAT_CHILLING_HOURS,
          }
        : undefined,
      longDay
        ? {
            dayLengthHours: daylightHoursForRunDay(day),
            criticalDayLengthHours: WINTER_WHEAT_CRITICAL_DAY_HOURS,
            sensitivity: WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
            allowCeiling: true,
          }
        : undefined,
      solarGdd,
    ) / 4
  );
}

/**
 * Croppable share of a field after land-enterprise enrollment. A
 * conservation easement removes only its committed acres from development;
 * full enrollment suppresses crop development entirely.
 */
export function croppingFractionForField(
  field: FarmState['fields'][number],
): number {
  if (!(field.acres > 0)) return 0;
  return Math.max(
    0,
    Math.min(1, croppingAcresForLandEnterprise(field) / field.acres),
  );
}

// @lat: [[land-water#Land, leases, and water#Reconsidered land enterprises]]
/** True when an enrolled field has no croppable acres left. */
export function cropFullyCommittedForField(
  field: FarmState['fields'][number],
): boolean {
  return (
    field.enterpriseUse !== undefined && croppingFractionForField(field) <= 0
  );
}

// @lat: [[crops#Crops and soil#Soil amendments and biologicals]]
/** Agronomy system: soil water/temp, GDD accrual, trafficability. */
export function createAgronomySystem(
  baseTempC = 10,
  options: { readonly gridWorld?: GridWorld } = {},
): TickSystem {
  return {
    name: 'agronomy',
    run: (rawState, context) => {
      const seed = systemSeed(context);
      // The pre-scheduler field-conditions slot settles weather/soil and writes
      // trafficability in the same tick. When its cache is present, reuse the
      // settlement here instead of settling the field a second time.
      const conditions = readFieldConditionsCache(
        context,
        rawState.clock.ticks,
      );
      // Resolve due frost-protection arms before the crop-kill gates read the
      // field guard, so an arm works on the same Night it was bought (FB-11-02).
      const state =
        conditions !== undefined
          ? rawState
          : context.completedClock.phase === 'night'
            ? advanceWaterOpsNight(rawState, context.completedClock, seed)
            : rawState;
      const climate = state.climate;
      // Single regime resolution shared by every subsystem: identical inputs, identical
      // weather. Persisted hazards settle here too, so an armed heat dome moves the local tMax.
      const weather = weatherForRunDay({
        seed,
        climate,
        yearIndex: context.completedClock.yearIndex,
        day: context.completedClock.day,
        events: state.events,
        tick: context.completedClock.ticks,
      });
      const drought = isEventActive(
        state.events,
        'drought',
        context.completedClock.ticks,
      );
      const droughtForEt = droughtActiveForState(state, context.completedClock);
      const droughtSeverityForPollination = droughtForEt
        ? droughtSeverityForState(state)
        : 0;
      const smokeIndexForPollination =
        effectiveWorkWindowSmokeIndex(state, context.completedClock.ticks) ?? 0;
      const frost = isEventActive(
        state.events,
        'frost',
        context.completedClock.ticks,
      );
      const rentedColonyIds = activePollinationContractColonyIds(
        state.apiaryContracts,
        context.completedClock.yearIndex,
        context.completedClock.day,
      );
      const repairOrders: WorkOrderState[] = [];
      const notices: NoticeState[] = [];
      const burstRepairs: BurstRepairRecord[] =
        conditions === undefined ? [] : [...conditions.burstRepairs];
      const pondFieldIds = new Set(
        (state.extendedSystems?.aquaculture?.ponds ?? []).map(
          (pond) => pond.fieldId,
        ),
      );
      // Per-field settlement readings the zone tick reuses: the zone contract
      // carries no weather floor, water state or hail swath of its own, so the
      // field's settled values are forwarded rather than re-derived.
      const frostKillMinByField = new Map<string, number>();
      const wfpsByField = new Map<string, number>();
      const waterloggingByField = new Map<string, number>();
      const pondDepthByField = new Map<string, number>();
      const hailIntensityByField = new Map<string, number>();
      // Per-field ET and irrigation history forwarded to the zone quality
      // builder so zoned stands share the whole-field water-stress channel.
      const etActualByField = new Map<string, number>();
      const zoneEtActualByField = new Map<string, Record<string, number>>();
      const irrigatedByField = new Map<string, boolean>();
      // Fields under a lease conservation restriction cannot develop a crop;
      // a stand placed there is a breach settled by the CRP Night sweep.
      const conservationFieldIds = new Set(
        (state.leases?.agreements ?? [])
          .filter(
            (lease) =>
              !lease.terminated && lease.conservationRestriction !== undefined,
          )
          .flatMap((lease) => [
            ...(lease.pastureFieldId === undefined
              ? []
              : [lease.pastureFieldId]),
            ...state.fields
              .filter(
                (field) =>
                  lease.parcelId !== undefined &&
                  field.parcelId === lease.parcelId,
              )
              .map((field) => field.id),
          ]),
      );
      const fields = state.fields.map((field) => {
        // Converted energy fields and conservation-restricted leases no longer
        // grow crops; their soil still settles, but no crop development or
        // pest pressure is advanced.
        if (
          field.energyUse !== undefined ||
          cropFullyCommittedForField(field) ||
          pondFieldIds.has(field.id) ||
          conservationFieldIds.has(field.id)
        ) {
          // The pre-scheduler fields slot already refreshed trafficability for
          // every field class, so a cached pass leaves the skipped field as it
          // received it. Without the cache (direct callers/tests), still
          // refresh the flag from live soil so it cannot stay a creation
          // default forever (F7).
          if (conditions !== undefined) return field;
          const skippedFloodActive = isEventActive(
            state.events,
            'flood',
            context.completedClock.ticks,
          );
          const skippedTrafficable =
            !skippedFloodActive &&
            (fieldTrafficableForWork(field, context.completedClock.day) ||
              (field as unknown as { readonly trafficOverride?: boolean })
                .trafficOverride === true);
          return {
            ...field,
            trafficable: skippedTrafficable,
            trafficabilityWrittenTick: rawState.clock.ticks,
          };
        }
        const cachedSettlement = conditions?.byField.get(field.id);
        const {
          microclimate,
          localWeather,
          frostKillMinC,
          fieldAirTemp,
          settledTillage,
          slopePct,
          drainage,
          coverPct,
          soilWeatherFlux,
          soilAfterRunoff,
          zoneSoilsAfterWeather,
          zoneEtActualByZone,
          runoffDepthMm,
          pondDepthMm,
        } =
          cachedSettlement?.settlement ??
          settleFieldWeatherAndSoil({
            state,
            field,
            weather,
            seed,
            context,
            drought,
            droughtForEt,
            frost,
            notices,
            repairOrders,
            burstRepairs,
          });
        frostKillMinByField.set(field.id, frostKillMinC);
        pondDepthByField.set(field.id, pondDepthMm);
        // Perennial blocks have no annual cropStand, so the annual frost-kill gate never sees
        // them: stamp provisional hardiness injury; above hardiness or outside Night, no-op.
        const winterStampedField = winterInjuryStampedField(
          state,
          field,
          frostKillMinC,
          context.completedClock,
        );
        // A humid wet night accrues persisted stand disease pressure; a clean
        // night is a no-op so a dry block keeps an exactly neutral health factor.
        const stampedField = diseasePressureStampedField(
          state,
          winterStampedField,
          localWeather,
          context.completedClock,
        );
        // Persist the dormant-season chilling hours each Night so a warm
        // winter can be priced against the profile's chill requirement.
        const chilledField = chillStampedField(
          state,
          stampedField,
          context.completedClock,
        );
        // Mark an unharvested bearing crop year as skipped when the season
        // closes, so history records the gap without a phantom average.
        const skippedMarkedField = skippedYearMarkedField(
          state,
          chilledField,
          context.completedClock,
        );
        const cropGdd =
          field.cropStand === undefined || frost
            ? 0
            : // Land-enterprise committed acres leave development: only the
              // croppable share of the field advances the stand (T12-03).
              quarterlyCropGdd(
                field.cropStand,
                localWeather.tMinC,
                localWeather.tMaxC,
                context.completedClock.day,
                field.soil.temperatureC,
                climate?.regime?.growingSeasonShiftDays ?? 0,
                { seed, solarMj: weather.solarMj },
                context.completedClock.yearIndex,
              ) * croppingFractionForField(field);
        const effectiveHiveCount =
          effectiveHivesForField(state, field.id, rentedColonyIds) +
          rentedHivesForField(
            state,
            field.id,
            context.completedClock.yearIndex,
            context.completedClock.day,
          );
        let pollination =
          field.cropStand?.stage === 'flowering'
            ? canonicalPollinationFactor({
                cropId: field.cropStand.cropId,
                effectiveHives: effectiveHiveCount,
                acres: field.acres,
                tMinC: localWeather.tMinC,
                tMaxC: localWeather.tMaxC,
                windMs: localWeather.windMs,
                precipMm: drought ? 0 : localWeather.precipMm,
                smokeIndex: smokeIndexForPollination,
                droughtSeverity: droughtSeverityForPollination,
              })
            : 1;
        const expiredPerennial =
          field.cropStand?.valuation?.kind === 'perennial' &&
          context.completedClock.day === 365 &&
          context.completedClock.phase === 'night' &&
          context.completedClock.yearIndex - field.cropStand.plantingYear + 1 >=
            field.cropStand.valuation.standLifeYears;
        const amendmentCreditKgHa = amendmentNitrogenCreditPerTick(
          field,
          context.completedClock,
        );
        const amendedSoil =
          amendmentCreditKgHa > 0
            ? applyNutrientFlux(soilAfterRunoff, {
                applied: { nitrogenKgHa: amendmentCreditKgHa },
                cropUptake: {},
                losses: {},
              })
            : soilAfterRunoff;
        const cropNutrients =
          field.cropStand !== undefined && !expiredPerennial
            ? applyCropNutrientUptake(amendedSoil, field.cropStand, cropGdd)
            : {
                soil: amendedSoil,
                nutrientQuality: 1,
                soilUptakeKgHa: {
                  nitrogenKgHa: 0,
                  phosphorusKgHa: 0,
                  potassiumKgHa: 0,
                },
                fixedNitrogenKgHa: 0,
              };
        const gdd =
          field.cropStand === undefined
            ? Math.max(0, fieldAirTemp - baseTempC) / 4
            : cropGdd;
        const floodActive = isEventActive(
          state.events,
          'flood',
          context.completedClock.ticks,
        );
        const hailActive = isEventActive(
          state.events,
          'hail',
          context.completedClock.ticks,
        );
        const livePaw = plantAvailableWaterFraction(cropNutrients.soil);
        const soilTrafficable = fieldTrafficableForWork(
          {
            ...field,
            soil: cropNutrients.soil,
          },
          context.completedClock.day,
        );
        const trafficable =
          cachedSettlement?.trafficable ??
          (!floodActive &&
            (soilTrafficable ||
              (field as unknown as { readonly trafficOverride?: boolean })
                .trafficOverride === true));
        const coverCrop =
          field.cropStand?.cropId === 'cover_mix' ||
          field.cropStand?.cropId === 'alfalfa';
        const weedControl =
          weededRecently(state.workOrders, field.id, context.completedClock) ||
          sprayedWeedRecently(
            state.workOrders,
            field.id,
            context.completedClock,
          );
        // Dynamics run on every field: an unmanaged stand still loses residue
        // and still banks the small cosmetic-weed increment, so a bare field
        // cannot freeze its seedbank across seasons. A cover stand suppresses
        // rather than banks the escape increment, so it never sets `escaped`.
        const weedSeedbank = advanceWeedSeedbank({
          current: field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK,
          escaped:
            field.cropStand !== undefined &&
            !weedControl &&
            !coverCrop &&
            field.cropStand.stage !== 'failed',
          controlled: false,
          coverCrop,
          days: 1 / AGRONOMY_TICKS_PER_DAY,
        });
        const herbicideCarryover = decayHerbicideCarryover(
          field.herbicideCarryover ?? DEFAULT_HERBICIDE_CARRYOVER,
          field.soil.organicMatterPct,
          1 / AGRONOMY_TICKS_PER_DAY,
        );
        const phosphorusStratification = updatePhosphorusStratification({
          current: field.phosphorusStratification ?? 0.2,
          surfaceApplied: false,
          tillage:
            field.tillageSystem === undefined
              ? false
              : !tillageStratifiesPhosphorus(field),
        });
        // A stable annual rainfall basis avoids tick-to-tick swing in the
        // annual rate; realized season rain above the climatological normal
        // raises the rate once it has actually fallen.
        const annualRainMm = Math.max(
          LIVE_NORMAL_ANNUAL_PRECIP_MM,
          field.seasonPrecipMm ?? 0,
        );
        const erosionRateKgHa =
          erosionLossKgHaPerYear({
            slopePct,
            annualRainMm,
            coverPct,
            residueKgHa: settledTillage.residueKgHa ?? 0,
          }) * tillagePolicyFor(field).erosionMultiplier;
        // Waterway sediment is a field/waterway consequence, not a tile-only
        // one: an untitled field still has a grassed waterway. When no
        // drainage record has been created yet, derive the slope/soil-class
        // geometry so an uninstalled field still loses soil in a storm.
        const waterwayField =
          drainage ??
          (() => {
            const geometry = derivedDrainageGeometry({
              slopePct,
              soilClass: field.soilClass,
            });
            return {
              acres: field.acres,
              tileInstalled: false,
              tile: null,
              wetSpotFraction: geometry.wetSpotFraction,
              waterwayFraction: geometry.waterwayFraction,
            };
          })();
        const waterwaySedimentKgHa =
          waterwayField.waterwayFraction > 0
            ? waterwaySedimentLossForField({
                field: waterwayField,
                runoffMm: runoffDepthMm,
                slopePct,
              })
            : 0;
        // Two different bases: the erosion rate is annual, while the waterway
        // sediment for this runoff event is already a per-event loss. Persist
        // the annual rate and debit the event term once, not 1/365 of it.
        const erosionLossKgHa = erosionRateKgHa;
        const nightlyErosionKgHa =
          context.completedClock.phase === 'night' ? erosionRateKgHa / 365 : 0;
        const eventSoilLossKgHa = nightlyErosionKgHa + waterwaySedimentKgHa;
        const lossFraction = Math.min(0.002, eventSoilLossKgHa / 100_000);
        const erodedSoil =
          eventSoilLossKgHa > 0
            ? applyErosionSoilDebit(
                cropNutrients.soil,
                eventSoilLossKgHa,
                2,
                lossFraction,
              ).soil
            : cropNutrients.soil;
        const varietyResistance =
          field.cropStand?.varietyId === undefined
            ? undefined
            : resolveVarietyTraits(field.cropStand.varietyId, 'potato')
                ?.diseaseResistance;
        const blightPressure =
          field.cropStand?.cropId === 'potato'
            ? potatoBlightPressure({
                tMinC: localWeather.tMinC,
                tMaxC: localWeather.tMaxC,
                precipMm: drought ? 0 : localWeather.precipMm,
                stage: field.cropStand.stage,
                priorPotatoSeasons:
                  field.fieldHistory?.filter(
                    (record) => record.cropId === 'potato',
                  ).length ?? 0,
                recentFungicide: sprayControlRecently(
                  state.workOrders,
                  field.id,
                  context.completedClock.ticks,
                  'disease',
                ),
                ...(varietyResistance === undefined
                  ? {}
                  : { varietyResistance }),
              })
            : undefined;
        // Deep-compaction annual carry: the persisted subsoil value decays
        // 10% across a full 365-day crop year (same 0.9 factor the advisory
        // alert discloses), so it is no longer disclosure-only. The carryover
        // helper works on absolute ordinals, so one full crop year is
        // day 365 of this year to day 365 of the next.
        const deepCompactionCarried =
          context.completedClock.phase === 'night' &&
          context.completedClock.day === 365 &&
          field.deepCompaction !== undefined &&
          field.deepCompaction > 0
            ? deepCompactionCarryover({
                deepCompaction: field.deepCompaction,
                fromYearIndex: context.completedClock.yearIndex,
                fromDay: 365,
                toYearIndex: context.completedClock.yearIndex + 1,
                toDay: 365,
              }).carried
            : undefined;
        const updated = {
          ...field,
          ...(drainage === field.drainage ? {} : { drainage }),
          ...(Math.abs(pondDepthMm - (field.pondDepthMm ?? 0)) < 1e-9
            ? {}
            : { pondDepthMm }),
          ...(settledTillage.residueKgHa === undefined ||
          settledTillage.residueKgHa === field.residueKgHa
            ? {}
            : { residueKgHa: settledTillage.residueKgHa }),
          soil: erodedSoil,
          ...(zoneSoilsAfterWeather === undefined
            ? {}
            : { zoneSoils: zoneSoilsAfterWeather }),
          ...(deepCompactionCarried === undefined
            ? {}
            : { deepCompaction: deepCompactionCarried }),
          trafficable,
          trafficabilityWrittenTick: rawState.clock.ticks,
          gddAccrued: field.gddAccrued + gdd,
          ...(context.completedClock.phase === 'night'
            ? nextFieldRainAccumulator(field, localWeather.precipMm)
            : {}),
          ...(blightPressure === undefined ||
          context.completedClock.phase !== 'night'
            ? {}
            : {
                cropQuality: fieldCropQuality(
                  'potato',
                  blightPressure,
                  field.cropQuality,
                  context.completedClock.day,
                ),
              }),
          ...(weedSeedbank === undefined ? {} : { weedSeedbank }),
          ...(herbicideCarryover === undefined ? {} : { herbicideCarryover }),
          ...(phosphorusStratification === undefined
            ? {}
            : { phosphorusStratification }),
          ...(erosionLossKgHa === undefined ? {} : { erosionLossKgHa }),
          ...(context.completedClock.phase === 'night'
            ? {
                lastNightlySoilLoss: {
                  totalKgHa: Math.round(eventSoilLossKgHa * 10_000) / 10_000,
                  erosionKgHa: Math.round(nightlyErosionKgHa * 10_000) / 10_000,
                  waterwaySedimentKgHa:
                    Math.round(waterwaySedimentKgHa * 10_000) / 10_000,
                  day: context.completedClock.day,
                  yearIndex: context.completedClock.yearIndex,
                },
              }
            : {}),
          // Freeze-thaw and biology slowly relieve compaction at night while
          // the profile is within its water-holding band (PAW ≤ 1); field
          // capacity and wetter textures are no longer skipped. Spray damage
          // fades as tissue grows out (both provisional).
          ...(settledTillage.compaction === undefined
            ? {}
            : {
                compaction:
                  context.completedClock.phase === 'night'
                    ? settledTillage.compaction * (livePaw <= 1 ? 0.999 : 1)
                    : settledTillage.compaction,
              }),
          ...(field.sprayDamage === undefined
            ? {}
            : {
                sprayDamage:
                  context.completedClock.phase === 'night'
                    ? field.sprayDamage * 0.9
                    : field.sprayDamage,
              }),
        };
        const wfps = preDrainWaterFilledPoreSpace(
          erodedSoil,
          drought ? 0 : localWeather.precipMm,
          pondDepthMm,
        );
        const waterloggingWetness = preDrainPlantAvailableWaterFraction(
          erodedSoil,
          drought ? 0 : localWeather.precipMm,
          pondDepthMm,
        );
        wfpsByField.set(field.id, wfps);
        waterloggingByField.set(field.id, waterloggingWetness);
        etActualByField.set(
          field.id,
          soilWeatherFlux.waterFlux.evapotranspirationMm,
        );
        if (zoneEtActualByZone !== undefined) {
          zoneEtActualByField.set(field.id, zoneEtActualByZone);
        }
        const {
          crustRain48hMm,
          crustLossFraction,
          crustLossPct,
          crustEventLossPct,
          crustEventPeakMm,
          crustEventDay,
          emergedPlants,
          replantTarget,
          crustEmergenceFactor,
          replantRecommended,
          leafWetnessHoursValue,
          infectionPressure,
        } = cropWeatherStress({
          field,
          weather: localWeather,
          drought,
          workOrders: state.workOrders,
          ticks: context.completedClock.ticks,
          ...(field.cropStand?.hailDamagePct === undefined
            ? {}
            : { hailDamagePct: field.cropStand.hailDamagePct }),
        });
        // Four previously-neutral stress channels, now wired.
        const compoundFactor = compoundLossFactor(state);
        const activeDome = state.events.find(
          (event) =>
            event.eventId === 'heat_dome' &&
            event.startTick <= context.completedClock.ticks &&
            context.completedClock.ticks < event.expiresAtTick,
        );
        const domeLossPerDay = activeDome?.impactBandMidpoint;
        // Frost is owned by the night kill gate (`gradedFrostFactor`) and
        // flowering heat by `floweringHeatFactor`; only the generic heat band
        // remains on thermal quality so one hazard is never priced twice.
        const thermalQuality = cropThermalQuality({
          stage: field.cropStand?.stage,
          tMaxC: localWeather.tMaxC,
          upperTempC: field.cropStand?.upperTempC,
        });
        const plantedDays =
          field.cropStand === undefined
            ? 0
            : daysSincePlanting(
                field.cropStand.plantingDay,
                field.cropStand.plantingYear,
                context.completedClock.day,
                context.completedClock.yearIndex,
              );
        const sprayEfficacy = sprayEfficacyForField(
          state,
          field.id,
          context.completedClock,
        );
        const pressureComponents =
          field.cropStand === undefined
            ? undefined
            : pestPressureComponents(
                seed,
                context.completedClock.day,
                field.id,
                field.cropStand.cropId,
                plantedDays,
                undefined,
                undefined,
                { weather: pestWeatherInputFor(localWeather) },
              );
        // A provisional disease profile stamped by an earlier night keeps its
        // settled loss: its susceptible window (emergence/vegetative) closes
        // before harvest, so re-selecting by stage alone would drop it. Only a
        // provisional stamp under live pressure is preserved.
        const persistedProvisionalDiseaseId =
          field.cropStand === undefined
            ? undefined
            : (() => {
                const persisted = persistedProfileIdForGuild(
                  field.cropQuality?.settledPestProfileId,
                  'disease',
                  field.cropStand.cropId,
                );
                if (
                  persisted === undefined ||
                  PEST_PROFILES[persisted]?.provisional !== true
                ) {
                  return undefined;
                }
                const liveDiseasePressure = Math.max(
                  pressureComponents?.disease ?? 0,
                  infectionPressure,
                );
                return liveDiseasePressure > 0 ? persisted : undefined;
              })();
        const settledProfile =
          pressureComponents === undefined || field.cropStand === undefined
            ? undefined
            : profileForCropState(
                field.cropStand.cropId,
                {
                  ...pressureComponents,
                  disease: Math.max(
                    pressureComponents.disease,
                    infectionPressure,
                  ),
                },
                {
                  ...(field.cropStand.stage === undefined
                    ? {}
                    : { stage: field.cropStand.stage }),
                  includeProvisional: true,
                  degreeDays: field.cropStand.gddAccrued,
                  leafWetnessHours: leafWetnessHoursValue,
                  ...(persistedProvisionalDiseaseId === undefined
                    ? {}
                    : { persistedProfileId: persistedProvisionalDiseaseId }),
                },
              );
        const settledPestIds =
          pressureComponents === undefined || field.cropStand === undefined
            ? settledProfile === undefined
              ? []
              : [settledProfile.id]
            : pestProfileIdsForPressure(
                field.cropStand.cropId,
                {
                  ...pressureComponents,
                  disease: Math.max(
                    pressureComponents.disease,
                    infectionPressure,
                  ),
                },
                {
                  ...(field.cropStand.stage === undefined
                    ? {}
                    : { stage: field.cropStand.stage }),
                  ...(settledProfile === undefined
                    ? {}
                    : { settledProfileId: settledProfile.id }),
                },
              );
        const recentTargetedSpray =
          settledProfile === undefined
            ? false
            : sprayControlRecently(
                state.workOrders,
                field.id,
                context.completedClock.ticks,
                settledProfile.kind,
              );
        const recentMechanicalWeeding =
          settledProfile?.kind === 'weed' &&
          weededRecently(state.workOrders, field.id, context.completedClock);
        // The settled guild's own live pressure (degree-day share and weather
        // applied) is stamped with the profile so harvest prices the pressure
        // that settled instead of the unrelated disease channel.
        const settledPestPressure =
          settledProfile === undefined || field.cropStand === undefined
            ? undefined
            : (() => {
                const settledComponents = pestPressureComponents(
                  seed,
                  context.completedClock.day,
                  field.id,
                  field.cropStand.cropId,
                  plantedDays,
                  settledProfile,
                  field.cropStand.stage,
                  pestQualityOptionsFor(
                    field.cropStand.gddAccrued,
                    localWeather,
                  ),
                );
                return Math.max(
                  settledComponents.weeds,
                  settledComponents.insects,
                  settledComponents.disease,
                );
              })();
        const pestQ =
          (field.cropStand === undefined
            ? 1
            : fieldPestQuality(
                seed,
                context.completedClock.day,
                field.id,
                field.cropStand.cropId,
                plantedDays,
                recentTargetedSpray,
                recentMechanicalWeeding,
                isEventActive(
                  state.events,
                  'pest_outbreak',
                  context.completedClock.ticks,
                ),
                driftRecently(
                  state.extendedSystems?.compliance?.violations,
                  field.id,
                  context.completedClock.yearIndex,
                  context.completedClock.day,
                ),
                Math.min(0.5, fieldMoaResistance(state.workOrders, field.id)),
                field.weedSeedbank ?? 0,
                fieldPestSuppression(
                  field,
                  field.cropStand.cropId,
                  context.completedClock,
                  settledPestIds,
                ),
                wildlifeFieldFactor(field, context.completedClock, seed),
                (field.greenhouseClimate === undefined
                  ? 1
                  : 1 +
                    (greenhouseSettlementDiseaseFactor(
                      seed,
                      context.completedClock.day,
                      field.greenhouseClimate,
                      localWeather,
                    ) -
                      1) *
                      protectedCoverShare(field)) *
                  (1 + 0.5 * infectionPressure),
                sprayEfficacy,
                settledProfile,
                field.cropStand.stage,
                pestQualityOptionsFor(
                  field.cropStand.gddAccrued,
                  localWeather,
                ),
              )) *
          (blightPressure === undefined
            ? 1
            : potatoBlightQuality(blightPressure));
        const weatherLodgingPct =
          field.cropStand === undefined
            ? 0
            : lodgingPercentFromWeather({
                windMs: localWeather.windMs,
                precipMm: localWeather.precipMm,
                cropId: field.cropStand.cropId,
                stage: field.cropStand.stage,
                nitrogenKgHa: cropNutrients.soil.nitrogenKgHa,
              });
        // Persist the stand's lodging so a storm earlier in the week is still
        // remembered at cut; dry days decay the prior value (CH-05).
        const priorLodgingPct = field.cropStand?.lodgingPct ?? 0;
        const dryDayRecovery = localWeather.precipMm < 1 ? 5 : 0;
        const lodgingPct = Math.max(
          weatherLodgingPct,
          Math.max(0, priorLodgingPct - dryDayRecovery),
        );
        const hailSeverity = activeEventSeverity(
          state.events,
          'hail',
          context.completedClock.ticks,
        );
        const hailRegionalIntensity =
          hailSeverity === undefined
            ? 1
            : (HAIL_EVENT_INTENSITY[hailSeverity] ?? 1);
        // Same `hailSwathForDay` band the grid knot paints: one swath
        // authority for the physical debit and the stand-kill gate.
        const hailFieldIntensity = hailActive
          ? Math.max(
              0,
              Math.min(
                1,
                hailSwathIntensityForField({
                  seed,
                  day: context.completedClock.day,
                  fieldId: field.id,
                  windDirectionDeg: localWeather.windDirectionDeg,
                  ...(microclimate.locationM === undefined
                    ? {}
                    : { locationM: microclimate.locationM }),
                  ...(microclimate.hailRiskMultiplier === undefined
                    ? {}
                    : {
                        hailRiskMultiplier: microclimate.hailRiskMultiplier,
                      }),
                }) * hailRegionalIntensity,
              ),
            )
          : 0;
        hailIntensityByField.set(field.id, hailFieldIntensity);
        const hailQualityFactor =
          hailActive && hailFieldIntensity > 0
            ? hailDamageFactor({
                intensity: hailFieldIntensity,
                ...(field.cropStand?.stage === undefined
                  ? {}
                  : { stage: field.cropStand.stage }),
              })
            : 1;
        // Green snap: high wind (>90 km/h) shatters brittle vegetative corn.
        // One authority (greenSnapFactor) feeds the persisted physical-quality
        // fold, so the loss reaches qualityHistory and harvest settlement. The
        // active storm/derecho/wind event supplies the gust because seeded
        // daily wind never reaches the published threshold on its own.
        const greenSnapWindKmh = Math.max(
          localWeather.windMs * 3.6,
          windEventGustKmh(state.events, context.completedClock.ticks),
        );
        const greenSnapQualityFactor = greenSnapFactor(
          greenSnapWindKmh,
          field.cropStand !== undefined &&
            (field.cropStand.cropId === 'corn' ||
              field.cropStand.cropId === 'corn_early') &&
            field.cropStand.stage === 'vegetative',
        );
        const physicalQualityRaw =
          (field.cropStand === undefined
            ? 1
            : (field.drainage === undefined
                ? waterloggingStressFactor(
                    waterloggingWetness,
                    WATERLOGGING_PRE_DRAIN_ONSET_FRACTION,
                    WATERLOGGING_PRE_DRAIN_FULL_FRACTION,
                  )
                : drainedWaterloggingFactor(
                    waterloggingWetness,
                    field.drainage,
                    WATERLOGGING_PRE_DRAIN_ONSET_FRACTION,
                    WATERLOGGING_PRE_DRAIN_FULL_FRACTION,
                    context.completedClock.day,
                  )) *
              (1 -
                0.2 *
                  Math.max(0, Math.min(1, settledTillage.compaction ?? 0))) *
              (1 - Math.max(0, Math.min(0.5, field.sprayDamage ?? 0))) *
              lodgingStressFactor(lodgingPct) *
              soilMemoryYieldFactor({
                ...(weedSeedbank === undefined ? {} : { weedSeedbank }),
                ...(herbicideCarryover === undefined
                  ? {}
                  : { herbicideCarryover }),
                ...(phosphorusStratification === undefined
                  ? {}
                  : { phosphorusStratification }),
                ...(erosionLossKgHa === undefined ? {} : { erosionLossKgHa }),
                soilLostKgHa:
                  (field.cropStand?.soilLostKgHa ?? 0) + eventSoilLossKgHa,
              })) *
          // Persisted field infrastructure service: a failed ditch/culvert
          // derates the field, a working drainage asset lifts it above the
          // no-asset baseline. Absent seam stays exactly 1.
          Math.max(
            0,
            Math.min(
              1 + FIELD_INFRASTRUCTURE_SERVICE_UPLIFT,
              field.infrastructureServiceFactor ?? 1,
            ),
          ) *
          amendmentUptakeFactor(field, context.completedClock) *
          perennialBlockFactor(
            skippedMarkedField,
            context.completedClock,
            seed,
          ) *
          intercropFactor(field, context.completedClock) *
          hailQualityFactor *
          greenSnapQualityFactor *
          (floodActive ? majorFloodYieldFactor(field.soilClass) : 1);
        const physicalQuality = Math.max(
          0,
          Math.min(1, physicalQualityRaw * crustEmergenceFactor),
        );
        // Kill gates: frost at emergence/vegetative, drown-out, wheat winter-kill,
        // seedling drought-kill and flowering heat-kill. Dead stands keep history but value ~0.
        let failedStand = false;
        let frostSurvivalFactor = 1;
        let gradedFrostFactor = 1;
        let floweringHeatFactor = 1;
        let floweringHotDays = field.cropStand?.floweringHotDays ?? 0;
        let killCause: 'frost' | 'drown' | 'hail' | 'drought' | 'heat' | null =
          null;
        if (field.cropStand !== undefined) {
          const guardedLastNight = frostGuardActiveOn(
            field.frostGuardOrdinal,
            context.completedClock.yearIndex,
            context.completedClock.day,
          );
          const verdict = evaluateCropKillGates({
            stage: field.cropStand.stage,
            cropId: field.cropStand.cropId,
            phase: context.completedClock.phase,
            frostMinC: frostKillMinC,
            protectedBufferC:
              greenhouseFrostBufferC(
                field,
                context.completedClock.yearIndex * 365 +
                  context.completedClock.day,
              ) + (guardedLastNight ? FROST_GUARD_BUFFER_C : 0),
            guardedLastNight,
            ...((
              field as unknown as {
                readonly frostGuardSurvivalFactor?: number;
              }
            ).frostGuardSurvivalFactor === undefined
              ? {}
              : {
                  frostGuardSurvivalFactor: (
                    field as unknown as {
                      readonly frostGuardSurvivalFactor?: number;
                    }
                  ).frostGuardSurvivalFactor as number,
                }),
            wfps,
            pondDepthMm,
            floodActive,
            hailIntensity: hailFieldIntensity,
            daysSincePlanting: plantedDays,
            droughtActive: isEventActive(
              state.events,
              'drought',
              context.completedClock.ticks,
            ),
            recentWaterQuality: field.cropStand.qualityHistory
              .slice(-5)
              .map((record) => record.waterQuality),
            tMaxC: localWeather.tMaxC,
            ...(floweringHeatGroup(field.cropStand.cropId) === undefined
              ? {}
              : {
                  heatGroup: floweringHeatGroup(
                    field.cropStand.cropId,
                  ) as NonNullable<ReturnType<typeof floweringHeatGroup>>,
                }),
            floweringHotDays,
            ...(domeLossPerDay === undefined ? {} : { domeLossPerDay }),
          });
          failedStand = verdict.killCause !== null;
          killCause = verdict.killCause;
          frostSurvivalFactor = verdict.frostSurvivalFactor;
          gradedFrostFactor = verdict.gradedFrostFactor;
          floweringHeatFactor = verdict.floweringHeatFactor;
          floweringHotDays = verdict.floweringHotDays;
          if (field.cropStand.stage === 'flowering') {
            pollination = canonicalPollinationFactor({
              cropId: field.cropStand.cropId,
              effectiveHives: effectiveHiveCount,
              acres: field.acres,
              tMinC: localWeather.tMinC,
              tMaxC: localWeather.tMaxC,
              windMs: localWeather.windMs,
              precipMm: drought ? 0 : localWeather.precipMm,
              smokeIndex: smokeIndexForPollination,
              droughtSeverity: droughtSeverityForPollination,
              floweringHeatFactor: verdict.floweringHeatFactor,
            });
          }
        }
        if (failedStand && updated.cropStand !== undefined) {
          return {
            ...updated,
            cropStand: {
              ...updated.cropStand,
              stage: 'failed' as const,
              dailyQuality: 0,
              ...(killCause === null ? {} : { deathCause: killCause }),
              cumulativeQuality: Math.min(
                updated.cropStand.cumulativeQuality,
                0.02,
              ),
            },
          };
        }
        const cropKc = cropCoefficient(
          field.cropStand?.cropId,
          field.cropStand?.stage,
        );
        const irrigated = (state.water?.irrigationEvents ?? []).some(
          (event) =>
            event.fieldId === field.id &&
            event.yearIndex === context.completedClock.yearIndex,
        );
        irrigatedByField.set(field.id, irrigated);
        const waterChannel = etWaterQualityFactor({
          cropId: field.cropStand?.cropId,
          stage: field.cropStand?.stage,
          legacyWaterQuality: 1 - waterStress(cropNutrients.soil),
          etActualMm: soilWeatherFlux.waterFlux.evapotranspirationMm,
          etPotentialMm:
            (localWeather.et0Mm * (droughtForEt ? 1.5 : 1) * cropKc) / 4,
          irrigated,
          legacyBinds: false,
        });
        const wsCrop = waterStressCropIdFor(field.cropStand?.cropId);
        const kyStage =
          wsCrop === undefined
            ? undefined
            : waterStressStageFor(wsCrop, field.cropStand?.stage);
        const telemetry: CropStandTelemetry = {
          ...(crustLossPct > 0 ? { crustLossPct } : {}),
          ...(crustEventLossPct === undefined ? {} : { crustEventLossPct }),
          ...(crustEventPeakMm === undefined ? {} : { crustEventPeakMm }),
          ...(crustEventDay === undefined ? {} : { crustEventDay }),
          ...(emergedPlants === undefined
            ? {}
            : { emergedPlantsPerAcre: emergedPlants }),
          ...(field.cropStand?.targetPlantsPerAcre === undefined &&
          replantTarget !== undefined
            ? { targetPlantsPerAcre: replantTarget }
            : {}),
          ...(crustRain48hMm > 0.01 ? { crustRain48hMm } : {}),
          lodgingPct,
          replantRecommended,
          // Always publish the counter, including 0, so a cool day or a stage
          // that has left flowering clears a previously recorded hot-day count.
          floweringHotDays,
          ...(field.cropStand?.stage === 'flowering'
            ? {
                floweringHeatYieldFactor: Math.min(
                  field.cropStand.floweringHeatYieldFactor ?? 1,
                  floweringHeatFactor,
                ),
              }
            : {}),
          ...(hailFieldIntensity > 0
            ? {
                hailDamagePct: 1 - hailQualityFactor,
                hailYieldFactor:
                  field.cropStand?.hailYieldFactorDay ===
                  context.completedClock.day
                    ? (field.cropStand.hailYieldFactor ?? 1)
                    : Math.max(
                        0,
                        Math.min(
                          1,
                          (field.cropStand?.hailYieldFactor ?? 1) *
                            hailQualityFactor,
                        ),
                      ),
                hailYieldFactorDay: context.completedClock.day,
                hailReplantRecommended: hailReplantRecommendedForStand({
                  hailDamagePct: 1 - hailQualityFactor,
                }),
              }
            : {}),
          ...(gradedFrostFactor < 1
            ? { frostDamagePct: (1 - gradedFrostFactor) * 100 }
            : {}),
          // Always publish the tick's telemetry so the decayed infection
          // pressure reaches the stand instead of leaving the last wet value.
          infectionPressure,
          leafWetnessHours: leafWetnessHoursValue,
          ...(blightPressure === undefined ? {} : { blightPressure }),
          ...(wsCrop === undefined
            ? {}
            : {
                waterStressKyStage: kyStage ?? 'overall',
                etDeficitFactor: waterChannel,
              }),
          ...(eventSoilLossKgHa > 0
            ? {
                soilLostKgHa:
                  (field.cropStand?.soilLostKgHa ?? 0) + eventSoilLossKgHa,
              }
            : {}),
        };
        const advanced = advanceFieldCrop(updated, {
          day: context.completedClock.day,
          yearIndex: context.completedClock.yearIndex,
          phase: context.completedClock.phase,
          gdd: cropGdd,
          // Chill is irreversible and credited once at Night from that night's
          // soil temperature; warm spring nights no longer de-gate the stand.
          ...(updated.cropStand?.vernalizationIncluded === true &&
          context.completedClock.phase === 'night'
            ? {
                vernalizationHoursDelta: nightChillHoursForSoilTemp(
                  updated.soil.temperatureC,
                ),
              }
            : {}),
          waterQuality: Math.min(
            1,
            waterChannel *
              (floodActive ? 0.5 : 1) *
              amendmentWaterFactor(field, context.completedClock),
          ),
          nutrientQuality:
            cropNutrients.nutrientQuality *
            phQualityFactor(cropNutrients.soil.ph),
          thermalQuality: Math.max(
            0,
            Math.min(
              1,
              1 -
                (1 -
                  thermalQuality *
                    frostSurvivalFactor *
                    gradedFrostFactor *
                    floweringHeatFactor) *
                  compoundFactor,
            ),
          ),
          pestQuality: pestQ,
          physicalQuality,
          managementQuality:
            field.cropStand === undefined
              ? 1
              : refinedRotationQualityFactor(
                  field.fieldHistory,
                  field.cropStand.cropId,
                ) *
                (field.cropStand.cropId === 'alfalfa'
                  ? alfalfaStandAgeFactor(
                      context.completedClock.yearIndex -
                        field.cropStand.plantingYear +
                        1,
                    )
                  : 1),
          pollinationFactor: pollination,
          soilNutrientUptakeKgHa: cropNutrients.soilUptakeKgHa,
          fixedNitrogenKgHa: cropNutrients.fixedNitrogenKgHa,
        });
        const coverStand = advanced.cropStand;
        const biomass =
          coverStand?.cropId === 'cover_mix'
            ? coverMixBiomassKgHa(coverStand)
            : undefined;
        // A grazed cover_mix depresses `forageKgHa` below the GDD potential;
        // grow it incrementally instead of overwriting so the graze depletion
        // persists and only new thermal-time growth is added.
        const previousCoverBiomass =
          field.cropStand?.cropId === 'cover_mix'
            ? coverMixBiomassKgHa(field.cropStand)
            : undefined;
        // A companion crop grows from the field's own thermal time instead of
        // planting at full biomass, so early termination banks little nitrogen.
        const companionProfile =
          coverStand?.cropId === 'cover_mix' ||
          field.intercrop === undefined ||
          field.intercrop.terminatedYearIndex !== undefined
            ? undefined
            : INTERCROP_PROFILES[field.intercrop.companionId as IntercropId];
        // The companion is its own stand (base 0 °C, upper 25 °C), so its
        // thermal time cannot reuse the host crop's `cropGdd`, which is zero
        // when no whole-field stand exists.
        const companionGdd = frost
          ? 0
          : gddForDay(0, localWeather.tMinC, localWeather.tMaxC, 25) *
            croppingFractionForField(field);
        const companionGrowth =
          companionProfile === undefined
            ? undefined
            : Math.round(
                Math.min(
                  companionProfile.forageKgHa,
                  (field.forageKgHa ?? 0) +
                    Math.max(
                      0,
                      (companionProfile.forageKgHa * companionGdd) /
                        COVER_MIX_GDD_TO_MATURITY_C_DAYS,
                    ),
                ) * 100,
              ) / 100;
        const advancedField =
          biomass !== undefined
            ? (() => {
                const base =
                  field.forageKgHa ?? previousCoverBiomass ?? biomass;
                const growth = Math.max(
                  0,
                  biomass - (previousCoverBiomass ?? biomass),
                );
                const forageKgHa =
                  Math.round(Math.min(biomass, base + growth) * 100) / 100;
                return { ...advanced, forageKgHa };
              })()
            : companionGrowth === undefined
              ? advanced
              : { ...advanced, forageKgHa: companionGrowth };
        const settledField =
          settledProfile === undefined ||
          context.completedClock.phase !== 'night'
            ? advancedField
            : {
                ...advancedField,
                cropQuality: {
                  ...advancedField.cropQuality,
                  cropId:
                    advancedField.cropQuality?.cropId ??
                    field.cropStand?.cropId ??
                    '',
                  settledPestProfileId: settledProfile.id,
                  ...(settledPestPressure === undefined
                    ? {}
                    : { settledPestPressure }),
                },
              };
        const telemetryField = withStandTelemetry(settledField, telemetry);
        const stampedBlock = skippedMarkedField.perennialBlock;
        // Carry the Night frost-injury, disease, chill and skip stamps into the
        // tick's field state so `perennialBlockFactor` and every later
        // consumer read the same stamps this tick; the neutral case leaves the
        // field untouched.
        return skippedMarkedField === field || stampedBlock === undefined
          ? telemetryField
          : { ...telemetryField, perennialBlock: stampedBlock };
      });
      const advancedFields = fields.map((field) => {
        if (
          field.zones === undefined ||
          field.energyUse !== undefined ||
          cropFullyCommittedForField(field) ||
          pondFieldIds.has(field.id)
        ) {
          return field;
        }
        const profile = fieldWeatherProfileForField(field);
        const localWeather = fieldWeather(
          weather,
          seed,
          field.id,
          context.completedClock.day,
          profile,
        );
        const croppableZoneIds = new Set(
          zonesWithinCroppingAcres(field.zones, field),
        );
        const zoneList = field.zones.filter((zone) =>
          croppableZoneIds.has(zone.id),
        );
        const zoneHailActive = isEventActive(
          state.events,
          'hail',
          context.completedClock.ticks,
        );
        const zoneHailSeverity = activeEventSeverity(
          state.events,
          'hail',
          context.completedClock.ticks,
        );
        const zoneHailRegional =
          zoneHailSeverity === undefined
            ? 1
            : (HAIL_EVENT_INTENSITY[zoneHailSeverity] ?? 1);
        const zoneHailIntensityForZone = (zone: (typeof zoneList)[number]) => {
          if (!zoneHailActive || zoneList.length === 0) return 0;
          const fieldCentroid =
            profile.locationM ?? fieldLocationFromId(field.id);
          const index = Math.max(
            0,
            zoneList.findIndex((item) => item.id === zone.id),
          );
          const stripWidthM = zone.stripWidthM ?? 12;
          const locationM = {
            xM:
              fieldCentroid.xM +
              (index - (zoneList.length - 1) / 2) * stripWidthM,
            yM: fieldCentroid.yM,
          };
          const swath = hailSwathIntensityForField({
            seed,
            day: context.completedClock.day,
            fieldId: field.id,
            windDirectionDeg: localWeather.windDirectionDeg,
            locationM,
            ...(profile.hailRiskMultiplier === undefined
              ? {}
              : { hailRiskMultiplier: profile.hailRiskMultiplier }),
          });
          return Math.max(0, Math.min(1, swath * zoneHailRegional));
        };
        const guardedLastNight = frostGuardActiveOn(
          field.frostGuardOrdinal,
          context.completedClock.yearIndex,
          context.completedClock.day,
        );
        const zoneWfps = wfpsByField.get(field.id);
        const zoneWaterlogging = waterloggingByField.get(field.id);
        const zonePondMm = pondDepthByField.get(field.id);
        const zoneHailIntensity = hailIntensityByField.get(field.id);
        const zoneEtActualMm = etActualByField.get(field.id);
        const zoneIrrigated = irrigatedByField.get(field.id) ?? false;
        const floodActive = isEventActive(
          state.events,
          'flood',
          context.completedClock.ticks,
        );
        const activeDome = state.events.find(
          (event) =>
            event.eventId === 'heat_dome' &&
            event.startTick <= context.completedClock.ticks &&
            context.completedClock.ticks < event.expiresAtTick,
        );
        // Per-zone weather, frost floor, WFPS and trafficability: each zone
        // reads its own strip offset and its own persisted soil so two zones
        // on one field can split frost, heat and waterlogging instead of
        // sharing the field mean. Memoised because both the tick and the
        // quality callback need the same zone context.
        const fieldFrostMinC =
          frostKillMinByField.get(field.id) ?? localWeather.tMinC;
        const trafficOverride =
          (field as unknown as { readonly trafficOverride?: boolean })
            .trafficOverride === true;
        const zoneContexts = new Map<
          string,
          {
            readonly weather: DailyWeather;
            readonly frostMinC: number;
            readonly wfps: number;
            readonly trafficable: boolean;
          }
        >();
        const zoneContextFor = (zone: (typeof field.zones)[number]) => {
          const cached = zoneContexts.get(zone.id);
          if (cached !== undefined) return cached;
          const zoneWeather = zoneWeatherForZone(localWeather, zone.id);
          const zoneFrostOffset = zoneWeatherOffsetForZone(
            zone.id,
          ).frostOffsetC;
          const zoneSoil = field.zoneSoils?.[zone.id] ?? field.soil;
          const zoneContext = {
            weather: zoneWeather,
            frostMinC: frost
              ? Math.min(zoneWeather.tMinC, fieldFrostMinC + zoneFrostOffset)
              : zoneWeather.tMinC,
            wfps: dynamicWaterFilledPoreSpace(zoneSoil),
            trafficable:
              !floodActive &&
              (fieldTrafficableForWork(
                { ...field, soil: zoneSoil },
                context.completedClock.day,
              ) ||
                trafficOverride),
          };
          zoneContexts.set(zone.id, zoneContext);
          return zoneContext;
        };
        const zoneSoilUpdates = new Map<string, typeof field.soil>();
        const zoneBlightPressures: number[] = [];
        const advancedZones = new Map(
          advanceAllZones(zoneList, {
            day: context.completedClock.day,
            yearIndex: context.completedClock.yearIndex,
            phase: context.completedClock.phase,
            tMinC: localWeather.tMinC,
            tMaxC: localWeather.tMaxC,
            gddScale: frost ? 0 : 0.25,
            solarMj: weather.solarMj,
            // The settled field soil temperature is the same reading the
            // whole-field vernalization credit uses.
            soilTempC: field.soil.temperatureC,
            frostMinC: frostKillMinByField.get(field.id) ?? localWeather.tMinC,
            protectedBufferC:
              greenhouseFrostBufferC(
                field,
                context.completedClock.yearIndex * 365 +
                  context.completedClock.day,
              ) + (guardedLastNight ? FROST_GUARD_BUFFER_C : 0),
            guardedLastNight,
            ...((
              field as unknown as {
                readonly frostGuardSurvivalFactor?: number;
              }
            ).frostGuardSurvivalFactor === undefined
              ? {}
              : {
                  frostGuardSurvivalFactor: (
                    field as unknown as {
                      readonly frostGuardSurvivalFactor?: number;
                    }
                  ).frostGuardSurvivalFactor as number,
                }),
            ...(zoneWfps === undefined ? {} : { wfps: zoneWfps }),
            ...(zonePondMm === undefined ? {} : { pondDepthMm: zonePondMm }),
            floodActive,
            ...(zoneHailActive
              ? { hailIntensityForZone: zoneHailIntensityForZone }
              : zoneHailIntensity === undefined
                ? {}
                : { hailIntensity: zoneHailIntensity }),
            weatherForZone: (zone) => {
              const zoneContext = zoneContextFor(zone);
              return {
                tMinC: zoneContext.weather.tMinC,
                tMaxC: zoneContext.weather.tMaxC,
                frostMinC: zoneContext.frostMinC,
                wfps: zoneContext.wfps,
              };
            },
            droughtActive: drought,
            ...(activeDome?.impactBandMidpoint === undefined
              ? {}
              : { domeLossPerDay: activeDome.impactBandMidpoint }),
            // Zoned stands now receive the same stress, rotation, pollination
            // and nutrient channels as whole-field stands. Each value is
            // derived from the zone's own stand, soil and history, never from
            // a field mean, so adjacent zones cannot share a quality verdict.
            qualityForZone: (zone) => {
              const zoneStand = zone.cropStand;
              if (zoneStand === undefined || zoneStand.stage === 'failed') {
                return undefined;
              }
              const zoneWeather = zoneContextFor(zone).weather;
              // Zone soils are authoritative when present, so the amendment N
              // credit has to land on the zone's own pool; a fallback to the
              // field pool would double-count the whole-field credit.
              const zoneSoilBase = field.zoneSoils?.[zone.id];
              const zoneAmendmentCreditKgHa =
                zoneSoilBase === undefined
                  ? 0
                  : amendmentNitrogenCreditPerTick(
                      field,
                      context.completedClock,
                    );
              const zoneSoil =
                zoneSoilBase === undefined
                  ? field.soil
                  : zoneAmendmentCreditKgHa > 0
                    ? applyNutrientFlux(zoneSoilBase, {
                        applied: { nitrogenKgHa: zoneAmendmentCreditKgHa },
                        cropUptake: {},
                        losses: {},
                      })
                    : zoneSoilBase;
              const zoneCrust = cropWeatherStressForStand({
                field,
                stand: zoneStand,
                soilTexture: zoneSoil.texture,
                rainMmLast24h: (
                  field as FarmState['fields'][number] & {
                    readonly rainMmLast24h?: number;
                  }
                ).rainMmLast24h,
                weather: zoneWeather,
                drought,
                workOrders: state.workOrders,
                ticks: context.completedClock.ticks,
                ...(zoneStand.hailDamagePct === undefined
                  ? {}
                  : { hailDamagePct: zoneStand.hailDamagePct }),
              });
              const plantedDays = daysSincePlanting(
                zoneStand.plantingDay,
                zoneStand.plantingYear,
                context.completedClock.day,
                context.completedClock.yearIndex,
              );
              const zonePressure = pestPressureComponents(
                seed,
                context.completedClock.day,
                field.id,
                zoneStand.cropId,
                plantedDays,
                undefined,
                zoneStand.stage,
                { weather: pestWeatherInputFor(zoneWeather) },
              );
              // Mirror the whole-field disease fold: weather-driven infection
              // pressure joins the pest component so zoned fields settle the
              // same disease grade as an identical whole-field stand.
              const zoneInfectionPressure = zoneCrust.infectionPressure;
              const zoneSettledPressure = {
                ...zonePressure,
                disease: Math.max(
                  zonePressure.disease,
                  zoneInfectionPressure,
                ),
              };
              const zoneProfile = profileForCropState(
                zoneStand.cropId,
                zoneSettledPressure,
                {
                  ...(zoneStand.stage === undefined
                    ? {}
                    : { stage: zoneStand.stage }),
                  includeProvisional: true,
                  degreeDays: zoneStand.gddAccrued,
                  leafWetnessHours: zoneCrust.leafWetnessHoursValue,
                },
              );
              const zonePestIds = pestProfileIdsForPressure(
                zoneStand.cropId,
                zoneSettledPressure,
                {
                  ...(zoneStand.stage === undefined
                    ? {}
                    : { stage: zoneStand.stage }),
                  ...(zoneProfile === undefined
                    ? {}
                    : { settledProfileId: zoneProfile.id }),
                },
              );
              const zonePest = fieldPestQuality(
                seed,
                context.completedClock.day,
                field.id,
                zoneStand.cropId,
                plantedDays,
                zoneProfile === undefined
                  ? false
                  : sprayControlRecently(
                      state.workOrders,
                      field.id,
                      context.completedClock.ticks,
                      zoneProfile.kind,
                    ),
                zoneProfile?.kind === 'weed' &&
                  weededRecently(
                    state.workOrders,
                    field.id,
                    context.completedClock,
                  ),
                isEventActive(
                  state.events,
                  'pest_outbreak',
                  context.completedClock.ticks,
                ),
                driftRecently(
                  state.extendedSystems?.compliance?.violations,
                  field.id,
                  context.completedClock.yearIndex,
                  context.completedClock.day,
                ),
                Math.min(0.5, fieldMoaResistance(state.workOrders, field.id)),
                field.weedSeedbank ?? 0,
                fieldPestSuppression(
                  field,
                  zoneStand.cropId,
                  context.completedClock,
                  zonePestIds,
                ),
                wildlifeFieldFactor(field, context.completedClock, seed),
                (field.greenhouseClimate === undefined
                  ? 1
                  : 1 +
                    (greenhouseSettlementDiseaseFactor(
                      seed,
                      context.completedClock.day,
                      field.greenhouseClimate,
                      zoneWeather,
                    ) -
                      1) *
                      protectedCoverShare(field)) *
                  (1 + 0.5 * zoneInfectionPressure),
                sprayEfficacyForField(state, field.id, context.completedClock),
                zoneProfile,
                zoneStand.stage,
                pestQualityOptionsFor(zoneStand.gddAccrued, zoneWeather),
              );
              const zoneVarietyResistance =
                zoneStand.varietyId === undefined
                  ? undefined
                  : resolveVarietyTraits(zoneStand.varietyId, 'potato')
                      ?.diseaseResistance;
              const zoneBlightRaw =
                zoneStand.cropId === 'potato'
                  ? potatoBlightPressure({
                      tMinC: zoneWeather.tMinC,
                      tMaxC: zoneWeather.tMaxC,
                      precipMm: drought ? 0 : zoneWeather.precipMm,
                      stage: zoneStand.stage,
                      priorPotatoSeasons: Math.max(
                        (field.fieldHistory ?? []).filter(
                          (record) => record.cropId === 'potato',
                        ).length,
                        (zone.priorCropHistory ?? []).filter(
                          (record) => record.cropId === 'potato',
                        ).length,
                      ),
                      recentFungicide: zoneCrust.recentFungicide,
                      ...(zoneVarietyResistance === undefined
                        ? {}
                        : { varietyResistance: zoneVarietyResistance }),
                    })
                  : undefined;
              if (zoneBlightRaw !== undefined) {
                zoneBlightPressures.push(zoneBlightRaw);
              }
              const zoneBlight =
                zoneBlightRaw === undefined
                  ? 1
                  : potatoBlightQuality(zoneBlightRaw);
              const zoneHeatGroup = floweringHeatGroup(zoneStand.cropId);
              const zoneHeatFactor =
                zoneHeatGroup === undefined
                  ? 1
                  : floweringHeatRecordedFactor(
                      zoneHeatGroup.crop,
                      zoneStand.floweringHotDays ?? 0,
                    );
              const zonePollination =
                zoneStand.stage === 'flowering'
                  ? canonicalPollinationFactor({
                      cropId: zoneStand.cropId,
                      effectiveHives:
                        effectiveHivesForField(
                          state,
                          field.id,
                          rentedColonyIds,
                        ) +
                        rentedHivesForField(
                          state,
                          field.id,
                          context.completedClock.yearIndex,
                          context.completedClock.day,
                        ),
                      acres: field.acres,
                      tMinC: zoneWeather.tMinC,
                      tMaxC: zoneWeather.tMaxC,
                      windMs: zoneWeather.windMs,
                      precipMm: drought ? 0 : zoneWeather.precipMm,
                      smokeIndex: smokeIndexForPollination,
                      droughtSeverity: droughtSeverityForPollination,
                      floweringHeatFactor: zoneHeatFactor,
                    })
                  : 1;
              const zoneRotation =
                refinedRotationQualityFactor(
                  zone.priorCropHistory,
                  zoneStand.cropId,
                ) *
                (zoneStand.cropId === 'alfalfa'
                  ? alfalfaStandAgeFactor(
                      context.completedClock.yearIndex -
                        zoneStand.plantingYear +
                        1,
                    )
                  : 1);
              const zoneWaterloggingQuality =
                zoneWaterlogging === undefined
                  ? 1
                  : waterloggingStressFactor(
                      zoneWaterlogging,
                      WATERLOGGING_PRE_DRAIN_ONSET_FRACTION,
                      WATERLOGGING_PRE_DRAIN_FULL_FRACTION,
                    );
              // Same ET-deficit water channel the whole-field branch prices:
              // the zone's own crop coefficient against the field's settled
              // actual ET, scaled by the drought demand multiplier.
              const zoneCropKc = cropCoefficient(
                zoneStand.cropId,
                zoneStand.stage,
              );
              // The zone's own settled ET reflects its own soil water, so a
              // VRI split that dries one strip prices that strip's deficit
              // rather than the field mean's.
              const zoneOwnEtActualMm =
                zoneEtActualByField.get(field.id)?.[zone.id] ?? zoneEtActualMm;
              const zoneWaterChannel =
                zoneOwnEtActualMm === undefined
                  ? zoneWaterloggingQuality
                  : etWaterQualityFactor({
                      cropId: zoneStand.cropId,
                      stage: zoneStand.stage,
                      legacyWaterQuality: zoneWaterloggingQuality,
                      etActualMm: zoneOwnEtActualMm,
                      etPotentialMm:
                        (zoneWeather.et0Mm *
                          (droughtForEt ? 1.5 : 1) *
                          zoneCropKc) /
                        4,
                      irrigated: zoneIrrigated,
                    });
              const zoneWsCrop = waterStressCropIdFor(zoneStand.cropId);
              const zoneKyStage =
                zoneWsCrop === undefined
                  ? undefined
                  : waterStressStageFor(zoneWsCrop, zoneStand.stage);
              const zoneWeatherLodgingPct = lodgingPercentFromWeather({
                windMs: zoneWeather.windMs,
                precipMm: zoneWeather.precipMm,
                cropId: zoneStand.cropId,
                stage: zoneStand.stage,
                nitrogenKgHa: zoneSoil.nitrogenKgHa,
              });
              const zoneLodgingPct = Math.max(
                zoneWeatherLodgingPct,
                Math.max(
                  0,
                  (zoneStand.lodgingPct ?? 0) -
                    (zoneWeather.precipMm < 1 ? 5 : 0),
                ),
              );
              const zoneStandTelemetry: CropStandTelemetry = {
                ...(zoneCrust.crustLossPct > 0
                  ? { crustLossPct: zoneCrust.crustLossPct }
                  : {}),
                ...(zoneCrust.crustEventLossPct === undefined
                  ? {}
                  : { crustEventLossPct: zoneCrust.crustEventLossPct }),
                ...(zoneCrust.crustEventPeakMm === undefined
                  ? {}
                  : { crustEventPeakMm: zoneCrust.crustEventPeakMm }),
                ...(zoneCrust.crustEventDay === undefined
                  ? {}
                  : { crustEventDay: zoneCrust.crustEventDay }),
                ...(zoneCrust.crustRain48hMm > 0.01
                  ? { crustRain48hMm: zoneCrust.crustRain48hMm }
                  : {}),
                lodgingPct: zoneLodgingPct,
                ...(zoneCrust.emergedPlants === undefined
                  ? {}
                  : { emergedPlantsPerAcre: zoneCrust.emergedPlants }),
                ...(zoneStand.targetPlantsPerAcre === undefined &&
                zoneCrust.replantTarget !== undefined
                  ? { targetPlantsPerAcre: zoneCrust.replantTarget }
                  : {}),
                replantRecommended: zoneCrust.replantRecommended,
                leafWetnessHours: zoneCrust.leafWetnessHoursValue,
                infectionPressure: zoneCrust.infectionPressure,
                ...(zoneBlightRaw === undefined
                  ? {}
                  : { blightPressure: zoneBlightRaw }),
              };
              // Zone stands draw their own N/P/K pool and get the same
              // sufficiency channel as whole-field stands instead of a
              // pH-only nutrient signal (F02).
              const zoneGddIncrement =
                gddForDay(
                  zoneStand.baseTempC,
                  zoneWeather.tMinC,
                  zoneWeather.tMaxC,
                  zoneStand.upperTempC ?? 32,
                ) * (frost ? 0 : 0.25);
              const zoneUptake = applyCropNutrientUptake(
                zoneSoil,
                zoneStand,
                zoneGddIncrement,
              );
              zoneSoilUpdates.set(zone.id, zoneUptake.soil);
              return {
                waterQuality: Math.min(
                  1,
                  zoneWaterChannel *
                    (floodActive ? 0.5 : 1) *
                    amendmentWaterFactor(field, context.completedClock),
                ),
                nutrientQuality:
                  zoneUptake.nutrientQuality *
                  phQualityFactor(zoneUptake.soil.ph),
                thermalQuality: cropThermalQuality({
                  stage: zoneStand.stage,
                  tMaxC: zoneWeather.tMaxC,
                  upperTempC: zoneStand.upperTempC,
                }),
                pestQuality: Math.max(0, Math.min(1, zonePest * zoneBlight)),
                managementQuality: zoneRotation,
                pollinationFactor: zonePollination,
                physicalQuality:
                  zoneCrust.crustEmergenceFactor *
                  greenSnapFactor(
                    Math.max(
                      zoneWeather.windMs * 3.6,
                      windEventGustKmh(
                        state.events,
                        context.completedClock.ticks,
                      ),
                    ),
                    (zoneStand.cropId === 'corn' ||
                      zoneStand.cropId === 'corn_early') &&
                      zoneStand.stage === 'vegetative',
                  ) *
                  // Mirror the whole-field physical-quality channel: the
                  // amendment uptake factor is a per-tick multiplier that
                  // folds into the zone's own quality product.
                  amendmentUptakeFactor(field, context.completedClock),
                standTelemetry: {
                  ...zoneStandTelemetry,
                  soilNutrientUptakeKgHa: {
                    nitrogenKgHa:
                      (zoneStand.soilNutrientUptakeKgHa?.nitrogenKgHa ?? 0) +
                      zoneUptake.soilUptakeKgHa.nitrogenKgHa,
                    phosphorusKgHa:
                      (zoneStand.soilNutrientUptakeKgHa?.phosphorusKgHa ?? 0) +
                      zoneUptake.soilUptakeKgHa.phosphorusKgHa,
                    potassiumKgHa:
                      (zoneStand.soilNutrientUptakeKgHa?.potassiumKgHa ?? 0) +
                      zoneUptake.soilUptakeKgHa.potassiumKgHa,
                  },
                  ...(zoneUptake.fixedNitrogenKgHa > 0 ||
                  (zoneStand.fixedNitrogenKgHa ?? 0) > 0
                    ? {
                        fixedNitrogenKgHa:
                          (zoneStand.fixedNitrogenKgHa ?? 0) +
                          zoneUptake.fixedNitrogenKgHa,
                      }
                    : {}),
                },
                ...(zoneWsCrop === undefined
                  ? {}
                  : {
                      waterStressKyStage: zoneKyStage ?? 'overall',
                      etDeficitFactor: zoneWaterChannel,
                    }),
              };
            },
          }).map((zone) => [zone.id, zone]),
        );
        return {
          ...field,
          ...(zoneSoilUpdates.size === 0
            ? {}
            : {
                zoneSoils: {
                  ...(field.zoneSoils ?? {}),
                  ...Object.fromEntries(zoneSoilUpdates),
                },
              }),
          ...(context.completedClock.phase === 'night' &&
          zoneBlightPressures.length > 0
            ? {
                cropQuality: fieldCropQuality(
                  'potato',
                  Math.max(...zoneBlightPressures),
                  field.cropQuality,
                  context.completedClock.day,
                ),
              }
            : {}),
          zones: field.zones.map((zone) => {
            const advancedZone = advancedZones.get(zone.id) ?? zone;
            // Persist the zone's own trafficability from its own soil so the
            // harvest gate and reads can block one wet strip while a dry
            // neighbour still cuts.
            return {
              ...advancedZone,
              trafficable: zoneContextFor(zone).trafficable,
            };
          }),
        };
      });
      // Night is the sole writer of the burst stamp. The cost is posted once
      // by settleAgronomyCharges below; the marker prevents a second posting
      // when repair_burst_pipe later clears the stamp.
      // Zone spray damage fades as zone tissue grows out, mirroring the
      // field-level Night decay; without it the ratchet never clears and the
      // quiet-day hint can never return.
      const decayedFields =
        context.completedClock.phase !== 'night'
          ? advancedFields
          : advancedFields.map((field) =>
              field.zones === undefined
                ? field
                : {
                    ...field,
                    zones: field.zones.map((zone) =>
                      zone.sprayDamage === undefined
                        ? zone
                        : { ...zone, sprayDamage: zone.sprayDamage * 0.9 },
                    ),
                  },
            );
      const burstStampedFields = decayedFields.map((field) => {
        const record = burstRepairs.find(
          (repair) => repair.fieldId === field.id,
        );
        if (record?.burstUntilDay === undefined) return field;
        return {
          ...applyBurstToField(field, {
            failed: true,
            repairCostCents: record.repairCostCents ?? 0,
            burstUntilDay: record.burstUntilDay,
          }),
          burstCostPosted: true,
        };
      });
      let inventory =
        context.completedClock.phase === 'night'
          ? advanceStoredCropQuality(
              state.inventory,
              context.completedClock,
              state.structures,
              state,
            )
          : state.inventory;
      if (context.completedClock.phase === 'night') {
        const frostExposure = applyRootFrostExposure(inventory, {
          tMinC: weather.tMinC,
          // Exposure is a sub-zero night hazard on its own: the seeded
          // standing-crop `frost` event only adds field kill, and never gates
          // the cellar pass.
          active: frost || weather.tMinC < 0,
          clock: context.completedClock,
        });
        inventory = frostExposure.lots;
        notices.push(...frostExposure.notices);
      }
      // Root-cellar shrink and frost reduce `quantity`/`valueCents` inside the
      // crop-quality sweep, but the ledger must record the same realized loss
      // the grain Night pass posts; otherwise P&L and inventory drift apart.
      const rootStorageLossCents =
        context.completedClock.phase === 'night'
          ? Math.max(
              0,
              state.inventory.reduce(
                (sum, lot) =>
                  sum +
                  (isRootWeightLot(lot.productId, lot.unit)
                    ? lot.valueCents
                    : 0),
                0,
              ) -
                inventory.reduce(
                  (sum, lot) =>
                    sum +
                    (isRootWeightLot(lot.productId, lot.unit)
                      ? lot.valueCents
                      : 0),
                  0,
                ),
            )
          : 0;
      // Burst-pipe emergency repairs post at Night: one balanced entry per
      // burst field, bounded to one burst per field-year by the notice above.
      const weedCharges = weedCompletionCharges(state, context.completedClock);
      const { ledger: settledLedger, totalChargeCents } = settleAgronomyCharges(
        {
          ledger: state.ledger,
          completedClock: context.completedClock,
          burstRepairs,
          weedCharges,
        },
      );
      const ledger = withWeedOrderTags(
        settledLedger,
        settledLedger.postings.length - (weedCharges.length > 0 ? 1 : 0),
        weedCharges.map((charge) => charge.orderId),
      );
      const wired: FarmState = {
        ...state,
        fields: burstStampedFields,
        ledger,
        finance:
          totalChargeCents === 0
            ? state.finance
            : {
                ...state.finance,
                cashCents: state.finance.cashCents - totalChargeCents,
              },
        ...(climate === undefined || climate === state.climate
          ? {}
          : { climate }),
        ...(repairOrders.length === 0
          ? {}
          : {
              workOrderIdSequence: Math.max(
                state.workOrderIdSequence ?? 0,
                highestWorkOrderSequence([
                  ...state.workOrders,
                  ...repairOrders,
                ]),
              ),
              workOrders: [...state.workOrders, ...repairOrders],
            }),
        ...(notices.length === 0
          ? {}
          : { notices: [...state.notices, ...notices] }),
      };
      const withInventory =
        inventory === state.inventory ? wired : { ...wired, inventory };
      const withRootLoss =
        rootStorageLossCents > 0
          ? postRootStorageRealizedLoss(
              withInventory,
              context.completedClock,
              rootStorageLossCents,
            )
          : withInventory;
      // Grid tick at the tail of the Agronomy slot: M/A/E update dirty chunks only;
      // Night closes q_day. No-op by reference for `standard`, so the legacy path is bit-identical.
      return applyGridTickToState(withRootLoss, seed, context.completedClock, {
        ...(options.gridWorld === undefined
          ? {}
          : { world: options.gridWorld }),
      });
    },
  };
}
