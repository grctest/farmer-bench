/** Harvest work-order completion, split from crop-completion.ts. */
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import {} from '../catalog/seed-populations.ts';
import {} from '../core/calendar.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { canonicalPollinationFactor } from './agronomy-field-weather.ts';
import {
  CROP_PROTECTION_LABELS,
  firstTankMixConflict,
  harvestAllowedOrdinal,
  subLabelRateOutcome,
  tankMixAntagonismEfficacyFactor,
} from './application-constraints.ts';
import {
  activePollinationContractColonyIds,
  effectiveHives,
  effectiveHivesForField,
  rentedHivesForField,
} from './bees.ts';
import { soybeanShatterBushelsPerAcre } from './calibrated-weather.ts';
import { calibrationOverdue } from './calibration.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import {
  applyFlowerHarvestCompletion,
  daysBeforeMaturityForStand,
  estimateHarvestMoisture,
  excessNitrogenHarvestOverlay,
  FALLBACK_SAFE_MOISTURE_PCT,
  fungicideSprayedAtHead,
  HARVEST_BASE_LOSS_PCT,
  HEAD_SPRAY_WINDOW_DAYS,
  harvestDelayDays,
  harvestTestWeightLbPerBu,
  hasOpenContractForCrop,
  latestCompletedPlantOrder,
  PLOW_REQUIRED_AFTER_CROPS,
  potatoBlightProtectantWindow,
  residueKgHaForHarvest,
  resolvedSeedGerminationPct,
  resolvedSeedLotForHarvest,
  STRAW_HARVEST_RECOVERY_FRACTION,
  STUBBLE_RESIDUE_FRACTION,
} from './crop-completion.ts';
import {} from './crop-haul.ts';
import { sprayRainWashoffFactorOverWindow } from './crop-interventions.ts';
import {
  barleyProteinPctFromNitrogen,
  chopStrawNutrientReturnKgHa,
  settleCropNutrientsAtHarvest,
} from './crop-nutrients.ts';
import {
  STRAW_BEDDING_CENTS_PER_KG,
  ZERO_NUTRIENT_UPTAKE,
} from './crop-operations.ts';
import { withPostingFieldId } from './crop-plan.ts';
import {
  beeHazardYieldFactor,
  binOccupancyBu,
  canolaShatterPct,
  dryBeanPodShatterLb,
  forageMaturityFeedFactor,
  fusariumTimingAdjustment,
  grainMoistureBandsForCrop,
  grainTestWeightBand,
  grainWeightLbPerBushel,
  harvestGradeForCrop,
  harvestQualityOverlay,
  maltingBarleyQuality,
  potatoBlightTimingAdjustment,
  pumpkinFrostInjuryPct,
  sclerotiniaTimingGrade,
  solanaceousSuccessorPressure,
} from './crop-quality.ts';
import {} from './crop-valuation.ts';
import { harvestFloweringHeatFactor } from './crop-zones.ts';
import {
  withStagedExposureAtHarvest,
  withWetHoldingClockAtHarvest,
} from './drying.ts';
import { droughtActiveForState } from './events.ts';
import {
  hasHistoryRecordForCropYear,
  historyForFieldZone,
  withFieldHistory,
  withFieldZoneHistories,
} from './field-history.ts';
import { isFlowerCropId } from './flower-contract.ts';
import {} from './flower-quality.ts';
import { WET_BALING_SEVERE_MOISTURE_PCT } from './forage-constants.ts';
import { worstGrade } from './grade-discounts.ts';
import {
  applyHarvestDowntime,
  boundMachineIdFor,
  clampHarvestLossPct,
  combineLossFromSettings,
  effectHeaderMismatch,
  harvestGerminationPctForBarley,
  harvestImplementMachineFor,
  harvestToInventory,
  isCombineHarvestCrop,
  rockIngestionOutcome,
  SPROUT_NO3_GRADE_PCT,
  SPROUT_SAMPLE_GRADE_PCT,
  sproutDamagePctForHarvest,
} from './harvest.ts';
import {
  consumeCustomCrewCoverage,
  handHarvestCrewCovered,
  harvestStarvationLossPct,
  STRAW_GRAZE_REMOVAL_FRACTION,
  settleUncoveredHandHarvest,
} from './harvest-logistics.ts';
import { moistureCoupledHarvestLossPct } from './harvest-moisture.ts';
import { upsertHarvestSummary } from './harvest-summary.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  COMBINE_ROTOR_LOSS_BASE_PCT,
  dayOrdinal,
  withRecomputedResale,
} from './machinery.ts';
import {
  CROP_SPRAY_WINDOWS,
  PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
  PEST_PROFILES,
  persistedProfileIdForGuild,
  pestCropValueCentsPerAcre,
  pestSettledValueFactor,
  pestSettlementEconomics,
  profileForCropState,
  sclerotiniaDiseasePressure,
} from './pests.ts';
import { frostBufferC, protectedYieldFactor } from './protected-cultivation.ts';
import { handHarvestLabourRequirementForCrop } from './scheduler/capacity.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import {
  applyNutrients,
  isStoneSensitiveCrop,
  limeStaleStatus,
  plantAvailableWaterFraction,
  stoneBruiseDockagePct,
  stoneDamageProbability,
  stoneDockageSensitivityForCrop,
  withOrganicMatter,
} from './soil.ts';
import {} from './soil-amendments.ts';
import {
  soilGradingQualityFactor,
  stoneBruiseRiskPct,
} from './soil-grading.ts';
import { latestAvailableSoilTest } from './soil-test.ts';
import { gridHarvestQualityFactorFor } from './spatial/grid-tick.ts';
import {
  pollinatorNoticeCoveredOrdinals,
  productMode,
  sprayEfficacyMultiplier,
} from './sprayer-hygiene.ts';
import type {} from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';
import {
  isRootWeightUnit,
  rootOccupancyCwt,
  rootQuantityCwt,
  storageCapacityAvailable,
} from './storage-logistics.ts';
import {
  CONTRACT_GATED_CROPS,
  contractSettlementDecision,
  ipBackedContractFactor,
  STANDING_SHATTER_MOISTURE_PCT,
  shatterLossFactor,
  standingShatterPct,
} from './timing-curves.ts';
import { droughtSeverityForState } from './water-rights.ts';
import {
  type DailyWeather,
  dailyWeather,
  fieldWeatherProfileForField,
  frostHarvestGate,
  weatherForField,
  weatherForRunDay,
} from './weather.ts';
import {
  birdDamagePctForExposure,
  wildlifeDamageRemainingForSpecies,
} from './wildlife.ts';
import { effectiveWorkWindowSmokeIndex } from './work-windows.ts';
import { workerSkillFactor } from './workforce.ts';
import {
  biologicalYield,
  diseaseSeverityYieldFactor,
  harvestedYield,
  lodgingPercentFromWeather,
} from './yield.ts';

/** One completed spray inside a stand's season, as harvest settlement reads it. */
export interface HarvestSprayRecord {
  readonly productId: string;
  readonly growthStageAtApplication?: string;
  readonly completedOrdinal: number;
  /** Applied rate share 0..1 against the label max, from the booked rate. */
  readonly rateShare?: number;
  /** Rain wash-off share 0..1 over the label rainfast window. */
  readonly washoffFactor?: number;
  /** True when an antagonistic tank-mix partner accompanied the pass. */
  readonly tankMixConflict?: boolean;
  /** Combined state-derived application quality 0..1 (rate, washoff, mix, stock). */
  readonly applicationQualityFactor?: number;
}

/**
 * Quantity loss a sugar-beet lift books when the bound harvester is not a
 * beet-scoped lifter. Purpose: defoliation is folded into the lift rather than
 * modelled as its own work-order kind, so this tare/breakage share is the
 * priced consequence of lifting beets with a general harvester. Owner: harvest
 * settlement. Sync: reported as `lifterBreakagePct` on the harvest result.
 */
export const SUGAR_BEET_LIFTER_BREAKAGE_PCT = 6;

/**
 * Live pre-harvest interval (PHI) clock for a field: the latest completed
 * spray's label PHI, expressed as the day harvest opens plus days remaining.
 * Same authority as the harvest completion gate; absent when no completed
 * spray leaves an open PHI window. Used by harvest booking and reads.
 */
export function fieldPhiClock(
  state: FarmState,
  field: FarmState['fields'][number],
):
  | {
      readonly productId: string;
      readonly phiDays: number;
      readonly opensYearIndex: number;
      readonly opensDay: number;
      readonly opensInDays: number;
    }
  | undefined {
  let latest:
    | {
        readonly productId: string;
        readonly phiDays: number;
        readonly opensOrdinal: number;
      }
    | undefined;
  for (const order of state.workOrders) {
    if (
      order.fieldId !== field.id ||
      order.operation !== 'spray' ||
      order.status !== 'complete' ||
      order.effectData?.kind !== 'spray_field' ||
      order.lastProgressTick === null ||
      order.lastProgressTick === undefined
    ) {
      continue;
    }
    const label = CROP_PROTECTION_LABELS[order.effectData.productId];
    if (label === undefined) continue;
    const appliedAt = clockAtTick(order.lastProgressTick);
    const opensOrdinal =
      appliedAt.yearIndex * 365 + appliedAt.day + label.phiDays;
    if (latest === undefined || opensOrdinal > latest.opensOrdinal) {
      latest = {
        productId: order.effectData.productId,
        phiDays: label.phiDays,
        opensOrdinal,
      };
    }
  }
  if (latest === undefined) return undefined;
  const todayOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const opensInDays = latest.opensOrdinal - todayOrdinal;
  if (opensInDays <= 0) return undefined;
  return {
    productId: latest.productId,
    phiDays: latest.phiDays,
    opensYearIndex: Math.floor(latest.opensOrdinal / 365),
    opensDay: latest.opensOrdinal % 365,
    opensInDays,
  };
}

/**
 * Completed sprays between stand planting and the harvest day.
 * Purpose: disease timing, protectant windows and bloom bee-hazard all read the
 * same spray list, so the zoned and whole-field paths can never disagree about
 * which applications count. Owner: harvest settlement; Sync: the window is
 * inclusive of the planting day and the harvest day.
 */
export function completedHarvestSprays(
  state: FarmState,
  fieldId: string,
  stand: { readonly plantingYear: number; readonly plantingDay: number },
  clock: SimClock,
  context?: {
    readonly seed?: string;
    readonly field?: FarmState['fields'][number];
  },
): HarvestSprayRecord[] {
  const standStartOrdinal = stand.plantingYear * 365 + stand.plantingDay;
  const harvestOrdinal = clock.yearIndex * 365 + clock.day;
  return state.workOrders.flatMap((past) => {
    const effectData = past.effectData;
    const completedTick = past.lastProgressTick;
    if (
      past.fieldId !== fieldId ||
      past.operation !== 'spray' ||
      past.status !== 'complete' ||
      effectData?.kind !== 'spray_field' ||
      typeof completedTick !== 'number' ||
      !Number.isSafeInteger(completedTick)
    ) {
      return [];
    }
    const applied = clockAtTick(completedTick);
    const completedOrdinal = applied.yearIndex * 365 + applied.day;
    if (
      completedOrdinal < standStartOrdinal ||
      completedOrdinal > harvestOrdinal
    ) {
      return [];
    }
    // Application quality: a cut-rate, rained-off or antagonistically
    // tank-mixed pass earns less protectant efficacy at harvest, matching the
    // completion-time efficacy model instead of crediting every in-window
    // fungicide at full dose.
    const label = CROP_PROTECTION_LABELS[effectData.productId];
    const rateLPerAcre = effectData.rateLPerAcre;
    const rateShare =
      label === undefined ||
      typeof rateLPerAcre !== 'number' ||
      !Number.isFinite(rateLPerAcre) ||
      rateLPerAcre <= 0
        ? 1
        : subLabelRateOutcome(rateLPerAcre, label.maxRateLPerAcre)
            .efficacyFactor;
    const washoffFactor =
      label === undefined || context?.seed === undefined
        ? 0
        : sprayRainWashoffFactorOverWindow({
            seed: context.seed,
            fieldId,
            day: applied.day,
            rainfastHours: label.rainfastHours ?? 6,
            ...(context.field === undefined
              ? {}
              : { profile: fieldWeatherProfileForField(context.field) }),
          });
    const tankMixConflict =
      firstTankMixConflict(effectData.productId, effectData.tankMixIds) !==
      null;
    const stockFactor = sprayEfficacyMultiplier(
      state,
      effectData.productId,
      fieldId,
      {
        ...clock,
        yearIndex: applied.yearIndex,
        day: applied.day,
      },
      effectData.sprayerMachineId ?? past.lastMachineId ?? undefined,
    );
    const applicationQualityFactor =
      Math.round(
        Math.max(
          0,
          Math.min(
            1,
            rateShare *
              (1 - washoffFactor) *
              (tankMixConflict ? tankMixAntagonismEfficacyFactor(true) : 1) *
              stockFactor,
          ),
        ) * 1000,
      ) / 1000;
    return [
      {
        productId: effectData.productId,
        ...(effectData.growthStageAtApplication === undefined
          ? {}
          : {
              growthStageAtApplication: effectData.growthStageAtApplication,
            }),
        completedOrdinal,
        rateShare: Math.round(rateShare * 1000) / 1000,
        washoffFactor: Math.round(washoffFactor * 1000) / 1000,
        tankMixConflict,
        applicationQualityFactor,
      },
    ];
  });
}

/**
 * Best head-stage fungicide application quality (0..1) among the sprays that
 * earn the Feekes 10.5.1 head-spray credit: rate share × rain wash-off
 * survival × tank-mix × stock efficacy, the same `applicationQualityFactor`
 * the spray completion settled. Zero when no head spray completed inside the
 * heading window. Purpose: post-application rain reaches the head-blight
 * settlement through the share of the deposit that survived the rainfast
 * window, not only through the booking-time gate. Owner: harvest settlement;
 * Sync: the window and stage tags are the ones `fungicideSprayedAtHead` reads.
 */
export function fungicideHeadSprayRetention(input: {
  readonly sprays: readonly HarvestSprayRecord[];
  readonly headingOrdinal?: number;
}): number {
  if (input.headingOrdinal === undefined) return 0;
  let best = 0;
  for (const spray of input.sprays) {
    if (productMode(spray.productId) !== 'fungicide') continue;
    const stage = spray.growthStageAtApplication?.toLowerCase() ?? '';
    const atHead =
      stage.includes('flower') ||
      stage.includes('heading') ||
      stage.includes('head') ||
      stage.includes('10.5.1') ||
      stage.includes('anthesis');
    if (!atHead) continue;
    if (
      Math.abs(spray.completedOrdinal - input.headingOrdinal) >
      HEAD_SPRAY_WINDOW_DAYS
    ) {
      continue;
    }
    best = Math.max(best, spray.applicationQualityFactor ?? 1);
  }
  return Math.max(0, Math.min(1, best));
}

/**
 * Harvest pollination factor from the same hive and weather authority as the
 * flowering tick. Root crops are capped at 1 because pollination cannot add
 * size to a lifted root.
 */
export function harvestPollinationValueFactor(input: {
  readonly state: FarmState;
  readonly fieldId: string;
  readonly cropId: string;
  readonly acres: number;
  readonly clock: SimClock;
  readonly weather: DailyWeather;
}): number {
  const foragingColonyIds = activePollinationContractColonyIds(
    input.state.apiaryContracts,
    input.clock.yearIndex,
    input.clock.day,
  );
  const droughtActive = droughtActiveForState(input.state, input.clock);
  const droughtSeverity = droughtActive
    ? droughtSeverityForState(input.state)
    : 0;
  const smokeIndex =
    effectiveWorkWindowSmokeIndex(input.state, input.clock.ticks) ?? 0;
  // Flowering heat is settled once through the stand's persisted grain-set
  // factor (harvestFloweringHeatFactor) on biological yield, so pollination
  // here prices hive service and bloom weather only and never double counts
  // the same hot-day loss.
  const raw = canonicalPollinationFactor({
    cropId: input.cropId,
    effectiveHives:
      effectiveHivesForField(input.state, input.fieldId, foragingColonyIds) +
      rentedHivesForField(
        input.state,
        input.fieldId,
        input.clock.yearIndex,
        input.clock.day,
      ),
    acres: input.acres,
    tMinC: input.weather.tMinC,
    tMaxC: input.weather.tMaxC,
    windMs: input.weather.windMs,
    precipMm: input.weather.precipMm,
    floweringHeatFactor: 1,
    smokeIndex,
    droughtSeverity,
  });
  return input.cropId === 'potato' || input.cropId === 'sugar_beet'
    ? Math.min(1, raw)
    : raw;
}

/**
 * Bloom-spray bee hazard: an insecticide completed while the crop flowered
 * with colonies foraging destroys part of the pollination the stand carries.
 */
export function harvestBeeHazardFactor(input: {
  readonly state: FarmState;
  readonly sprays: readonly HarvestSprayRecord[];
  readonly clock: SimClock;
  readonly fieldId?: string;
}): {
  readonly factor: number;
  readonly beeHazardLoss: boolean;
  readonly gradeCeiling?: string;
} {
  const bloomSprays = input.sprays.filter(
    (spray) =>
      productMode(spray.productId) === 'insecticide' &&
      spray.growthStageAtApplication?.toLowerCase() === 'flowering',
  );
  const bloomSpray = bloomSprays.length > 0;
  const foragingColonyIds = activePollinationContractColonyIds(
    input.state.apiaryContracts,
    input.clock.yearIndex,
    input.clock.day,
  );
  const coloniesForaging = input.state.apiary.some(
    (entry) =>
      entry.colony.population > 0 &&
      entry.colony.healthPct > 0 &&
      (foragingColonyIds.size === 0 || foragingColonyIds.has(entry.colony.id)),
  );
  const effectiveHivesExposed =
    (input.fieldId === undefined
      ? effectiveHives(input.state.apiary, foragingColonyIds)
      : effectiveHivesForField(input.state, input.fieldId, foragingColonyIds)) +
    (input.fieldId === undefined
      ? 0
      : rentedHivesForField(
          input.state,
          input.fieldId,
          input.clock.yearIndex,
          input.clock.day,
        ));
  const coordinated =
    input.fieldId !== undefined &&
    pollinatorNoticeCoveredOrdinals(
      input.state,
      input.fieldId,
      bloomSprays.map((spray) => spray.completedOrdinal),
    );
  const hazardExposed =
    bloomSpray && coloniesForaging && effectiveHivesExposed > 0;
  return {
    factor: beeHazardYieldFactor({
      sprayedAtBloom: bloomSpray,
      coloniesForaging,
      effectiveHives: effectiveHivesExposed,
      coordinated,
    }),
    beeHazardLoss: bloomSpray,
    ...(hazardExposed && !coordinated ? { gradeCeiling: 'US No. 2' } : {}),
  };
}

/**
 * Sclerotinia settlement for dry bean and sunflower: an unsprayed wet stand
 * loses the profile band, a label-compliant fungicide inside the flowering
 * window removes the published efficacy share, and a missed window caps grade.
 * Other crops settle neutral so a caller can always fold the result.
 */
export function sclerotiniaHarvestSettlement(input: {
  readonly cropId: string;
  readonly stand: {
    readonly predictedFloweringDay?: number;
    readonly plantingYear: number;
    readonly infectionPressure?: number;
    readonly leafWetnessHours?: number;
  };
  readonly sprays: readonly HarvestSprayRecord[];
}): {
  readonly diseaseFactor: number;
  readonly diseaseGrade: string | null;
  readonly diseasePressure: number;
  readonly sprayedProtectant: boolean;
} {
  if (
    input.cropId !== 'dry_bean' &&
    input.cropId !== 'sunflower' &&
    input.cropId !== 'canola'
  ) {
    return {
      diseaseFactor: 1,
      diseaseGrade: null,
      diseasePressure: 0,
      sprayedProtectant: false,
    };
  }
  const floweringOrdinal =
    input.stand.predictedFloweringDay === undefined
      ? undefined
      : input.stand.plantingYear * 365 + input.stand.predictedFloweringDay;
  const sclerotiniaWindow =
    (
      CROP_SPRAY_WINDOWS as Readonly<
        Record<string, (typeof CROP_SPRAY_WINDOWS)['dry_bean']>
      >
    )[input.cropId] ?? CROP_SPRAY_WINDOWS.dry_bean;
  const protectantSprays = input.sprays.filter(
    (spray) =>
      floweringOrdinal !== undefined &&
      productMode(spray.productId) === 'fungicide' &&
      spray.completedOrdinal >=
        floweringOrdinal - sclerotiniaWindow.startsBeforeFloweringDays &&
      spray.completedOrdinal <=
        floweringOrdinal + sclerotiniaWindow.endsAfterFloweringDays,
  );
  const sprayedProtectant = protectantSprays.length > 0;
  // Best-quality in-window pass sets the protectant efficacy: cut-rate,
  // washed-off or antagonistic tank mixes earn less than a full-label pass.
  const protectantQuality = protectantSprays.reduce(
    (best, spray) => Math.max(best, spray.applicationQualityFactor ?? 1),
    0,
  );
  const diseasePressure = sclerotiniaDiseasePressure({
    infectionPressure: input.stand.infectionPressure ?? null,
    leafWetnessHours: input.stand.leafWetnessHours ?? null,
  });
  const profile = PEST_PROFILES['dry_bean_sclerotinia'];
  const untreatedFactor = diseaseSeverityYieldFactor(
    diseasePressure,
    profile?.maxYieldLossPct,
  );
  const protectantEfficacy =
    (profile?.treatmentEfficacy ?? 0) *
    Math.max(0, Math.min(1, protectantQuality));
  const diseaseFactor = sprayedProtectant
    ? 1 - (1 - untreatedFactor) * (1 - protectantEfficacy)
    : untreatedFactor;
  let diseaseGrade: string | null = diseaseFactor < 0.92 ? 'US No. 2' : null;
  const timing = sclerotiniaTimingGrade({
    sprayedProtectant,
    diseasePressure,
    ...(profile?.maxYieldLossPct === undefined
      ? {}
      : { maxYieldLossPct: profile.maxYieldLossPct }),
  });
  if (
    timing.grade !== null &&
    (diseaseGrade === null || timing.grade === 'sample')
  ) {
    diseaseGrade = timing.grade;
  }
  return {
    diseaseFactor: Math.min(diseaseFactor, timing.valueFactor),
    diseaseGrade,
    diseasePressure,
    sprayedProtectant,
  };
}

/**
 * Malting-barley quality settlement shared by whole-field and zoned harvest.
 * Purpose: the N→protein response, germination debit, moisture spec and feed
 * fallback must price a barley lot identically regardless of field shape.
 * Owner: harvest settlement; Sync: both paths pass state-derived protein inputs
 * and seed germination, never caller-supplied grade or protein.
 */
export function maltingBarleyHarvestSettlement(input: {
  readonly cropId: string;
  readonly proteinInputs?: NonNullable<
    FarmState['fields'][number]['proteinInputs']
  >;
  /**
   * Soil N supplied when no N pass was recorded. Purpose: soil alone still
   * determines protein on an unfertilized barley lot, so a missing program
   * must not force feed when the soil N already lands in the malting band.
   */
  readonly soilNSupplyLbAc?: number;
  readonly harvestMoisturePct: number | null;
  readonly germinationPct: number;
  readonly cumulativeQuality: number;
}): {
  readonly factor: number;
  readonly grade: string | null;
  readonly proteinPct: number | undefined;
  readonly germinationPct: number | undefined;
} {
  if (input.cropId !== 'barley') {
    return {
      factor: 1,
      grade: null,
      proteinPct: undefined,
      germinationPct: undefined,
    };
  }
  let factor = 1;
  let grade: string | null = null;
  let proteinPct: number | undefined;
  const effectiveProteinInputs:
    | NonNullable<FarmState['fields'][number]['proteinInputs']>
    | undefined =
    input.proteinInputs ??
    (input.soilNSupplyLbAc !== undefined &&
    Number.isFinite(input.soilNSupplyLbAc)
      ? { nitrogenRateLbAc: 0, soilNSupplyLbAc: input.soilNSupplyLbAc }
      : undefined);
  if (effectiveProteinInputs !== undefined) {
    proteinPct =
      effectiveProteinInputs.proteinPct ??
      barleyProteinPctFromNitrogen({
        nitrogenRateLbAc: effectiveProteinInputs.nitrogenRateLbAc ?? 0,
        ...(effectiveProteinInputs.nitrogenTiming === undefined
          ? {}
          : { nitrogenTiming: effectiveProteinInputs.nitrogenTiming }),
        ...(effectiveProteinInputs.soilNSupplyLbAc === undefined
          ? {}
          : { soilNSupplyLbAc: effectiveProteinInputs.soilNSupplyLbAc }),
      });
    const malting = maltingBarleyQuality({
      proteinPct,
      moisturePct: input.harvestMoisturePct ?? 12,
      germinationPct: input.germinationPct,
      cumulativeQuality: input.cumulativeQuality,
    });
    factor = malting.valueFactor;
    grade = malting.grade;
  } else {
    // No protein spec on a malting-candidate lot: feed fallback, no premium.
    factor = 0.7;
    grade = 'feed';
  }
  return {
    factor,
    grade,
    proteinPct,
    germinationPct: input.germinationPct,
  };
}

/**
 * Calibrated shatter factor at harvest. Soybean follows the calibrated
 * moisture-shatter curve against the stand's own yield; every other grain uses
 * the generic delay/dryness curve. Produce and unknown-moisture lots shatter
 * nothing.
 */
export function harvestShatterFactor(input: {
  readonly cropId: string;
  readonly harvestMoisturePct: number | null;
  readonly daysDelayed: number;
  readonly biologicalYieldPerAcre: number;
  readonly isProduceHarvest: boolean;
  /** Standing shatter already accrued on the mature stand, percent. */
  readonly standingShatterPct?: number;
}): number {
  if (input.harvestMoisturePct === null || input.isProduceHarvest) return 1;
  // One shatter authority: the standing loss the agent already saw (or the
  // delay-derived accrual when no stand record exists) is applied here, and
  // only the incremental dryness premium on top of the base delay rate is
  // added so the base is never double-counted.
  const standingPct = Math.max(
    input.standingShatterPct ?? 0,
    standingShatterPct(input.daysDelayed),
  );
  const standingFactor = 1 - Math.min(100, standingPct) / 100;
  if (input.cropId === 'soybean') {
    // The calibrated soybean curve prices dryness (below the 11% threshold);
    // standing shatter is the separate delayed-harvest accrual on the mature
    // stand, so the two compose without re-charging the same loss.
    const moistureFactor = Math.max(
      0.5,
      1 -
        Math.min(
          0.5,
          soybeanShatterBushelsPerAcre(input.harvestMoisturePct) /
            Math.max(1, input.biologicalYieldPerAcre),
        ),
    );
    return moistureFactor * standingFactor;
  }
  const totalFactor = shatterLossFactor(
    input.harvestMoisturePct,
    input.daysDelayed,
  );
  const baseFactor = shatterLossFactor(
    STANDING_SHATTER_MOISTURE_PCT,
    input.daysDelayed,
  );
  const drynessRatio = baseFactor > 0 ? totalFactor / baseFactor : 1;
  return Math.max(0, standingFactor * drynessRatio);
}

export function withHarvestHistoryOncePerCropYear<
  T extends {
    readonly fieldHistory?: readonly {
      readonly cropId: string;
      readonly yearIndex: number;
      readonly yieldPerAcre?: number;
    }[];
  } & Pick<FarmState['fields'][number], 'id' | 'zones' | 'zoneHistories'>,
>(field: T, cropId: string, yearIndex: number, yieldPerAcre: number): T {
  const next: T = hasHistoryRecordForCropYear(
    field.fieldHistory,
    cropId,
    yearIndex,
  )
    ? {
        ...field,
        fieldHistory: (field.fieldHistory ?? []).map((record) =>
          record.cropId === cropId && record.yearIndex === yearIndex
            ? { ...record, yieldPerAcre }
            : record,
        ),
      }
    : withFieldHistory(field, cropId, yearIndex, yieldPerAcre);
  const zones = field.zones ?? [];
  if (zones.length === 0) return next;
  // A whole-field harvest must not leave the per-zone series a season behind:
  // mirror the same crop-year into every zone through the shared zone writer,
  // then restore the authoritative field-level series.
  const mirrored = withFieldZoneHistories(
    next,
    zones.map((zone) => ({
      zoneId: zone.id,
      history: [
        ...historyForFieldZone(next.zoneHistories, zone.id).filter(
          (entry) =>
            !(entry.cropId === cropId && entry.yearIndex === yearIndex),
        ),
        { cropId, yearIndex, yieldPerAcre },
      ],
    })),
  );
  return { ...mirrored, fieldHistory: next.fieldHistory };
}

/** Applies a completed harvest work order (including cover termination). */
function applyHarvestFieldChanges(
  state: FarmState,
  field: FarmState['fields'][number],
  fieldIndex: number,
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
  crop: CropCatalog['crops'][number],
  completedClock: SimClock,
  creditedSoil: FarmState['fields'][number]['soil'],
  harvestResidueKgHa: number,
  recoveredStrawKg: number,
  harvestedYieldPerAcre: number,
): FarmState['fields'] {
  const carriedResidueKgHa =
    (field.residueKgHa ?? 0) * 0.2 +
    Math.max(
      0,
      harvestResidueKgHa -
        (recoveredStrawKg > 0 && field.acres > 0
          ? (recoveredStrawKg * 2.47105) / field.acres
          : 0),
    );
  // root-crop harvest sets the plough-required flag; skipping
  // the inversion pass before the next crop costs stand health at planting.
  const setsPlowFlag =
    PLOW_REQUIRED_AFTER_CROPS.has(crop.id) &&
    stand.valuation?.kind !== 'perennial';
  const fields = [...state.fields];
  if (stand.valuation?.kind === 'perennial') {
    const { strawFate: _strawFate, ...perennialField } = field;
    fields[fieldIndex] = withHarvestHistoryOncePerCropYear(
      {
        ...perennialField,
        soil: creditedSoil,
        residueKgHa: carriedResidueKgHa,
        cropStand: {
          ...stand,
          stage: 'planted',
          gddAccrued: 0,
          dailyQuality: 1,
          cumulativeQuality: 1,
          biologicalYieldPerAcre: 0,
          soilNutrientUptakeKgHa: ZERO_NUTRIENT_UPTAKE,
          qualityAccumulator: null,
          qualityHistory: [],
          cutIndex: (stand.cutIndex ?? 0) + 1,
          cutsThisYear:
            (stand.cutsYearIndex === completedClock.yearIndex
              ? (stand.cutsThisYear ?? 0)
              : 0) + 1,
          cutsYearIndex: completedClock.yearIndex,
        },
      },
      crop.id,
      completedClock.yearIndex,
      harvestedYieldPerAcre,
    );
  } else {
    const {
      cropStand: _cropStand,
      proteinInputs: _proteinInputs,
      strawFate: _strawFate,
      ...harvestedField
    } = field;
    fields[fieldIndex] = withHarvestHistoryOncePerCropYear(
      {
        ...harvestedField,
        soil: creditedSoil,
        residueKgHa: carriedResidueKgHa,
        ...(setsPlowFlag
          ? {
              plowRequiredNext: true,
              plowRequiredSinceYearIndex: completedClock.yearIndex,
              plowRequiredSinceDay: completedClock.day,
            }
          : {}),
      },
      crop.id,
      completedClock.yearIndex,
      harvestedYieldPerAcre,
    );
  }
  return fields;
}

function postHarvestLedger(
  state: FarmState,
  order: WorkOrderState,
  field: FarmState['fields'][number],
  crop: CropCatalog['crops'][number],
  completedClock: SimClock,
  seed: string | undefined,
  rockOutcome: ReturnType<typeof rockIngestionOutcome>,
  machinery: FarmState['machinery'],
  recoveredStrawKg: number,
  stoneTrapEngaged: boolean,
): {
  readonly ledger: FarmState['ledger'];
  readonly machinery: FarmState['machinery'];
  readonly strawLot: {
    readonly id: string;
    readonly productId: string;
    readonly quantity: number;
    readonly unit: string;
    readonly valueCents: number;
  } | null;
} {
  let ledger = state.ledger;
  let nextMachinery = machinery;
  const harvestedMachineId = boundMachineIdFor(order);
  // A trailed lifter's pickup/web is the part that meets the stones, not the
  // tractor it is hitched to: resolve the bound implement when one exists and
  // fall back to the power unit for a self-propelled combine.
  const stoneDamageMachineId =
    harvestImplementMachineFor(order, machinery.machines)?.machineId ??
    harvestedMachineId;
  if (
    !stoneTrapEngaged &&
    isStoneSensitiveCrop(crop.id) &&
    (field.stoneLoad ?? 0) > 0
  ) {
    const damageProb = stoneDamageProbability(field.stoneLoad);
    const roll = uniform(
      seed ?? 'farmbench',
      'stones.damage',
      completedClock.day,
      rngPhaseCoordinate(
        completedClock.yearIndex,
        'harvest',
        'field',
        field.id,
      ),
      0,
    );
    if (roll < damageProb) {
      const repairCents = 8_500 * Math.max(1, field.stoneLoad ?? 1);
      const beforeStone = ledger.postings.length;
      ledger = withPostingFieldId(
        postLedgerEntry(
          ledger,
          completedClock,
          `Harvester stone damage (${order.id})`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: repairCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: repairCents,
            },
          ],
        ),
        beforeStone,
        field.id,
      );
      // A stone strike is a real machine condition loss, not just a cash bill:
      // route it through the canonical condition-write seam so resale/NAV and
      // `breakdownHazard` move with the damaged unit.
      const lossPct = Math.min(
        6,
        Math.max(1, 2 * Math.max(1, field.stoneLoad ?? 1)),
      );
      const damagedMachines = machinery.machines.map((machine) =>
        machine.machineId === stoneDamageMachineId
          ? withRecomputedResale(machine, machine.condition - lossPct)
          : machine,
      );
      // The repair bill is real downtime too: a stone strike keeps the
      // damaged lifter in the shop until the next day's machinery pass.
      nextMachinery = {
        ...machinery,
        machines: applyHarvestDowntime(
          damagedMachines,
          stoneDamageMachineId,
          completedClock.ticks,
          1,
        ),
      };
    }
  }
  if (rockOutcome.damageCostCents > 0) {
    const repairCents = rockOutcome.damageCostCents;
    const beforeRock = ledger.postings.length;
    ledger = withPostingFieldId(
      postLedgerEntry(
        ledger,
        completedClock,
        `Rock ingestion repair (${order.id})`,
        [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: repairCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: repairCents },
        ],
      ),
      beforeRock,
      field.id,
    );
  }
  const strawLot =
    recoveredStrawKg > 0
      ? {
          id: `L-${order.id}-STRAW`,
          productId: 'straw-bedding',
          quantity: recoveredStrawKg,
          unit: 'kg',
          valueCents: recoveredStrawKg * STRAW_BEDDING_CENTS_PER_KG,
          incomePostedStamp: null,
        }
      : null;
  return { ledger, machinery: nextMachinery, strawLot };
}

// @lat: [[crops#Crops and soil#Yield and harvest#Harvest summaries]]
/**
 * True when a mature grain stand has exceeding grain but no free bin capacity.
 * Purpose: the storage gate must evaluate the stand itself, not rely on the
 * order having been appended to `state.workOrders`, so synthetic contractor
 * work orders cannot bypass `BIN_FULL`. Owner: harvest settlement.
 */
export function harvestBinCapacityBlock(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly crop: CropCatalog['crops'][number];
  readonly zoneId?: string;
}): {
  readonly expectedLotBushels: number;
  readonly availableBinBushels: number;
} | null {
  const stand = input.field.cropStand;
  if (stand === undefined || stand.stage !== 'mature') return null;
  const gridFactor = gridHarvestQualityFactorFor(
    input.state,
    input.field.id,
    input.zoneId,
  );
  const adjustedStand =
    gridFactor === 1
      ? stand
      : {
          ...stand,
          cumulativeQuality: Math.max(
            0,
            Math.min(1, stand.cumulativeQuality * gridFactor),
          ),
          ...(stand.biologicalYieldPerAcre === undefined
            ? {}
            : {
                biologicalYieldPerAcre:
                  stand.biologicalYieldPerAcre * gridFactor,
              }),
        };
  const floweringHeatFactor = harvestFloweringHeatFactor(adjustedStand);
  const hailYieldFactor = Math.max(
    0,
    Math.min(1, adjustedStand.hailYieldFactor ?? 1),
  );
  const biologicalYieldPerAcre =
    biologicalYield(
      adjustedStand.yieldPotentialPerAcre,
      adjustedStand.cumulativeQuality,
    ) *
    floweringHeatFactor *
    hailYieldFactor;
  const grainBushelWeight = grainWeightLbPerBushel(input.crop.id);
  const expectedLotBushels =
    adjustedStand.yieldUnit === 'bu'
      ? biologicalYieldPerAcre * input.field.acres
      : grainBushelWeight === undefined
        ? null
        : (biologicalYieldPerAcre * input.field.acres) / grainBushelWeight;
  if (expectedLotBushels === null || expectedLotBushels <= 0) return null;
  const bushelStructures = input.state.structures.filter(
    (structure) => structure.capacityUnit === 'bu',
  );
  if (bushelStructures.length === 0) return null;
  const availableBinBushels = bushelStructures.reduce(
    (total, structure) =>
      total +
      storageCapacityAvailable(
        binOccupancyBu(input.state.inventory, structure.id),
        structure.capacity,
      ),
    0,
  );
  if (availableBinBushels > 0) return null;
  return { expectedLotBushels, availableBinBushels };
}

/**
 * True when a mature root-weight stand (sugar beet, potato) has roots to lift
 * but every clamp of its capacity unit is already full. Purpose: the clamp is
 * the root-crop buffer, so a full clamp blocks the lift instead of stranding
 * outdoor roots that take frost loss. Owner: harvest settlement. Sync:
 * mirrors `harvestBinCapacityBlock` and reads the same capacity authority
 * (`rootQuantityCwt` / `storageCapacityAvailable`). A farm with no clamp yet
 * keeps the `store_root_crop` auto-create path, so this returns null there.
 */
export function harvestRootClampCapacityBlock(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly crop: CropCatalog['crops'][number];
  readonly zoneId?: string;
}): {
  readonly expectedLotQuantity: number;
  readonly availableClampQuantity: number;
  readonly clampUnit: string;
} | null {
  const stand = input.field.cropStand;
  if (stand === undefined || stand.stage !== 'mature') return null;
  const unit = stand.yieldUnit;
  if (!isRootWeightUnit(unit)) return null;
  const gridFactor = gridHarvestQualityFactorFor(
    input.state,
    input.field.id,
    input.zoneId,
  );
  const adjustedStand =
    gridFactor === 1
      ? stand
      : {
          ...stand,
          cumulativeQuality: Math.max(
            0,
            Math.min(1, stand.cumulativeQuality * gridFactor),
          ),
          ...(stand.biologicalYieldPerAcre === undefined
            ? {}
            : {
                biologicalYieldPerAcre:
                  stand.biologicalYieldPerAcre * gridFactor,
              }),
        };
  const biologicalYieldPerAcre =
    biologicalYield(
      adjustedStand.yieldPotentialPerAcre,
      adjustedStand.cumulativeQuality,
    ) *
    harvestFloweringHeatFactor(adjustedStand) *
    Math.max(0, Math.min(1, adjustedStand.hailYieldFactor ?? 1));
  const expectedLotQuantity = Math.round(
    biologicalYieldPerAcre * input.field.acres,
  );
  if (expectedLotQuantity <= 0) return null;
  const rootStructures = input.state.structures.filter(
    (structure) => structure.capacityUnit === unit,
  );
  if (rootStructures.length === 0) return null;
  const availableClampCwt = rootStructures.reduce(
    (total, structure) =>
      total +
      storageCapacityAvailable(
        rootOccupancyCwt(input.state.inventory, structure.id),
        rootQuantityCwt(structure.capacity, structure.capacityUnit),
      ),
    0,
  );
  if (availableClampCwt > 0) return null;
  return {
    expectedLotQuantity,
    availableClampQuantity: 0,
    clampUnit: unit,
  };
}

/**
 * Four-day pre-cut rain fraction on alfalfa curing hay (1.0 = 30 mm).
 * Purpose: one rain-damage authority for the whole-field and zoned harvest
 * paths so a zoned cut cannot silently grade as rain-free.
 */
export function alfalfaPreCutRainDamagePct(
  seed: string | undefined,
  day: number,
): number {
  return Math.min(
    1,
    Array.from({ length: 4 }, (_, index) => {
      const targetDay = ((((day - index - 1) % 365) + 365) % 365) + 1;
      return dailyWeather(seed ?? 'farmbench', targetDay).precipMm;
    }).reduce((total, mm) => total + mm, 0) / 30,
  );
}

// @lat: [[crops#Crops and soil#Yield and harvest#Harvest summaries]]
export function applyHarvestCompletion(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<WorkOrderEffectData, { readonly kind: 'harvest_crop' }>,
  field: FarmState['fields'][number],
  fieldIndex: number,
  crop: CropCatalog['crops'][number],
  completedClock: SimClock,
  grainHandling: GrainHandlingCatalog | undefined,
  seed: string | undefined,
  rockTrapEngagedArg?: boolean,
): FarmState {
  if (!Number.isFinite(field.acres) || field.acres <= 0) {
    throw new TypeError(
      `harvest work order ${order.id} requires a positive field area`,
    );
  }
  if (
    order.operation !== 'harvest' ||
    order.acres !== field.acres ||
    field.cropStand?.cropId !== crop.id
  ) {
    throw new TypeError(`harvest work order ${order.id} cannot be applied`);
  }
  const rawStand = field.cropStand;
  const isCoverTermination =
    crop.id === 'cover_mix' ||
    (crop.yield_ceiling === null && crop.base_price === null);
  if (isCoverTermination) {
    // Cover crops are terminated, not harvested: clear the stand and credit
    // soil nitrogen from the catalog N credit (lb/ac -> kg/ha). Roots also
    // relieve compaction and add a small organic-matter bump.
    const creditLbAc = crop.nitrogen_credit_lb_ac ?? 0;
    const creditKgHa = creditLbAc * 1.12085;
    const fields = [...state.fields];
    const {
      cropStand: _removed,
      proteinInputs: _proteinInputs,
      ...cleared
    } = field;
    const limed = withOrganicMatter(field.soil, 0.03);
    fields[fieldIndex] = {
      ...cleared,
      // The credit is split half nitrate / half ammonium, so the total N pool
      // still equals nitrate + ammonium (the soil invariant).
      soil: {
        ...limed,
        nitrogenKgHa: field.soil.nitrogenKgHa + creditKgHa,
        nitrateNitrogenKgHa:
          (field.soil.nitrateNitrogenKgHa ?? 0) + creditKgHa * 0.5,
        ammoniumNitrogenKgHa:
          (field.soil.ammoniumNitrogenKgHa ?? 0) + creditKgHa * 0.5,
      },
      compaction: (field.compaction ?? 0) * 0.7,
    };
    return { ...state, fields };
  }
  if (isFlowerCropId(crop.id)) {
    return applyFlowerHarvestCompletion(
      state,
      order,
      field,
      fieldIndex,
      crop,
      completedClock,
    );
  }
  if (rawStand.stage !== 'mature') {
    throw new TypeError(
      `harvest work order ${order.id} completed before maturity`,
    );
  }
  if (crop.base_price === null || crop.base_price.unit !== rawStand.yieldUnit) {
    throw new TypeError(`crop ${crop.id} has no compatible reference price`);
  }
  // Canonical grid truth enters settlement here: the zone's season q_day
  // residual is a quality multiplier on both realized yield and the graded
  // value factor. Standard runs have no gridQuality seam, so factor 1 returns
  // the original stand.
  const gridFactor = gridHarvestQualityFactorFor(state, field.id, order.zoneId);
  const stand =
    gridFactor === 1
      ? rawStand
      : {
          ...rawStand,
          cumulativeQuality: Math.max(
            0,
            Math.min(1, rawStand.cumulativeQuality * gridFactor),
          ),
          ...(rawStand.biologicalYieldPerAcre === undefined
            ? {}
            : {
                biologicalYieldPerAcre:
                  rawStand.biologicalYieldPerAcre * gridFactor,
              }),
        };

  const floweringHeatFactor = harvestFloweringHeatFactor(stand);
  const hailYieldFactor = Math.max(0, Math.min(1, stand.hailYieldFactor ?? 1));
  // Pollination reaches pounds through the stand's accumulated
  // biologicalYieldPerAcre (the flowering tick folds the hive factor into
  // growth). Fall back to the cumulative-quality yield for a stand that was
  // never ticked (synthetic fixtures) so existing behaviour holds.
  const biologicalYieldPerAcre =
    (stand.biologicalYieldPerAcre !== undefined &&
    stand.biologicalYieldPerAcre > 0
      ? stand.biologicalYieldPerAcre
      : biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)) *
    floweringHeatFactor *
    hailYieldFactor;
  // BIN_FULL: a grain lot must have somewhere to go, checked before moisture/grading
  // work: a full bin leaves stand, ledger and inventory untouched and requeues the order.
  const binCapacityBlock = harvestBinCapacityBlock({
    state,
    field,
    crop,
    ...(order.zoneId === undefined ? {} : { zoneId: order.zoneId }),
  });
  const bushelStructures = state.structures.filter(
    (structure) => structure.capacityUnit === 'bu',
  );
  const availableBinBushels = bushelStructures.reduce(
    (total, structure) =>
      total +
      storageCapacityAvailable(
        binOccupancyBu(state.inventory, structure.id),
        structure.capacity,
      ),
    0,
  );
  if (
    binCapacityBlock !== null &&
    state.workOrders.some((candidate) => candidate.id === order.id)
  ) {
    const binFullNotice = {
      id: `NOTICE-BIN-FULL-${order.id}-${completedClock.yearIndex}-${completedClock.day}`,
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'BIN_FULL',
      message:
        `Harvest ${order.id} on ${field.id} needs ${Math.ceil(binCapacityBlock.expectedLotBushels)} bu but no bin capacity remains; ` +
        'use sell_spot to free space or build_structure to add a bin; order queued with the stand intact',
      enablingTool: 'sell_spot',
      alsoConsider: 'build_structure',
    };
    return {
      ...state,
      workOrders: state.workOrders.map((candidate) =>
        candidate.id === order.id
          ? {
              ...candidate,
              status: 'queued' as const,
              machineId: null,
              operatorId: null,
              pausedReason: 'BIN_FULL',
              pausedDay: completedClock.day,
              pausedYearIndex: completedClock.yearIndex,
            }
          : candidate,
      ),
      notices: [...state.notices, binFullNotice],
    };
  }
  // CLAMP_FULL: a root lot needs a clamp to go into, checked before grading
  // work: a full clamp leaves stand, ledger and inventory untouched and
  // requeues the order, mirroring the grain BIN_FULL path.
  const clampCapacityBlock = harvestRootClampCapacityBlock({
    state,
    field,
    crop,
    ...(order.zoneId === undefined ? {} : { zoneId: order.zoneId }),
  });
  if (
    clampCapacityBlock !== null &&
    state.workOrders.some((candidate) => candidate.id === order.id)
  ) {
    const clampFullNotice = {
      id: `NOTICE-CLAMP-FULL-${order.id}-${completedClock.yearIndex}-${completedClock.day}`,
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'CLAMP_FULL',
      message:
        `Harvest ${order.id} on ${field.id} needs about ${clampCapacityBlock.expectedLotQuantity} ${clampCapacityBlock.clampUnit} of clamp space but every clamp is full; ` +
        'build_root_storage to add a clamp or sell_spot to ship a stored lot; order queued with the stand intact',
      enablingTool: 'build_root_storage',
      alsoConsider: 'sell_spot',
    };
    return {
      ...state,
      workOrders: state.workOrders.map((candidate) =>
        candidate.id === order.id
          ? {
              ...candidate,
              status: 'queued' as const,
              machineId: null,
              operatorId: null,
              pausedReason: 'CLAMP_FULL',
              pausedDay: completedClock.day,
              pausedYearIndex: completedClock.yearIndex,
            }
          : candidate,
      ),
      notices: [...state.notices, clampFullNotice],
    };
  }
  const handlingProfile = grainHandling?.profiles.find(
    (profile) =>
      profile.crop_id === crop.id ||
      (crop.id === 'corn_early' && profile.crop_id === 'corn'),
  );
  const resolvedProfile = fieldWeatherProfileForField(field);
  const explicitDrydownRate = (
    field as FarmState['fields'][number] & {
      readonly microclimate?: { readonly drydownRatePctPerDay?: number };
    }
  ).microclimate?.drydownRatePctPerDay;
  const drydownRateOverride =
    explicitDrydownRate !== undefined
      ? explicitDrydownRate
      : (resolvedProfile.drydownRatePctPerDay ?? 0) > 0
        ? resolvedProfile.drydownRatePctPerDay
        : undefined;
  const harvestMoisturePct = estimateHarvestMoisture(
    stand,
    handlingProfile,
    completedClock,
    seed,
    drydownRateOverride,
    state.climate,
    field,
  );
  const overNOverlay = excessNitrogenHarvestOverlay({
    cropId: crop.id,
    soilNitrogenKgHa: field.soil.nitrogenKgHa,
    soilUptakeNitrogenKgHa: stand.soilNutrientUptakeKgHa?.nitrogenKgHa,
  });
  // Excess N delays drydown; the lot stores the uplifted moisture so the wet
  // clock and downstream moisture dock price the delayed maturity.
  const settledHarvestMoisturePct =
    harvestMoisturePct === null
      ? null
      : Math.round(
          Math.min(100, harvestMoisturePct + overNOverlay.moistureUpliftPct) *
            100,
        ) / 100;
  const daysDelayed = harvestDelayDays(stand, completedClock);
  if (
    handlingProfile?.handling_class === 'hay' &&
    settledHarvestMoisturePct !== null &&
    settledHarvestMoisturePct >= WET_BALING_SEVERE_MOISTURE_PCT
  ) {
    throw new RangeError(
      `WET_BALING_COMBUSTION_RISK: harvest moisture ${settledHarvestMoisturePct}% is at or above ${WET_BALING_SEVERE_MOISTURE_PCT}%`,
    );
  }
  const rainDamagePct =
    crop.id === 'alfalfa'
      ? alfalfaPreCutRainDamagePct(seed, completedClock.day)
      : 0;
  const isProduceHarvest = handlingProfile?.handling_class === 'produce';
  // Pumpkin frost fruit-injury: count sub -1 C nights in the fortnight before
  // the cut from the seeded weather path, never from a caller claim.
  const frostNightsBelowMinusOne =
    crop.id === 'pumpkin'
      ? Array.from({ length: 14 }, (_, index) => {
          const day =
            ((((completedClock.day - index - 1) % 365) + 365) % 365) + 1;
          return dailyWeather(seed ?? 'farmbench', day).tMinC;
        }).filter((tMinC) => tMinC < -1).length
      : 0;
  // Wet/delay handling loss stays generic; dry shatter is disabled here and
  // priced through the single calibrated curve below to avoid double-counting.
  // Produce fruit water is not grain moisture: a high fruit-water reading is
  // priced by the immature grade in harvestQualityOverlay, not a bushel dock.
  const harvestLossPct =
    harvestMoisturePct === null || isProduceHarvest
      ? 0
      : moistureCoupledHarvestLossPct({
          moisturePct: harvestMoisturePct,
          safeMoisturePct:
            handlingProfile?.safe_storage_moisture_pct?.max ??
            FALLBACK_SAFE_MOISTURE_PCT,
          dryShatterMoisturePct: 0,
          daysDelayed,
          baseLossPct: HARVEST_BASE_LOSS_PCT,
        });
  const calibratedShatterFactor = harvestShatterFactor({
    cropId: crop.id,
    harvestMoisturePct,
    daysDelayed,
    biologicalYieldPerAcre,
    isProduceHarvest,
    ...(stand.shatterPct === undefined
      ? {}
      : { standingShatterPct: stand.shatterPct }),
  });
  const shatterLossPct = (1 - calibratedShatterFactor) * 100;
  const harvestedYieldPerAcre =
    harvestedYield(
      biologicalYieldPerAcre,
      (1 - harvestLossPct / 100) * calibratedShatterFactor,
      1,
      { fieldHistory: field.fieldHistory, cropId: crop.id },
    ) * protectedYieldFactor(field);
  const nutrientSettlement = settleCropNutrientsAtHarvest({
    soil: field.soil,
    cropId: crop.id,
    soilUptakeKgHa: stand.soilNutrientUptakeKgHa ?? ZERO_NUTRIENT_UPTAKE,
    harvestedYieldPerAcre,
    yieldUnit: stand.yieldUnit,
    ...(stand.fixedNitrogenKgHa === undefined
      ? {}
      : { fixedNitrogenKgHa: stand.fixedNitrogenKgHa }),
  });
  // SB-01: the legume N credit is the fixed nitrogen the harvest settlement
  // returns after export, settled once inside `settleCropNutrientsAtHarvest`
  // from the season's tracked fixation — never a flat minted add.
  const legumeCreditKgHa = nutrientSettlement.fixedNitrogenCreditKgHa;
  const creditedSoil = nutrientSettlement.soil;
  // PHI residue check: harvesting inside a spray's pre-harvest interval
  // downgrades the lot to sample grade (dockage at settlement) and records
  // a label violation for the inspection lottery. Free will, priced.
  let phiViolated = false;
  const harvestOrdinal = completedClock.yearIndex * 365 + completedClock.day;
  for (const past of state.workOrders) {
    if (
      past.fieldId !== field.id ||
      past.operation !== 'spray' ||
      past.status !== 'complete' ||
      past.effectData?.kind !== 'spray_field' ||
      past.lastProgressTick === null
    ) {
      continue;
    }
    const label = CROP_PROTECTION_LABELS[past.effectData.productId];
    if (label === undefined) continue;
    const appliedAt = clockAtTick(past.lastProgressTick);
    const appliedOrdinal = appliedAt.yearIndex * 365 + appliedAt.day;
    const daysSince = harvestOrdinal - appliedOrdinal;
    // One PHI authority: the ordinal variant handles a window that crosses the
    // crop-year boundary instead of re-deriving the comparison here.
    if (
      daysSince >= 0 &&
      !harvestAllowedOrdinal(appliedOrdinal, label.phiDays, harvestOrdinal)
    ) {
      phiViolated = true;
      break;
    }
  }
  const harvestMachineId = boundMachineIdFor(order);
  const harvestMachine =
    harvestImplementMachineFor(order, state.machinery.machines) ??
    state.machinery.machines.find(
      (machine) => machine.machineId === harvestMachineId,
    );
  const daysBeforeMaturity =
    crop.id === 'potato' || crop.id === 'corn' || crop.id === 'corn_early'
      ? daysBeforeMaturityForStand(stand)
      : 0;
  const potatoStoneStatePct = stoneBruiseRiskPct(field.stoneLoad, crop.id);
  const quality = harvestQualityOverlay({
    cropId: crop.id,
    stand,
    field,
    daysDelayed,
    yearIndex: completedClock.yearIndex,
    day: completedClock.day,
    harvestMoisturePct,
    rainDamagePct,
    daysBeforeMaturity,
    ...(crop.id === 'potato'
      ? {
          ...(harvestMachine?.equipmentId === undefined
            ? {}
            : { diggerTypeId: harvestMachine.equipmentId }),
          stoneStatePct: potatoStoneStatePct,
        }
      : {}),
    ...(crop.id === 'pumpkin' && frostNightsBelowMinusOne > 0
      ? { frostNightsBelowMinusOne }
      : {}),
  });
  const pumpkinFrostInjury =
    crop.id === 'pumpkin'
      ? pumpkinFrostInjuryPct({
          cropId: crop.id,
          frostNightsBelowMinusOne,
        })
      : 0;
  // stones are priced. Root crops lifted from stony ground suffer bruise
  // dockage; small-grain headers take a gentler curve. The picker pass
  // (not the roller) prevents it.
  const stoneLoad = isStoneSensitiveCrop(crop.id) ? field.stoneLoad : undefined;
  const stoneDockage =
    stoneLoad === undefined
      ? 0
      : stoneBruiseDockagePct(stoneLoad) *
        stoneDockageSensitivityForCrop(crop.id);
  const latestSoilTest = latestAvailableSoilTest(
    field.soilTests,
    completedClock,
  )?.availableAt;
  const gradingFactor = soilGradingQualityFactor({
    soilClass: undefined,
    compaction: field.compaction ?? 0,
    ...(field.deepCompaction === undefined
      ? {}
      : { deepCompaction: field.deepCompaction }),
    ...(field.rootingDepthCm === undefined
      ? {}
      : { rootingDepthCm: field.rootingDepthCm }),
    stoneLoad,
    cropId: crop.id,
    ...(field.lime?.status === undefined
      ? {}
      : {
          lime: limeStaleStatus({
            status: field.lime.status,
            ...(field.lime.appliedYearIndex === undefined
              ? {}
              : { appliedYearIndex: field.lime.appliedYearIndex }),
            ...(field.lime.appliedDay === undefined
              ? {}
              : { appliedDay: field.lime.appliedDay }),
            ...(latestSoilTest === undefined
              ? {}
              : {
                  lastSoilTestYearIndex: latestSoilTest.yearIndex,
                  lastSoilTestDay: latestSoilTest.day,
                }),
            clockYearIndex: completedClock.yearIndex,
            clockDay: completedClock.day,
          }),
        }),
    waterFilledPoreSpace: plantAvailableWaterFraction(field.soil),
    saturation: field.soil.saturation,
  });
  // One shared contract decision for valuation and the sale gate: strict
  // contract crops book the fallback value and disclose that a sale will be
  // refused NO_CONTRACT until a signed open buyer exists.
  const contractDecision = contractSettlementDecision(
    crop.id,
    hasOpenContractForCrop(state, crop.id),
  );
  const settlementMode = contractDecision.settlementMode;
  const contractFactor =
    contractDecision.factor *
    ipBackedContractFactor(
      crop.id,
      field.specialtyIdentity?.programmeId,
      hasOpenContractForCrop(state, crop.id),
    );
  // malting N→protein wiring. The recorded N program feeds
  // maltingBarleyQuality; over-fed barley fails spec and settles as feed.
  // missing protein spec rejects the malting claim to feed. The same helper
  // prices the zoned barley path, so the two can never drift.
  const harvestSeedLot = resolvedSeedLotForHarvest(state, field.id);
  const harvestWeather = dailyWeather(seed ?? 'farmbench', completedClock.day);
  const harvestSeedGerminationPct = resolvedSeedGerminationPct(
    harvestSeedLot,
    completedClock,
  );
  // Harvest germination is harvest-time grain truth for barley: a late/wet
  // harvest loses germination energy even when the planted seed was sound.
  const harvestGerminationPct =
    crop.id === 'barley'
      ? harvestGerminationPctForBarley({
          seedGerminationPct: harvestSeedGerminationPct,
          daysDelayed,
          rainMm: harvestWeather.precipMm,
          sproutDamagePct: sproutDamagePctForHarvest({
            moisturePct: harvestMoisturePct,
            daysDelayed,
            rainMm: harvestWeather.precipMm,
          }),
        })
      : harvestSeedGerminationPct;
  const harvestProteinInputs =
    field.proteinInputs?.yearIndex === undefined ||
    field.proteinInputs.yearIndex === completedClock.yearIndex
      ? field.proteinInputs
      : undefined;
  const malting = maltingBarleyHarvestSettlement({
    cropId: crop.id,
    ...(harvestProteinInputs === undefined
      ? field.soil.nitrogenKgHa === undefined
        ? {}
        : {
            soilNSupplyLbAc:
              Math.round((field.soil.nitrogenKgHa / 1.12085) * 10) / 10,
          }
      : { proteinInputs: harvestProteinInputs }),
    harvestMoisturePct,
    germinationPct: harvestGerminationPct,
    cumulativeQuality: stand.cumulativeQuality,
  });
  // DON/fusarium refusal reaches the lot below: the head-blight disease
  // block stamps donRiskPct on the lot (sample at every outlet through
  // effectiveGradeForLot) and forces this malting grade to feed.
  let maltingFactor = malting.factor;
  let maltingGrade = malting.grade;
  const maltingProteinPct = malting.proteinPct;
  const oilseedLbPerBu = grainWeightLbPerBushel(crop.id);
  // The live settlement is the single authority for combine loss: the calibration clock
  // decides base rotor loss, and a contractor combine must declare itself or skip that loss.
  const contractorCombine =
    effectData.kind === 'harvest_crop' && effectData.contractorCombine === true;
  const isCombine =
    (contractorCombine && isCombineHarvestCrop(crop.id)) ||
    (harvestMachine !== undefined &&
      (harvestMachine.equipmentId?.includes('combine') === true ||
        harvestMachine.combineSettings !== undefined ||
        harvestMachine.calibrationDays?.['combine'] !== undefined));
  const baseRotorLossPct =
    isCombine &&
    calibrationOverdue(
      'combine',
      harvestMachine?.calibrationDays?.['combine'],
      dayOrdinal(completedClock.yearIndex, completedClock.day),
    )
      ? COMBINE_ROTOR_LOSS_BASE_PCT
      : 0;
  // A lodged/tangled stand is a header condition, not a combine setting: the
  // persisted stand lodging (written by the agronomy tick) is authoritative;
  // fall back to the cut day's weather only when no stand value exists.
  const cutWeather = dailyWeather(seed ?? 'farmbench', completedClock.day);
  const weatherLodgingPct = lodgingPercentFromWeather({
    windMs: cutWeather.windMs,
    precipMm: cutWeather.precipMm,
    cropId: crop.id,
    stage: 'mature',
    ...(field.soil.nitrogenKgHa === undefined
      ? {}
      : { nitrogenKgHa: field.soil.nitrogenKgHa }),
  });
  const lodgingPct = field.cropStand?.lodgingPct ?? weatherLodgingPct;
  // Rotor loss and cracked-grain dockage are grain-combine physics: a trailed
  // root lifter has no concave, so caller-supplied combine settings cannot
  // invent a haircut on its lot.
  const combineLoss = isCombine
    ? combineLossFromSettings(
        {
          ...(harvestMachine?.combineSettings ?? {}),
          ...effectData,
          lodgingPct,
        },
        // Combine dockage is a per-bushel formula; an oilseed's catalog price
        // is per pound, so convert on the published test-weight basis first.
        oilseedLbPerBu === undefined
          ? crop.base_price.amount_cents
          : Math.round(crop.base_price.amount_cents * oilseedLbPerBu),
      )
    : { rotorLossPct: 0, crackedGrainPct: 0, dockageCentsPerBu: 0 };
  const rotorLossPct = Math.min(
    25,
    combineLoss.rotorLossPct + baseRotorLossPct,
  );
  const combineQuantityFactor = 1 - rotorLossPct / 100;
  // Dockage is priced per bushel; oilseed lots are denominated per pound, so
  // convert back onto the lot's unit before deducting from the per-unit value.
  const dockageCentsPerUnit =
    oilseedLbPerBu === undefined
      ? combineLoss.dockageCentsPerBu
      : Math.round(combineLoss.dockageCentsPerBu / oilseedLbPerBu);
  const rockTrapEngaged =
    // A contractor combine carries its own rock protection; the farm must
    // not be billed for the contractor's rotor damage (CCH-M13).
    harvestMachineId === 'CONTRACTOR' ||
    (effectData.rockTrapEngaged ??
      rockTrapEngagedArg ??
      harvestMachine?.rockTrap?.engaged ??
      false);
  // Rotor ingestion is combine physics: a trailed root lifter has no rotor,
  // so only a combine harvest (combine crop or combine-bound machine) can
  // swallow rock. Root-lifter stone damage stays on the seeded stones.damage roll.
  const rockIngestionHarvest = isCombineHarvestCrop(crop.id) || isCombine;
  const rockOutcome = rockIngestionOutcome({
    trapEngaged: rockTrapEngaged,
    rockPresent: rockIngestionHarvest && (field.stoneLoad ?? 0) > 0,
  });
  let machinery = {
    ...state.machinery,
    machines: applyHarvestDowntime(
      state.machinery.machines,
      harvestMachineId,
      completedClock.ticks,
      rockOutcome.downtimeDays,
    ),
  };
  // disease-timing economics reuse the grade path. Head timing
  // on wheat/barley, protectant windows on potato, bloom bee-hazard losses.
  let diseaseFactor = 1;
  let diseaseGrade: string | null = null;
  let sprayedAtHead = false;
  let sprayedProtectant = false;
  let diseasePressure = 0;
  let donRiskPct: number | undefined;
  let fusariumRejected = false;
  let beeHazardLoss = false;
  let beeHazardGrade: string | null = null;
  {
    const completedSprays = completedHarvestSprays(
      state,
      field.id,
      stand,
      completedClock,
      { ...(seed === undefined ? {} : { seed }), field },
    );
    // The profile's own infection pressure (`diseaseInfectionPressure`, 320
    // GDD / 10 h leaf wetness for potato late blight) is the single authority
    // for harvest blight grading; the legacy `cropQuality.blightPressure`
    // record is only a fallback for states that carry no profile pressure.
    const blightPressure = Math.max(
      0,
      Math.min(
        1,
        Math.max(
          stand.infectionPressure ??
            field.cropQuality?.peakBlightPressure ??
            field.cropQuality?.blightPressure ??
            Math.max(0, 1 - stand.cumulativeQuality),
          // Solanaceous host schedule: a recent solanaceous predecessor lifts
          // field blight pressure for the next potato even before symptoms.
          crop.id === 'potato'
            ? solanaceousSuccessorPressure(field.fieldHistory) * 0.5
            : 0,
        ),
      ),
    );
    if (crop.id === 'winter_wheat' || crop.id === 'barley') {
      // Only a fungicide booked at the head stage inside the heading window
      // earns the Feekes 10.5.1 protection factor.
      const headingOrdinal =
        stand.predictedFloweringDay === undefined
          ? undefined
          : stand.plantingYear * 365 + stand.predictedFloweringDay;
      sprayedAtHead = fungicideSprayedAtHead({
        sprays: completedSprays,
        ...(headingOrdinal === undefined ? {} : { headingOrdinal }),
      });
      // A head spray that was cut-rate, tank-mixed against or rained off only
      // keeps the share of its deposit that survived the rainfast window.
      const headSprayRetention = fungicideHeadSprayRetention({
        sprays: completedSprays,
        ...(headingOrdinal === undefined ? {} : { headingOrdinal }),
      });
      // Pressure is the persisted humidity/leaf-wetness truth, not a generic
      // quality proxy: dry heads stay clean, wet heads reach the profile gate.
      const fusariumProfile = PEST_PROFILES['fusarium_head_blight'];
      const wetnessShare =
        stand.leafWetnessHours === undefined
          ? 1
          : Math.max(
              0,
              Math.min(
                1,
                stand.leafWetnessHours /
                  Math.max(1, fusariumProfile?.leafWetnessThresholdHours ?? 15),
              ),
            );
      diseasePressure = Math.max(
        0,
        Math.min(1, (stand.infectionPressure ?? 0) * wetnessShare),
      );
      const timing = fusariumTimingAdjustment({
        cropId: crop.id,
        sprayedAtHead,
        diseasePressure,
        ...(sprayedAtHead ? { headSprayRetention } : {}),
      });
      diseaseFactor = timing.valueFactor;
      diseaseGrade = timing.grade;
      if (diseasePressure > 0) {
        donRiskPct = Math.round(diseasePressure * 100);
      }
      if (crop.id === 'barley') {
        // An unsprayed high-pressure head-blight window is a hard DON
        // rejection: it overrides the protein-derived malting grade so no
        // later outlet can pay the malting premium on a toxin-risk lot.
        fusariumRejected = timing.grade === 'sample';
      }
    } else if (crop.id === 'potato') {
      const settledDiseaseId = persistedProfileIdForGuild(
        field.cropQuality?.settledPestProfileId,
        'disease',
        crop.id,
      );
      const settledDisease =
        settledDiseaseId === undefined
          ? undefined
          : PEST_PROFILES[settledDiseaseId];
      if (
        settledDisease?.provisional === true &&
        (stand.infectionPressure ?? 0) > 0
      ) {
        // Provisional PVY/blackleg loss uses the same linear severity band as
        // other disease profiles, priced on the profile's own published loss
        // factor rather than the late-blight timing model.
        diseasePressure = Math.max(
          0,
          Math.min(1, stand.infectionPressure ?? 0),
        );
        diseaseFactor = diseaseSeverityYieldFactor(
          diseasePressure,
          settledDisease.maxYieldLossPct,
        );
        diseaseGrade = diseaseFactor < 0.92 ? 'US No. 2' : null;
      } else {
        const blightTiming = potatoBlightProtectantWindow({
          sprays: completedSprays,
          ...(stand.predictedFloweringDay === undefined
            ? {}
            : {
                floweringOrdinal:
                  stand.plantingYear * 365 + stand.predictedFloweringDay,
              }),
          blightPressure,
        });
        sprayedProtectant = blightTiming.sprayedProtectant;
        diseasePressure = blightPressure;
        const timing = potatoBlightTimingAdjustment({
          sprayedProtectant,
          blightPressure,
          sprayDayOrdinal: blightTiming.sprayDayOrdinal,
          pressureWindowStartDay: blightTiming.pressureWindowStartDay,
          pressureWindowEndDay: blightTiming.pressureWindowEndDay,
        });
        diseaseFactor = timing.valueFactor;
        if (timing.grade === 'sample' || timing.grade === 'US No. 2') {
          diseaseGrade = timing.grade;
        }
      }
    } else if (
      (crop.id === 'corn' ||
        crop.id === 'corn_early' ||
        crop.id === 'soybean') &&
      (stand.infectionPressure ?? 0) > 0
    ) {
      // Humidity-driven leaf-wetness infection now reaches the lot for the
      // persona's corn/soybean crops, graded by the profile's published loss.
      diseasePressure = Math.max(0, Math.min(1, stand.infectionPressure ?? 0));
      const persistedDiseaseProfileId = persistedProfileIdForGuild(
        field.cropQuality?.settledPestProfileId,
        'disease',
        crop.id,
      );
      // Settlement prices the season's disease loss regardless of the harvest
      // day's stage, so the harvest-day stage gate is not applied here.
      const candidate = profileForCropState(
        crop.id,
        { weeds: 0, insects: 0, disease: diseasePressure },
        persistedDiseaseProfileId === undefined
          ? {}
          : { persistedProfileId: persistedDiseaseProfileId },
      );
      const profile = candidate?.kind === 'disease' ? candidate : undefined;
      diseaseFactor = diseaseSeverityYieldFactor(
        diseasePressure,
        profile?.maxYieldLossPct,
      );
      diseaseGrade = diseaseFactor < 0.92 ? 'US No. 2' : null;
    } else if (
      crop.id === 'dry_bean' ||
      crop.id === 'sunflower' ||
      crop.id === 'canola'
    ) {
      const sclerotinia = sclerotiniaHarvestSettlement({
        cropId: crop.id,
        stand,
        sprays: completedSprays,
      });
      sprayedProtectant = sclerotinia.sprayedProtectant;
      diseasePressure = sclerotinia.diseasePressure;
      diseaseFactor = sclerotinia.diseaseFactor;
      diseaseGrade = sclerotinia.diseaseGrade;
    }
    if (fusariumRejected) {
      maltingGrade = 'feed';
      maltingFactor = Math.min(maltingFactor, 0.7);
    }
    const beeHazard = harvestBeeHazardFactor({
      state,
      sprays: completedSprays,
      clock: completedClock,
      fieldId: field.id,
    });
    beeHazardLoss = beeHazard.beeHazardLoss;
    beeHazardGrade = beeHazard.gradeCeiling ?? null;
    diseaseFactor *= beeHazard.factor;
  }
  // Exposure-driven harvest losses, all state-derived and bounded: bird damage,
  // canola/dry-bean shatter, bruising and sugar-beet tare. No caller label clears them.
  const nettingRemaining =
    crop.id === 'sunflower'
      ? 1 - wildlifeDamageRemainingForSpecies(field, 'crow', completedClock)
      : 0;
  const birdDamagePct = clampHarvestLossPct(
    crop.id === 'sunflower'
      ? Math.max(
          stand.birdDamagePct ?? 0,
          birdDamagePctForExposure({
            cropId: crop.id,
            daysPastMaturity: daysDelayed,
            nettingRemaining,
          }),
        )
      : 0,
  );
  const canolaShatter = canolaShatterPct({
    cropId: crop.id,
    daysDelayed,
    wetNights: Math.round((stand.leafWetnessHours ?? 0) / 12),
  });
  const dryBeanShatterLbTotal = dryBeanPodShatterLb({
    cropId: crop.id,
    harvestDay: completedClock.day,
    acres: field.acres,
  });
  // Dry-bean splits and foreign material are produced at the harvest harp:
  // tight cylinder/fan cracking drives the split share, a mismatched header
  // shells/pods, and an un-trapped rock ingestion drags soil into the tank.
  // The refusal/dock gates read only lot-carried values, so the producer is
  // the combine configuration plus the header/rock truth of this cut.
  const headerMismatched = effectHeaderMismatch(effectData);
  const dryBeanSplitsPct =
    crop.id === 'dry_bean'
      ? Math.min(
          100,
          Math.round(combineLoss.crackedGrainPct * 1000) / 10 +
            (headerMismatched ? 6 : 0),
        )
      : 0;
  const dryBeanForeignMaterialPct =
    crop.id === 'dry_bean'
      ? Math.min(
          100,
          (headerMismatched ? 4 : 0) +
            (rockOutcome.damageCostCents > 0 ? 6 : 0),
        )
      : 0;
  const stoneBruiseRisk = stoneBruiseRiskPct(field.stoneLoad, crop.id);
  // A non-potato-scoped digger (a combine header, a generic lifter) bruises
  // tubers: the same 8-point handling penalty the overlay grades on.
  const diggerBruiseBonus =
    crop.id === 'potato' &&
    harvestMachine?.equipmentId !== undefined &&
    !harvestMachine.equipmentId.includes('potato')
      ? 8
      : 0;
  const bruisePct = clampHarvestLossPct(
    crop.id === 'potato' || crop.id === 'pumpkin'
      ? 2 + stoneBruiseRisk + diggerBruiseBonus + (daysDelayed > 7 ? 2 : 0)
      : 0,
  );
  // Defoliation is folded into the lift (no separate work-order kind in the
  // order schema), so the priced scope-reject variant applies: a sugar-beet
  // lift without a beet lifter prices the published tare/breakage base on the
  // persisted lot.
  const lifterScoped =
    harvestMachine?.equipmentId?.includes('beet') === true ||
    harvestMachine?.equipmentId?.includes('lifter') === true;
  const lifterBreakagePct =
    crop.id === 'sugar_beet' && !lifterScoped
      ? SUGAR_BEET_LIFTER_BREAKAGE_PCT
      : 0;
  // Pumpkin frost quantity is already folded by the harvest overlay's produce
  // branch; the exposure factor carries only bird/shatter/breakage here.
  const exposureQuantityFactor =
    (1 - birdDamagePct / 100) *
    (1 - canolaShatter / 100) *
    (1 - lifterBreakagePct / 100);
  // Grade ceilings from the same exposure truth (worse-wins with disease).
  const birdGrade =
    crop.id === 'sunflower' && birdDamagePct >= 20 ? 'US No. 2' : null;
  const shatterGrade =
    crop.id === 'canola' && canolaShatter >= 20 ? 'US No. 2' : null;
  const bruiseGrade =
    crop.id === 'potato'
      ? bruisePct >= 25
        ? 'sample'
        : bruisePct >= 10
          ? 'US No. 2'
          : null
      : null;
  const exposureGrade = birdGrade ?? shatterGrade ?? bruiseGrade ?? null;
  const combinedGrade =
    exposureGrade !== null &&
    (diseaseGrade === null || exposureGrade === 'sample')
      ? exposureGrade
      : (diseaseGrade ?? exposureGrade);
  // forage maturity to feed value. Late alfalfa cuts trade
  // tonnage for stemmy low-value hay through the reserve quality path.
  let forageFactor = 1;
  if (crop.id === 'alfalfa') {
    forageFactor = forageMaturityFeedFactor({
      daysDelayed,
      cumulativeQuality: stand.cumulativeQuality,
      standAgeYears: completedClock.yearIndex - stand.plantingYear + 1,
    });
  }
  const storedFrostRisk =
    effectData.kind === 'harvest_crop'
      ? Math.max(0, Math.min(0.5, effectData.frostQualityRisk ?? 0))
      : 0;
  // A frost between booking and completion must still settle: re-run the
  // harvest frost gate against the completion-day field forecast and keep the
  // worse of the booked risk and the completion risk (FR-05).
  const completionFrostGate = frostHarvestGate({
    cropId: crop.id,
    forecastMinC: weatherForField({
      seed: seed ?? 'farmbench',
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      yearIndex: completedClock.yearIndex,
      day: completedClock.day,
      fieldId: field.id,
      profile: fieldWeatherProfileForField(field),
    }).tMinC,
    protectedBufferC: frostBufferC(field),
  });
  const completionFrostRisk = completionFrostGate.gated
    ? completionFrostGate.qualityRisk
    : 0;
  const frostQualityRisk =
    effectData.kind === 'harvest_crop'
      ? Math.max(
          0,
          Math.min(0.5, Math.max(storedFrostRisk, completionFrostRisk)),
        )
      : 0;
  const frostFactor = 1 - frostQualityRisk;
  // Pollination at harvest reads the same field-resolved, regime-aware weather
  // as the flowering gate; the regional daily weather above still prices
  // moisture and sprout damage at this harvest.
  const harvestPollinationWeather = weatherForField({
    seed: seed ?? 'farmbench',
    ...(state.climate === undefined ? {} : { climate: state.climate }),
    yearIndex: completedClock.yearIndex,
    day: completedClock.day,
    fieldId: field.id,
    profile: fieldWeatherProfileForField(field),
    regional: weatherForRunDay({
      seed: seed ?? 'farmbench',
      climate: state.climate,
      yearIndex: completedClock.yearIndex,
      day: completedClock.day,
    }),
  });
  const harvestPollination = harvestPollinationValueFactor({
    state,
    fieldId: field.id,
    cropId: crop.id,
    acres: field.acres,
    clock: completedClock,
    weather: harvestPollinationWeather,
  });
  // Wet wheat and soybean germinate in the field: the damage is derived from
  // realized moisture, delay and rain at this harvest, never from a caller
  // claim.
  const sproutDamagePct =
    crop.id === 'winter_wheat' || crop.id === 'soybean'
      ? sproutDamagePctForHarvest({
          moisturePct: harvestMoisturePct,
          daysDelayed,
          rainMm: harvestWeather.precipMm,
        })
      : 0;
  const sproutGrade =
    sproutDamagePct >= SPROUT_SAMPLE_GRADE_PCT
      ? 'sprout_damaged'
      : sproutDamagePct >= SPROUT_NO3_GRADE_PCT
        ? 'US No. 3'
        : null;
  const sproutFactor = 1 - Math.min(0.25, (sproutDamagePct / 100) * 2);
  // A persisted profile only prices the guild it belongs to: when disease
  // pressure is present, a weed/insect stamp cannot shadow the disease block.
  const persistedSettlementProfileId =
    diseasePressure > 0
      ? persistedProfileIdForGuild(
          field.cropQuality?.settledPestProfileId,
          'disease',
          crop.id,
        )
      : field.cropQuality?.settledPestProfileId;
  const settlementProfile =
    diseasePressure > 0
      ? profileForCropState(
          crop.id,
          { weeds: 0, insects: 0, disease: diseasePressure },
          persistedSettlementProfileId === undefined
            ? {}
            : { persistedProfileId: persistedSettlementProfileId },
        )
      : profileForCropState(
          crop.id,
          { weeds: 0, insects: 0, disease: diseasePressure },
          {
            ...(stand.stage === undefined ? {} : { stage: stand.stage }),
            ...(persistedSettlementProfileId === undefined
              ? {}
              : { persistedProfileId: persistedSettlementProfileId }),
          },
        );
  // The settled profile's own pressure prices the lot: disease profiles read
  // the leaf-wetness infection pressure, while insect and weed profiles read
  // the pressure their own guild stamped at Night. A dry-season insect
  // outbreak therefore still prices the lot instead of falling back to the
  // disease channel.
  const settledPestPressure =
    settlementProfile === undefined
      ? 0
      : settlementProfile.kind === 'disease'
        ? diseasePressure
        : Math.max(
            0,
            Math.min(1, field.cropQuality?.settledPestPressure ?? 0),
          );
  const pestValueFactor =
    settlementProfile === undefined ||
    settlementProfile.kind === 'disease' ||
    settledPestPressure <= 0
      ? 1
      : pestSettledValueFactor({
          profile: settlementProfile,
          pressure: settledPestPressure,
        });
  const settledValueFactor =
    quality.valueFactor *
    gradingFactor *
    contractFactor *
    maltingFactor *
    diseaseFactor *
    forageFactor *
    frostFactor *
    sproutFactor *
    overNOverlay.valueFactor *
    harvestPollination *
    pestValueFactor *
    workerSkillFactor(state, order.operatorId, order.operation);
  const crackedDowngrade = combineLoss.crackedGrainPct > 0.08 ? 'sample' : null;
  // One realized test-weight measurement drives both grade bands and the lot's value.
  // Root lots publish no bushel weight, so `null` is persisted, not a spurious 56 lb/bu.
  const testWeightBand = grainTestWeightBand(crop.id, stand.cumulativeQuality);
  const realizedTestWeight = harvestTestWeightLbPerBu(
    crop.id,
    stand.yieldUnit,
    stand.cumulativeQuality,
  );
  const pestEconomics =
    settlementProfile === undefined || settledPestPressure <= 0
      ? undefined
      : pestSettlementEconomics({
          profile: settlementProfile,
          pressure: settledPestPressure,
          cropValueCentsPerAcre:
            pestCropValueCentsPerAcre(crop) ??
            PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
        });
  // Planted variety and field programme stamped on the lot at harvest: the
  // settle path derives passedSpec solely from persisted gates plus this
  // lot-carried truth, ignoring caller grade/programme/passedSpec.
  const plantOrderForHarvest = latestCompletedPlantOrder(state, field.id);
  const plantedVarietyId =
    plantOrderForHarvest?.effectData?.kind === 'plant_crop'
      ? (plantOrderForHarvest.effectData.varietyId ?? null)
      : null;
  const plantedSeedLotId =
    plantOrderForHarvest?.effectData?.kind === 'plant_crop'
      ? (plantOrderForHarvest.effectData.seedLotId ?? null)
      : null;
  // Starvation is the grain-cart lever: a harvest order whose assigned cart
  // capacity falls short of the combine's throughput loses the derived share of
  // the settled lot. No cart assignment means the legacy no-loss path.
  const starvationLossPct = harvestStarvationLossPct(state, order.id);
  const strawFate = field.strawFate;
  const baseLot = harvestToInventory({
    id: `L-${order.id}`,
    cropId: crop.id,
    fieldId: field.id,
    ...(handlingProfile?.handling_class === undefined
      ? {}
      : { handlingClass: handlingProfile.handling_class }),
    basePriceCentsPerUnit: crop.base_price?.amount_cents ?? null,
    ...(plantedVarietyId === null ? {} : { varietyId: plantedVarietyId }),
    ...(plantedSeedLotId === null ? {} : { seedLotId: plantedSeedLotId }),
    ...(field.specialtyIdentity?.programmeId === undefined
      ? {}
      : { programmeId: field.specialtyIdentity.programmeId }),
    ...(bruisePct <= 0 ? {} : { bruisePct }),
    ...(birdDamagePct <= 0 ? {} : { birdDamagePct }),
    ...(crop.id === 'barley' ? { germinationPct: harvestGerminationPct } : {}),
    ...(crop.id === 'potato'
      ? {
          ...(harvestMachine?.equipmentId === undefined
            ? {}
            : { diggerTypeId: harvestMachine.equipmentId }),
          stoneStatePct: potatoStoneStatePct,
        }
      : {}),
    harvestedQuantity: Math.max(
      0,
      Math.round(
        harvestedYieldPerAcre *
          field.acres *
          quality.quantityFactor *
          combineQuantityFactor *
          exposureQuantityFactor *
          (1 - starvationLossPct / 100),
      ) - dryBeanShatterLbTotal,
    ),
    headerMismatch: effectHeaderMismatch(effectData),
    combineLossApplied: true,
    forageUse: effectData.use === 'forage',
    forageDaysDelayed: daysDelayed,
    forageRainedOn: harvestWeather.precipMm > 0,
    ...(sproutDamagePct > 0 ? { sproutDamagePct } : {}),
    ...(donRiskPct === undefined ? {} : { donRiskPct }),
    ...(dryBeanSplitsPct > 0 ? { splitsPct: dryBeanSplitsPct } : {}),
    ...(dryBeanForeignMaterialPct > 0
      ? { foreignMaterialPct: dryBeanForeignMaterialPct }
      : {}),
    ...(crop.id === 'barley' ? { fusariumRejected } : {}),
    unit: stand.yieldUnit,
    moisturePct: settledHarvestMoisturePct,
    grainTemperatureC:
      Math.round(((harvestWeather.tMinC + harvestWeather.tMaxC) / 2) * 10) / 10,
    // The realized per-crop test weight is stored on the lot and used for the
    // grade bands; readGrainLotQuality exposes it to downstream tools. Root
    // weight units publish no test weight, so the lot stays null / advisory-free.
    testWeight: realizedTestWeight,
    grade: phiViolated
      ? 'sample'
      : worstGrade([
          crackedDowngrade,
          maltingGrade,
          combinedGrade,
          sproutGrade,
          quality.grade,
          beeHazardGrade,
          harvestMoisturePct === null
            ? null
            : harvestGradeForCrop({
                cropId: crop.id,
                moisturePct: harvestMoisturePct,
                testWeightLbPerBu: testWeightBand.testWeightLbPerBu,
                gradeCeilingPct: grainMoistureBandsForCrop(crop.id)
                  .gradeCeilingPct,
                minTestWeightLbPerBu: testWeightBand.minTestWeightLbPerBu,
              }),
        ]),
    valueCentsPerUnit: Math.max(
      0,
      Math.round(crop.base_price.amount_cents * settledValueFactor) -
        dockageCentsPerUnit,
    ),
    ...(crop.flags.includes('root_crop') ? { settledValueFactor } : {}),
    harvestReport: {
      yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
      biologicalYieldPerAcre,
      pollinationFactor: harvestPollination,
      floweringHeatFactor,
      floweringHeatLossPct: Math.round((1 - floweringHeatFactor) * 1000) / 10,
      harvestedYieldPerAcre: harvestedYieldPerAcre * combineQuantityFactor,
      cumulativeDailyQuality: stand.cumulativeQuality,
      qualityHistory: stand.qualityHistory,
      harvestYearIndex: completedClock.yearIndex,
      ...(CONTRACT_GATED_CROPS.has(crop.id)
        ? {
            contractSettlementMode: settlementMode,
            contractFactor,
            contractSaleMode: contractDecision.saleMode,
            saleRequiresSignedBuyer: contractDecision.saleRequiresSignedBuyer,
          }
        : {}),
      ...(rotorLossPct > 0 ? { rotorLossPct } : {}),
      ...(stoneLoad === undefined
        ? {}
        : { stoneLoad, ...(stoneDockage > 0 ? { stoneDockage } : {}) }),
      soilClassMultiplier: stand.soilClassMultiplier,
      ...(combineLoss.crackedGrainPct > 0
        ? { crackedGrainPct: combineLoss.crackedGrainPct }
        : {}),
      ...(dockageCentsPerUnit > 0
        ? { dockageCentsPerBu: combineLoss.dockageCentsPerBu }
        : {}),
      ...(crop.id === 'alfalfa'
        ? { forageFeedFactor: forageFactor, rainDamagePct }
        : {}),
      ...(maltingProteinPct === undefined
        ? {}
        : { proteinPct: maltingProteinPct }),
      ...(phiViolated ? { phiViolated: true } : {}),
      ...(sproutDamagePct > 0 ? { sproutDamagePct } : {}),
      ...(crop.id === 'barley'
        ? { germinationPct: harvestGerminationPct }
        : {}),
      ...(crop.id === 'winter_wheat' || crop.id === 'barley'
        ? { sprayedAtHead, diseasePressure }
        : {}),
      ...(crop.id === 'potato' ? { sprayedProtectant, diseasePressure } : {}),
      ...(crop.id === 'potato' ? { earlyLiftDays: daysBeforeMaturity } : {}),
      ...(crop.id === 'dry_bean' || crop.id === 'sunflower'
        ? { diseasePressure, sprayedProtectant }
        : {}),
      ...(plantedVarietyId === null ? {} : { varietyId: plantedVarietyId }),
      ...(field.specialtyIdentity?.programmeId === undefined
        ? {}
        : { programmeId: field.specialtyIdentity.programmeId }),
      ...(bruisePct <= 0 ? {} : { bruisePct }),
      ...(birdDamagePct <= 0 ? {} : { birdDamagePct }),
      ...(pumpkinFrostInjury <= 0
        ? {}
        : { frostInjuryPct: pumpkinFrostInjury }),
      ...(dryBeanShatterLbTotal <= 0
        ? {}
        : { dryBeanShatterLb: dryBeanShatterLbTotal }),
      ...(lifterBreakagePct <= 0 ? {} : { lifterBreakagePct }),
      ...(crop.id === 'potato'
        ? {
            solanaceousPressure:
              Math.round(
                solanaceousSuccessorPressure(field.fieldHistory) * 100,
              ) / 100,
          }
        : {}),
      ...(overNOverlay.moistureUpliftPct > 0
        ? {
            excessNitrogenMoistureUpliftPct: overNOverlay.moistureUpliftPct,
          }
        : {}),
      ...(beeHazardLoss ? { beeHazardLoss: true } : {}),
      ...(starvationLossPct > 0 ? { starvationLossPct } : {}),
      ...(strawFate === undefined ? {} : { strawFate }),
      ...(rockOutcome.downtimeDays > 0
        ? { rockIngestionDowntimeDays: rockOutcome.downtimeDays }
        : {}),
      ...(shatterLossPct > 0
        ? {
            shatterLossPct: Math.round(shatterLossPct * 100) / 100,
            shatterFactor: Math.round(calibratedShatterFactor * 1000) / 1000,
          }
        : {}),
      daysDelayed,
      ...(stand.shatterPct === undefined
        ? {}
        : { standingShatterPct: stand.shatterPct }),
      ...(stand.floweringHotDays === undefined
        ? {}
        : { floweringHotDays: stand.floweringHotDays }),
      ...(legumeCreditKgHa > 0
        ? {
            nitrogenCreditKgHa: Math.round(legumeCreditKgHa * 100) / 100,
            nitrogenCreditSource: crop.id,
          }
        : {}),
      ...(stand.crustLossPct === undefined
        ? {}
        : {
            crustLossPct: stand.crustLossPct,
            ...(stand.emergedPlantsPerAcre === undefined
              ? {}
              : { emergedPlantsPerAcre: stand.emergedPlantsPerAcre }),
            replantRecommended: stand.replantRecommended === true,
          }),
      ...(stand.infectionPressure === undefined
        ? {}
        : { infectionPressure: stand.infectionPressure }),
      ...(stand.soilLostKgHa === undefined
        ? {}
        : { soilLostKgHa: stand.soilLostKgHa }),
      ...(field.compaction === undefined
        ? {}
        : { compactionAtHarvest: field.compaction }),
      ...(field.lime?.status === undefined
        ? {}
        : { limeStatusAtHarvest: field.lime.status }),
    },
  });
  const realizedQualityLot = {
    ...baseLot,
    ...(maltingProteinPct === undefined
      ? {}
      : { proteinPct: maltingProteinPct }),
    ...(pestEconomics === undefined ? {} : { pestEconomics }),
  };
  // Wet barley enters the stored-quality ladder so a hot/wet bin can regrade
  // malting/feed lots at night; dry lots keep the canonical Night shrink only.
  const safeStorageMaxPct = grainMoistureBandsForCrop(crop.id).safeMaxPct;
  const grainStorageQuality =
    crop.id === 'barley' &&
    harvestMoisturePct !== null &&
    safeStorageMaxPct !== null &&
    harvestMoisturePct > safeStorageMaxPct
      ? {
          cropId: crop.id,
          storedYearIndex: completedClock.yearIndex,
          storedDay: completedClock.day,
          storability: Math.max(
            0.3,
            Math.round(
              (1 - (harvestMoisturePct - safeStorageMaxPct) * 0.1) * 100,
            ) / 100,
          ),
          storageLossPct: 0,
        }
      : undefined;
  const wetClockLot = withWetHoldingClockAtHarvest(
    quality.quality !== undefined
      ? { ...realizedQualityLot, storageQuality: quality.quality }
      : grainStorageQuality === undefined
        ? realizedQualityLot
        : { ...realizedQualityLot, storageQuality: grainStorageQuality },
    {
      // Every wet grain lot leaves the field with a holding clock: stamped only above
      // the catalog safe ceiling with a positive short-term window, so dry lots stay clean.
      moisturePct: settledHarvestMoisturePct,
      safeStorageMoisturePct:
        handlingProfile?.safe_storage_moisture_pct?.max ?? null,
      shortTermHoldingHoursMin:
        handlingProfile?.short_term_holding_hours?.min ?? null,
    },
  );
  const lot = withStagedExposureAtHarvest(wetClockLot, completedClock);
  const isStubbleCrop = crop.flags.includes('stubble_crop');
  const rawHarvestResidueKgHa = residueKgHaForHarvest(
    crop.id,
    harvestedYieldPerAcre,
    stand.yieldUnit,
    isStubbleCrop ? STUBBLE_RESIDUE_FRACTION : undefined,
  );
  // Straw fate is the residue lever: `bale` recovers the balable share into
  // `straw-bedding`, `graze` removes the grazed share, `chop` keeps the
  // residue and returns its organic N/P/K to the soil. An unset fate keeps the
  // legacy straw_yielding recovery and residue byte-identical.
  const harvestResidueKgHa =
    strawFate === 'graze'
      ? rawHarvestResidueKgHa * (1 - STRAW_GRAZE_REMOVAL_FRACTION)
      : rawHarvestResidueKgHa;
  const recoversStraw =
    strawFate === 'bale' ||
    (strawFate === undefined && crop.flags.includes('straw_yielding'));
  const recoveredStrawKg = recoversStraw
    ? Math.floor(
        (rawHarvestResidueKgHa *
          field.acres *
          STRAW_HARVEST_RECOVERY_FRACTION) /
          2.47105,
      )
    : 0;
  const chopReturn =
    strawFate === 'chop'
      ? chopStrawNutrientReturnKgHa(harvestResidueKgHa)
      : null;
  const settledSoil =
    chopReturn === null
      ? creditedSoil
      : {
          ...applyNutrients(creditedSoil, chopReturn),
          nitrateNitrogenKgHa:
            (creditedSoil.nitrateNitrogenKgHa ?? 0) +
            chopReturn.nitrogenKgHa * 0.5,
          ammoniumNitrogenKgHa:
            (creditedSoil.ammoniumNitrogenKgHa ?? 0) +
            chopReturn.nitrogenKgHa * 0.5,
        };
  const fields = applyHarvestFieldChanges(
    state,
    field,
    fieldIndex,
    stand,
    crop,
    completedClock,
    settledSoil,
    harvestResidueKgHa,
    recoveredStrawKg,
    harvestedYieldPerAcre,
  );
  const posted = postHarvestLedger(
    state,
    order,
    field,
    crop,
    completedClock,
    seed,
    rockOutcome,
    machinery,
    recoveredStrawKg,
    rockTrapEngaged,
  );
  const ledger = posted.ledger;
  machinery = posted.machinery;
  const { strawLot } = posted;
  const inventory =
    strawLot === null
      ? [...state.inventory, lot]
      : // Keep the graded grain lot last: existing sale/harvest callers read
        // the most recently appended grain lot by position.
        [...state.inventory, strawLot, lot];
  const finance =
    ledger === state.ledger
      ? state.finance
      : {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        };
  // Insurance year-end settlement reads `bushels`. Oilseed yields are booked
  // in pounds, so publish their bushel-equivalent on the catalog test-weight
  // basis instead of zero (which would mint a full shortfall indemnity).
  const harvestLogBushels =
    stand.yieldUnit === 'bu'
      ? harvestedYieldPerAcre * field.acres
      : oilseedLbPerBu === undefined
        ? 0
        : (harvestedYieldPerAcre * field.acres) / oilseedLbPerBu;
  // Bushels lost to harvest exposure (moisture, delay and shatter) on the same
  // catalog bushel basis: the gap between the biological stand and what the
  // harvest settlement actually booked.
  const exposureLossRaw =
    Math.max(0, biologicalYieldPerAcre - harvestedYieldPerAcre) * field.acres;
  const exposureLossBushels =
    Math.round(
      (stand.yieldUnit === 'bu'
        ? exposureLossRaw
        : oilseedLbPerBu === undefined
          ? 0
          : exposureLossRaw / oilseedLbPerBu) * 10,
    ) / 10;
  // Grain tank: the graded lot is the authoritative settlement, and the tank
  // counter is clamped to the bushels still onboard this combine (never the
  // gross pre-settlement field yield), so the counter and movable lots agree.
  const settledTankBushels =
    stand.yieldUnit === 'bu'
      ? Math.max(0, Math.floor(lot.quantity))
      : oilseedLbPerBu === undefined
        ? 0
        : Math.max(0, Math.floor(lot.quantity / oilseedLbPerBu));
  const machineHarvestLotIds = new Set(
    state.workOrders
      .filter(
        (candidate) =>
          candidate.machineId === harvestMachineId &&
          candidate.operation === 'harvest',
      )
      .map((candidate) => `L-${candidate.id}`),
  );
  machineHarvestLotIds.add(`L-${order.id}`);
  const onboardTankBushels = inventory
    .filter(
      (candidate) =>
        candidate.storageStructureId === undefined &&
        candidate.truckLoadMachineId === undefined &&
        candidate.unit === 'bu' &&
        (machineHarvestLotIds.has(candidate.id) ||
          (candidate.grainTankRemainderOf !== undefined &&
            machineHarvestLotIds.has(candidate.grainTankRemainderOf))),
    )
    .reduce((total, candidate) => total + candidate.quantity, 0);
  if (settledTankBushels > 0) {
    machinery = {
      ...machinery,
      machines: machinery.machines.map((machine) =>
        machine.machineId === harvestMachineId &&
        machine.grainTankCapacityBu !== undefined
          ? {
              ...machine,
              grainTankBu: Math.min(
                machine.grainTankCapacityBu,
                Math.max(0, Math.floor(onboardTankBushels)),
              ),
            }
          : machine,
      ),
    };
  }
  // Harvest summary: one bounded row per field/crop-year from the minted lot; revenue is
  // book value, cost stand terms plus repairs. The sale path is the cash authority; replay is skipped.
  const summaryBasis = state.harvestSummaries ?? [];
  const harvestSummaries = upsertHarvestSummary(summaryBasis, {
    fieldId: field.id,
    cropId: crop.id,
    yearIndex: completedClock.yearIndex,
    day: completedClock.day,
    orderId: order.id,
    acres: field.acres,
    bushels: harvestLogBushels,
    quantity: lot.quantity,
    unit: lot.unit,
    moisturePct: lot.moisturePct ?? null,
    grade: lot.grade ?? null,
    ...(lot.testWeight === undefined || lot.testWeight === null
      ? {}
      : { testWeightLbPerBu: lot.testWeight }),
    revenueCents: lot.valueCents,
    costCents:
      Math.round(
        lot.quantity * (stand.valuation?.harvestCostCentsPerUnit ?? 0),
      ) +
      Math.max(
        0,
        accountBalanceCents(ledger, 'repairs') -
          accountBalanceCents(state.ledger, 'repairs'),
      ),
    ...(stand.crustLossPct === undefined
      ? {}
      : {
          crustingLossShare: Math.min(1, Math.max(0, stand.crustLossPct / 100)),
        }),
    nutrientExportKgHa: nutrientSettlement.exportedKgHa,
    nutrientReturnedKgHa:
      chopReturn === null
        ? nutrientSettlement.returnedKgHa
        : {
            nitrogenKgHa:
              nutrientSettlement.returnedKgHa.nitrogenKgHa +
              chopReturn.nitrogenKgHa,
            phosphorusKgHa:
              nutrientSettlement.returnedKgHa.phosphorusKgHa +
              chopReturn.phosphorusKgHa,
            potassiumKgHa:
              nutrientSettlement.returnedKgHa.potassiumKgHa +
              chopReturn.potassiumKgHa,
          },
    ...(starvationLossPct > 0 ? { starvationLossPct } : {}),
  });
  const summaryPatch =
    harvestSummaries === summaryBasis ? {} : { harvestSummaries };
  const lotBushels =
    oilseedLbPerBu === undefined ? lot.quantity : lot.quantity / oilseedLbPerBu;
  const stagingShortfallBu = Math.max(
    0,
    Math.ceil(lotBushels - availableBinBushels),
  );
  const noticesWithCombine = [
    ...state.notices,
    ...(rotorLossPct > 0 || combineLoss.dockageCentsPerBu > 0
      ? [
          {
            id: `NOTICE-COMBINE-SETTINGS-${order.id}`,
            day: completedClock.day,
            yearIndex: completedClock.yearIndex,
            phase: completedClock.phase,
            code: 'COMBINE_SETTINGS_LOSS',
            enablingTool: 'configure_machine',
            message:
              `Combine settings cost ${rotorLossPct.toFixed(1)}% rotor loss and ` +
              `${combineLoss.dockageCentsPerBu} cents/bu cracked-grain dockage`,
          },
        ]
      : []),
    ...(baseRotorLossPct > 0
      ? [
          {
            id: `NOTICE-COMBINE-UNCALIBRATED-${order.id}`,
            day: completedClock.day,
            yearIndex: completedClock.yearIndex,
            phase: completedClock.phase,
            code: 'COMBINE_UNCALIBRATED',
            message:
              `Combine ${harvestMachineId ?? 'unknown'} is past its calibration interval: ` +
              'rotor loss applies until it is recalibrated; use calibrate_equipment with kind combine',
            enablingTool: 'calibrate_equipment',
          },
        ]
      : []),
  ];
  const combineNotices =
    stagingShortfallBu > 0 && availableBinBushels > 0
      ? [
          ...noticesWithCombine,
          {
            id: `NOTICE-STAGING-SHORTFALL-${order.id}-${completedClock.yearIndex}-${completedClock.day}`,
            day: completedClock.day,
            yearIndex: completedClock.yearIndex,
            phase: completedClock.phase,
            code: 'STAGING_SHORTFALL',
            message:
              `Harvest ${order.id} left ${stagingShortfallBu} bu staged outdoors; ` +
              `only ${Math.floor(availableBinBushels)} bu of bin capacity was free`,
            enablingTool: 'store_grain',
            alsoConsider: 'manage_storage action=cover_grain',
            shortfallBushels: stagingShortfallBu,
          },
        ]
      : noticesWithCombine;
  // A hand-picked crop that reaches settlement without a covering crew is
  // charged the published crew rate instead of settling free; a covering
  // booking has its priced acres consumed by this harvest (HL-03/HL-04).
  const handRequirement = handHarvestLabourRequirementForCrop(
    crop.id,
    field.acres,
  );
  let crewState = state;
  if (handRequirement !== null) {
    if (
      handHarvestCrewCovered(
        crewState,
        crop.id,
        completedClock.day,
        handRequirement.crewSize,
        field.acres,
        completedClock.yearIndex,
      )
    ) {
      crewState = consumeCustomCrewCoverage(
        crewState,
        crop.id,
        completedClock.day,
        handRequirement.crewSize,
        field.acres,
        completedClock.yearIndex,
      );
    } else {
      const charged = settleUncoveredHandHarvest(
        crewState,
        crop.id,
        field.acres,
        completedClock,
        order.id,
      );
      if (charged !== null) crewState = charged.state;
    }
  }
  if (!phiViolated) {
    return {
      ...crewState,
      fields,
      inventory,
      ledger,
      finance,
      machinery,
      ...summaryPatch,
      notices: combineNotices,
      harvestLog: [
        ...(state.harvestLog ?? []),
        {
          cropId: crop.id,
          fieldId: field.id,
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          bushels: harvestLogBushels,
          acres: field.acres,
          ...(exposureLossBushels === 0 ? {} : { exposureLossBushels }),
          nutrientExportKgHa: nutrientSettlement.exportedKgHa,
          nutrientReturnedKgHa: nutrientSettlement.returnedKgHa,
        },
      ],
    };
  }
  return {
    ...recordViolation(
      { ...crewState, fields, inventory, ledger, finance, machinery },
      { kind: 'spray_label', fieldId: field.id },
    ),
    ...summaryPatch,
    notices: combineNotices,
    harvestLog: [
      ...(state.harvestLog ?? []),
      {
        cropId: crop.id,
        fieldId: field.id,
        yearIndex: completedClock.yearIndex,
        day: completedClock.day,
        bushels: harvestLogBushels,
        acres: field.acres,
        ...(exposureLossBushels === 0 ? {} : { exposureLossBushels }),
        nutrientExportKgHa: nutrientSettlement.exportedKgHa,
        nutrientReturnedKgHa: nutrientSettlement.returnedKgHa,
      },
    ],
  };
}
