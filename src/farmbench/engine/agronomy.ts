/** Advances field soil, weather exposure, crop growth, and nutrient uptake each tick. */

import { uniform } from '../core/rng.ts';
import { settleAgronomyCharges } from './agronomy-charges.ts';
import {
  canonicalPollinationFactor,
  settleFieldWeatherAndSoil,
} from './agronomy-field-weather.ts';
import { sprayEfficacyForField } from './agronomy-spray-efficacy.ts';
import {
  CROP_PROTECTION_LABELS,
  DEFAULT_HERBICIDE_CARRYOVER,
  DEFAULT_WEED_SEEDBANK,
  firstTankMixConflict,
  resistanceFactorAfterSpray,
  subLabelRateOutcome,
  type WeedTool,
  weedPassChargeCents,
  weedToolForOrder,
} from './application-constraints.ts';
import {
  activePollinationContractColonyIds,
  effectiveHives,
  forageWeatherFactor,
  rentedHivesForField,
} from './bees.ts';
import {
  type beneficialSuppression,
  cropRelevantBeneficialSuppression,
} from './beneficials.ts';
import { AMES_ANCHOR } from './calibrated-weather.ts';
import {
  CHILLING_SOIL_TEMP_C,
  dayLengthHours,
  nightChillHoursForSoilTemp,
  WARM_NIGHT_CHILL_SHARE,
  WINTER_WHEAT_CRITICAL_DAY_HOURS,
  WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
} from './chill-photoperiod.ts';
import { clockAtTick } from './clock.ts';
import { advanceFieldCrop } from './crop-completion.ts';
import {
  DROWN_POND_MM,
  DROWN_WFPS,
  evaluateCropKillGates,
  FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT,
  floweringHeatMinimumHotDays,
  frostKillGate,
  HAIL_BACKGROUND_INTENSITY_SHARE,
  HAIL_KILL_THRESHOLD,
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
import {
  rotationPenaltyForFieldZone,
  zonedRotationPenaltyFactor,
} from './field-history.ts';
import { greenhouseSettlementDiseaseFactor } from './greenhouse-climate.ts';
import { intercropFactor } from './intercropping.ts';
import {
  croppingAcresForLandEnterprise,
  croppingAcresZoneIds,
} from './land-enterprises.ts';
import {
  perennialBlockFactor,
  winterInjuryStampedField,
} from './perennial-blocks.ts';
import {
  advancePestPressure,
  type PestKind,
  type PestProfile,
  type PestWeatherGrowthInput,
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
  type CropStand,
  coverMixBiomassKgHa,
  effectiveGddForDay,
  gddForDay,
  type SolarGddInput,
  VERNALIZATION_REQUIRED_CHILLING_HOURS,
} from './phenology.ts';
import { frostBufferC } from './protected-cultivation.ts';
import {
  highestWorkOrderSequence,
  type WorkOrderState,
} from './scheduler/work-orders.ts';
import {
  advanceWeedSeedbank,
  applyErosionSoilDebit,
  applyNutrientFlux,
  DENITRIFICATION_ONSET_WFPS,
  decayHerbicideCarryover,
  erosionLossKgHaPerYear,
  fieldWaterFilledPoreSpace,
  isTrafficable,
  phQualityFactor,
  preDrainWaterFilledPoreSpace,
  updatePhosphorusStratification,
  waterStress,
} from './soil.ts';
import {
  amendmentUptakeFactor,
  amendmentWaterFactor,
} from './soil-amendments.ts';
import { applyGridTickToState, type GridWorld } from './spatial/grid-tick.ts';
import { productMode } from './sprayer-hygiene.ts';
import type { FarmState, NoticeState } from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem } from './tick.ts';
import {
  drainedWaterloggingFactor,
  tileReopensField,
  waterwaySedimentLossForField,
} from './tile-drainage.ts';
import {
  tillagePolicyFor,
  tillageStratifiesPhosphorus,
} from './tillage-policy.ts';
import {
  advanceWaterOpsNight,
  FROST_GUARD_BUFFER_C,
} from './water-operations.ts';
import { applyBurstToField, type BurstRepairRecord } from './water-rights.ts';
import {
  cropCoefficient,
  type DailyWeather,
  dailyWeather,
  fieldWeather,
  fieldWeatherProfileForField,
  hailDamageForField,
  hailSwathIntensity,
  nextFieldRainAccumulator,
  relativeHumidityForDay,
  weatherForRunDay,
} from './weather.ts';
import { wildlifeFieldFactor } from './wildlife.ts';
import {
  etDeficitYieldFactor,
  frostStressFactor,
  hailDamageFactor,
  heatStressFactor,
  kyForCropStage,
  lodgingPercentFromWeather,
  lodgingStressFactor,
  soilMemoryYieldFactor,
  WATERLOGGING_FULL_WFPS,
  WATERLOGGING_ONSET_WFPS,
  waterloggingStressFactor,
  waterStressCropIdFor,
  waterStressStageFor,
} from './yield.ts';

/** Water-quality channel with a stage-weighted Ky ET-deficit overlay for all stands. */
export function etWaterQualityFactor(input: {
  readonly cropId: string | undefined;
  readonly stage: string | undefined;
  readonly legacyWaterQuality: number;
  readonly etActualMm: number;
  readonly etPotentialMm: number;
  readonly irrigated?: boolean | undefined;
}): number {
  const counterfactual = etWaterQualityCounterfactual(input);
  return Math.min(
    input.legacyWaterQuality,
    input.irrigated === true
      ? counterfactual.irrigatedFactor
      : counterfactual.rainfedFactor,
  );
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
  return {
    rainfedFactor: etDeficitYieldFactor(
      wsCrop,
      input.etActualMm,
      input.etPotentialMm,
      stage,
    ),
    irrigatedFactor: etDeficitYieldFactor(
      wsCrop,
      input.etActualMm,
      input.etPotentialMm * 0.85,
      stage,
    ),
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
};

/** Vernalization chilling hours required by winter wheat (phenology owns the value). */
export const WINTER_WHEAT_CHILLING_HOURS =
  VERNALIZATION_REQUIRED_CHILLING_HOURS;

/** Latitude for the day-length model in degrees (the calibrated Iowa anchor). */
export const DAYLIGHT_LATITUDE_DEG = AMES_ANCHOR.latitudeDeg;

/** Critical day length for winter wheat photoperiod response in hours. */
/** Photoperiod sensitivity for winter wheat (provisional, pending M13-10 review). */
export {
  WINTER_WHEAT_CRITICAL_DAY_HOURS,
  WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
};

export type CropPhotoperiodResponseClass = 'long_day' | 'day_neutral';

export function photoperiodResponseClassForStand(
  stand: Pick<CropStand, 'cropId' | 'vernalizationIncluded'>,
): CropPhotoperiodResponseClass {
  return (stand.vernalizationIncluded ?? stand.cropId === 'winter_wheat')
    ? 'long_day'
    : 'day_neutral';
}

export const SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS: Readonly<
  Record<CropPhotoperiodResponseClass, number>
> = {
  long_day: 0.15,
  day_neutral: 0.1,
};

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

// @lat: [[crops#Crops and soil#Yield and harvest#Yield formation and stress]]
export const POLLINATION_FORAGE_OVERRIDE_KEYS = [
  'tMinC',
  'tMaxC',
  'windMs',
  'precipMm',
  'airTemperatureC',
  'relativeHumidityPct',
] as const;

export interface PollinationForageWeatherInput {
  readonly seed?: string;
  readonly day?: number;
  readonly regime?: Parameters<typeof dailyWeather>[2];
  readonly drought?: boolean;
  readonly tMinC?: number;
  readonly tMaxC?: number;
  readonly windMs?: number;
  readonly precipMm?: number;
  readonly airTemperatureC?: number;
  readonly relativeHumidityPct?: number;
}

export interface PollinationForageWeatherResolution {
  readonly factor: number;
  readonly ignoredArgs: readonly string[];
  readonly source: 'weather' | 'caller';
  readonly relativeHumidityPct: number;
}

function pollinationForageGrade(input: {
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly windMs: number;
  readonly precipMm: number;
}): number {
  // One forage curve: the canonical weather factor in bees.ts owns the
  // temperature/rain/wind shape, so honey and pollination cannot disagree.
  return forageWeatherFactor(input);
}

export function resolvePollinationForageWeather(
  input: PollinationForageWeatherInput = {},
): PollinationForageWeatherResolution {
  const ignoredArgs = POLLINATION_FORAGE_OVERRIDE_KEYS.filter(
    (key) => input[key] !== undefined,
  );
  const finite = (value: number | undefined): number =>
    typeof value === 'number' && Number.isFinite(value) ? value : 0;
  const seeded =
    typeof input.seed === 'string' &&
    input.seed.length > 0 &&
    Number.isSafeInteger(input.day) &&
    (input.day ?? 0) >= 1 &&
    (input.day ?? 0) <= 365;
  if (seeded) {
    const seed = input.seed as string;
    const day = input.day as number;
    const daily = dailyWeather(seed, day, input.regime);
    return {
      factor: pollinationForageGrade({
        tMinC: daily.tMinC,
        tMaxC: daily.tMaxC,
        windMs: daily.windMs,
        precipMm: input.drought === true ? 0 : daily.precipMm,
      }),
      ignoredArgs,
      source: 'weather',
      relativeHumidityPct: relativeHumidityForDay(seed, day, daily),
    };
  }
  return {
    factor: pollinationForageGrade({
      tMinC: finite(input.tMinC),
      tMaxC: finite(input.tMaxC),
      windMs: finite(input.windMs),
      precipMm: finite(input.precipMm),
    }),
    ignoredArgs: [],
    source: 'caller',
    relativeHumidityPct: finite(input.relativeHumidityPct),
  };
}

export function pollinationForageWeather(
  input: PollinationForageWeatherInput,
): number {
  return resolvePollinationForageWeather(input).factor;
}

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
/** Agronomy tick cadence used to convert absolute ticks to crop days. */
export const AGRONOMY_TICKS_PER_DAY = 4;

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
      cents = pestTreatmentChargeCents(profile, order.acres);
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
  const insectGrowth = Math.min(
    0.4,
    0.015 + (day / 365) * 0.04 + Math.max(0, daysPlanted) * 0.0015,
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
    Math.max(0, 1 - (1 - quality) * beneficialFactor);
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
        Math.max(0, Math.min(1, sprayEfficacy))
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
export { dayLengthHours };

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
      longDay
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
            dayLengthHours: dayLengthHours(day, DAYLIGHT_LATITUDE_DEG),
            criticalDayLengthHours: WINTER_WHEAT_CRITICAL_DAY_HOURS,
            sensitivity: WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
            allowCeiling: solar !== undefined,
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
    field.enterpriseUse !== undefined &&
    croppingAcresForLandEnterprise(field) <= 0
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
      // Resolve due frost-protection arms before the crop-kill gates read the
      // field guard, so an arm works on the same Night it was bought (FB-11-02).
      const state =
        context.completedClock.phase === 'night'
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
      const onFarmHiveCount = effectiveHives(state.apiary, rentedColonyIds);
      const repairOrders: WorkOrderState[] = [];
      const notices: NoticeState[] = [];
      const burstRepairs: BurstRepairRecord[] = [];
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
      const pondDepthByField = new Map<string, number>();
      const hailIntensityByField = new Map<string, number>();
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
          return field;
        }
        const {
          microclimate,
          localWeather,
          frostKillMinC,
          fieldAirTemp,
          managedField,
          settledTillage,
          slopePct,
          drainage,
          coverPct,
          soilWeatherFlux,
          soilAfterRunoff,
          runoffDepthMm,
          pondDepthMm,
        } = settleFieldWeatherAndSoil({
          state,
          field,
          weather,
          seed,
          context,
          drought,
          frost,
          notices,
          repairOrders,
          burstRepairs,
        });
        frostKillMinByField.set(field.id, frostKillMinC);
        pondDepthByField.set(field.id, pondDepthMm);
        // Perennial blocks have no annual cropStand, so the annual frost-kill gate never sees
        // them: stamp provisional hardiness injury; above hardiness or outside Night, no-op.
        const stampedField = winterInjuryStampedField(
          state,
          field,
          frostKillMinC,
          context.completedClock,
        );
        const cropGdd =
          field.cropStand === undefined || frost
            ? 0
            : quarterlyCropGdd(
                field.cropStand,
                localWeather.tMinC,
                localWeather.tMaxC,
                context.completedClock.day,
                field.soil.temperatureC,
                climate?.regime?.growingSeasonShiftDays ?? 0,
                field.cropStand !== undefined &&
                  photoperiodResponseClassForStand(field.cropStand) ===
                    'long_day'
                  ? { seed, solarMj: weather.solarMj }
                  : undefined,
                context.completedClock.yearIndex,
              );
        const effectiveHiveCount =
          onFarmHiveCount +
          rentedHivesForField(
            state,
            field.id,
            context.completedClock.yearIndex,
            context.completedClock.day,
          );
        const pollination =
          field.cropStand?.stage === 'flowering'
            ? canonicalPollinationFactor({
                cropId: field.cropStand.cropId,
                effectiveHives: effectiveHiveCount,
                acres: field.acres,
                tMinC: localWeather.tMinC,
                tMaxC: localWeather.tMaxC,
                windMs: localWeather.windMs,
                precipMm: drought ? 0 : localWeather.precipMm,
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
        const liveWfps = fieldWaterFilledPoreSpace(cropNutrients.soil);
        const soilTrafficable =
          isTrafficable(cropNutrients.soil) ||
          (field.drainage !== undefined &&
            tileReopensField(
              cropNutrients.soil.waterMm,
              cropNutrients.soil.wiltingPointMm,
              cropNutrients.soil.fieldCapacityMm,
              cropNutrients.soil.temperatureC,
              field.drainage,
            ));
        const trafficable =
          !floodActive &&
          (soilTrafficable ||
            (field as unknown as { readonly trafficOverride?: boolean })
              .trafficOverride === true);
        const weedControl = weededRecently(
          state.workOrders,
          field.id,
          context.completedClock,
        );
        // Dynamics run on every field: an unmanaged stand still loses residue
        // and still banks the small cosmetic-weed increment, so a bare field
        // cannot freeze its seedbank across seasons.
        const weedSeedbank = advanceWeedSeedbank({
          current: field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK,
          escaped:
            field.cropStand !== undefined &&
            !weedControl &&
            field.cropStand.stage !== 'failed',
          controlled: false,
          coverCrop:
            field.cropStand?.cropId === 'cover_mix' ||
            field.cropStand?.cropId === 'alfalfa',
          days: 1 / AGRONOMY_TICKS_PER_DAY,
        });
        const herbicideCarryover = decayHerbicideCarryover(
          field.herbicideCarryover ?? DEFAULT_HERBICIDE_CARRYOVER,
          field.soil.organicMatterPct,
          1 / AGRONOMY_TICKS_PER_DAY,
        );
        const phosphorusStratification = managedField
          ? updatePhosphorusStratification({
              current: field.phosphorusStratification ?? 0.2,
              surfaceApplied: false,
              tillage:
                field.tillageSystem === undefined
                  ? false
                  : !tillageStratifiesPhosphorus(field),
            })
          : field.phosphorusStratification;
        const erosionRateKgHa = managedField
          ? erosionLossKgHaPerYear({
              slopePct,
              annualRainMm: 900 + localWeather.precipMm * 10,
              coverPct,
              residueKgHa: settledTillage.residueKgHa ?? 0,
            }) * tillagePolicyFor(field).erosionMultiplier
          : 0;
        const waterwaySedimentKgHa =
          managedField && drainage?.tileInstalled === true
            ? waterwaySedimentLossForField({
                field: drainage,
                runoffMm: runoffDepthMm,
                slopePct,
              })
            : 0;
        // Two different bases: the erosion rate is annual, while the waterway
        // sediment for this runoff event is already a per-event loss. Persist
        // the annual rate and debit the event term once, not 1/365 of it.
        const erosionLossKgHa = managedField
          ? erosionRateKgHa
          : field.erosionLossKgHa;
        const nightlySoilLossKgHa =
          managedField && context.completedClock.phase === 'night'
            ? erosionRateKgHa / 365 + waterwaySedimentKgHa
            : 0;
        const lossFraction = Math.min(0.002, nightlySoilLossKgHa / 100_000);
        const erodedSoil =
          nightlySoilLossKgHa > 0
            ? applyErosionSoilDebit(
                cropNutrients.soil,
                nightlySoilLossKgHa,
                2,
                lossFraction,
              ).soil
            : cropNutrients.soil;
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
              })
            : undefined;
        const updated = {
          ...field,
          ...(drainage === field.drainage ? {} : { drainage }),
          ...(settledTillage.residueKgHa === undefined ||
          settledTillage.residueKgHa === field.residueKgHa
            ? {}
            : { residueKgHa: settledTillage.residueKgHa }),
          soil: erodedSoil,
          trafficable,
          gddAccrued: field.gddAccrued + gdd,
          ...(context.completedClock.phase === 'night'
            ? nextFieldRainAccumulator(field, localWeather.precipMm)
            : {}),
          ...(blightPressure === undefined ||
          context.completedClock.phase !== 'night'
            ? {}
            : { cropQuality: fieldCropQuality('potato', blightPressure) }),
          ...(weedSeedbank === undefined ? {} : { weedSeedbank }),
          ...(herbicideCarryover === undefined ? {} : { herbicideCarryover }),
          ...(phosphorusStratification === undefined
            ? {}
            : { phosphorusStratification }),
          ...(erosionLossKgHa === undefined ? {} : { erosionLossKgHa }),
          // Freeze-thaw and biology slowly relieve compaction; spray damage
          // fades as tissue grows out (both provisional).
          ...(settledTillage.compaction === undefined
            ? {}
            : {
                compaction:
                  context.completedClock.phase === 'night'
                    ? settledTillage.compaction *
                      (liveWfps >= DENITRIFICATION_ONSET_WFPS ? 1 : 0.999)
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
        wfpsByField.set(field.id, wfps);
        const {
          crustRain48hMm,
          crustLossFraction,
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
        const heatThreshold = field.cropStand?.upperTempC ?? 32;
        const thermalQuality =
          field.cropStand === undefined
            ? 1
            : Math.min(
                heatStressFactor(localWeather.tMaxC, heatThreshold),
                frostStressFactor(localWeather.tMinC, 0),
              );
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
                field.cropStand.stage === undefined
                  ? {}
                  : { stage: field.cropStand.stage },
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
                  pressureComponents === undefined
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
                      ),
                ),
                wildlifeFieldFactor(field, context.completedClock, seed),
                (field.greenhouseClimate === undefined
                  ? 1
                  : greenhouseSettlementDiseaseFactor(
                      seed,
                      context.completedClock.day,
                      field.greenhouseClimate,
                    )) *
                  (1 + 0.5 * infectionPressure),
                sprayEfficacy,
                settledProfile,
                field.cropStand.stage,
                { degreeDays: field.cropStand.gddAccrued },
              )) *
          (blightPressure === undefined
            ? 1
            : potatoBlightQuality(blightPressure));
        const lodgingPct =
          field.cropStand === undefined
            ? 0
            : lodgingPercentFromWeather({
                windMs: localWeather.windMs,
                precipMm: localWeather.precipMm,
                cropId: field.cropStand.cropId,
                stage: field.cropStand.stage,
                nitrogenKgHa: cropNutrients.soil.nitrogenKgHa,
              });
        const hailSeverity = activeEventSeverity(
          state.events,
          'hail',
          context.completedClock.ticks,
        );
        const swathIntensity01 = hailActive
          ? hailSwathIntensity({
              seed,
              day: context.completedClock.day,
              fieldId: field.id,
              windDirectionDeg: localWeather.windDirectionDeg,
              ...(microclimate.locationM === undefined
                ? {}
                : { locationM: microclimate.locationM }),
            })
          : 0;
        const hailRegionalIntensity =
          hailSeverity === undefined
            ? 1
            : (HAIL_EVENT_INTENSITY[hailSeverity] ?? 1);
        const hailFieldIntensity =
          swathIntensity01 > 0
            ? hailDamageForField({
                regionalIntensity: hailRegionalIntensity,
                swathIntensity: swathIntensity01,
                ...(microclimate.hailRiskMultiplier === undefined
                  ? {}
                  : { hailRiskMultiplier: microclimate.hailRiskMultiplier }),
              })
            : hailActive && hailSeverity !== undefined
              ? Math.min(
                  1,
                  hailRegionalIntensity * HAIL_BACKGROUND_INTENSITY_SHARE,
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
        const physicalQualityRaw =
          (field.cropStand === undefined
            ? 1
            : (field.drainage === undefined
                ? waterloggingStressFactor(
                    wfps,
                    WATERLOGGING_ONSET_WFPS,
                    WATERLOGGING_FULL_WFPS,
                  )
                : drainedWaterloggingFactor(
                    wfps,
                    field.drainage,
                    WATERLOGGING_ONSET_WFPS,
                    WATERLOGGING_FULL_WFPS,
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
              })) *
          amendmentUptakeFactor(field, context.completedClock) *
          perennialBlockFactor(stampedField, context.completedClock, seed) *
          intercropFactor(field, context.completedClock) *
          hailQualityFactor *
          (floodActive ? 0.7 : 1);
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
          const guardedLastNight =
            field.frostGuardOrdinal ===
            context.completedClock.yearIndex * 365 +
              context.completedClock.day;
          const verdict = evaluateCropKillGates({
            stage: field.cropStand.stage,
            cropId: field.cropStand.cropId,
            phase: context.completedClock.phase,
            frostMinC: frostKillMinC,
            protectedBufferC:
              frostBufferC(field) +
              (guardedLastNight ? FROST_GUARD_BUFFER_C : 0),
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
        const waterChannel = etWaterQualityFactor({
          cropId: field.cropStand?.cropId,
          stage: field.cropStand?.stage,
          legacyWaterQuality: 1 - waterStress(cropNutrients.soil),
          etActualMm: soilWeatherFlux.waterFlux.evapotranspirationMm,
          etPotentialMm:
            (localWeather.et0Mm * (droughtForEt ? 1.5 : 1) * cropKc) / 4,
          irrigated,
        });
        const wsCrop = waterStressCropIdFor(field.cropStand?.cropId);
        const kyStage =
          wsCrop === undefined
            ? undefined
            : waterStressStageFor(wsCrop, field.cropStand?.stage);
        const telemetry: CropStandTelemetry = {
          ...(crustLossFraction > 0
            ? { crustLossPct: crustLossFraction * 100 }
            : {}),
          ...(emergedPlants === undefined
            ? {}
            : { emergedPlantsPerAcre: emergedPlants }),
          ...(field.cropStand?.targetPlantsPerAcre === undefined &&
          replantTarget !== undefined
            ? { targetPlantsPerAcre: replantTarget }
            : {}),
          ...(crustRain48hMm > 0.01 ? { crustRain48hMm } : {}),
          replantRecommended,
          ...(floweringHotDays > 0 ? { floweringHotDays } : {}),
          ...(hailFieldIntensity > 0
            ? { hailDamagePct: (1 - hailQualityFactor) * 100 }
            : {}),
          ...(gradedFrostFactor < 1
            ? { frostDamagePct: (1 - gradedFrostFactor) * 100 }
            : {}),
          ...(infectionPressure > 0
            ? { infectionPressure, leafWetnessHours: leafWetnessHoursValue }
            : {}),
          ...(wsCrop === undefined
            ? {}
            : {
                waterStressKyStage: kyStage ?? 'overall',
                etDeficitFactor: waterChannel,
              }),
          ...(nightlySoilLossKgHa > 0
            ? {
                soilLostKgHa:
                  (field.cropStand?.soilLostKgHa ?? 0) + nightlySoilLossKgHa,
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
                zonedRotationPenaltyFactor(
                  field,
                  field.cropStand.cropId,
                  context.completedClock.yearIndex,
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
        });
        const coverStand = advanced.cropStand;
        const biomass =
          coverStand?.cropId === 'cover_mix'
            ? coverMixBiomassKgHa(coverStand)
            : undefined;
        const advancedField =
          biomass === undefined
            ? advanced
            : { ...advanced, forageKgHa: biomass };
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
                },
              };
        const telemetryField = withStandTelemetry(settledField, telemetry);
        const stampedBlock = stampedField.perennialBlock;
        // Carry the Night frost-injury stamp into the tick's field state so
        // `perennialBlockFactor` and every later consumer read the same stamp
        // this tick; the neutral case leaves the field untouched.
        return stampedField === field || stampedBlock === undefined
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
        const localWeather = fieldWeather(
          weather,
          seed,
          field.id,
          context.completedClock.day,
          fieldWeatherProfileForField(field),
        );
        const croppableZoneIds = new Set(
          croppingAcresZoneIds(field.zones, field),
        );
        const guardedLastNight =
          field.frostGuardOrdinal ===
          context.completedClock.yearIndex * 365 +
            context.completedClock.day;
        const zoneWfps = wfpsByField.get(field.id);
        const zonePondMm = pondDepthByField.get(field.id);
        const zoneHailIntensity = hailIntensityByField.get(field.id);
        const activeDome = state.events.find(
          (event) =>
            event.eventId === 'heat_dome' &&
            event.startTick <= context.completedClock.ticks &&
            context.completedClock.ticks < event.expiresAtTick,
        );
        const advancedZones = new Map(
          advanceAllZones(
            field.zones.filter((zone) => croppableZoneIds.has(zone.id)),
            {
              day: context.completedClock.day,
              yearIndex: context.completedClock.yearIndex,
              phase: context.completedClock.phase,
              tMinC: localWeather.tMinC,
              tMaxC: localWeather.tMaxC,
              gddScale: frost ? 0 : 0.25,
              // The settled field soil temperature is the same reading the
              // whole-field vernalization credit uses.
              soilTempC: field.soil.temperatureC,
              frostMinC:
                frostKillMinByField.get(field.id) ?? localWeather.tMinC,
              protectedBufferC:
                frostBufferC(field) +
                (guardedLastNight ? FROST_GUARD_BUFFER_C : 0),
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
              floodActive: isEventActive(
                state.events,
                'flood',
                context.completedClock.ticks,
              ),
              ...(zoneHailIntensity === undefined
                ? {}
                : { hailIntensity: zoneHailIntensity }),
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
                const zoneSoil = field.zoneSoils?.[zone.id] ?? field.soil;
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
                  { weather: pestWeatherInputFor(localWeather) },
                );
                const zoneProfile = profileForCropState(
                  zoneStand.cropId,
                  zonePressure,
                  {
                    ...(zoneStand.stage === undefined
                      ? {}
                      : { stage: zoneStand.stage }),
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
                    zoneProfile === undefined ? [] : [zoneProfile.id],
                  ),
                  wildlifeFieldFactor(field, context.completedClock, seed),
                  1,
                  sprayEfficacyForField(
                    state,
                    field.id,
                    context.completedClock,
                  ),
                  zoneProfile,
                  zoneStand.stage,
                  { weather: pestWeatherInputFor(localWeather) },
                );
                const zoneBlight =
                  zoneStand.cropId === 'potato'
                    ? potatoBlightQuality(
                        potatoBlightPressure({
                          tMinC: localWeather.tMinC,
                          tMaxC: localWeather.tMaxC,
                          precipMm: drought ? 0 : localWeather.precipMm,
                          stage: zoneStand.stage,
                          priorPotatoSeasons: (
                            zone.priorCropHistory ?? []
                          ).filter((record) => record.cropId === 'potato')
                            .length,
                        }),
                      )
                    : 1;
                const zonePollination =
                  zoneStand.stage === 'flowering'
                    ? canonicalPollinationFactor({
                        cropId: zoneStand.cropId,
                        effectiveHives:
                          onFarmHiveCount +
                          rentedHivesForField(
                            state,
                            field.id,
                            context.completedClock.yearIndex,
                            context.completedClock.day,
                          ),
                        acres: field.acres,
                        tMinC: localWeather.tMinC,
                        tMaxC: localWeather.tMaxC,
                        windMs: localWeather.windMs,
                        precipMm: drought ? 0 : localWeather.precipMm,
                      })
                    : 1;
                const zoneRotation =
                  refinedRotationQualityFactor(
                    zone.priorCropHistory,
                    zoneStand.cropId,
                  ) *
                  rotationPenaltyForFieldZone(
                    field,
                    zone.id,
                    zoneStand.cropId,
                    context.completedClock.yearIndex,
                  ).penaltyFactor *
                  (zoneStand.cropId === 'alfalfa'
                    ? alfalfaStandAgeFactor(
                        context.completedClock.yearIndex -
                          zoneStand.plantingYear +
                          1,
                      )
                    : 1);
                return {
                  waterQuality:
                    zoneWfps === undefined
                      ? 1
                      : waterloggingStressFactor(zoneWfps),
                  nutrientQuality: phQualityFactor(zoneSoil.ph),
                  thermalQuality: Math.min(
                    heatStressFactor(
                      localWeather.tMaxC,
                      zoneStand.upperTempC ?? 32,
                    ),
                    frostStressFactor(localWeather.tMinC, 0),
                  ),
                  pestQuality: Math.max(0, Math.min(1, zonePest * zoneBlight)),
                  managementQuality: zoneRotation,
                  pollinationFactor: zonePollination,
                };
              },
            },
          ).map((zone) => [zone.id, zone]),
        );
        return {
          ...field,
          zones: field.zones.map((zone) => advancedZones.get(zone.id) ?? zone),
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
          active: frost,
          clock: context.completedClock,
        });
        inventory = frostExposure.lots;
        notices.push(...frostExposure.notices);
      }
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
      // Grid tick at the tail of the Agronomy slot: M/A/E update dirty chunks only;
      // Night closes q_day. No-op by reference for `standard`, so the legacy path is bit-identical.
      return applyGridTickToState(withInventory, seed, context.completedClock, {
        ...(options.gridWorld === undefined
          ? {}
          : { world: options.gridWorld }),
      });
    },
  };
}
