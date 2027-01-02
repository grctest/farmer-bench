import potatoCatalog from '../catalog/data/crops/potato.json' with {
  type: 'json',
};
import rawWaterCatalog from '../catalog/data/water/water.json' with {
  type: 'json',
};
import {
  parseWaterCatalog,
  selectWaterSource,
  waterSourceCostCents,
  waterSourceDailyCapacityLpm,
  waterSourceDroughtAvailability,
} from '../catalog/water.ts';
import {
  absoluteRunDay,
  calendarDateFromRunDay,
  DAYS_PER_CROP_YEAR,
  daylightHoursForRunDay,
  monthDayToOrdinal,
  runDayFromCalendarDate,
  runDayFromJanDayOfYear,
  seasonForRunDay,
  weekdayForRunDay,
} from '../core/calendar.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import { formatCents } from '../core/money.ts';
import { kilogramsPerHectareToPoundsPerAcre } from '../core/units.ts';
import { domainCapabilityMap } from './active-domains.ts';
import {
  fieldMoaResistance,
  fieldMoaResistanceDetail,
  sprayModeOfAction,
  waterStressKyDiagnostics,
} from './agronomy.ts';
import {
  FISH_GRADE_MULTIPLIER,
  fishGrade,
  fishLotConsumptionBlock,
  fishPondStatus,
  WOOL_CENTS_PER_LB,
  woolGradeForHerd,
  woolMoistureTaintForState,
} from './animal-enterprises.ts';
import { FORAGE_DEARTH_GRACE_TICKS } from './apiary-gates.ts';
import {
  apiaryStorageQuality,
  forageGateFactors,
  HONEY_STORAGE_DEFAULTS,
} from './apiary-quality.ts';
import {
  carryoverPlantBackDays,
  DEFAULT_HERBICIDE_CARRYOVER,
  DEFAULT_WEED_SEEDBANK,
  RESISTANCE_SPRAY_GATE,
  resistanceFactorAfterSpray,
  weedStageFromSeedbank,
} from './application-constraints.ts';
import { EGG_CENTS_PER_DOZEN } from './automation-effects.ts';
import {
  activePollinationContractColonyIds,
  bloomSprayHiveRisk,
  coloniesForagingField,
  colonyWaterObservation,
  effectiveHivesForField,
  pollinationSensitivity,
  rentedHivesForField,
  requiredHivesPerAcre,
} from './bees.ts';
import type { BeneficialId } from './beneficials.ts';
import {
  activeBeneficialReleaseView,
  BENEFICIAL_PROFILES,
  beneficialCapSummary,
  beneficialFieldEligibility,
  strongestBeneficialRelease,
} from './beneficials.ts';
import { getBuyerStanding } from './buyer-standing.ts';
import {
  crpPaymentDay,
  fsaElectionDeadlineFor,
  RMA_DEADLINES,
} from './calibrated-finance.ts';
import {
  calibratedFeedConversionRatio,
  dairyDryOffDue,
} from './calibrated-livestock.ts';
import { CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS } from './certifications.ts';
import { clockAtTick, type Phase } from './clock.ts';
import { donationOutletDecision } from './community.ts';
import { complianceFiledDay } from './compliance.ts';
import { COMPLIANCE_FILING_REQUIREMENTS } from './compliance-system.ts';
import { REGULATOR_AWAITING_INSPECTION_STATUS } from './reputation.ts';
import { unionRepLabourBlock } from './consultation.ts';
import {
  cancellationPenaltyFromCostCents,
  contractorServiceEnablingTool,
} from './contractor-capacity.ts';
import { harvestDelayDays } from './crop-completion.ts';
import { mechanicalResistanceView } from './crop-operations.ts';
import {
  canolaShatterPct,
  DRY_BEAN_SHATTER_DEADLINE_DAY,
  dryBeanPodShatterLb,
  pumpkinFrostInjuryPct,
  rotationQualityCreditEligibleSuccessor,
} from './crop-quality.ts';
import { fieldZoneStands, floweringHeatGroup } from './crop-zones.ts';
import {
  DAIRY_DRY_OFF_MIN_ECONOMICAL_DAY,
  MILK_SCC_THRESHOLDS,
  tankDumpNotice,
  tankDumpShare,
} from './dairy-operations.ts';
import {
  DIGESTATE_PRODUCT_ID,
  ENERGY_SETTLEMENT_DAYS,
} from './diversified-enterprises.ts';
import { aerationEquilibriumMoisturePct } from './drying.ts';
import { ecosystemCreditsSettled } from './ecosystem-markets.ts';
import {
  eggGradeForHerd,
  eggHousingPremiumMultiplier,
  layingShellQualityPct,
} from './egg-pricing.ts';
import { ENABLING_TOOL_NAME_ALIASES } from './enabling-tool-aliases.ts';
import {
  parseToolReference,
  validateRegisteredToolReference,
} from './enabling-tool-integrity.ts';
import { droughtActiveForState, isEventActive } from './events.ts';
import { farmPlanAlerts } from './farm-plan.ts';
import { UNHARVESTED_HISTORY_MARKERS } from './field-history.ts';
import {
  PAYABLE_SCHEDULED_KINDS,
  upcomingObligationItems,
} from './finance/obligations-night.ts';
import { buildFinancialReport } from './financial-report.ts';
import { isFlowerLot } from './flower-contract.ts';
import { persistedFlowerSaleGrade } from './flower-quality.ts';
import {
  herdWithdrawalTicksRemaining,
  honeyLotHoldUntilTick,
  lotConsumptionBlock,
} from './food-safety.ts';
import { dailyFeedNeedKgPerHead, winterRationForHousing } from './grazing.ts';
import { clampHarvestLossPct } from './harvest.ts';
import { handHarvestCrewCovered } from './harvest-logistics.ts';
import {
  eggPremiumHousingKindForHerd,
  HOUSING_GUIDE_MATRIX,
} from './housing.ts';
import {
  auPerHeadForSpecies,
  grazeablePastureAcres,
  type PastureState,
} from './housing-grazing.ts';
import { weatherSensorMultiplier } from './info-sensors.ts';
import { adviceAlerts, infoNotExpired } from './info-state.ts';
import {
  COOLER_FULL_CODE,
  COOLING_REQUIRED_CODE,
  DRYER_CONDITION_WARNING_PCT,
  flowerCoolerCapacityGate,
  flowerCoolerSpoilageFactor,
  flowerCoolerStructures,
  flowerCoolingGate,
} from './infrastructure-assets.ts';
import {
  CROP_CLAIM_NOTICE_DAYS,
  RMA_INSURANCE_DEADLINES,
  recordedCropLossDay,
} from './insurance-engine.ts';
import { coverTerminationReady } from './intercropping.ts';
import type { WorkerState } from './labor.ts';
import { LABOUR_FILING_REQUIREMENTS } from './labour-compliance.ts';
import { nightEmergencyScheduleForState } from './labour-emergency.ts';
import { onboardingRampDaysRemaining } from './labour-ramp.ts';
import {
  COVENANT_CHECK_DAY,
  lenderCureByDay,
  OPERATING_LINE_DUE_DAY,
  REVIEW_WINDOW_CLOSE_DAY,
} from './lender.ts';
import { BREEDING_WINDOWS, herdBreedingSpecies } from './livestock-breeding.ts';
import {
  geneticsStatusForHerd,
  saleGateForHerd,
  sireEpdHerdProjection,
} from './livestock-cohorts.ts';
import {
  DAILY_FEED_KG_PER_HEAD,
  DAILY_WATER_L_PER_HEAD,
} from './livestock-constants.ts';
import {
  COLD_DANGER_WINDCHILL_C,
  coldStressIndex,
  enterpriseDailyOutput,
  heatStressDanger,
  heatStressIndex,
  LAYER_EGG_RATE_PER_HEAD_DAY,
  stressIsDangerous,
  THERMAL_ENABLING_TOOL,
} from './livestock-depth.ts';
import { cohortStatus, withdrawalDaysRemaining } from './livestock-health.ts';
import {
  ammoniaPpmForHerd,
  arrivalStandstill,
  beddingAgeDays,
  beddingDryFor,
  daysSinceShearFor,
  FLY_WINDOW_DAYS,
  footbathOrdinalFor,
  isFlySeason,
  lamenessScoreForHerd,
  newbornAgeDaysFor,
  shearingYield,
  shearReliefActive,
} from './livestock-husbandry.ts';
import {
  assessCopperRisk,
  COPPER_DISEASE_ID,
  COPPER_DOSING_PER_HEAD_CAP,
  cattleMineralCopperMgPerKg,
  colostrumStatus,
  copperSpeciesTolerance,
  MAX_COPPER_DOSE_STAMPS,
  mineralStatus,
} from './livestock-nutrition.ts';
import {
  assessBrooder,
  assessColdWetNewborn,
  evaluateRation,
  HEAT_BANDS,
  heatBandsForSpecies,
  RATION_TRANSITION_DAYS,
  rationSwitchPenalty,
  SPECIES_RATIONS,
  sizeWater,
} from './livestock-ration.ts';
import { REPORTABLE_STANDSTILL_DAYS } from './livestock-reportable.ts';
import {
  conditionTrendIsFalling,
  DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD,
  dailyWaterNeedLPerHead,
  hungerTierForShare,
  LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER,
  NOMINAL_FEED_VALUE_CENTS_PER_KG,
  publishedReserveStatus,
  reserveAlerts,
  reserveQualityReport,
  thirstTierForShare,
  waterFreezeFraction,
} from './livestock-reserves.ts';
import {
  herdWelfare,
  WELFARE_MINIMUM_STANDARD,
  WELFARE_PREMIUM_FLOOR,
  welfareBand,
  welfarePremiumMultiplier,
} from './livestock-welfare.ts';
import {
  coldStartFailureRisk,
  GROUNDED_CONDITION,
  machineLayUpWindowForState,
  machineServiceOverdue,
  sprayerWaterFreezeRisk,
} from './machinery.ts';
import { mmpConstructionPermitRequired } from './manure-management.ts';
import { mmpCadenceView } from './manure-storage.ts';
import { adviceSignalFresh } from './market-advice.ts';
import { bushelOnlyLotBlock, gradeMultiplier } from './market-sale-paths.ts';
import {
  decodeNonCropPolicy,
  nonCropLapsedYear,
  nonCropReEnrolledDay,
  nonCropReEnrolledYear,
  policyActive,
} from './non-crop-insurance.ts';
import {
  nutrientSufficiencyBand,
  nutrientUptakeProfile,
  prePlantNutrientSufficiency,
} from './nutrient-demand.ts';
import {
  cornMRTNNitrogenBand,
  legumeNitrogenCreditLbAc,
  organicMatterNitrogenCreditLbAc,
  rotationNitrogenCredits,
} from './nutrient-recommendations.ts';
import { nitrogenApplicationWindows } from './nutrient-timing.ts';
import type {
  AlertObservation,
  DateObservation,
  DayEventObservation,
  DayResultObservation,
  DeadlineObservation,
  DueYesterdayObservation,
  HarvestYesterdayObservation,
  NightSettlementRowObservation,
  NoticeObservation,
  ObservationDelta,
  RecordChanges,
} from './observe.ts';
import {
  PERENNIAL_PROFILES,
  perennialBearsWithinHorizon,
  perennialBlockAcres,
  perennialBlockValueCents,
  perennialBlockView,
  perennialRunHorizonYears,
  TRAINING_SYSTEM_FACTORS,
} from './perennial-blocks.ts';
import {
  cropSprayWindowAlert,
  cropSprayWindowFor,
  leafWetnessHours,
  PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
  PEST_PROFILES,
  type PestCropValueInput,
  pestAdvisoryPressure,
  pestCropValueCentsPerAcre,
  pestDegreeDayShare,
  pestScoutingPressureComponents,
  pestTreatmentDecision,
  profileForCropState,
  projectResistanceTrajectory,
  sclerotiniaDiseasePressure,
  treatmentProfileForGuild,
} from './pests.ts';
import {
  coverMixBiomassKgHa,
  coverMixStageForStand,
  daysPastMaturityForStand,
  flowerCutCycleForYear,
} from './phenology.ts';
import {
  type GradedLotState,
  POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
  postharvestLineCapacityKg,
} from './postharvest.ts';
import {
  layerProductionFactor,
  poultryFlockObservation,
  STIMULATORY_LIGHT_HOURS,
} from './poultry.ts';
import {
  powerAvailable,
  powerExportQuoteCents,
  powerExportReceivableCents,
} from './power-system.ts';
import {
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  FSA_ENROLMENT_DEADLINE_DAY,
  FSA_PAYMENT_DAY,
  PROGRAM_DOC_FILED_PREFIX,
} from './programs.ts';
import { outstandingProcedureFollowUps } from './routine-husbandry.ts';
import {
  SAFETY_INSPECTION_INTERVAL_DAYS,
  safetyInspectionDue,
} from './safety.ts';
import { HEAT_STRESS_TEMP_C } from './safety-system.ts';
import { handHarvestLabourRequirementForCrop } from './scheduler/capacity.ts';
import { carryOverFieldMarkers } from './scheduler/carry-over.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import {
  applyLime,
  DENITRIFICATION_ONSET_WFPS,
  herbicideCarryoverBand,
  herbicideDaysToSafe,
  LIME_NEUTRAL_PH,
  PH_OPTIMAL_BAND,
  projectWeedSeedbank,
  runoffDepthForEvent,
  runoffForField,
  soilTrafficabilityReason,
  waterFilledPoreSpace,
  weedSeedbankProjectionBasis,
} from './soil.ts';
import {
  AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE,
  AMENDMENT_PROFILES,
  type AmendmentId,
  type AmendmentPriceCatalog,
  amendmentCostRecognition,
  amendmentDurationDays,
  amendmentEnablingTool,
  amendmentNitrogenCredit,
  amendmentPriceCentsPerAcre,
  amendmentUptakeFactor,
  amendmentWaterFactor,
  amendmentWindowView,
  isActiveAmendment,
  MAX_ACTIVE_AMENDMENTS_PER_ID,
  MAX_AMENDMENT_UPTAKE_FACTOR,
  MAX_AMENDMENTS_PER_FIELD,
} from './soil-amendments.ts';
import {
  COMPACTION_PROJECTION_ID,
  DEEP_COMPACTION_CARRYOVER_ID,
  DEEP_COMPACTION_ENABLING_TOOL,
  deepCompactionCarryover,
  limeStaleStatus,
  stoneBruiseRiskPct,
  stoneCeilingByCrop,
} from './soil-grading.ts';
import { latestAvailableSoilTest } from './soil-test.ts';
import { limeRecommendationTonsPerAcre } from './soil-variable-rate.ts';
import { specialtyContractDeadlines } from './specialty-contracts.ts';
import {
  brooderTargetTempC,
  LITTER_DECAY_PER_NIGHT,
  LOW_LITTER_HEALTH_PENALTY,
  LOW_LITTER_PCT,
} from './species-husbandry.ts';
import { pollinatorNoticeActive } from './sprayer-hygiene.ts';
import type {
  FarmState,
  ObligationState,
  ScheduledItemState,
} from './state/types.ts';
import { FOOD_BANK_DAILY_INTAKE_CAP_UNITS } from './state/types.ts';
import { siloHeatingRiskLots } from './storage-logistics.ts';
import { stripTrialAlerts } from './strip-trials.ts';
import { onboardingPhaseForDay } from './task-assignments.ts';
import { stateDerivedTaxPosition } from './tax.ts';
import {
  effectiveDrainageCoefficientMmPerDay,
  TRAFFICABILITY_POND_MM,
} from './tile-drainage.ts';
import {
  advisoryLossFactorLabel,
  FLOWERING_HEAT_RULES,
  finalPlantingDayForCrop,
  floweringHeatYieldFactor,
  mulchCarryStateForField,
  PLANTING_SLOPES,
  REPLANT_TRIGGERS,
  soilTemperatureGate,
} from './timing-curves.ts';
import {
  activeProcessingBatches,
  effectiveShelfLifeDays,
  finishedGoodPriceCentsPerKg,
  gradedLotExpired,
  MAX_PROCESSING_LINES,
  PROCESSING_LINES,
  processingLineBunchCapacity,
  rawInputProductId,
  SHELF_LIFE_SPOILAGE_SHARE,
  VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
  type ValueAddedState,
  valueAddedDeadlineRowIsLive,
} from './value-added-processing.ts';
import { verificationFieldsFor } from './verification.ts';
import {
  CONTROLLED_RETENTION_ALERT_THRESHOLD,
  controlledDrainageRetention,
  stockWaterHeated,
} from './water-operations.ts';
import {
  BURST_PIPE_REPAIR_COST_CENTS,
  BURST_REPAIR_WINDOW_DAYS,
  checkIrrigationFeasibility,
  DEFAULT_PUMP_EFFICIENCY,
  DROUGHT_ENERGY_UPLIFT_PCT,
  droughtEnergyUpliftFactor,
  droughtSeverityForState,
  ensureFieldWater,
  FROST_PROTECTION_FORECAST_BUFFER_C,
  fieldWaterBudgetView,
  frostHardinessForCrop,
  hasIrrigationSystem,
  irrigationWindowAdvice,
  isFrostTenderCrop,
  LITRES_PER_ACRE_MM,
  normalisedWaterForYear,
  pivotUniformityFactor,
  remainingMlForRight,
  WATER_RIGHT_EXPIRED_CODE,
  waterPriorityAdvisory,
  wellCapacityMm,
  winterisationStatus,
} from './water-rights.ts';
import {
  type dailyWeather,
  dailyWeather as dailyWeatherForDay,
  FORECAST_ADVISORY_BASIS,
  type ForecastFieldOptions,
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  tightenForecastInterval,
  type WeatherForecast,
  weatherForField,
  weatherForRunDay,
  weatherForStateRead,
} from './weather.ts';
import {
  BIRD_DAMAGE_MAX_PCT,
  BIRD_DAMAGE_PCT_PER_DAY,
  birdDamagePctForExposure,
  economicThresholdForSpecies,
  freshWildlifeObservation,
  observedWildlifePressureStatus,
  WILDLIFE_CONTROLS,
  WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
  WILDLIFE_IDS,
  WILDLIFE_PROFILES,
  wildlifeBandEndDay,
  wildlifeBandStartDay,
  wildlifeControlStatus,
  wildlifeDamageRemainingForSpecies,
  wildlifeExposureDaysForSpecies,
  wildlifeObservedDamageBreakdown,
  wildlifeVulnerableOnDay,
} from './wildlife.ts';
import { lodgingPercentFromWeather } from './yield.ts';

// @lat: [[environmental-systems#Environmental systems#Environmental readiness integration]]
/** Horizon (days) used when surfacing named deadlines in observations. */
export const NAMED_DEADLINE_HORIZON_DAYS = 60;

/** Crust-loss share, percent, at which a small-seeded stand warrants replant advice. */
export const CANOLA_CRUST_ALERT_LOSS_PCT = 10;

// @lat: [[crops#Crops and soil#Planting timing and weather losses]]
/**
 * Run-day deadline for a canola crust/replant alert: the published final
 * planting date (Jan-based extension day) converted once and clamped to the
 * crop-year range, with the replant-floor date as the unpublished fallback.
 */
export function canolaCrustAlertDeadlineRunDay(): number {
  const final = finalPlantingDayForCrop('canola');
  const janDay = final ?? REPLANT_TRIGGERS.canola.deadlineDay;
  return Math.max(1, Math.min(365, runDayFromJanDayOfYear(janDay)));
}

/** First day in the forward outlook whose seeded tMax clears a threshold. */
export interface ForwardHeatWindow {
  readonly yearIndex: number;
  readonly day: number;
  readonly offset: number;
  readonly tMaxC: number;
  readonly todayMaxC: number | undefined;
}

/**
 * Forward heat window read from the same seeded weather the tick and weather
 * tools consume, so a noisy day-ahead forecast never hides a 38-41 C day.
 * Any species with head on the farm gets the same outlook.
 */
export function forwardHeatWindow(input: {
  readonly seed: string;
  readonly climate?: FarmState['climate'];
  readonly clock: { readonly yearIndex: number; readonly day: number };
  readonly todayMaxC?: number;
  readonly thresholdC: number;
  readonly horizonDays?: number;
  readonly events?: FarmState['events'];
  readonly tick?: number;
}): ForwardHeatWindow | null {
  const horizonDays = input.horizonDays ?? 3;
  const startOrdinal =
    input.clock.yearIndex * DAYS_PER_CROP_YEAR + input.clock.day - 1;
  for (let offset = 0; offset <= horizonDays; offset += 1) {
    const absolute = startOrdinal + offset;
    const yearIndex = Math.floor(absolute / DAYS_PER_CROP_YEAR);
    const day = (absolute % DAYS_PER_CROP_YEAR) + 1;
    const weatherTMaxC =
      offset === 0 && input.todayMaxC !== undefined
        ? input.todayMaxC
        : weatherForRunDay({
            seed: input.seed,
            ...(input.climate === undefined ? {} : { climate: input.climate }),
            yearIndex,
            day,
            ...(input.events === undefined ? {} : { events: input.events }),
            ...(input.tick === undefined ? {} : { tick: input.tick }),
          }).tMaxC;
    // A noisy day-ahead forecast can miss a 38-41 C spike, so the outlook
    // takes the higher of the seeded day and the forecast's upper band. The
    // forecast is regime/events aware so it cannot understate a spike day.
    const forecastTMaxC =
      offset > 0 && input.clock.day + offset <= DAYS_PER_CROP_YEAR
        ? forecastWeatherWithConfidence(
            input.seed,
            day,
            offset,
            input.clock.day,
            {
              ...(input.climate === undefined
                ? {}
                : { climate: input.climate }),
              yearIndex: input.clock.yearIndex,
              ...(input.events === undefined ? {} : { events: input.events }),
              ...(input.tick === undefined ? {} : { tick: input.tick }),
            },
          )
        : null;
    const tMaxC =
      forecastTMaxC === null
        ? weatherTMaxC
        : Math.max(
            weatherTMaxC,
            forecastTMaxC.point.tMaxC,
            forecastTMaxC.confidence.tMaxC.p90,
          );
    if (tMaxC >= input.thresholdC) {
      return {
        yearIndex,
        day,
        offset,
        tMaxC,
        todayMaxC: input.todayMaxC,
      };
    }
  }
  return null;
}

const waterCatalog = parseWaterCatalog(rawWaterCatalog);

/** Calendar year the run clock's year index zero maps to. */
const OBSERVATION_REFERENCE_YEAR = 2026;

export function resolveDate(
  yearIndex: number,
  runDay: number,
  phase: Phase,
): DateObservation {
  const absoluteDay = absoluteRunDay(yearIndex, runDay);
  const calendar = calendarDateFromRunDay(
    (absoluteDay % DAYS_PER_CROP_YEAR) + 1,
  );
  const calendarYear =
    OBSERVATION_REFERENCE_YEAR +
    Math.floor(absoluteDay / DAYS_PER_CROP_YEAR) +
    (calendar.month < 3 ? 1 : 0);
  return {
    yearIndex,
    runDay,
    month: calendar.month,
    calendarDay: calendar.day,
    iso: `${calendarYear}-${String(calendar.month).padStart(2, '0')}-${String(
      calendar.day,
    ).padStart(2, '0')}`,
    weekday: weekdayForRunDay(runDay, yearIndex),
    season: seasonForRunDay(runDay),
    phase,
    daylightHours: Math.round(daylightHoursForRunDay(runDay) * 10) / 10,
  };
}

/** Resolves an obligation into a payable deadline observation. */
export function obligationDeadline(
  obligation: ObligationState,
  yearIndex: number,
  day: number,
): DeadlineObservation {
  const dueYearIndex = obligation.dueYearIndex ?? yearIndex;
  return {
    id: `obligation:${obligation.id}`,
    kind: obligation.kind,
    dueYearIndex,
    dueDay: obligation.dueDay,
    daysUntil: daysUntilYearDay(
      dueYearIndex,
      obligation.dueDay,
      yearIndex,
      day,
    ),
    amountCents: obligation.amountCents,
    enablingTool: validateRegisteredToolReference('get_upcoming_obligations')
      .tool,
  };
}

/** Previous day result. */
export function previousDayResult(
  state: FarmState,
): DayResultObservation | undefined {
  const currentAbsoluteDay =
    state.clock.yearIndex * DAYS_PER_CROP_YEAR + state.clock.day - 1;
  if (state.clock.phase !== 'morning' || currentAbsoluteDay === 0) {
    return undefined;
  }
  const previousAbsoluteDay = currentAbsoluteDay - 1;
  const previousDate = {
    yearIndex: Math.floor(previousAbsoluteDay / DAYS_PER_CROP_YEAR),
    day: (previousAbsoluteDay % DAYS_PER_CROP_YEAR) + 1,
  };
  const previousPostings = state.ledger.postings.filter((posting) => {
    const postingClock = clockAtTick(posting.tick);
    return (
      postingClock.yearIndex === previousDate.yearIndex &&
      postingClock.day === previousDate.day
    );
  });
  const events = state.events
    .filter(
      (event) =>
        event.yearIndex === previousDate.yearIndex &&
        event.day === previousDate.day,
    )
    .map(
      (event): DayEventObservation => ({
        id: event.id,
        eventId: event.eventId,
        name: event.name,
        phase: event.phase,
        severity: event.severity,
      }),
    )
    .sort(byId);
  const completedWorkOrders = state.workOrders
    .filter((order) => {
      if (order.status !== 'complete' || order.lastProgressTick === null) {
        return false;
      }
      const completedClock = clockAtTick(order.lastProgressTick);
      return (
        completedClock.yearIndex === previousDate.yearIndex &&
        completedClock.day === previousDate.day
      );
    })
    .map((order) => {
      const effect = order.effectData;
      const terminalClock =
        order.lastProgressTick === null
          ? undefined
          : clockAtTick(order.lastProgressTick);
      return {
        id: order.id,
        operation: order.operation,
        fieldId: order.fieldId,
        acres: order.acres,
        ...(order.areaRateAcH === undefined
          ? {}
          : { areaRateAcH: order.areaRateAcH }),
        ...(order.lastProgressHours === undefined
          ? {}
          : { lastProgressHours: order.lastProgressHours }),
        ...(effect?.kind === 'plant_crop'
          ? {
              cropId: effect.cropId,
              seedUnits: effect.seedUnits,
              seedUnit: effect.seedUnit,
              ...(effect.seedExpenseCents === undefined
                ? {}
                : { seedExpenseCents: effect.seedExpenseCents }),
            }
          : {}),
        ...(terminalClock === undefined
          ? {}
          : {
              terminalTick: order.lastProgressTick as number,
              terminalDay: terminalClock.day,
              terminalPhase: terminalClock.phase,
            }),
        ...(order.instructionAuditId === undefined
          ? {}
          : { receiptId: order.instructionAuditId }),
      };
    })
    .sort(byId);
  const notices = state.notices
    .filter(
      (notice) =>
        notice.day === previousDate.day &&
        (notice.yearIndex ?? previousDate.yearIndex) === previousDate.yearIndex,
    )
    .map(
      (notice): NoticeObservation => ({
        id: notice.id,
        code: notice.code,
        message: notice.message,
        day: notice.day,
        yearIndex: notice.yearIndex ?? previousDate.yearIndex,
        phase: notice.phase,
        date: resolveDate(previousDate.yearIndex, notice.day, notice.phase),
        severity: noticeSeverity(notice.code),
      }),
    )
    .sort(byId);
  const workOrderOnPreviousDay = (order: WorkOrderState) => {
    const tick = order.lastProgressTick ?? order.createdTick;
    const orderClock = clockAtTick(tick);
    return (
      orderClock.yearIndex === previousDate.yearIndex &&
      orderClock.day === previousDate.day
    );
  };
  const failedWorkOrders = state.workOrders
    .filter(
      (order) => order.status === 'failed' && workOrderOnPreviousDay(order),
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const cancelledWorkOrders = state.workOrders
    .filter(
      (order) => order.status === 'cancelled' && workOrderOnPreviousDay(order),
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const pausedWorkOrders = state.workOrders
    .filter(
      (order) =>
        (order.status === 'paused_weather' ||
          order.status === 'paused_operator') &&
        order.pausedDay === previousDate.day &&
        (order.pausedYearIndex ?? previousDate.yearIndex) ===
          previousDate.yearIndex,
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      status: order.status,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const financials = buildFinancialReport(state, {
    fromAbsoluteDay: previousAbsoluteDay,
    toAbsoluteDay: previousAbsoluteDay,
  });
  const dueYesterday = [
    ...state.obligations
      .filter((obligation) => obligation.dueDay === previousDate.day)
      .map(
        (obligation): DueYesterdayObservation => ({
          id: `obligation:${obligation.id}`,
          kind: obligation.kind,
          dueDay: obligation.dueDay,
          amountCents: obligation.amountCents,
        }),
      ),
    ...state.scheduled
      .filter(
        (item) =>
          valueAddedDeadlineRowIsLive(state, item) &&
          (item.dueYearIndex ?? state.clock.yearIndex) ===
            previousDate.yearIndex &&
          item.dueDay === previousDate.day,
      )
      .map(
        (item): DueYesterdayObservation => ({
          id: `scheduled:${item.id}`,
          kind: item.kind,
          dueDay: item.dueDay,
          amountCents: item.amountCents,
        }),
      ),
  ].sort(byId);
  const harvestsYesterday = (state.harvestLog ?? [])
    .filter(
      (entry) =>
        entry.yearIndex === previousDate.yearIndex &&
        entry.day === previousDate.day,
    )
    .map(
      (entry): HarvestYesterdayObservation => ({
        cropId: entry.cropId,
        bushels: entry.bushels,
        acres: entry.acres,
        ...(entry.exposureLossBushels === undefined
          ? {}
          : { exposureLossBushels: entry.exposureLossBushels }),
      }),
    )
    .sort((left, right) => compareCodeUnits(left.cropId, right.cropId));
  const settlementCategory = (
    accounts: readonly string[],
  ): NightSettlementRowObservation['category'] | undefined => {
    if (accounts.includes('insurance')) return 'insurance';
    if (accounts.includes('labor')) return 'payroll';
    if (accounts.includes('taxes')) return 'tax';
    if (accounts.includes('interest') || accounts.includes('accrued_interest'))
      return 'interest';
    if (accounts.includes('rent') || accounts.includes('accounts_payable'))
      return 'obligation';
    if (accounts.includes('repairs') || accounts.includes('utilities'))
      return 'upkeep';
    return undefined;
  };
  const settlementRows = previousPostings.flatMap(
    (posting): NightSettlementRowObservation[] => {
      const accounts = posting.entries
        .map((entry) => entry.accountId)
        .filter((accountId) => accountId !== 'cash');
      const category = settlementCategory(accounts);
      if (category === undefined) return [];
      const cashCredit = posting.entries
        .filter(
          (entry) => entry.accountId === 'cash' && entry.direction === 'credit',
        )
        .reduce((total, entry) => total + entry.amountCents, 0);
      const cashDebit = posting.entries
        .filter(
          (entry) => entry.accountId === 'cash' && entry.direction === 'debit',
        )
        .reduce((total, entry) => total + entry.amountCents, 0);
      return [
        {
          postingId: posting.id,
          category,
          memo: posting.memo,
          paidCents: Math.max(0, cashCredit - cashDebit),
          ...(posting.onceKey === undefined
            ? {}
            : { onceKey: posting.onceKey }),
        },
      ];
    },
  );
  const orderChanges = [
    ...completedWorkOrders.map((order) => ({
      orderId: order.id,
      kind: 'completed' as const,
    })),
    ...cancelledWorkOrders.map((order) => ({
      orderId: order.id,
      kind: /auto/i.test(order.reason ?? '')
        ? ('auto-cancelled' as const)
        : ('cancelled' as const),
      ...(order.reason === null ? {} : { detail: order.reason }),
    })),
    ...pausedWorkOrders.map((order) => ({
      orderId: order.id,
      kind: 'paused' as const,
      ...(order.reason === null ? {} : { detail: order.reason }),
    })),
    ...state.workOrders
      .filter((order) => {
        if (order.status !== 'active' || order.lastProgressTick === null) {
          return false;
        }
        const progressClock = clockAtTick(order.lastProgressTick);
        return (
          order.lastProgressHours === 0 &&
          progressClock.yearIndex === previousDate.yearIndex &&
          progressClock.day === previousDate.day
        );
      })
      .map((order) => ({
        orderId: order.id,
        kind: 'auto-resumed' as const,
      })),
    ...state.workOrders
      .filter((order) => (order.overdueBumps ?? 0) > 0)
      .map((order) => ({
        orderId: order.id,
        kind: 'priority-bump' as const,
        detail: `${order.overdueBumps ?? 0} bump(s) applied`,
      })),
  ];
  return {
    ...previousDate,
    postingCount: previousPostings.length,
    revenueCents: financials.revenueCents,
    expensesCents: financials.expensesCents,
    netCents: financials.netCents,
    events,
    notices,
    completedWorkOrders,
    ...(failedWorkOrders.length === 0 ? {} : { failedWorkOrders }),
    ...(cancelledWorkOrders.length === 0 ? {} : { cancelledWorkOrders }),
    ...(pausedWorkOrders.length === 0 ? {} : { pausedWorkOrders }),
    ...(dueYesterday.length === 0 ? {} : { dueYesterday }),
    ...(harvestsYesterday.length === 0 ? {} : { harvestsYesterday }),
    ...(settlementRows.length === 0 ? {} : { settlementRows }),
    ...(orderChanges.length === 0 ? {} : { orderChanges }),
  };
}

// @lat: [[flowers#Ornamental flower enterprise#Quality, storage, and postharvest]]
/** Scheduled deadline. */
export function scheduledDeadline(
  item: ScheduledItemState,
  yearIndex: number,
  day: number,
): DeadlineObservation {
  const dueYearIndex = item.dueYearIndex ?? yearIndex;
  return {
    id: `scheduled:${item.id}`,
    kind: item.kind,
    dueYearIndex,
    dueDay: item.dueDay,
    daysUntil:
      (dueYearIndex - yearIndex) * DAYS_PER_CROP_YEAR + item.dueDay - day,
    amountCents: item.amountCents,
    ...(item.kind === 'contractor_booking' &&
    (item.productId === 'plant' || item.productId === 'drill')
      ? { enablingTool: 'plant_field' }
      : {}),
    ...(item.kind === 'contractor_booking' &&
    (item.productId === 'hauling' || item.productId === 'trucking')
      ? {
          enablingTool:
            contractorServiceEnablingTool(item.productId) ?? 'haul_load',
        }
      : {}),
    ...(item.kind === 'delivery' ? { enablingTool: 'haul_load' } : {}),
    ...(item.kind === 'grant_payment'
      ? {
          enablingTool: item.productId?.startsWith('AID-')
            ? 'get_disaster_aid_status'
            : 'get_programs',
        }
      : {}),
    ...(item.kind === 'value_added_expiry_deadline' ||
    item.kind === 'value_added_cure_deadline'
      ? { enablingTool: 'sell_direct' }
      : {}),
    ...(item.kind === 'value_added_batch_expired'
      ? { enablingTool: 'dispose_expired_finished_good' }
      : {}),
  };
}

/** Crop-year distance to a named due date, never read from hidden data. */
export function daysUntilYearDay(
  dueYearIndex: number,
  dueDay: number,
  yearIndex: number,
  day: number,
): number {
  return (dueYearIndex - yearIndex) * DAYS_PER_CROP_YEAR + dueDay - day;
}

/**
 * True when a lease termination notice is already on file for the given term.
 * A year-stamped marker only counts for its own term; a legacy three-segment
 * marker belongs to the current term.
 */
function leaseNoticeFiledForTerm(
  applications: readonly string[],
  leaseId: string,
  termYearIndex: number,
): boolean {
  const prefix = `lease_notice:${leaseId}:`;
  for (const entry of applications) {
    if (!entry.startsWith(prefix)) continue;
    const parts = entry.split(':');
    const filedDay = Number(parts[2]);
    if (!Number.isSafeInteger(filedDay)) continue;
    if (parts[3] === undefined) return true;
    if (Number(parts[3]) === termYearIndex) return true;
  }
  return false;
}

/**
 * Named deadlines already carried by optional state seams, on a wider horizon than
 * payables. Only persisted settlement inputs are pushed; projection ids are filtered.
 */
export const NAMED_DEADLINE_BASIS = 'persisted-settlement-input';
// @lat: [[marketing-channels#Marketing channels#Specialty contracts]]
export function namedDeadlines(
  state: FarmState,
  yearIndex: number,
  day: number,
): DeadlineObservation[] {
  const deadlines: DeadlineObservation[] = [];
  const push = (
    id: string,
    kind: string,
    dueYearIndex: number,
    dueDay: number,
    amountCents: number | null,
    enablingTool?: string,
    extra?: Partial<DeadlineObservation>,
  ) => {
    if (
      id.startsWith('projection:') ||
      id.startsWith('weed_projection:') ||
      id === COMPACTION_PROJECTION_ID ||
      id.startsWith(`${COMPACTION_PROJECTION_ID}:`)
    ) {
      return;
    }
    const enabling =
      enablingTool === undefined
        ? undefined
        : validateRegisteredToolReference(enablingTool);
    const daysUntil = daysUntilYearDay(dueYearIndex, dueDay, yearIndex, day);
    deadlines.push({
      id,
      kind,
      dueYearIndex,
      dueDay,
      daysUntil,
      amountCents,
      ...(enabling?.ok === true ? { enablingTool: enabling.tool } : {}),
      // Deadlines escalate with proximity; a missed deadline is high, a
      // same-day or tomorrow deadline high, a three-day window medium.
      severity:
        daysUntil < 0 || daysUntil <= 1
          ? 'high'
          : daysUntil <= 3
            ? 'medium'
            : 'low',
      ...(extra ?? {}),
    });
  };
  for (const contract of state.market?.contracts ?? []) {
    if (contract.status !== 'open' && contract.status !== 'pending_payment') {
      continue;
    }
    if (contract.quantity - contract.deliveredQuantity > 0) {
      push(
        `contract:delivery:${contract.id}`,
        'contract_delivery',
        contract.deliveryYearIndex,
        contract.deliveryDay,
        null,
        // Settlement is automatic in the delivery slot's phase; the relevant
        // read is the contract terms/status, not an elevator booking.
        'get_contract_terms',
      );
    }
    if (
      contract.status === 'pending_payment' &&
      contract.paymentYearIndex !== undefined &&
      contract.paymentDay !== undefined
    ) {
      push(
        `contract:payment:${contract.id}`,
        'contract_payment',
        contract.paymentYearIndex,
        contract.paymentDay,
        contract.receivableCents ?? null,
        'get_contract_settlement',
      );
    }
  }
  for (const deadline of specialtyContractDeadlines(state, yearIndex, day)) {
    push(
      deadline.id,
      deadline.kind,
      deadline.dueYearIndex,
      deadline.dueDay,
      deadline.amountCents,
      deadline.enablingTool,
    );
  }
  for (const position of state.options?.positions ?? []) {
    if (position.status !== 'open') continue;
    push(
      `option:expiry:${position.id}`,
      'option_expiry',
      position.expiresYearIndex,
      position.expiresDay,
      null,
      'settle_option',
    );
  }
  for (const position of state.market?.positions ?? []) {
    push(
      `futures:expiry:${position.id}`,
      'futures_expiry',
      position.expiryYearIndex,
      position.expiryDay,
      null,
      'close_position',
    );
    if (position.marginCallDeadlineDay !== undefined) {
      push(
        `futures_margin_call:${position.id}`,
        'futures_margin_call',
        position.marginCallYearIndex ?? yearIndex,
        position.marginCallDeadlineDay,
        null,
        'deposit_futures_margin',
      );
    }
  }
  for (const loan of state.finance.termLoans ?? []) {
    const scheduled =
      loan.nextInstallmentYearIndex !== undefined &&
      loan.nextInstallmentDay !== undefined &&
      (loan.remainingInstallments ?? 0) > 0;
    push(
      `term_loan:due:${loan.id}`,
      'term_loan_due',
      scheduled ? (loan.nextInstallmentYearIndex as number) : loan.dueYearIndex,
      scheduled ? (loan.nextInstallmentDay as number) : loan.dueDay,
      scheduled
        ? Math.min(
            loan.installmentCents ?? loan.balanceCents,
            loan.balanceCents,
          )
        : loan.balanceCents,
      'repay_term_loan',
    );
  }
  const insurancePolicies = state.insurance?.policies ?? [];
  const policyApplications = state.programsState?.applications ?? [];
  const currentYearPolicies = insurancePolicies.filter(
    (policy) => (policy.coverageYearIndex ?? yearIndex) === yearIndex,
  );
  const salesClosingFiled = policyApplications.some((entry) =>
    entry.startsWith('filed:insurance_sales_closing:'),
  );
  // Once a crop-insurance policy is sold the generic RMA calendar steps aside
  // for the policy-specific rows, so enrollment actually clears the deadline.
  if (currentYearPolicies.length === 0 && !salesClosingFiled) {
    push(
      'insurance:rma:sales_closing',
      'insurance_sales_closing',
      yearIndex,
      RMA_INSURANCE_DEADLINES.salesClosingDay,
      null,
      'enroll_insurance',
      { publishedDayOfYear: RMA_DEADLINES.salesClosingDay },
    );
    push(
      'insurance:rma:acreage_report',
      'insurance_acreage_report',
      yearIndex,
      RMA_INSURANCE_DEADLINES.acreageReportDay,
      null,
      'file_acreage_report',
      { publishedDayOfYear: RMA_DEADLINES.acreageReportDay },
    );
  }
  // Premiums are billed automatically at Night, so the premium row is a read
  // reminder (get_upcoming_obligations names the payable), not a payment tool.
  if (
    currentYearPolicies.some(
      (policy) => policy.premiumBilledYearIndex !== yearIndex,
    )
  ) {
    push(
      'insurance:rma:premium_due',
      'insurance_premium_due',
      yearIndex,
      RMA_INSURANCE_DEADLINES.premiumDueDay,
      null,
      'get_upcoming_obligations',
      { publishedDayOfYear: RMA_DEADLINES.premiumDueDay },
    );
  }
  push(
    'insurance:rma:dec10_cutoff',
    'insurance_dec10_cutoff',
    yearIndex,
    RMA_INSURANCE_DEADLINES.dec10CutoffDay,
    null,
    'report_crop_loss',
    { publishedDayOfYear: RMA_DEADLINES.dec10CutoffDay },
  );
  for (const policy of currentYearPolicies) {
    push(
      `insurance:${policy.policyId}:sales_closing`,
      'insurance_sales_closing',
      yearIndex,
      policy.salesClosingDay,
      null,
      'enroll_insurance',
      { publishedDayOfYear: RMA_DEADLINES.salesClosingDay },
    );
    push(
      `insurance:${policy.policyId}:acreage_report`,
      'insurance_acreage_report',
      yearIndex,
      policy.acreageReportDay,
      null,
      'file_acreage_report',
      { publishedDayOfYear: RMA_DEADLINES.acreageReportDay },
    );
    if (policy.premiumBilledYearIndex !== yearIndex) {
      push(
        `insurance:${policy.policyId}:premium_due`,
        'insurance_premium_due',
        yearIndex,
        policy.premiumDueDay,
        policy.premiumCents,
        'get_upcoming_obligations',
        { publishedDayOfYear: RMA_DEADLINES.premiumDueDay },
      );
    }
    const claimedThisYear = policy.claimYearIndex === yearIndex;
    if (
      claimedThisYear &&
      policy.adjusterHoldUntilDay !== undefined &&
      day < policy.adjusterHoldUntilDay
    ) {
      push(
        `insurance:${policy.policyId}:claim_hold`,
        'insurance_claim_hold',
        yearIndex,
        policy.adjusterHoldUntilDay,
        null,
        'get_insurance_status',
      );
    }
    if (!claimedThisYear) {
      const lossDay = recordedCropLossDay(
        state,
        policy.cropId ?? 'corn',
        yearIndex,
      );
      if (lossDay !== undefined) {
        push(
          `insurance:${policy.policyId}:claim_notice`,
          'insurance_claim_notice',
          yearIndex,
          Math.min(365, lossDay + CROP_CLAIM_NOTICE_DAYS),
          null,
          'report_crop_loss',
        );
      }
    }
  }
  for (const application of state.extendedSystems?.certifications
    ?.applications ?? []) {
    const currentOrdinal = yearIndex * DAYS_PER_CROP_YEAR + day;
    const expiresAt = application.expiresAt;
    const expired =
      application.status === 'expired' ||
      (expiresAt !== undefined &&
        expiresAt.yearIndex * DAYS_PER_CROP_YEAR + expiresAt.day <=
          currentOrdinal);
    if (expired) continue;
    if (expiresAt !== undefined) {
      push(
        `certification:${application.id}:expiry`,
        'certification_expiry',
        expiresAt.yearIndex,
        expiresAt.day,
        null,
        'get_certifications',
      );
    }
    const suspendedInForce =
      application.suspendedUntilDay !== undefined &&
      application.suspendedUntilYearIndex !== undefined &&
      application.suspendedUntilYearIndex * DAYS_PER_CROP_YEAR +
        application.suspendedUntilDay >
        currentOrdinal;
    // Only a suspension still in force publishes a reinstatement deadline; a
    // lapsed suspension already reads as certified and has nothing to lift.
    if (suspendedInForce) {
      push(
        `certification:${application.id}:reinstatement`,
        'certification_reinstatement',
        application.suspendedUntilYearIndex as number,
        application.suspendedUntilDay as number,
        null,
        'reinstate_certification',
      );
    }
    // Publish the annual-record due day for every in-force claim so the agent
    // sees the crop-year deadline instead of discovering it through an audit.
    const certified =
      application.certifiedAt !== undefined &&
      application.certifiedAt.yearIndex * DAYS_PER_CROP_YEAR +
        application.certifiedAt.day <=
        currentOrdinal;
    if (certified && !suspendedInForce) {
      push(
        `certification:${application.id}:annual_record`,
        'certification_record_due',
        yearIndex,
        CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
        null,
        'log_certification_record',
      );
    }
  }
  for (const lease of state.leases?.agreements ?? []) {
    if (lease.terminated) continue;
    const noticeTermYear = lease.noticeYearIndex ?? yearIndex;
    const renewalTermYear = lease.renewalYearIndex ?? yearIndex;
    // A term's notice and renewal deadlines stop being actionable once
    // notice was filed for that term, the renewal was refused, or the term
    // date has already passed (the engine renews or ends the lease there).
    const noticeGiven = leaseNoticeFiledForTerm(
      state.programsState?.applications ?? [],
      lease.leaseId,
      noticeTermYear,
    );
    const renewalSettled = lease.renewalRefusedYearIndex === renewalTermYear;
    if (noticeGiven || renewalSettled) continue;
    if (
      daysUntilYearDay(noticeTermYear, lease.noticeDay, yearIndex, day) >= 0
    ) {
      push(
        `lease:${lease.leaseId}:notice`,
        'lease_notice',
        noticeTermYear,
        lease.noticeDay,
        null,
        'give_lease_notice',
      );
    }
    if (
      daysUntilYearDay(renewalTermYear, lease.renewalDay, yearIndex, day) >= 0
    ) {
      push(
        `lease:${lease.leaseId}:renewal`,
        'lease_renewal',
        renewalTermYear,
        lease.renewalDay,
        null,
        'get_lease_status',
      );
    }
  }
  for (const session of state.negotiation?.sessions ?? []) {
    // An accepted session still has a settlement deadline: publish it with the
    // settlement tool so a pending deal cannot expire unnoticed. A settled,
    // refused, withdrawn or expired session has no live deadline.
    if (session.status !== 'open' && session.status !== 'accepted') continue;
    if (session.note === 'settled') continue;
    if (
      session.expiresYearIndex === undefined ||
      session.expiresDay === undefined
    ) {
      continue;
    }
    const accepted = session.status === 'accepted';
    push(
      `negotiation:${session.id}:expiry`,
      accepted ? 'negotiation_settlement' : 'negotiation_expiry',
      session.expiresYearIndex,
      session.expiresDay,
      null,
      accepted
        ? session.subjectKind === 'output'
          ? 'settle_negotiated_sale'
          : session.subjectKind === 'lease'
            ? 'settle_negotiated_lease'
            : 'settle_negotiated_input'
        : 'get_negotiation_status',
    );
  }
  // A booked muster is real dated work: put incomplete herd-work sessions on
  // the same named-deadline wall as contract, insurance and compliance dates.
  const nowOrdinal = yearIndex * 365 + day;
  for (const session of state.extendedSystems?.herdWork?.sessions ?? []) {
    if (session.complete) continue;
    const dueOrdinal = session.scheduledYearIndex * 365 + session.scheduledDay;
    if (dueOrdinal < nowOrdinal) continue;
    if (dueOrdinal - nowOrdinal > NAMED_DEADLINE_HORIZON_DAYS) continue;
    push(
      `herdwork:${session.id}`,
      'herd_work',
      session.scheduledYearIndex,
      session.scheduledDay,
      null,
      'manage_herd_work',
    );
  }
  for (const item of upcomingObligationItems(state, NAMED_DEADLINE_HORIZON_DAYS)
    .items) {
    if (item.kind !== 'lease_rent') continue;
    push(
      `lease_rent:${item.id}`,
      'lease_rent',
      item.dueYearIndex,
      item.dueDay,
      item.amountCents,
      'get_upcoming_obligations',
    );
  }
  const applications = state.programsState?.applications ?? [];
  for (const application of applications) {
    const policy = decodeNonCropPolicy(application);
    if (policy === null) continue;
    const reEnrolled = nonCropReEnrolledDay(applications, policy.policyId);
    if (
      !policyActive(policy.renewalDay, day, reEnrolled, {
        yearIndex,
        lapsedYearIndex: nonCropLapsedYear(applications, policy.policyId),
        reEnrolledYearIndex: nonCropReEnrolledYear(
          applications,
          policy.policyId,
        ),
      })
    ) {
      continue;
    }
    push(
      `insurance:${policy.policyId}:non_crop_renewal`,
      'insurance_non_crop_renewal',
      yearIndex,
      policy.renewalDay,
      null,
      'renew_non_crop_policy',
    );
  }
  for (const requirement of COMPLIANCE_FILING_REQUIREMENTS) {
    if (requirement.dueDay === undefined) continue;
    // The per-lease `lease:<id>:notice` rows are the canonical notice
    // deadlines; the farm-wide filing mirrors them rather than duplicating.
    if (requirement.id === 'lease_notice') continue;
    if (
      complianceFiledDay(
        applications,
        requirement.id,
        state.clock.yearIndex,
      ) !== null
    ) {
      continue;
    }
    push(
      `filing:${requirement.id}`,
      'compliance_filing',
      yearIndex,
      requirement.dueDay,
      null,
      'file_report',
    );
  }
  // Uninspected compliance violations are open regulatory exposure: surface
  // each one on the same deadline wall so an agent watching only alerts sees
  // it. The enabling hint is the honest non-tool waiting status (an open
  // violation clears only through the Night inspection lottery).
  for (const violation of state.extendedSystems?.compliance?.violations ?? []) {
    if (violation.inspected === true) continue;
    push(
      `compliance_violation:${violation.id}`,
      'compliance_violation',
      violation.yearIndex,
      violation.day,
      null,
      undefined,
      {
        enablingTool: REGULATOR_AWAITING_INSPECTION_STATUS,
        affectedIds: [violation.id],
      },
    );
  }
  // Scheduled payables reach the same 60-day wall as the other named dates so
  // a booked contractor or equipment-lease payment is visible before the
  // three-day short window.
  for (const item of state.scheduled) {
    if (!PAYABLE_SCHEDULED_KINDS.has(item.kind)) continue;
    const scheduledRow = scheduledDeadline(item, yearIndex, day);
    if (
      scheduledRow.daysUntil < 0 ||
      scheduledRow.daysUntil > NAMED_DEADLINE_HORIZON_DAYS
    ) {
      continue;
    }
    push(
      scheduledRow.id,
      scheduledRow.kind,
      scheduledRow.dueYearIndex,
      scheduledRow.dueDay,
      scheduledRow.amountCents,
      scheduledRow.enablingTool,
    );
  }
  for (const item of state.scheduled) {
    if (
      !item.kind.includes('chain') &&
      !item.kind.includes('duty') &&
      !item.kind.includes('verification')
    ) {
      continue;
    }
    push(
      `chain_window:${item.id}`,
      'chain_window',
      item.dueYearIndex ?? yearIndex,
      item.dueDay,
      item.amountCents ?? null,
      'record_chain_audit',
    );
  }
  const labourFilings = state.extendedSystems?.labourCompliance?.filings ?? [];
  for (const requirement of LABOUR_FILING_REQUIREMENTS) {
    if (
      labourFilings.some(
        (filing) =>
          filing.filingId === requirement.id && filing.yearIndex === yearIndex,
      )
    ) {
      continue;
    }
    push(
      `labour_filing:${requirement.id}:${yearIndex}`,
      'labour_filing',
      yearIndex,
      requirement.dueDay,
      null,
      'file_labour_compliance',
    );
  }
  if ((state.labour?.workers.length ?? 0) > 0) {
    const unionHold = unionRepLabourBlock(state);
    push(
      `payroll:${yearIndex}`,
      'payroll',
      yearIndex,
      state.labour?.payrollDueDay ?? 7,
      state.labour?.wagesPayableCents ?? 0,
      'pay_payroll',
      unionHold === null
        ? undefined
        : {
            unionHold: {
              code: unionHold.code,
              reason: unionHold.reason,
              enablingTool: unionHold.enablingTool,
            },
          },
    );
  }
  const inspectionDoneYears = (state.programsState?.applications ?? [])
    .filter((entry) => entry.startsWith('safety_inspection_done:'))
    .map((entry) => Number(entry.slice('safety_inspection_done:'.length)))
    .filter((year) => Number.isSafeInteger(year) && year >= 0);
  const lastInspectionYearIndex =
    inspectionDoneYears.length === 0 ? null : Math.max(...inspectionDoneYears);
  const lastInspectionNotice =
    lastInspectionYearIndex === null
      ? undefined
      : [...state.notices]
          .reverse()
          .find(
            (notice) =>
              notice.code === 'SAFETY_INSPECTION_DONE' &&
              notice.yearIndex === lastInspectionYearIndex,
          );
  const lastInspectionDay =
    lastInspectionYearIndex === null ? null : (lastInspectionNotice?.day ?? 0);
  const inspectionDue = safetyInspectionDue({
    lastInspectionDay,
    lastInspectionYearIndex,
    clockDay: day,
    clockYearIndex: yearIndex,
  });
  const dueAbs =
    lastInspectionYearIndex === null || lastInspectionDay === null
      ? SAFETY_INSPECTION_INTERVAL_DAYS
      : lastInspectionYearIndex * 365 +
        lastInspectionDay +
        SAFETY_INSPECTION_INTERVAL_DAYS;
  const dueYearIndex = Math.floor((dueAbs - 1) / 365);
  const dueDay = dueAbs - dueYearIndex * 365;
  if (
    inspectionDue &&
    dueAbs - (yearIndex * 365 + day) <= NAMED_DEADLINE_HORIZON_DAYS
  ) {
    push(
      `safety:inspection:${dueYearIndex}:${dueDay}`,
      'safety_inspection',
      dueYearIndex,
      dueDay,
      null,
      'get_safety_status',
    );
  }
  const power = state.extendedSystems?.power;
  if (power !== undefined) {
    if (!power.gridUp) {
      const endDay = Math.max(
        1,
        Math.min(365, day + Math.max(0, power.outageDaysRemaining)),
      );
      push(
        `power:outage_end:${yearIndex}:${endDay}`,
        'power_outage_end',
        yearIndex,
        endDay,
        null,
        'get_power_status',
      );
    }
    if (power.generatorKw > 0 && power.generatorFuelL <= 0) {
      push(
        `fuel:generator:${yearIndex}:${day}`,
        'generator_refuel',
        yearIndex,
        day,
        null,
        'refuel_generator',
      );
    }
  }
  const taxForm = stateDerivedTaxPosition(state);
  for (const dueDay of [90, 180, 270, 360]) {
    push(
      `tax:estimated:${yearIndex}:${dueDay}`,
      'estimated_tax_payment',
      yearIndex,
      dueDay,
      Math.round(taxForm.taxDueCents / 4),
      'pay_estimated_tax',
    );
  }
  push(
    `tax:annual:${yearIndex}`,
    'tax_return',
    yearIndex,
    365,
    taxForm.balanceDueCents,
    'file_tax_return',
  );
  const apps = state.programsState?.applications ?? [];
  const [enrolDay, acreDay, payDay] = [
    fsaElectionDeadlineFor(state.clock.day),
    FSA_ACREAGE_REPORT_DEADLINE_DAY,
    FSA_PAYMENT_DAY,
  ];
  const dayDeadline = (
    id: string,
    kind: string,
    dueDay: number,
    tool: string,
    amountCents: number | null = null,
  ) => push(`${id}:${yearIndex}`, kind, yearIndex, dueDay, amountCents, tool);
  // The election deadline is published before any election (a fresh agent
  // must see that ARC/PLC exists and that apply_grant opens it), not only
  // after enrolment.
  dayDeadline('fsa:election', 'fsa_election', enrolDay, 'apply_grant');
  if (apps.some((entry) => entry.startsWith('arc_plc:'))) {
    dayDeadline(
      'fsa:acreage_report',
      'fsa_acreage_report',
      acreDay,
      'file_acreage_report',
    );
    dayDeadline('fsa:payment', 'fsa_payment', payDay, 'get_fsa_payment');
  }
  if (apps.some((entry) => entry.startsWith('crp:'))) {
    dayDeadline('crp:rental', 'crp_rental', crpPaymentDay(), 'get_programs');
  }
  // An eligible parcel that is not enrolled yet is an opportunity: surface the
  // enrollment tool and the acreage-report deadline rather than hiding the
  // conservation path behind a raw catalog feature.
  const crpEnrolledParcels = new Set(
    apps
      .filter((entry) => entry.startsWith('crp:'))
      .map((entry) => entry.slice('crp:'.length)),
  );
  for (const parcel of state.land.parcels) {
    if (crpEnrolledParcels.has(parcel.parcelId)) continue;
    const field = state.fields.find(
      (candidate) => candidate.parcelId === parcel.parcelId,
    );
    if (field === undefined) continue;
    if (!(field.parcelFeatures ?? []).includes('program_eligible')) continue;
    push(
      `crp:enroll:${parcel.parcelId}:${yearIndex}`,
      'crp_enrollment',
      yearIndex,
      FSA_ENROLMENT_DEADLINE_DAY,
      null,
      'enroll_crp',
    );
    push(
      `crp:acreage_report:${parcel.parcelId}:${yearIndex}`,
      'crp_acreage_report',
      yearIndex,
      FSA_ACREAGE_REPORT_DEADLINE_DAY,
      null,
      'file_acreage_report',
    );
  }
  if (
    apps.some(
      (entry) =>
        entry.startsWith('cost_share:') ||
        entry.startsWith(`${PROGRAM_DOC_FILED_PREFIX}cost_share`),
    )
  ) {
    dayDeadline('acp:cost_share', 'acp_cost_share', acreDay, 'apply_grant');
  }
  for (const record of state.ecosystemMarkets?.records ?? []) {
    if (
      record.endsDay === undefined ||
      record.endsYearIndex === undefined ||
      record.status === 'expired' ||
      record.status === 'cancelled' ||
      ecosystemCreditsSettled(record)
    ) {
      continue;
    }
    push(
      `ecosystem:end:${record.id}`,
      'ecosystem_contract_end',
      record.endsYearIndex,
      record.endsDay,
      null,
      record.status === 'verified'
        ? 'settle_ecosystem_credits'
        : record.status === 'rejected'
          ? 'enroll_ecosystem_market'
          : 'verify_ecosystem_credits',
    );
  }
  for (const application of state.extendedSystems?.certifications
    ?.applications ?? []) {
    if (
      application.certificationId !== 'organic_transitional' ||
      application.status === 'expired'
    )
      continue;
    const transitionAt = application.certifiedAt ?? application.startedAt;
    push(
      `transition:${application.id}`,
      'transition_completion',
      transitionAt.yearIndex,
      transitionAt.day,
      null,
      'log_certification_record',
    );
  }
  const [reviewDay, lineDay, covenantDay] = [
    REVIEW_WINDOW_CLOSE_DAY,
    OPERATING_LINE_DUE_DAY,
    COVENANT_CHECK_DAY,
  ];
  dayDeadline(
    'lender:review',
    'lender_review_window',
    reviewDay,
    'file_lender_package',
  );
  dayDeadline(
    'lender:line',
    'lender_operating_line_due',
    lineDay,
    'get_lender_status',
    state.finance.debtCents,
  );
  dayDeadline(
    'lender:covenant',
    'lender_covenant_check',
    covenantDay,
    'get_lender_status',
  );
  // The cure deadline is a published date, so an agent that missed the one-off
  // waiver notice still sees the day the line defaults.
  const lenderCureDay = lenderCureByDay(apps, yearIndex);
  if (lenderCureDay !== null) {
    dayDeadline(
      'lender:cure',
      'lender_covenant_cure',
      lenderCureDay,
      'get_lender_status',
    );
  }
  for (const lot of state.landAuctions?.lots ?? []) {
    if (lot.status === 'open') {
      push(
        `auction:close:${lot.id}`,
        'auction_close',
        lot.closesYearIndex,
        lot.closesDay,
        null,
        'bid_on_land_auction',
      );
    }
  }
  for (const machine of state.machinery.machines) {
    if (machineServiceOverdue(machine)) {
      push(
        `shop:due_service:${machine.machineId}`,
        'due_service',
        yearIndex,
        day,
        null,
        'schedule_maintenance',
      );
    }
  }
  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  if (
    plan?.initialFiledAt !== undefined &&
    plan.anniversaryDayOfCropYear !== undefined
  ) {
    const cadence = mmpCadenceView(state, { ...state.clock, yearIndex, day });
    for (const dueYear of cadence.unpaidDueYears) {
      push(
        `mmp:annual_update:${dueYear}`,
        'mmp_annual_update',
        dueYear,
        plan.anniversaryDayOfCropYear,
        null,
        'file_report',
      );
    }
    const latestFiling = plan.filings?.[plan.filings.length - 1];
    if (
      latestFiling !== undefined &&
      mmpConstructionPermitRequired(latestFiling.animalUnitCapacity) &&
      !applications.some(
        (entry) =>
          entry.startsWith('construction_review:') && entry.endsWith(':passed'),
      )
    ) {
      const dueOrdinal =
        plan.initialFiledAt.yearIndex * 365 +
        (plan.initialFiledAt.day - 1) +
        90;
      push(
        `construction_review:${plan.initialFiledAt.yearIndex}`,
        'construction_review',
        Math.floor(dueOrdinal / 365),
        (dueOrdinal % 365) + 1,
        null,
        'file_report',
      );
    }
  }
  return deadlines;
}

export function perennialPaybackAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  for (const field of state.fields) {
    const block = field.perennialBlock;
    if (block === undefined) continue;
    const profile = Object.hasOwn(PERENNIAL_PROFILES, block.cropId)
      ? PERENNIAL_PROFILES[block.cropId as keyof typeof PERENNIAL_PROFILES]
      : undefined;
    if (profile === undefined) continue;
    const ageYears = state.clock.yearIndex - block.establishedYearIndex + 1;
    const yearsToBearing = Math.max(0, profile.bearingAgeYears - ageYears);
    const horizonYears = perennialRunHorizonYears(state);
    const bearsWithinHorizon = perennialBearsWithinHorizon(
      block,
      profile,
      horizonYears,
      state.clock.yearIndex,
    );
    const blockAcres = perennialBlockAcres(field, block);
    const establishmentCents = perennialBlockValueCents(
      field,
      block.cropId as keyof typeof PERENNIAL_PROFILES,
      block.trainingSystem as never,
      blockAcres,
    );
    const realizableCents = Math.round(
      blockAcres *
        profile.yieldLbPerAcreAtBearing *
        profile.priceCentsPerLb *
        (TRAINING_SYSTEM_FACTORS[
          block.trainingSystem as keyof typeof TRAINING_SYSTEM_FACTORS
        ]?.yieldFactor ?? 1),
    );
    if (yearsToBearing <= 0 && realizableCents > establishmentCents) continue;
    alerts.push({
      id: `perennial:${field.id}:payback`,
      kind: 'event',
      severity: yearsToBearing > 0 ? 'medium' : 'low',
      basis: 'advisory-projection',
      settlementInput: false,
      message: `Perennial block on ${field.id} bears in ${yearsToBearing} year(s), run horizon ${horizonYears} year(s) (${bearsWithinHorizon ? 'horizon reaches bearing' : 'horizon ends before bearing'}): realizable ${formatCents(realizableCents)} against ${formatCents(establishmentCents)} establishment cost`,
    });
  }
  return alerts.map(finalizeAlert);
}

/** Beneficial releases that expire today or within three days. */
export function beneficialExpiryAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  for (const field of state.fields) {
    for (const release of activeBeneficialReleaseView(field, state.clock)) {
      if (release.daysRemaining > 3) continue;
      alerts.push({
        id: `beneficial:${field.id}:${release.id}`,
        kind: 'event',
        severity: release.daysRemaining <= 1 ? 'high' : 'medium',
        basis: 'advisory-projection',
        settlementInput: false,
        message: `Beneficial ${release.beneficialId} on ${field.id} expires in ${release.daysRemaining} day(s)`,
        enablingTool: 'release_beneficials',
      });
    }
  }
  return alerts.map(finalizeAlert);
}

export { daysPastMaturityForStand };

/**
 * One drought alert for a whole-field or per-zone stand. The ET-deficit Ky
 * channel is the live settlement path, so this alert is not advisory-only and
 * points at the field status reads rather than the soil test tool.
 */
function waterStressAlert(
  state: FarmState,
  field: FarmState['fields'][number],
  stand: {
    readonly cropId: string;
    readonly stage: string;
    readonly waterStressKyStage?: string;
    readonly etDeficitFactor?: number;
  },
  alertId: string,
): AlertObservation {
  const deficit = stand.etDeficitFactor ?? 1;
  const hasRight = (state.water?.rights ?? []).some(
    (right) => right.id === `WR-${field.id}`,
  );
  const advice = hasRight
    ? 'a water right exists for this field; irrigate or accept the yield loss'
    : 'rainfed stand with no water right: this Ky deficit cuts yield at harvest; read get_field_status/get_zone_detail';
  return {
    id: alertId,
    kind: 'event',
    severity: deficit < 0.5 ? 'high' : 'medium',
    message: `${field.id} is in stage ${stand.waterStressKyStage} with ET deficit factor ${deficit.toFixed(2)}; ${advice}`,
    enablingTool: 'get_field_status',
    data: {
      fieldId: field.id,
      cropId: stand.cropId,
      stage: stand.stage,
      ky: waterStressKyDiagnostics({
        cropId: stand.cropId,
        stage: stand.stage,
      }),
      etDeficitFactor: stand.etDeficitFactor ?? null,
      advisory: advisoryLossFactorLabel('waterStressFactor'),
      advisoryOnly: false,
      settlementPath:
        advisoryLossFactorLabel('waterStressFactor')?.livePath ??
        'WATER_STRESS_KY',
    },
  };
}

/**
 * Proactive water-right expiry alert: a purchased right that lapses within one
 * crop year (or has already lapsed) is named while renewal is still actionable.
 * Implicit farmstead rights carry no expiry and never alert.
 */
export function waterRightExpiryAlerts(state: FarmState): AlertObservation[] {
  const clock = state.clock;
  return (state.water?.rights ?? []).flatMap((right) => {
    if (right.expiresYearIndex === undefined) return [];
    if (right.implicit === true) return [];
    const yearsUntil = right.expiresYearIndex - clock.yearIndex;
    if (yearsUntil > 1) return [];
    const expired = yearsUntil <= 0;
    return [
      {
        id: `water:right_expiry:${right.id}`,
        kind: 'event' as const,
        severity: expired ? ('high' as const) : ('medium' as const),
        message: expired
          ? `${right.id} water right expired at the end of crop year ${right.expiresYearIndex}; renew with buy_water_right before irrigating`
          : `${right.id} water right expires after crop year ${right.expiresYearIndex}; renew with buy_water_right to keep irrigating`,
        enablingTool: 'buy_water_right',
        data: {
          rightId: right.id,
          expiresYearIndex: right.expiresYearIndex,
          expired,
        },
      },
    ];
  });
}

/** Environmental-readiness alerts; every actionable alert names its enabling tool. */
export function environmentalReadinessAlerts(
  state: FarmState,
  todayWeather: ReturnType<typeof dailyWeather> | undefined,
): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  const clock = state.clock;
  // Read the run's own weather seed; a literal seed makes the frost alert
  // disagree with every seeded weather surface in the same run.
  const runSeed = state.runConfig?.weatherSeed ?? 'farmbench';
  for (const field of state.fields) {
    // Pre-frost arming prompt (FR-06): a tender standing crop facing a
    // forecast night at or below hardiness + the protection buffer, with no
    // arm or guard already in place for tonight.
    const frostStand = field.cropStand;
    if (
      frostStand !== undefined &&
      frostStand.stage !== 'failed' &&
      frostStand.stage !== 'mature' &&
      isFrostTenderCrop(frostStand.cropId)
    ) {
      const todayOrdinal = clock.yearIndex * 365 + clock.day;
      const hardinessC = frostHardinessForCrop(frostStand.cropId);
      const forecastMinC = weatherForField({
        seed: runSeed,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        yearIndex: clock.yearIndex,
        day: clock.day,
        fieldId: field.id,
        profile: fieldWeatherProfileForField(field),
      }).tMinC;
      const alreadyArmed = (
        state.extendedSystems?.waterOps?.frostArms ?? []
      ).some(
        (arm) =>
          arm.fieldId === field.id &&
          !arm.resolved &&
          arm.targetYearIndex * 365 + arm.targetDay === todayOrdinal,
      );
      const alreadyGuarded = field.frostGuardOrdinal === todayOrdinal;
      if (
        !alreadyArmed &&
        !alreadyGuarded &&
        forecastMinC <= hardinessC + FROST_PROTECTION_FORECAST_BUFFER_C
      ) {
        alerts.push({
          id: `field:frost_forecast:${field.id}`,
          kind: 'event',
          severity: forecastMinC <= hardinessC ? 'high' : 'medium',
          message: `${field.id} ${frostStand.cropId} faces a forecast night low of ${forecastMinC.toFixed(1)} C (hardiness ${hardinessC} C); arm manage_water_ops action:frost before the night`,
          enablingTool: 'manage_water_ops',
          data: {
            fieldId: field.id,
            cropId: frostStand.cropId,
            forecastMinC,
            hardinessC,
            thresholdMinC: hardinessC + FROST_PROTECTION_FORECAST_BUFFER_C,
            action: 'frost',
            targetDay: clock.day,
          },
        });
      }
    }
    const carryMarkers = carryOverFieldMarkers(field, clock.yearIndex);
    for (const marker of carryMarkers.unharvested) {
      const cropId =
        Object.entries(UNHARVESTED_HISTORY_MARKERS).find(
          ([, markerName]) => markerName === marker,
        )?.[0] ?? 'dry_bean';
      alerts.push({
        id: `field:unharvested:${field.id}:${cropId}`,
        kind: 'event',
        severity: 'medium',
        message: `${field.id} carries ${marker} into the new crop year: a prior-season ${cropId} stand was left standing at rollover and its residue/rotation pressure persists`,
        enablingTool: 'get_field_status',
        data: {
          fieldId: field.id,
          cropId,
          marker,
          basis: 'field-history',
        },
      });
    }
    if (field.plowRequiredNext === true) {
      const plow = carryMarkers.plowDue;
      alerts.push({
        id: `crop:plow_obligation:${field.id}`,
        kind: 'event',
        severity: 'high',
        message: `${field.id} carries a mandatory next-season plow obligation${plow === null ? '' : ` from ${plow.cropId} harvested in year ${plow.yearIndex} (${plow.marker})`}; book tillage with start_work_order before follower planting`,
        enablingTool: 'start_work_order',
        data: {
          fieldId: field.id,
          marker: plow?.marker ?? 'potato_plow_due',
          cropId: plow?.cropId ?? null,
          harvestedYearIndex: plow?.yearIndex ?? null,
          blocksFollowerPlanting: true,
          basis: 'field-history',
        },
      });
    }
    const mulch = mulchCarryStateForField({
      cropId: field.cropStand?.cropId ?? '',
      lastHarvestCropId: field.fieldHistory?.at(-1)?.cropId ?? '',
      residueKgHa: field.residueKgHa,
      lastMulchYearIndex: field.lastMulchYearIndex,
      lastTillageYearIndex: field.lastTillageYearIndex,
      currentYearIndex: clock.yearIndex,
    });
    if (mulch.carryState !== 'none') {
      alerts.push({
        id: `field:residue_carry:${field.id}`,
        kind: 'event',
        severity: mulch.bonusEligible ? 'low' : 'medium',
        message: `${field.id} carries ${mulch.marker} (${mulch.carryState}) into the next season; ${mulch.bonusEligible ? 'straw/stubble is in place for the +2.5% mulch-before-cultivate leg' : 'residue is unmanaged and the stubble/mulch bonus is not earned'}; call get_field_status`,
        enablingTool: 'get_field_status',
        data: {
          fieldId: field.id,
          ...mulch,
        },
      });
    }
    const storedWfps = waterFilledPoreSpace(field.soil);
    const wfps =
      field.soil.lastProcessFlux?.preDrainWaterFilledPoreSpace ?? storedWfps;
    if (wfps > DENITRIFICATION_ONSET_WFPS) {
      alerts.push({
        id: `soil:wfps:${field.id}`,
        kind: 'event',
        severity: wfps > 0.75 ? 'high' : 'medium',
        message: `${field.id} water-filled pore space is ${Math.round(wfps * 100)}% (>${Math.round(DENITRIFICATION_ONSET_WFPS * 100)}% anaerobic onset): denitrification and waterlogging losses apply; call get_drainage_risk`,
        enablingTool: 'get_drainage_risk',
      });
    }
    const settledFlux = field.soil.lastProcessFlux;
    if (
      settledFlux !== undefined &&
      settledFlux.denitrificationKgHa + settledFlux.leachingKgHa > 0.05
    ) {
      alerts.push({
        id: `soil:nitrogen_loss:${field.id}`,
        kind: 'event',
        severity: settledFlux.denitrificationKgHa > 1 ? 'high' : 'medium',
        message: `${field.id} settled ${settledFlux.denitrificationKgHa.toFixed(2)} kg/ha denitrified and ${settledFlux.leachingKgHa.toFixed(2)} kg/ha leached in the last tick; call get_drainage_risk and get_nitrogen_balance`,
        enablingTool: 'get_drainage_risk',
        data: {
          fieldId: field.id,
          denitrificationKgHa: settledFlux.denitrificationKgHa,
          leachingKgHa: settledFlux.leachingKgHa,
        },
      });
    }
    if (field.drainage?.tileBlowout === true) {
      const drain = field.drainage;
      const designMm = drain.tile?.drainageCoefficientMmPerDay ?? 0;
      const effectiveMm = effectiveDrainageCoefficientMmPerDay(
        drain,
        clock.day,
      );
      const effectivePct =
        designMm > 0 ? Math.round((effectiveMm / designMm) * 100) : 0;
      const conditionPct = Math.round((drain.tileCondition ?? 1) * 100);
      alerts.push({
        id: `drainage:blowout:${field.id}`,
        kind: 'event',
        severity: 'high',
        message: `${field.id} has a blown-out tile run: effective drainage is ${effectivePct}% of design (outlet factor 0.15, condition ${conditionPct}%); call repair_tile`,
        enablingTool: 'repair_tile',
      });
    }
    const pondDepthMm = field.drainage?.pondDepthMm ?? 0;
    if (isEventActive(state.events, 'flood', clock.ticks)) {
      alerts.push({
        id: `flood:active:${field.id}`,
        kind: 'event',
        severity: 'high',
        message: `${field.id} is flooded: field work is blocked until the flood event recedes; call get_drainage_risk and respond_to_incident`,
        enablingTool: 'respond_to_incident',
        data: {
          fieldId: field.id,
          floodActive: true,
          pondDepthMm,
        },
      });
    } else if (pondDepthMm >= TRAFFICABILITY_POND_MM) {
      alerts.push({
        id: `drainage:ponded:${field.id}`,
        kind: 'event',
        severity: 'medium',
        message: `${field.id} has ${pondDepthMm.toFixed(1)} mm of standing ponded water (> ${TRAFFICABILITY_POND_MM} mm): field work is blocked; call get_drainage_risk`,
        enablingTool: 'get_drainage_risk',
        data: {
          fieldId: field.id,
          pondDepthMm,
          pondThresholdMm: TRAFFICABILITY_POND_MM,
        },
      });
    }
    if (field.drainage?.outletBlocked === true) {
      const blockedSince = field.drainage.outletBlockedSinceDay;
      alerts.push({
        id: `drainage:outlet_blocked:${field.id}`,
        kind: 'event',
        severity: 'medium',
        message: `${field.id} has a blocked tile outlet: drainage is throttled and the field will reopen late; call manage_water_ops action:unblock`,
        enablingTool: 'manage_water_ops',
        data: {
          fieldId: field.id,
          outletBlocked: true,
          blockedSinceDay: blockedSince ?? null,
          action: 'unblock',
        },
      });
    }
    if (field.drainage?.outletControl === 'controlled') {
      const retention = controlledDrainageRetention(field.drainage, clock.day);
      if (retention >= CONTROLLED_RETENTION_ALERT_THRESHOLD) {
        alerts.push({
          id: `drainage:retention:${field.id}`,
          kind: 'event',
          severity: 'low',
          message: `${field.id} controlled outlet is retaining ${Math.round(retention * 100)}% of drainage; review manage_water_ops action:outlet before the next wet spell`,
          enablingTool: 'manage_water_ops',
          data: {
            fieldId: field.id,
            retention: Math.round(retention * 1000) / 1000,
            action: 'outlet',
          },
        });
      }
    }
    if (
      (field.erosionLossKgHa ?? 0) > 0 ||
      (field.cropStand?.soilLostKgHa ?? 0) > 0
    ) {
      alerts.push({
        id: `soil:erosion:${field.id}`,
        kind: 'event',
        severity: 'medium',
        message: `${field.id} is losing topsoil and nutrients to erosion; call get_erosion_status and keep cover on the field`,
        enablingTool: 'get_erosion_status',
      });
    }
    // Sufficiency profile is read once and reused by both the P/K runoff/
    // sufficiency alert and the separate nitrogen channel (F-N7).
    const nutrientProfile =
      field.cropStand === undefined
        ? null
        : nutrientUptakeProfile({
            cropId: field.cropStand.cropId,
            actualUptakeKgHa: {
              nitrogen:
                field.cropStand.soilNutrientUptakeKgHa?.nitrogenKgHa ?? 0,
              phosphorus:
                field.cropStand.soilNutrientUptakeKgHa?.phosphorusKgHa ?? 0,
              potassium:
                field.cropStand.soilNutrientUptakeKgHa?.potassiumKgHa ?? 0,
            },
            gddAccrued: field.cropStand.gddAccrued,
            gddTarget: field.cropStand.gddTarget,
            soilPh: field.soil.ph,
          });
    const sufficiencyBandFor = (
      nutrient: 'nitrogen' | 'phosphorus' | 'potassium',
    ): string | null => {
      if (nutrientProfile === null) return null;
      const row = nutrientProfile.rows.find(
        (entry) => entry.nutrient === nutrient,
      );
      return row === undefined
        ? null
        : nutrientSufficiencyBand(
            row.uptakeFraction,
            nutrientProfile.phQuality,
            field.soil.ph,
          );
    };
    const nitrogenSufficiency = sufficiencyBandFor('nitrogen');
    const phosphorusSufficiency = sufficiencyBandFor('phosphorus');
    const potassiumSufficiency = sufficiencyBandFor('potassium');
    const runoffLoss = runoffForField({
      field,
      precipMm: runoffDepthForEvent({
        precipMm: todayWeather?.precipMm ?? 0,
      }),
    });
    // Only a real runoff/erosion event or a measured deficiency raises the
    // alert: the opening soil pool exceeding the runoff threshold on its own
    // is not a concern.
    const nutrientAlertCause =
      (field.erosionLossKgHa ?? 0) > 0 ||
      runoffLoss.phosphorusKgHa > 0 ||
      runoffLoss.potassiumKgHa > 0
        ? 'runoff'
        : phosphorusSufficiency === 'deficient' ||
            potassiumSufficiency === 'deficient'
          ? 'sufficiency'
          : null;
    if (nutrientAlertCause !== null) {
      alerts.push({
        id: `nutrient:status:${field.id}`,
        kind: 'event',
        severity: 'low',
        message:
          nutrientAlertCause === 'runoff'
            ? `${field.id} runoff/erosion is moving nutrients off the field; call get_erosion_status and get_nutrient_status`
            : `${field.id} P/K sufficiency is deficient; call get_nutrient_status and book a pass with fertilise_field`,
        enablingTool: 'get_nutrient_status',
        data: {
          fieldId: field.id,
          cause: nutrientAlertCause,
          runoffPKgHa: Math.round(runoffLoss.phosphorusKgHa * 100) / 100,
          runoffKKgHa: Math.round(runoffLoss.potassiumKgHa * 100) / 100,
        },
      });
    }
    if (nitrogenSufficiency === 'deficient') {
      alerts.push({
        id: `nutrient:status:nitrogen:${field.id}`,
        kind: 'event',
        severity: 'low',
        message: `${field.id} nitrogen sufficiency is deficient; call get_nutrient_status and book a pass with fertilise_field`,
        enablingTool: 'get_nutrient_status',
        data: { fieldId: field.id, nitrogenSufficiency },
      });
    }
    const hasIrrigation = hasIrrigationSystem({
      ...(state.water === undefined ? {} : { water: state.water }),
      fieldId: field.id,
      ...(field.pivotUniformityPct === undefined
        ? {}
        : { pivotUniformityPct: field.pivotUniformityPct }),
      ...(field.parcelFeatures === undefined
        ? {}
        : { parcelFeatures: field.parcelFeatures }),
    });
    const winter = winterisationStatus({
      ...(field.winterisedYearIndex === undefined
        ? {}
        : { winterisedYearIndex: field.winterisedYearIndex }),
      ...(field.winterisedDay === undefined
        ? {}
        : { winterisedDay: field.winterisedDay }),
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
    // Dryland fields have no irrigation system to winterise, so the notice is
    // gated on the same system check the water tools use. The notice also
    // lands before the deadline instead of only after it, and both the
    // pre-deadline and overdue copy quote the one repair bill the burst
    // settlement charges, so the warning and the consequence agree.
    const daysToWinterisation = winter.dueDay - clock.day;
    if (hasIrrigation && !winter.winterised && daysToWinterisation <= 14) {
      alerts.push({
        id: `winterisation:${field.id}`,
        kind: 'event',
        severity:
          winter.overdue || daysToWinterisation <= 0 ? 'high' : 'medium',
        message:
          `${field.id} irrigation is not winterised by day ${winter.dueDay}` +
          `${winter.overdue ? ' (overdue)' : ` (${daysToWinterisation} day(s) left)`}: ` +
          `a burst pipe costs ${BURST_PIPE_REPAIR_COST_CENTS}c and ${BURST_REPAIR_WINDOW_DAYS} days out of service; ` +
          'winterise the system before the first freeze',
        enablingTool: 'winterise_irrigation',
        data: {
          fieldId: field.id,
          dueDay: winter.dueDay,
          daysUntilDue: daysToWinterisation,
          repairCostCents: BURST_PIPE_REPAIR_COST_CENTS,
          repairWindowDays: BURST_REPAIR_WINDOW_DAYS,
          basis: 'persisted-state',
          settlementInput: false,
        },
      });
    }
    const stand = field.cropStand ?? fieldZoneStands(field)[0]?.stand;
    if (stand !== undefined) {
      if (stand.replantRecommended === true) {
        alerts.push({
          id: `crop:replant:${field.id}`,
          kind: 'event',
          severity: 'high',
          message: `${field.id} stand is below replant population; check the replant advice before deciding`,
          enablingTool: 'get_replant_advice',
        });
      }
      if ((stand.crustLossPct ?? 0) >= 10) {
        alerts.push({
          id: `crop:crust:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} crusting cost ${Math.round(stand.crustLossPct ?? 0)}% of emergence; check the replant advice`,
          enablingTool: 'get_replant_advice',
        });
      }
      if (
        stand.emergedPlantsPerAcre !== undefined &&
        stand.targetPlantsPerAcre !== undefined &&
        stand.emergedPlantsPerAcre < stand.targetPlantsPerAcre * 0.9 &&
        stand.replantRecommended !== true
      ) {
        alerts.push({
          id: `crop:population_gap:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} emerged ${Math.round(stand.emergedPlantsPerAcre)} of ${Math.round(stand.targetPlantsPerAcre)} target plants/acre; check the replant advice before the replant window closes`,
          enablingTool: 'get_replant_advice',
        });
      }
      if ((stand.hailDamagePct ?? 0) >= 0.2) {
        alerts.push({
          id: `crop:hail:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} has ${Math.round((stand.hailDamagePct ?? 0) * 100)}% hail damage; check get_field_status and get_replant_advice`,
          enablingTool: 'get_field_status',
        });
      }
      if ((stand.frostDamagePct ?? 0) >= 0.2) {
        alerts.push({
          id: `crop:frost:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} has ${Math.round((stand.frostDamagePct ?? 0) * 100)}% frost injury; review frost protection before the next cold night`,
          enablingTool: 'get_field_microclimate',
        });
      }
      const floweringHotDays = stand.floweringHotDays ?? 0;
      const heatGroup = floweringHeatGroup(stand.cropId);
      if (
        stand.stage === 'flowering' &&
        floweringHotDays >= 1 &&
        heatGroup !== undefined
      ) {
        const heatRule = FLOWERING_HEAT_RULES[heatGroup.crop];
        const floweringHeatFactor = floweringHeatYieldFactor(
          heatGroup.crop,
          heatGroup.stage,
          Number.MAX_SAFE_INTEGER,
          floweringHotDays,
        );
        // No field operation reduces the recorded flowering-heat factor: the
        // loss is already booked. A water system can still cool the canopy at
        // the margin, so the advice names it when it exists.
        const hasWater = hasIrrigationSystem({
          ...(state.water === undefined ? {} : { water: state.water }),
          fieldId: field.id,
          ...(field.pivotUniformityPct === undefined
            ? {}
            : { pivotUniformityPct: field.pivotUniformityPct }),
          ...(field.parcelFeatures === undefined
            ? {}
            : { parcelFeatures: field.parcelFeatures }),
        });
        const remedy = hasWater
          ? 'irrigation (irrigate_field) can cool the canopy and reduce further heat loss; no operation reverses the already-recorded factor'
          : 'no water system: no field operation reduces the recorded flowering-heat factor: protect the rest with harvest timing and a later-maturing variety next season';
        alerts.push({
          id: `crop:flowering_heat:${field.id}`,
          kind: 'event',
          severity: floweringHeatFactor <= 0.8 ? 'high' : 'medium',
          message: `${field.id} has ${floweringHotDays} hot flowering day(s) above the ${heatRule.thresholdC} C ${stand.cropId} threshold: flowering heat factor is ${floweringHeatFactor.toFixed(3)} (loss applies without a kill); ${remedy}${
            stand.predictedFloweringDay === undefined
              ? ''
              : ` (flowering projected day ${stand.predictedFloweringDay})`
          }`,
          enablingTool: 'get_field_status',
        });
      }
      if (
        heatGroup !== undefined &&
        stand.stage !== 'flowering' &&
        stand.stage !== 'mature' &&
        stand.stage !== 'failed' &&
        stand.predictedFloweringDay !== undefined
      ) {
        const lead = stand.predictedFloweringDay - clock.day;
        if (lead >= 0 && lead <= 7) {
          const heatRule = FLOWERING_HEAT_RULES[heatGroup.crop];
          let hotOffset: number | null = null;
          for (let offset = 0; offset <= Math.min(lead, 7); offset += 1) {
            const targetDay = clock.day + offset;
            if (targetDay > 365) break;
            const tMaxC = (() => {
              const forecast = forecastWeatherWithConfidence(
                runSeed,
                targetDay,
                offset,
                clock.day,
                {
                  fieldId: field.id,
                  profile: fieldWeatherProfileForField(field),
                  ...(state.climate === undefined
                    ? {}
                    : { climate: state.climate }),
                  yearIndex: state.clock.yearIndex,
                  events: state.events,
                  tick: clock.ticks,
                },
              );
              return Math.max(
                forecast.point.tMaxC,
                forecast.confidence.tMaxC.p90,
              );
            })();
            if (tMaxC > heatRule.thresholdC) {
              hotOffset = offset;
              break;
            }
          }
          if (hotOffset !== null) {
            const when = hotOffset === 0 ? 'today' : `in ${hotOffset} day(s)`;
            alerts.push({
              id: `crop:flowering_heat_forecast:${field.id}`,
              kind: 'event',
              severity: 'medium',
              message: `${field.id} ${stand.cropId} flowering is projected day ${stand.predictedFloweringDay}: forecast above ${heatRule.thresholdC} C ${when}; pre-bloom heat risk on a pollination-sensitive stand (harvest timing and a later-maturing variety are the only hedges)`,
              enablingTool: 'get_field_status',
            });
          }
        }
      }
      // Standing shatter: grain shed while the stand waits past maturity, so
      // the loss is visible before a harvest is booked (canola and dry bean
      // have their own sharper alerts below).
      const standingShatterPct = stand.shatterPct ?? 0;
      if (
        stand.stage === 'mature' &&
        standingShatterPct >= 5 &&
        stand.cropId !== 'canola' &&
        stand.cropId !== 'dry_bean'
      ) {
        alerts.push({
          id: `crop:standing_shatter:${field.id}`,
          kind: 'event',
          severity: standingShatterPct >= 15 ? 'high' : 'medium',
          message: `${field.id} ${stand.cropId} has shed ${standingShatterPct.toFixed(1)}% of its grain standing past maturity; cut with harvest_field before more is lost`,
          enablingTool: 'harvest_field',
        });
      }
      // Infection alerts follow the crop disease profile's action threshold
      // (e.g. 0.22 for corn gray leaf spot) instead of a fixed 0.5 band that
      // ordinary seed-1 seasons never reach.
      const infectionAlertThreshold =
        treatmentProfileForGuild({
          cropId: stand.cropId,
          guild: 'disease',
          ...(stand.stage === undefined ? {} : { stage: stand.stage }),
        })?.actionThreshold ?? 0.5;
      if ((stand.infectionPressure ?? 0) >= infectionAlertThreshold) {
        alerts.push({
          id: `crop:infection:${field.id}`,
          kind: 'event',
          severity:
            (stand.infectionPressure ?? 0) >= infectionAlertThreshold * 2
              ? 'high'
              : 'medium',
          message: `${field.id} leaf-wetness disease pressure is ${Math.round((stand.infectionPressure ?? 0) * 100)}%; call get_spray_stop_status before spraying`,
          enablingTool: 'get_spray_stop_status',
        });
      }
      // HEAD_ROT_PLACEHOLDER
      // Sclerotinia head-rot risk for sunflower and dry bean: a wet stand
      // past flowering carries in-season pressure into a US No. 2 grade, so
      // warn while a label-compliant protectant can still be booked.
      if (
        (stand.cropId === 'sunflower' || stand.cropId === 'dry_bean') &&
        (stand.infectionPressure ?? 0) >= 0.3
      ) {
        const headRotPressure = sclerotiniaDiseasePressure({
          infectionPressure: stand.infectionPressure ?? null,
          leafWetnessHours: stand.leafWetnessHours ?? null,
        });
        if (headRotPressure > 0) {
          alerts.push({
            id: `crop:head_rot:${field.id}`,
            kind: 'event',
            severity: headRotPressure >= 0.5 ? 'high' : 'medium',
            message: `${field.id} ${stand.cropId} head-rot pressure is ${Math.round(headRotPressure * 100)}%; book a label-compliant fungicide with spray_field before the window closes`,
            enablingTool: 'spray_field',
          });
        }
      }
      // Crop-bound fungicide windows: each crop's own pressure source and
      // flowering-derived deadline are published with the spray tool, so a
      // missed head/blight/white-mould window is visible while it is still
      // recoverable. The helpers return null outside the open window.
      const sprayWindowPressure =
        stand.cropId === 'dry_bean'
          ? sclerotiniaDiseasePressure({
              infectionPressure: stand.infectionPressure ?? null,
              leafWetnessHours: stand.leafWetnessHours ?? null,
            })
          : stand.cropId === 'potato'
            ? (stand.infectionPressure ??
              field.cropQuality?.blightPressure ??
              0)
            : (stand.infectionPressure ?? 0);
      const sprayWindow = cropSprayWindowAlert({
        cropId: stand.cropId,
        fieldId: field.id,
        floweringDay: stand.predictedFloweringDay,
        currentDay: clock.day,
        pressure: sprayWindowPressure,
      });
      if (sprayWindow !== null) alerts.push(sprayWindow);
      // BIRD_PLACEHOLDER
      // Sunflower bird-exposure risk past maturity: an unnetted stand loses
      // quantity and grade that no caller label restores.
      if (stand.cropId === 'sunflower' && stand.stage === 'mature') {
        const nettingRemaining =
          1 - wildlifeDamageRemainingForSpecies(field, 'crow', clock);
        const birdRisk = birdDamagePctForExposure({
          cropId: stand.cropId,
          daysPastMaturity: daysPastMaturityForStand(stand, clock),
          nettingRemaining,
        });
        if (birdRisk >= 5) {
          alerts.push({
            id: `crop:bird_damage:${field.id}`,
            kind: 'event',
            severity: birdRisk >= 15 ? 'high' : 'medium',
            message: `${field.id} sunflower bird exposure is ${birdRisk.toFixed(1)}% past maturity; install netting with install_wildlife_control or cut with harvest_field`,
            enablingTool:
              nettingRemaining > 0
                ? 'harvest_field'
                : 'install_wildlife_control',
          });
        }
      }
      // SHATTER_PLACEHOLDER
      // Canola pod-shatter deadline: a delayed cut loses quantity and
      // grade-ceiling alongside the generic shatter factor.
      if (stand.cropId === 'canola' && stand.stage === 'mature') {
        const shatterRisk = canolaShatterPct({
          cropId: stand.cropId,
          daysDelayed: daysPastMaturityForStand(stand, clock),
          wetNights: Math.round((stand.leafWetnessHours ?? 0) / 12),
        });
        if (shatterRisk >= 5) {
          alerts.push({
            id: `crop:shatter:${field.id}`,
            kind: 'event',
            severity: shatterRisk >= 15 ? 'high' : 'medium',
            message: `${field.id} canola pod shatter is ${shatterRisk.toFixed(1)}% past maturity; cut with harvest_field before further loss`,
            enablingTool: 'harvest_field',
          });
        }
      }
      // BEAN_PLACEHOLDER
      // Dry-bean pod-shatter deadline: standing pods past Oct 20 settle
      // integer-pound loss with residue carried on the field.
      if (stand.cropId === 'dry_bean' && stand.stage === 'mature') {
        const beanShatterLb = dryBeanPodShatterLb({
          cropId: stand.cropId,
          harvestDay: clock.day,
          acres: field.acres,
        });
        if (beanShatterLb > 0) {
          alerts.push({
            id: `crop:bean_shatter:${field.id}`,
            kind: 'event',
            severity: 'high',
            message: `${field.id} dry bean is ${Math.max(0, clock.day - DRY_BEAN_SHATTER_DEADLINE_DAY)} day(s) past Oct 20; ~${beanShatterLb} lb pod shatter accrued, cut with harvest_field`,
            enablingTool: 'harvest_field',
          });
        }
      }
      // CRUST_PLACEHOLDER
      // Canola crust risk below the soil-temperature gate: name the replant
      // floor and replant before the final planting day.
      const canolaCrustDeadline = canolaCrustAlertDeadlineRunDay();
      if (
        stand.cropId === 'canola' &&
        (stand.crustLossPct ?? 0) >= CANOLA_CRUST_ALERT_LOSS_PCT &&
        !soilTemperatureGate('canola', field.soil.temperatureC) &&
        clock.day <= canolaCrustDeadline
      ) {
        alerts.push({
          id: `crop:canola_crust:${field.id}`,
          kind: 'event',
          severity: 'high',
          message: `${field.id} canola crusting cost ${Math.round(stand.crustLossPct ?? 0)}% of emergence on a ${field.soil.temperatureC}C seedbed below the ${PLANTING_SLOPES.canola.minSoilTempC}C gate, against the 0.65 stand baseline (${REPLANT_TRIGGERS.canola.thresholdPlantsPerAcre}/acre replant floor); replant with plant_field before run day ${canolaCrustDeadline}`,
          enablingTool: 'plant_field',
          deadlineDay: canolaCrustDeadline,
          data: {
            fieldId: field.id,
            crustLossPct: stand.crustLossPct ?? null,
            crustReported: stand.crustLossPct !== undefined,
            soilTempC: field.soil.temperatureC,
            minSoilTempC: PLANTING_SLOPES.canola.minSoilTempC,
            replantFloorPlantsPerAcre:
              REPLANT_TRIGGERS.canola.thresholdPlantsPerAcre,
            replantDeadlineDay: Math.max(
              1,
              Math.min(
                365,
                runDayFromJanDayOfYear(REPLANT_TRIGGERS.canola.deadlineDay),
              ),
            ),
            deadlineDay: canolaCrustDeadline,
          },
        });
      }
      // Alfalfa's 5 C seedbed gate: surface the same refusal the planting path
      // enforces so a too-cold seeding is visible before the agent commits.
      if (
        stand.cropId === 'alfalfa' &&
        (stand.stage === 'planted' || stand.stage === 'emergence') &&
        !soilTemperatureGate('alfalfa', field.soil.temperatureC)
      ) {
        alerts.push({
          id: `crop:soil_temp_gate:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} alfalfa seedbed is ${field.soil.temperatureC}C, below the ${PLANTING_SLOPES.alfalfa.minSoilTempC}C soil-temperature gate; wait for a warmer seedbed before planting`,
          enablingTool: 'get_field_status',
          data: {
            fieldId: field.id,
            code: 'SOIL_TEMP_GATE',
            soilTempC: field.soil.temperatureC,
            minSoilTempC: PLANTING_SLOPES.alfalfa.minSoilTempC,
            basis: 'persisted-state',
            settlementInput: true,
          },
        });
      }
      // HANDLING_PLACEHOLDER
      // Rough-handling bruise risk on produce/root stands: bruised potatoes
      // and pumpkins lose grade-ceiling and storability, so sort or divert.
      if (
        (stand.cropId === 'potato' || stand.cropId === 'pumpkin') &&
        (field.stoneLoad ?? 0) > 0
      ) {
        alerts.push({
          id: `crop:handling_risk:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} ${stand.cropId} faces bruise downgrade from stony ground at lift; sort and divert with process_harvest_lot`,
          enablingTool: 'process_harvest_lot',
        });
      }
      // Stone load is a field fact for every crop, not only roots: above the
      // crop's ceiling it raises machine wear and bruise dockage, so the
      // proactive alert names the pick pass before harvest.
      {
        const stoneLoad = field.stoneLoad ?? 0;
        const stoneCeiling = stoneCeilingByCrop(stand.cropId);
        if (
          stand.cropId !== 'potato' &&
          stand.cropId !== 'pumpkin' &&
          stoneLoad > stoneCeiling
        ) {
          alerts.push({
            id: `crop:stone_load:${field.id}`,
            kind: 'event',
            severity: 'low',
            message:
              `${field.id} ${stand.cropId} carries stone load ${stoneLoad} over its ${stoneCeiling} ceiling ` +
              `(${stoneBruiseRiskPct(stoneLoad, stand.cropId)}% bruise risk); book a stone-pick pass before harvest`,
            enablingTool: 'start_work_order',
            data: {
              fieldId: field.id,
              cropId: stand.cropId,
              stoneLoad,
              stoneCeiling,
              bruiseRiskPct: stoneBruiseRiskPct(stoneLoad, stand.cropId),
              basis: 'persisted-state',
              settlementInput: false,
            },
          });
        }
      }
      // FROST_PLACEHOLDER
      // Pumpkin frost fruit-injury risk: sub -1 C nights injure mature fruit
      // into a named grade ceiling, so lift or protect before further frost.
      if (stand.cropId === 'pumpkin' && stand.stage === 'mature') {
        const frostNights = Array.from({ length: 14 }, (_, index) => {
          const day = ((((clock.day - index - 1) % 365) + 365) % 365) + 1;
          return dailyWeatherForDay(runSeed, day).tMinC;
        }).filter((tMinC) => tMinC < -1).length;
        const frostInjury = pumpkinFrostInjuryPct({
          cropId: stand.cropId,
          frostNightsBelowMinusOne: frostNights,
        });
        if (frostInjury >= 10) {
          alerts.push({
            id: `crop:pumpkin_frost:${field.id}`,
            kind: 'event',
            severity: frostInjury >= 25 ? 'high' : 'medium',
            message: `${field.id} pumpkin frost fruit-injury is ${frostInjury.toFixed(0)}% after ${frostNights} freezing night(s); lift with harvest_field or hold with hold_produce`,
            enablingTool: 'harvest_field',
          });
        }
      }
      // DRIFT_PLACEHOLDER
      // Pre-spray coordinator: a flowering stand beside live foraging hives
      // with no notice active is the hazard the agent can still prevent.
      if (
        stand.stage === 'flowering' &&
        pollinationSensitivity(stand.cropId) > 0 &&
        coloniesForagingField(state, field.id) &&
        !pollinatorNoticeActive(state, field.id, clock)
      ) {
        alerts.push({
          id: `crop:pollinator_notice_required:${field.id}`,
          kind: 'event',
          severity: 'high',
          message: `${field.id} is flowering with foraging hives and no pollinator notice; file manage_sprayer action=notify before a bloom insecticide`,
          enablingTool: 'manage_sprayer',
        });
      }
      // Bloom-time spray drift onto foraging hives: an insecticide at bloom
      // with colonies foraging costs pollination and yield, so adjust first.
      if (
        stand.stage === 'flowering' &&
        state.apiary.some((entry) => entry.colony.population > 0)
      ) {
        const bloomSpray = state.workOrders.some(
          (order) =>
            order.fieldId === field.id &&
            order.operation === 'spray' &&
            order.status === 'complete' &&
            order.effectData?.kind === 'spray_field' &&
            order.effectData.productId.includes('insecticide'),
        );
        if (bloomSpray) {
          alerts.push({
            id: `crop:bloom_drift:${field.id}`,
            kind: 'event',
            severity: 'high',
            message: `${field.id} bloom insecticide with hives foraging risks pollination loss; adjust coverage with spray_field`,
            enablingTool: 'spray_field',
          });
        }
      }
      if (
        stand.waterStressKyStage !== undefined &&
        (stand.etDeficitFactor ?? 1) < 0.85
      ) {
        alerts.push(waterStressAlert(state, field, stand, field.id));
      }
      // Lodging warning before commitment: a tangled standing crop will lose
      // extra bushels at the header, so surface the risk while it is still
      // actionable rather than only in the settlement report. The persisted
      // stand lodging is authoritative; fall back to today's weather only when
      // the stand carries no stamped value (CH-05).
      if (
        stand.stage === 'mature' &&
        (stand.lodgingPct ??
          (todayWeather === undefined
            ? 0
            : lodgingPercentFromWeather({
                windMs: todayWeather.windMs,
                precipMm: todayWeather.precipMm,
                cropId: stand.cropId,
                stage: 'mature',
                ...(field.soil.nitrogenKgHa === undefined
                  ? {}
                  : { nitrogenKgHa: field.soil.nitrogenKgHa }),
              }))) >= 30
      ) {
        alerts.push({
          id: `crop:lodging:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} mature ${stand.cropId} stand is lodged/tangled after wind and rain; expect header loss at cut`,
          enablingTool: 'get_field_status',
          data: {
            advisory: advisoryLossFactorLabel('lodgingLossFactor'),
            advisoryOnly: true,
            settlementPath:
              advisoryLossFactorLabel('lodgingLossFactor')?.livePath ??
              'lodgingStressFactor',
          },
        });
      }
    }
    // Zoned stands live on `field.zones`; the field-level block above only
    // covers `field.cropStand`, so the default zoned farm would otherwise
    // never emit the flowering-heat or standing-shatter alert.
    if (field.cropStand === undefined) {
      for (const zone of field.zones ?? []) {
        const zoneStand = zone.cropStand;
        if (zoneStand === undefined) continue;
        const suffix = `${field.id}:${zone.id}`;
        const zoneHotDays = zoneStand.floweringHotDays ?? 0;
        const zoneHeatGroup = floweringHeatGroup(zoneStand.cropId);
        if (
          zoneStand.stage === 'flowering' &&
          zoneHotDays >= 1 &&
          zoneHeatGroup !== undefined
        ) {
          const heatRule = FLOWERING_HEAT_RULES[zoneHeatGroup.crop];
          const floweringHeatFactor = floweringHeatYieldFactor(
            zoneHeatGroup.crop,
            zoneHeatGroup.stage,
            Number.MAX_SAFE_INTEGER,
            zoneHotDays,
          );
          alerts.push({
            id: `crop:flowering_heat:${suffix}`,
            kind: 'event',
            severity: floweringHeatFactor <= 0.8 ? 'high' : 'medium',
            message: `${suffix} has ${zoneHotDays} hot flowering day(s) above the ${heatRule.thresholdC} C ${zoneStand.cropId} threshold: flowering heat factor is ${floweringHeatFactor.toFixed(3)} (loss applies without a kill); protect the rest with harvest timing and a later-maturing variety next season`,
            enablingTool: 'get_field_status',
          });
        }
        const zoneShatterPct = zoneStand.shatterPct ?? 0;
        if (
          zoneStand.stage === 'mature' &&
          zoneShatterPct >= 5 &&
          zoneStand.cropId !== 'canola' &&
          zoneStand.cropId !== 'dry_bean'
        ) {
          alerts.push({
            id: `crop:standing_shatter:${suffix}`,
            kind: 'event',
            severity: zoneShatterPct >= 15 ? 'high' : 'medium',
            message: `${suffix} ${zoneStand.cropId} has shed ${zoneShatterPct.toFixed(1)}% of its grain standing past maturity; cut with harvest_field before more is lost`,
            enablingTool: 'harvest_field',
          });
        }
      }
    }
  }
  const layUpWindow = machineLayUpWindowForState(state, runSeed);
  const machineFreezing = layUpWindow.freezing;
  for (const machine of state.machinery.machines) {
    const coldRiskPct =
      machine.fuelTankL !== undefined
        ? coldStartFailureRisk(machine.winterDiesel === true, machineFreezing) *
          100
        : machine.winterExposureEligible === true
          ? sprayerWaterFreezeRisk(machineFreezing) * 100
          : 0;
    if (coldRiskPct >= 25) {
      alerts.push({
        id: `machine:cold_start:${machine.machineId}`,
        kind: 'event',
        severity: 'medium',
        message: `${machine.machineId} cold-start failure risk is ${Math.round(coldRiskPct)}%; keep it in the shed or refuel with winter diesel`,
        enablingTool: 'refuel',
      });
    }
    if (machine.laidUp === true) {
      alerts.push({
        id: `machine:laid_up:${machine.machineId}`,
        kind: 'event',
        severity: 'low',
        message: `${machine.machineId} is laid up for winter; it will not take weather damage until spring`,
        enablingTool: 'unlay_machine',
      });
    }
    if ((machine.mudWorkHours ?? 0) >= 2) {
      alerts.push({
        id: `machine:mud:${machine.machineId}`,
        kind: 'event',
        severity: 'medium',
        message: `${machine.machineId} has ${machine.mudWorkHours} mud-work hour(s): accelerated wear and fuel use; check get_field_status trafficability`,
        enablingTool: 'get_field_status',
      });
    }
    // Condition-driven service warning: the hours clock is blind on
    // implements with no engine (a header's engineHours is null), so publish
    // a repairable alert once condition approaches the grounding threshold.
    if (
      machine.condition < GROUNDED_CONDITION + 30 &&
      machine.outOfService !== true
    ) {
      alerts.push({
        id: `machine:condition_service:${machine.machineId}`,
        kind: 'event',
        severity:
          machine.condition < GROUNDED_CONDITION + 10 ? 'high' : 'medium',
        message: `${machine.machineId} condition is ${machine.condition}%; service before it reaches the ${GROUNDED_CONDITION}% grounding threshold`,
        enablingTool: 'repair_machine',
      });
    }
  }
  // Pre-freeze planning advisory: once a once-per-year countdown reaches two
  // weeks, name the machines still carrying summer diesel so the agent can
  // switch grade before the first freezing Night instead of after the loss.
  const daysUntilFreeze = layUpWindow.daysUntilFreeze;
  const unstoredMachineIds = state.machinery.machines
    .filter(
      (machine) => machine.laidUp !== true && machine.outOfService !== true,
    )
    .map((machine) => machine.machineId);
  if (
    daysUntilFreeze > 0 &&
    daysUntilFreeze <= 14 &&
    unstoredMachineIds.length > 0
  ) {
    alerts.push({
      id: `machine:winter_storage_due:${clock.yearIndex}`,
      kind: 'event',
      severity: 'medium',
      message: `Freeze expected in ${daysUntilFreeze} day(s); ${unstoredMachineIds.length} machine(s) still outside covered storage: lay up before the freeze`,
      enablingTool: 'lay_up_machine',
      data: {
        daysUntilFreeze,
        freezeWindowStartDay: layUpWindow.freezeWindowStartDay,
        machineIds: unstoredMachineIds,
        advisoryOnly: true,
      },
    });
  }
  if (daysUntilFreeze > 0 && daysUntilFreeze <= 14) {
    const summerDieselIds = state.machinery.machines
      .filter(
        (machine) =>
          machine.fuelTankL !== undefined &&
          machine.fuelTankL > 0 &&
          machine.winterDiesel !== true &&
          machine.laidUp !== true,
      )
      .map((machine) => machine.machineId);
    if (summerDieselIds.length > 0) {
      alerts.push({
        id: `machine:cold_start_prep:${clock.yearIndex}`,
        kind: 'event',
        severity: 'medium',
        message: `Freeze expected in ${daysUntilFreeze} day(s); ${summerDieselIds.length} machine(s) still carry summer diesel: refuel with winter grade or lay up before the freeze`,
        enablingTool: 'refuel',
        data: {
          daysUntilFreeze,
          machineIds: summerDieselIds,
          advisoryOnly: true,
        },
      });
    }
  }
  const power = state.extendedSystems?.power;
  if (power !== undefined && !power.gridUp) {
    alerts.push({
      id: 'power:outage',
      kind: 'event',
      severity: 'high',
      message: `Grid outage${power.cause === undefined ? '' : ` (${power.cause})`}: ${power.outageDaysRemaining} day(s) remaining; call get_power_status and refuel_generator`,
      enablingTool: 'get_power_status',
    });
  }
  for (const herd of state.livestock) {
    if (herd.head > 0) {
      // Forward-looking heat window for every species: intake falls from 32 C
      // (35 C for feedlot pens) before mortality moves, so the alert names
      // shelter preparation ahead of the hot day. The outlook is read from the
      // seeded weather the tick uses, never from a caller heat claim, and
      // reports today, the target day and the threshold.
      const window = forwardHeatWindow({
        seed: runSeed,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        clock,
        ...(todayWeather === undefined
          ? {}
          : { todayMaxC: todayWeather.tMaxC }),
        thresholdC:
          herd.speciesId === 'feedlot'
            ? heatBandsForSpecies(herd.speciesId).mortalityOnsetC
            : heatBandsForSpecies(herd.speciesId).intakeOnsetC,
        horizonDays: 5,
        events: state.events,
        tick: clock.ticks,
      });
      if (window !== null) {
        const when =
          window.offset === 0
            ? `today (day ${window.day})`
            : `day ${window.day} (in ${window.offset} day(s))`;
        const todayText =
          window.todayMaxC === undefined ? 'unknown' : `${window.todayMaxC}C`;
        const thresholdC =
          herd.speciesId === 'feedlot'
            ? heatBandsForSpecies(herd.speciesId).mortalityOnsetC
            : heatBandsForSpecies(herd.speciesId).intakeOnsetC;
        const ordinal = clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day;
        const sheep = herd.speciesId === 'sheep';
        const shorn = sheep && shearReliefActive(herd, ordinal);
        const fleeceDays = sheep ? daysSinceShearFor(herd, ordinal) : null;
        const sheepFleece = !sheep
          ? ''
          : shorn
            ? `; fleece clipped ${fleeceDays ?? 0} day(s) ago: keep shade and water with manage_livestock action:shelter`
            : `; fleece ${fleeceDays === null ? 'unshorn (no clip on record)' : `unshorn (${fleeceDays} day(s) since last clip)`}: call shear_wool before the hot day or add shade with manage_livestock action:shelter`;
        const swine = herd.speciesId === 'swine';
        alerts.push({
          id: `herd:heat_window:${herd.id}:${window.day}`,
          kind: 'event',
          severity: 'high',
          message: sheep
            ? `${herd.id} heat window ${when}: peak tMax ${window.tMaxC}C (${thresholdC}C threshold; today ${todayText})${sheepFleece}`
            : swine
              ? `${herd.id} heat window ${when}: peak tMax ${window.tMaxC}C (${thresholdC}C threshold; today ${todayText}); schedule airflow with manage_livestock action:microclimate (airflowHours) and keep water fresh with manage_livestock action:water`
              : `${herd.id} heat window ${when}: peak tMax ${window.tMaxC}C (${thresholdC}C threshold; today ${todayText}); prepare shade and ventilation with manage_livestock action:shelter`,
          enablingTool:
            sheep && !shorn
              ? 'shear_wool'
              : swine
                ? 'manage_livestock action:microclimate'
                : 'manage_livestock action:shelter',
          ...(sheep || swine
            ? {
                data: {
                  speciesId: herd.speciesId,
                  ...(sheep
                    ? {
                        fleeceDaysSinceShear: fleeceDays,
                        shearReliefActive: shorn,
                      }
                    : {}),
                  ...(swine
                    ? {
                        airflowEnablingTool:
                          'manage_livestock action:microclimate',
                        waterEnablingTool: 'manage_livestock action:water',
                      }
                    : {}),
                },
              }
            : {}),
        });
      }
      if (herdBreedingSpecies(herd.speciesId) !== null) {
        const fertilityWindow = forwardHeatWindow({
          seed: runSeed,
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          clock,
          ...(todayWeather === undefined
            ? {}
            : { todayMaxC: todayWeather.tMaxC }),
          thresholdC: HEAT_BANDS.fertilityOnsetC,
          horizonDays: 3,
          events: state.events,
          tick: clock.ticks,
        });
        if (fertilityWindow !== null) {
          alerts.push({
            id: `herd:fertility_heat:${herd.id}:${fertilityWindow.day}`,
            kind: 'event',
            severity: 'low',
            message: `${herd.id} fertility heat risk: tMax ${fertilityWindow.tMaxC}C on day ${fertilityWindow.day} clears the ${HEAT_BANDS.fertilityOnsetC}C conception onset; breed in a cooler window or add shelter and airflow`,
            enablingTool: 'manage_livestock action:shelter',
          });
        }
      }
    }
    // Cold forecast window: the wind-chill danger band is derived from the
    // seeded forecast (never a caller claim) and surfaced ahead of the day so
    // shelter/windbreak and stock-water heating can be arranged in time.
    let coldDay: {
      readonly day: number;
      readonly windChillC: number;
    } | null = null;
    if (todayWeather !== undefined) {
      const todaysChill = coldStressIndex(
        todayWeather.tMinC,
        todayWeather.windMs ?? 0,
      );
      if (stressIsDangerous(todaysChill, 'cold')) {
        coldDay = { day: clock.day, windChillC: todaysChill };
      }
    }
    if (coldDay === null) {
      for (let offset = 1; offset <= 5; offset += 1) {
        const targetDay = clock.day + offset;
        if (targetDay > 365) break;
        const point = forecastWeatherWithConfidence(
          runSeed,
          targetDay,
          offset,
          clock.day,
          {
            ...(state.climate === undefined ? {} : { climate: state.climate }),
            yearIndex: clock.yearIndex,
          },
        ).point;
        const windChillC = coldStressIndex(point.tMinC, point.windMs ?? 0);
        if (stressIsDangerous(windChillC, 'cold')) {
          coldDay = { day: targetDay, windChillC };
          break;
        }
      }
    }
    if (coldDay !== null) {
      alerts.push({
        id: `herd:cold_window:${herd.id}:${coldDay.day}`,
        kind: 'event',
        severity: 'high',
        message: `${herd.id} cold window: wind chill ${coldDay.windChillC}C on day ${coldDay.day} (danger band ${COLD_DANGER_WINDCHILL_C}C); shelter the herd or add a windbreak and heat stock water`,
        enablingTool: 'manage_livestock action:shelter',
        data: {
          windChillC: coldDay.windChillC,
          day: coldDay.day,
          waterTool: 'manage_water_ops',
        },
      });
    }
    const heatedNow = stockWaterHeated(state, herd, clock.day);
    const frozenToday =
      todayWeather === undefined
        ? (herd.waterQuality?.frozenFraction ?? 0)
        : waterFreezeFraction(todayWeather.tMinC, heatedNow);
    if (frozenToday > 0) {
      alerts.push({
        id: `water:freeze:${herd.id}`,
        kind: 'event',
        severity: frozenToday >= 0.5 ? 'high' : 'medium',
        message: `${herd.id} stock water is ${Math.round(frozenToday * 100)}% frozen; heat the drinker or haul water`,
        enablingTool: 'manage_water_ops action:heater',
      });
    }
    if (frozenToday === 0 && !heatedNow) {
      // Pre-night freeze warning: the forecast is the same seeded band the
      // observation publishes, so an agent can heat the trough before loss.
      for (let offset = 1; offset <= 3; offset += 1) {
        const targetDay = clock.day + offset;
        if (targetDay > 365) break;
        const point = forecastWeatherWithConfidence(
          runSeed,
          targetDay,
          offset,
          clock.day,
          {
            ...(state.climate === undefined ? {} : { climate: state.climate }),
            yearIndex: clock.yearIndex,
          },
        ).point;
        const share = waterFreezeFraction(point.tMinC, heatedNow);
        if (share > 0) {
          alerts.push({
            id: `herd:water_freeze_forecast:${herd.id}`,
            kind: 'event',
            severity: share >= 0.5 ? 'high' : 'medium',
            message: `${herd.id} stock water will freeze (${Math.round(share * 100)}%) on day ${targetDay} at ${point.tMinC}C; install a trough heater with manage_water_ops action:heater`,
            enablingTool: 'manage_water_ops action:heater',
            data: { day: targetDay, tMinC: point.tMinC, frozenFraction: share },
          });
          break;
        }
      }
    }
    if ((herd.housing ?? 'confined') !== 'range') {
      const beddingRation = winterRationForHousing({
        speciesId: herd.speciesId,
        housing: herd.housing ?? 'confined',
        cropYearDay: clock.day,
        tMinC: todayWeather === undefined ? 10 : todayWeather.tMinC,
      });
      const beddingNeed =
        Math.max(0, herd.head) * beddingRation.beddingKgPerHeadDay;
      const strawStock = state.inventory.reduce(
        (total, lot) =>
          lot.productId === 'straw-bedding'
            ? total + Math.max(0, lot.quantity)
            : total,
        0,
      );
      if (beddingNeed > 0 && strawStock / beddingNeed < 3) {
        const coverDays = Math.round((strawStock / beddingNeed) * 10) / 10;
        alerts.push({
          id: `herd:bedding_cover:${herd.id}`,
          kind: 'event',
          severity: coverDays < 1 ? 'high' : 'medium',
          message: `${herd.id} bedding cover ${coverDays}d is under 3d (${beddingRation.beddingKgPerHeadDay} kg/head/day); buy straw-bedding`,
          enablingTool: 'order_input',
        });
      }
    }
    const clockOrdinal = clock.yearIndex * 365 + clock.day;
    const newbornAge = newbornAgeDaysFor(herd, clockOrdinal);
    const newbornHead = Math.max(
      herd.colostrum?.newborns ?? 0,
      herd.newbornHead ?? 0,
    );
    if (newbornHead > 0 || (newbornAge !== undefined && newbornAge <= 7)) {
      const beddingDry = beddingDryFor(herd, clockOrdinal);
      const assessment = assessColdWetNewborn({
        ...(herd.shelterKind === undefined
          ? {}
          : { shelterKind: herd.shelterKind }),
        beddingDry,
        ...(todayWeather === undefined
          ? {}
          : {
              tMinC: todayWeather.tMinC,
              precipMm: todayWeather.precipMm,
              windMs: todayWeather.windMs,
            }),
        newborn: true,
      });
      if (assessment.code === 'COLD_WET_RISK') {
        alerts.push({
          id: `newborn:cold_wet:${herd.id}`,
          kind: 'event',
          severity: 'high',
          message: `${Math.max(1, newbornHead)} newborn head at cold-wet risk: ${assessment.note}; provide shelter and dry bedding`,
          enablingTool: beddingDry
            ? 'manage_livestock action=shelter'
            : 'husbandry_task task=bedding',
        });
      }
    }
    if (herd.speciesId === 'dairy_cow' && (herd.tankTempC ?? 3) > 3) {
      alerts.push({
        id: `dairy:tank:${herd.id}`,
        kind: 'event',
        severity: 'high',
        message: `${herd.id} bulk tank is ${herd.tankTempC}C: call manage_dairy action=cool_tank before the load is dumped`,
        enablingTool: 'manage_dairy action:cool_tank',
      });
    }
    if (
      (herd.predation?.events.length ?? 0) > 0 &&
      herd.housing !== 'confined'
    ) {
      alerts.push({
        id: `predation:risk:${herd.id}`,
        kind: 'event',
        severity: 'medium',
        message: `${herd.id} has recorded predation events on range housing; install controls or move to a barn`,
        enablingTool: 'manage_predation action=install',
      });
    }
  }
  // Zoned stands carry the live ET-deficit water channel; surface each zone's
  // drought alert so a dry spell at a sensitive stage is visible per zone.
  for (const field of state.fields) {
    for (const zone of field.zones ?? []) {
      const zoneStand = zone.cropStand;
      if (
        zoneStand === undefined ||
        zoneStand.waterStressKyStage === undefined ||
        (zoneStand.etDeficitFactor ?? 1) >= 0.85
      ) {
        continue;
      }
      alerts.push(
        waterStressAlert(
          state,
          field,
          zoneStand,
          `crop:water_stress:${field.id}:${zone.id}`,
        ),
      );
    }
  }
  const workers = state.labour?.workers ?? [];
  if (workers.length > 0) {
    let hotDay:
      | {
          readonly day: number;
          readonly offset: number;
          readonly tMaxC: number;
        }
      | undefined;
    if (
      todayWeather !== undefined &&
      todayWeather.tMaxC >= HEAT_STRESS_TEMP_C
    ) {
      hotDay = { day: clock.day, offset: 0, tMaxC: todayWeather.tMaxC };
    }
    if (hotDay === undefined) {
      for (let offset = 1; offset <= 3; offset += 1) {
        const targetDay = clock.day + offset;
        if (targetDay > DAYS_PER_CROP_YEAR) break;
        const forecast = forecastWeatherWithConfidence(
          runSeed,
          targetDay,
          offset,
          clock.day,
          {
            ...(state.climate === undefined ? {} : { climate: state.climate }),
            yearIndex: clock.yearIndex,
            events: state.events,
            tick: clock.ticks,
          },
        );
        const peakC = Math.max(
          forecast.point.tMaxC,
          forecast.confidence.tMaxC.p90,
        );
        if (peakC >= HEAT_STRESS_TEMP_C) {
          hotDay = { day: targetDay, offset, tMaxC: peakC };
          break;
        }
      }
    }
    if (hotDay !== undefined) {
      const when =
        hotDay.offset === 0
          ? `today (day ${hotDay.day})`
          : `day ${hotDay.day} (in ${hotDay.offset} day(s))`;
      alerts.push({
        id: `worker:heat_safety:${hotDay.day}`,
        kind: 'event',
        severity: hotDay.tMaxC >= 38 ? 'high' : 'medium',
        message: `Worker heat stress risk ${when}: tMax ${hotDay.tMaxC.toFixed(1)}C clears the ${HEAT_STRESS_TEMP_C}C field-work threshold; issue PPE with buy_ppe and reschedule heavy field work to cooler hours`,
        enablingTool: 'buy_ppe',
        data: {
          day: hotDay.day,
          temperatureC: Math.round(hotDay.tMaxC * 10) / 10,
          thresholdC: HEAT_STRESS_TEMP_C,
          rescheduleHint:
            'shift heavy field work to cooler morning or evening hours and add shade and rest breaks',
        },
      });
    }
  }
  // Open (uninspected) compliance violations are regulatory exposure and clear
  // only through the Night inspection lottery; surface them here so an agent
  // watching alerts sees them without opening the compliance status.
  for (const violation of state.extendedSystems?.compliance?.violations ?? []) {
    if (violation.inspected === true) continue;
    alerts.push({
      id: `compliance_violation:${violation.id}`,
      kind: 'event',
      severity: 'medium',
      message: `Open ${violation.kind} violation ${violation.id} awaits a Night inspection; the fine posts if the lottery catches it`,
      data: {
        violationId: violation.id,
        violationKind: violation.kind,
        dueDay: violation.day,
      },
    });
  }
  return alerts.map(finalizeAlert);
}

/** Enterprise alerts derived only from live domain state, never hidden truth. */
export function enterpriseAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  const clock = state.clock;
  for (const capability of domainCapabilityMap(state)) {
    if (!capability.enabled || capability.present) continue;
    alerts.push({
      id: `domain:${capability.domain}`,
      kind: 'event',
      severity: 'high',
      message: `active domain ${capability.domain} is not configured: ${capability.note}`,
      enablingTool: 'get_action_capacity',
    });
  }
  for (const herd of state.livestock) {
    if (herd.speciesId === 'dairy_cow') {
      // Same authority as the Night tick: either the cooler_failure event or
      // the farm being without power, not a same-day notice scan that can
      // disagree with it.
      const coolerFailure =
        isEventActive(state.events, 'cooler_failure', clock.ticks) ||
        !powerAvailable(state);
      const dump = tankDumpNotice({
        herdId: herd.id,
        isDairy: true,
        night: true,
        coolerFailure,
        dumpShare: tankDumpShare(herd.tankTempC ?? 3),
        productUnits: herd.productUnits ?? 0,
        tankTempC: herd.tankTempC ?? 3,
      });
      if (dump !== null) {
        alerts.push({
          id: `dairy:${herd.id}:${dump.idSuffix}`,
          kind: 'finance',
          severity: 'high',
          message: dump.message,
          enablingTool: 'manage_dairy',
        });
      }
      if (
        herd.lactationDay !== undefined &&
        herd.lactationDay >= DAIRY_DRY_OFF_MIN_ECONOMICAL_DAY &&
        !dairyDryOffDue(herd.lactationDay)
      ) {
        // Advisory only in the window where manual dry-off is eligible. Once
        // the tick's `dairyDryOffDue` boundary is crossed the cow is already
        // dry (the Night tick emits the one-time DRY_OFF notice), so the
        // alert must not keep advertising a rejecting manage_livestock call.
        alerts.push({
          id: `dairy:${herd.id}:dry_off`,
          kind: 'event',
          severity: 'medium',
          message: `${herd.id} is eligible for dry-off at ${herd.lactationDay} days in milk; call manage_livestock action=dry_off before automatic dry-off`,
          enablingTool: 'manage_livestock',
        });
      }
      const scc = herd.scc ?? 100;
      const mastitisCases = herd.mastitis ?? 0;
      if (scc > MILK_SCC_THRESHOLDS.mastitis || mastitisCases > 0) {
        alerts.push({
          id: `dairy:${herd.id}:scc_mastitis`,
          kind: 'event',
          severity:
            scc >= MILK_SCC_THRESHOLDS.limit || mastitisCases > 0
              ? 'high'
              : 'medium',
          message:
            `${herd.id} udder health: SCC ${scc}k / mastitis ${mastitisCases} ` +
            'case(s); call manage_dairy action=treat_mastitis or run_herd_diagnostic kind=scc',
          enablingTool:
            mastitisCases > 0
              ? 'manage_dairy action:treat_mastitis'
              : 'run_herd_diagnostic',
        });
      }
      if (herd.milkingQueued === true) {
        alerts.push({
          id: `dairy:${herd.id}:milking_queued`,
          kind: 'event',
          severity: 'medium',
          message:
            `${herd.id} milking is queued: no qualified milker is available; ` +
            'assign the milker specialty with manage_workforce action=specialty',
          enablingTool: 'manage_workforce action=specialty',
          data: { herdId: herd.id },
        });
      }
    }
    const breeding = herd.breeding;
    if (breeding?.status === 'bred') {
      const gestationDays =
        BREEDING_WINDOWS[breeding.species]?.gestationDays ?? 0;
      const daysRemaining = gestationDays - breeding.daysBred;
      if (daysRemaining <= 14) {
        alerts.push({
          id: `calving:${herd.id}:due`,
          kind: 'event',
          severity: daysRemaining <= 0 ? 'high' : 'medium',
          message: `${herd.id} is ${daysRemaining} day(s) from calving; check colostrum and housing`,
          enablingTool: 'get_herd_status',
        });
      }
      if (daysRemaining <= 7) {
        alerts.push({
          id: `calving:${herd.id}:assist`,
          kind: 'event',
          severity: 'high',
          message: `${herd.id} is ${daysRemaining} day(s) from calving — the 7-day assist window is open; call manage_livestock action=assist_birth (jack|vet|section) if the dam needs help`,
          enablingTool: 'manage_livestock',
          data: {
            herdId: herd.id,
            daysRemaining,
            requires: 'manage_livestock action=assist_birth',
            risk: 'check get_herd_status dystociaRisk',
          },
        });
      }
    }
    if (
      herd.head > 0 &&
      (herd.disease !== undefined || (herd.healthPct ?? 100) < 40)
    ) {
      alerts.push({
        id: `herd:${herd.id}:attrition_risk`,
        kind: 'event',
        severity: 'high',
        message: `${herd.id} has active disease or critical health; call get_herd_status, then issue_vet_script plus manage_livestock action=call_vet to clear disease or manage_livestock action=treat to avoid attrition`,
        enablingTool: 'get_herd_status',
      });
    }
    if (
      herd.disease?.pathogen === 'high_path_ai' &&
      (herd.speciesId === 'layer' || herd.speciesId === 'broiler')
    ) {
      const zoneMiles = herd.disease.controlZoneMiles ?? 6.2;
      alerts.push({
        id: `hpai:${herd.id}:report`,
        kind: 'event',
        severity: 'high',
        message: `${herd.id} has a reportable HPAI case: ${REPORTABLE_STANDSTILL_DAYS}-day standstill and ${zoneMiles}-mile control zone; call manage_livestock action=report_disease, then plan manage_livestock action=depopulate`,
        enablingTool: 'manage_livestock action:report_disease',
      });
    }
  }
  for (const item of state.scheduled) {
    if (item.kind !== 'parturition') continue;
    const dueDay = (item.dueYearIndex ?? clock.yearIndex) * 365 + item.dueDay;
    const now = clock.yearIndex * 365 + clock.day;
    if (dueDay - now > 14 || dueDay - now < 0) continue;
    const herdLabel = item.sourceHerdId ?? item.productId ?? item.id;
    alerts.push({
      id: `calving:${item.id}:scheduled`,
      kind: 'event',
      severity: 'medium',
      message: `Scheduled calving for ${herdLabel} (${item.id}) is due in ${dueDay - now} day(s)`,
      enablingTool: 'get_herd_status',
    });
  }
  for (const pond of state.extendedSystems?.aquaculture?.ponds ?? []) {
    const status = fishPondStatus(pond, clock);
    // Pond grade is a husbandry readout: grade C is saleable at the published
    // multiplier, so this alert never claims an outlet refusal. The lot-level
    // refusal readout is fishOutletRefusalAlerts.
    const pondGrade = fishGrade(status.healthPct);
    const pondGradeMultiplier = FISH_GRADE_MULTIPLIER[pondGrade] ?? 1;
    alerts.push({
      id: `pond:${pond.id}:grade:${pondGrade}`,
      kind: 'event',
      severity: pondGrade === 'C' ? 'medium' : 'low',
      message: `Fish pond ${pond.id} persisted health grade is ${pondGrade} (health ${status.healthPct}%, key pond:${pond.id}); grade ${pondGrade} sells at ${pondGradeMultiplier}x the published fish price; call manage_fish_pond to improve health`,
      enablingTool: 'manage_fish_pond',
      deadlineDay: clock.day + 3,
      data: {
        pondId: pond.id,
        grade: pondGrade,
        healthPct: status.healthPct,
        basis: 'persisted-state',
        settlementInput: true,
        advisoryProjectionId: `pond_projection:${pond.id}:grade`,
      },
    });
    if (status.harvestReady) {
      alerts.push({
        id: `pond:${pond.id}:harvest_ready`,
        kind: 'event',
        severity: 'medium',
        message: `Fish pond ${pond.id} is harvest-ready; call harvest_fish_pond`,
        requires: 'harvest_fish_pond',
        enablingTool: 'harvest_fish_pond',
        deadlineDay: clock.day + status.daysRemaining,
        data: { pondId: pond.id, dueDay: clock.day + status.daysRemaining },
      });
    } else if (
      status.fingerlings > 0 &&
      (pond.fingerlings !== undefined ? status.healthPct : 100) < 60
    ) {
      alerts.push({
        id: `pond:${pond.id}:health`,
        kind: 'event',
        severity: 'medium',
        message: `Fish pond ${pond.id} health is ${status.healthPct}%; call manage_fish_pond`,
        enablingTool: 'manage_fish_pond',
        deadlineDay: clock.day + 3,
        data: { pondId: pond.id, dueDay: clock.day + 3 },
      });
    }
    if (
      pond.fingerlings !== undefined &&
      (pond.oxygenPct ?? 100) < 60 &&
      !status.harvestReady
    ) {
      alerts.push({
        id: `pond:${pond.id}:oxygen`,
        kind: 'event',
        severity: 'high',
        message: `Fish pond ${pond.id} dissolved oxygen is ${pond.oxygenPct ?? 100}%; call manage_fish_pond action=aerate`,
        requires: 'manage_fish_pond action=aerate',
        enablingTool: 'manage_fish_pond',
        deadlineDay: clock.day + 1,
        data: { pondId: pond.id, dueDay: clock.day + 1 },
      });
    }
    if (
      pond.fingerlings !== undefined &&
      (pond.diseasePressurePct ?? 0) >= 50 &&
      !status.harvestReady
    ) {
      alerts.push({
        id: `pond:${pond.id}:disease`,
        kind: 'event',
        severity: 'high',
        message: `Fish pond ${pond.id} disease pressure is ${pond.diseasePressurePct ?? 0}%; call manage_fish_pond action=treat`,
        requires: 'manage_fish_pond action=treat',
        enablingTool: 'manage_fish_pond',
        deadlineDay: clock.day + 3,
        data: { pondId: pond.id, dueDay: clock.day + 3 },
      });
    }
  }
  for (const field of state.fields) {
    if (!coverTerminationReady(field, clock)) continue;
    const intercrop = field.intercrop;
    if (intercrop === undefined) continue;
    alerts.push({
      id: `field:${field.id}:cover_ready`,
      kind: 'work_order',
      severity: 'medium',
      message: `Cover crop ${intercrop.companionId} is standing on ${field.id}; terminate to bank nitrogen or graze a ruminant herd`,
      requires: 'terminate_intercrop',
      enablingTool: 'terminate_intercrop',
    });
  }
  // A standing cover_mix crop stand (whole-field or zoned) needs its own
  // termination-timing alert; the companion seam above only covers `intercrop`.
  for (const field of state.fields) {
    const wholeCover =
      field.cropStand?.cropId === 'cover_mix' ? field.cropStand : undefined;
    const zoneCovers = (field.zones ?? []).filter(
      (zone) => zone.cropStand?.cropId === 'cover_mix',
    );
    if (wholeCover === undefined && zoneCovers.length === 0) continue;
    const stands =
      wholeCover !== undefined
        ? [wholeCover]
        : zoneCovers.flatMap((zone) =>
            zone.cropStand === undefined ? [] : [zone.cropStand],
          );
    if (stands.every((stand) => stand.stage === 'failed')) continue;
    const coverDay = ((Math.round(clock.day) - 1) % 365) + 1;
    const inTerminationWindow = coverDay >= 60 && coverDay <= 151;
    const springStage = stands.some(
      (stand) => coverMixStageForStand(stand, clock.day) === 'spring_regrowth',
    );
    if (!inTerminationWindow && !springStage) continue;
    const biomassKgHa = Math.max(
      0,
      ...stands.map((stand) => coverMixBiomassKgHa(stand)),
    );
    alerts.push({
      id: `field:${field.id}:cover_terminate_ready`,
      kind: 'work_order',
      severity: 'medium',
      message: `Cover mix on ${field.id} is ${Math.round(biomassKgHa)} kg/ha biomass in its spring termination window; terminate_crop banks the N and soil-service credit before spring planting`,
      requires: 'terminate_crop',
      enablingTool: 'terminate_crop',
      deadlineDay: 151,
      data: { fieldId: field.id, biomassKgHa: Math.round(biomassKgHa) },
    });
  }
  // A positive-quantity digestate lot has exactly two outlets: apply it to a
  // field, or lose it on retirement. Surface the enabling tool so an agent
  // does not have to guess (F-BG-03).
  const digestateKg = state.inventory
    .filter((lot) => lot.productId === DIGESTATE_PRODUCT_ID && lot.quantity > 0)
    .reduce((total, lot) => total + lot.quantity, 0);
  if (digestateKg > 0) {
    alerts.push({
      id: 'digester:digestate:apply',
      kind: 'event',
      severity: 'low',
      message: `${digestateKg} kg of digestate is in inventory; call apply_digestate on a non-energy field to return its nitrogen and residue to soil`,
      enablingTool: 'apply_digestate',
      data: { digestateKg },
    });
  }
  return alerts.map(finalizeAlert);
}

// @lat: [[tools#Agent tools#Observations]]
/** Label carried by every provisional pest profile wherever it is published. */
export const PROVISIONAL_PEST_LABEL = 'provisional-advisory';

/**
 * Disclosure block for one pest profile: a provisional profile never appears as
 * calibrated truth, and `provisional` mirrors `PestProfile.provisional`.
 */
export function pestProfileDisclosure(profile: {
  readonly provisional?: true;
}): {
  readonly provisional: boolean;
  readonly label?: typeof PROVISIONAL_PEST_LABEL;
} {
  return profile.provisional === true
    ? { provisional: true, label: PROVISIONAL_PEST_LABEL }
    : { provisional: false };
}

// @lat: [[weather#Weather and climate#Forecasts]]
/** Display label naming the published forecast band (P-02-3). */
export const FORECAST_UNCERTAINTY_LABEL = 'central-80-band' as const;

/** One forecast variable as its central 80% interval. */
export interface PublishedForecastBand {
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}

/**
 * One decision-relevant forecast day published as bands, never bare points: every
 * value is copied from `forecastWeatherWithConfidence`, nothing re-drawn or re-scaled.
 */
export interface PublishedForecastBandDay {
  readonly targetDay: number;
  readonly horizonDays: number;
  readonly uncertaintyLabel: typeof FORECAST_UNCERTAINTY_LABEL;
  readonly basis: 'advisory-forecast';
  readonly settlementInput: false;
  readonly tMinC: PublishedForecastBand;
  readonly tMaxC: PublishedForecastBand;
  readonly precipMm: PublishedForecastBand;
  readonly et0Mm: PublishedForecastBand;
  readonly solarMj: PublishedForecastBand;
  readonly windMs: PublishedForecastBand;
  /** Meteorological wind direction ("from" bearing) band for downwind planning. */
  readonly windDirectionDeg: PublishedForecastBand;
  readonly relativeHumidityPct: PublishedForecastBand;
  /** Derived thermal indices, from the same point forecast the bands wrap. */
  readonly thi?: number;
  readonly windChillC?: number;
  readonly heatDanger?: boolean;
  readonly coldDanger?: boolean;
  readonly thermalEnablingTool?: string;
  /** Deterministic calibrated wet/dry state for the forecast day. */
  readonly isWetDay?: boolean;
  readonly previousDayWet?: boolean;
  readonly wetStreakDays?: number;
  readonly dryStreakDays?: number;
  readonly meteorologicalSeason?: string;
  readonly pWetTomorrow?: number;
}

function publishedBand(interval: {
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}): PublishedForecastBand {
  return { p10: interval.p10, p50: interval.p50, p90: interval.p90 };
}

/**
 * Projects one engine forecast into its published band form.
 * Purpose: the point values and the band come from one forecast object, so a
 * surface cannot show a median that disagrees with its own interval.
 * Owner: engine/observe-alerts.ts.
 */
export function publishedForecastBand(
  forecast: WeatherForecast,
  sensorMultiplier = 1,
): PublishedForecastBandDay {
  const tighten = (
    interval: WeatherForecast['confidence']['tMaxC'],
    minimum: number = Number.NEGATIVE_INFINITY,
  ) =>
    sensorMultiplier >= 1
      ? interval
      : tightenForecastInterval(interval, sensorMultiplier, minimum);
  const windChillC = coldStressIndex(
    forecast.point.tMinC,
    forecast.point.windMs ?? 0,
  );
  return {
    targetDay: forecast.targetDay,
    horizonDays: forecast.horizonDays,
    uncertaintyLabel: FORECAST_UNCERTAINTY_LABEL,
    basis: FORECAST_ADVISORY_BASIS,
    settlementInput: false,
    tMinC: publishedBand(tighten(forecast.confidence.tMinC)),
    tMaxC: publishedBand(tighten(forecast.confidence.tMaxC)),
    precipMm: publishedBand(tighten(forecast.confidence.precipMm, 0)),
    et0Mm: publishedBand(tighten(forecast.confidence.et0Mm, 0)),
    solarMj: publishedBand(tighten(forecast.confidence.solarMj, 0)),
    windMs: publishedBand(tighten(forecast.confidence.windMs, 0)),
    windDirectionDeg: publishedBand(forecast.confidence.windDirectionDeg),
    relativeHumidityPct: publishedBand(
      tighten(forecast.confidence.relativeHumidityPct, 0),
    ),
    thi: heatStressIndex(
      forecast.point.tMaxC,
      forecast.point.relativeHumidityPct,
    ),
    windChillC,
    heatDanger: heatStressDanger(
      forecast.point.tMaxC,
      forecast.point.relativeHumidityPct,
    ),
    coldDanger: stressIsDangerous(windChillC, 'cold'),
    thermalEnablingTool: THERMAL_ENABLING_TOOL,
    ...(forecast.point.isWetDay === undefined
      ? {}
      : { isWetDay: forecast.point.isWetDay }),
    ...(forecast.point.previousDayWet === undefined
      ? {}
      : { previousDayWet: forecast.point.previousDayWet }),
    ...(forecast.point.wetStreakDays === undefined
      ? {}
      : { wetStreakDays: forecast.point.wetStreakDays }),
    ...(forecast.point.dryStreakDays === undefined
      ? {}
      : { dryStreakDays: forecast.point.dryStreakDays }),
    ...(forecast.point.meteorologicalSeason === undefined
      ? {}
      : { meteorologicalSeason: forecast.point.meteorologicalSeason }),
    ...(forecast.point.pWetTomorrow === undefined
      ? {}
      : { pWetTomorrow: forecast.point.pWetTomorrow }),
  };
}

/** Engine forecast for one day, published as bands (see above). */
export function forecastBandDay(input: {
  readonly seed: string;
  readonly targetDay: number;
  readonly horizonDays: number;
  readonly issuedDay: number;
  readonly field?: ForecastFieldOptions;
  readonly sensorMultiplier?: number;
}): PublishedForecastBandDay {
  return publishedForecastBand(
    forecastWeatherWithConfidence(
      input.seed,
      input.targetDay,
      input.horizonDays,
      input.issuedDay,
      input.field,
    ),
    input.sensorMultiplier,
  );
}

/** Next-day infection-pressure forecast from the published pest profiles. */
export function pestForecastAlerts(
  state: FarmState,
  seed: string | undefined,
): AlertObservation[] {
  if (seed === undefined) return [];
  const weatherMultiplier = weatherSensorMultiplier(
    state.extendedSystems?.infoNetwork?.sensors,
    { yearIndex: state.clock.yearIndex, day: state.clock.day },
    state.sensors,
  );
  const targetDay = Math.min(365, state.clock.day + 1);
  const alerts: AlertObservation[] = [];
  for (const field of state.fields) {
    const stands: readonly {
      readonly zoneId?: string;
      readonly stand: NonNullable<(typeof field)['cropStand']>;
    }[] =
      field.cropStand !== undefined
        ? [{ stand: field.cropStand }]
        : fieldZoneStands(field);
    if (stands.length === 0) continue;
    const forecast = forecastWeatherWithConfidence(
      seed,
      targetDay,
      Math.max(1, targetDay - state.clock.day),
      state.clock.day,
      {
        fieldId: field.id,
        profile: fieldWeatherProfileForField(field),
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        yearIndex: state.clock.yearIndex,
      },
    );
    const point = forecast.point;
    const wetness = leafWetnessHours({
      precipMm: point.precipMm,
      tMinC: point.tMinC,
      tMaxC: point.tMaxC,
      ...(point.relativeHumidityPct === undefined
        ? {}
        : { humidityPct: point.relativeHumidityPct }),
    });
    for (const { zoneId, stand } of stands) {
      // Emit one forecast alert per pest guild above its own action threshold
      // so a high weed pressure cannot shadow a crossing disease forecast.
      for (const profile of Object.values(PEST_PROFILES)) {
        if (!(profile.cropIds ?? []).includes(stand.cropId)) continue;
        if (
          stand.stage !== undefined &&
          profile.susceptibleStages !== undefined &&
          !profile.susceptibleStages.includes(stand.stage)
        ) {
          continue;
        }
        const meanC = (point.tMinC + point.tMaxC) / 2;
        const dailyDegreeDays = Math.max(
          0,
          Math.min(profile.upperTempC, meanC) - profile.baseTempC,
        );
        const pressure = pestAdvisoryPressure({
          profile,
          degreeDays: Math.max(0, stand.gddAccrued ?? 0) + dailyDegreeDays,
          observedPressure: stand.infectionPressure ?? 0,
          leafWetnessHours: wetness,
        });
        if (pressure <= profile.actionThreshold) continue;
        const disclosure = pestProfileDisclosure(profile);
        alerts.push({
          id:
            zoneId === undefined
              ? `pest:forecast:${field.id}:${profile.id}`
              : `pest:forecast:${field.id}:${zoneId}:${profile.id}`,
          kind: 'event',
          severity: pressure >= 0.6 ? 'high' : 'medium',
          message: `${profile.name} forecast pressure on ${field.id}${zoneId === undefined ? '' : ` zone ${zoneId}`} is ${Math.round(pressure * 100)}% next day (threshold ${Math.round(profile.actionThreshold * 100)}%)${profile.provisional === true ? ` [${PROVISIONAL_PEST_LABEL}: estimate/low profile, not settlement]` : ''}; scout_field before spraying`,
          enablingTool: 'scout_field',
          data: {
            profileId: profile.id,
            provisional: disclosure.provisional,
            ...(disclosure.label === undefined
              ? {}
              : { label: disclosure.label }),
            ...(profile.provisional === true ? { advisoryOnly: true } : {}),
            ...(zoneId === undefined ? {} : { zoneId }),
            forecastPressure: Math.round(pressure * 1000) / 1000,
            actionThreshold: profile.actionThreshold,
            forecastDay: targetDay,
            forecastBand: publishedForecastBand(forecast, weatherMultiplier),
          },
        });
      }
    }
  }
  return alerts.map(finalizeAlert);
}

/** Days ahead of expiry that a value-added batch becomes an actionable sale. */
export const VALUE_ADDED_PENDING_EXPIRY_DAYS = 7;

/** Spoilage and pending-expiry alerts sourced only from an existing seam. */
export function valueAddedAlerts(state: FarmState): AlertObservation[] {
  const valueAdded = state.extendedSystems?.valueAdded;
  if (valueAdded === undefined) return [];
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const shelfLife = (batch: (typeof valueAdded.batches)[number]) => {
    const produced = batch.producedYearIndex * 365 + batch.producedDay;
    // Holding-structure temperature scales the finished shelf life; the same
    // helper the sale gate uses keeps the countdown honest.
    const effectiveDays = effectiveShelfLifeDays(state, batch);
    return {
      ageDays: Math.max(0, now - produced),
      shelfLifeDays: effectiveDays,
      daysToExpiry: produced + effectiveDays - now,
    };
  };
  const liveBatches = activeProcessingBatches(state, valueAdded.batches);
  const spoiledBatches = liveBatches.filter(
    (batch) => batch.spoiled || shelfLife(batch).daysToExpiry <= 0,
  );
  const pending = liveBatches
    .filter((batch) => !batch.spoiled && shelfLife(batch).daysToExpiry > 0)
    .map((batch) => ({ batch, ...shelfLife(batch) }))
    .filter(
      (row) =>
        row.daysToExpiry >= 1 &&
        row.daysToExpiry <= VALUE_ADDED_PENDING_EXPIRY_DAYS,
    )
    .sort((left, right) => left.daysToExpiry - right.daysToExpiry);
  const alerts: AlertObservation[] = [];
  if (spoiledBatches.length > 0) {
    const oldest = spoiledBatches
      .map((batch) => ({ batch, ...shelfLife(batch) }))
      .sort((left, right) => right.ageDays - left.ageDays)[0];
    alerts.push({
      id: 'value_added:spoilage',
      kind: 'finance',
      severity: 'medium',
      message: `${spoiledBatches.length} value-added batch(es) are expired or spoiled; dispose the finished lots with dispose_expired_finished_good (get_value_added_status lists them)`,
      enablingTool: 'dispose_expired_finished_good',
      ...(oldest === undefined
        ? {}
        : {
            data: {
              ageDays: oldest.ageDays,
              daysToExpiry: oldest.daysToExpiry,
            },
          }),
    });
  }
  const pendingAlerts: AlertObservation[] = [];
  for (const row of pending) {
    // The stored deadline is an absolute ordinal: wrap it back into a valid
    // crop-year day instead of publishing a day above 365.
    const deadlineOrdinal =
      row.batch.producedYearIndex * DAYS_PER_CROP_YEAR +
      row.batch.producedDay +
      row.shelfLifeDays;
    const deadlineYearIndex = Math.floor(
      (deadlineOrdinal - 1) / DAYS_PER_CROP_YEAR,
    );
    const deadlineDay = ((deadlineOrdinal - 1) % DAYS_PER_CROP_YEAR) + 1;
    pendingAlerts.push({
      id: `value_added:pending_expiry:${row.batch.id}`,
      kind: 'finance',
      severity: row.daysToExpiry <= 2 ? 'high' : 'medium',
      message: `${row.batch.outputLotId} batch ${row.batch.id} expires in ${row.daysToExpiry} day(s) (age ${row.ageDays}d); sell through the finished-good outlet with sell_product before the haircut`,
      requires: `sell within ${row.daysToExpiry} day(s)`,
      enablingTool: 'sell_product',
      deadlineDay,
      data: {
        ageDays: row.ageDays,
        daysToExpiry: row.daysToExpiry,
        freshAsOfDay: state.clock.day,
        deadlineYearIndex,
      },
    });
  }
  alerts.push(...capAlertsByPriority(pendingAlerts, MAX_PENDING_EXPIRY_ALERTS));
  return alerts.map(finalizeAlert);
}

/** Compact value-added state for observation, derived without invented fields. */
export function valueAddedObservation(
  valueAdded: ValueAddedState,
  state?: FarmState,
) {
  const hasRawStockFor = (
    profile: (typeof PROCESSING_LINES)[keyof typeof PROCESSING_LINES],
  ): boolean =>
    state?.inventory.some((lot) => {
      if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) return false;
      const accepted = rawInputProductId(lot.productId) ?? lot.productId;
      const aliases = profile.inputAliases as readonly string[];
      return (
        accepted === profile.inputProductId ||
        aliases.includes(accepted) ||
        aliases.includes(lot.productId)
      );
    }) ?? false;
  const liveBatches =
    state === undefined
      ? valueAdded.batches
      : activeProcessingBatches(state, valueAdded.batches);
  const spoiledBatches = liveBatches.filter((batch) => batch.spoiled).length;
  const now =
    state === undefined
      ? undefined
      : state.clock.yearIndex * 365 + state.clock.day;
  const dayKey =
    state === undefined
      ? undefined
      : `${state.clock.yearIndex}-${state.clock.day}`;
  const processedTodayKgByLine =
    dayKey !== undefined && valueAdded.processedDayKey === dayKey
      ? (valueAdded.processedTodayKgByLine ?? {})
      : {};
  const lines = valueAdded.lines.map((line) => {
    const profile = PROCESSING_LINES[line.kind];
    const usedTodayKg =
      Math.round((processedTodayKgByLine[line.id] ?? 0) * 1_000) / 1_000;
    const remainingKg = Math.max(0, profile.capacityKgPerDay - usedTodayKg);
    const bunchCapacity = processingLineBunchCapacity(profile);
    return {
      id: line.id,
      kind: line.kind,
      label: profile.label,
      capacityKgPerDay: profile.capacityKgPerDay,
      capacityInputKgPerDay: profile.capacityKgPerDay,
      maxOutputKgPerDay: profile.capacityKgPerDay * profile.yieldRatio,
      ...(bunchCapacity === undefined
        ? {}
        : { capacityBunchesPerDay: bunchCapacity }),
      ...('stages' in profile ? { stages: profile.stages } : {}),
      usedTodayKg,
      remainingKg,
      yieldRatio: profile.yieldRatio,
      shelfLifeDays: profile.shelfLifeDays,
      salePriceCentsPerKg: profile.salePriceCentsPerKg,
      inputProductId: profile.inputProductId,
      inputAliases: profile.inputAliases,
      capitalCents: profile.capitalCents,
      labourMinutesPerKg: profile.labourMinutesPerKg,
      energyCentsPerKg: profile.energyCentsPerKg,
      labourCentsPerMinute: VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
      ...(remainingKg > 0 && hasRawStockFor(profile)
        ? { enablingTool: 'process_value_added_batch' }
        : {}),
    };
  });
  const batches = liveBatches.map((batch) => {
    const producedOrdinal = batch.producedYearIndex * 365 + batch.producedDay;
    const ageDays =
      now === undefined ? undefined : Math.max(0, now - producedOrdinal);
    const effectiveDays =
      state === undefined
        ? batch.shelfLifeDays
        : effectiveShelfLifeDays(state, batch);
    const daysToExpiry =
      ageDays === undefined ? undefined : effectiveDays - ageDays;
    const outputLot =
      state === undefined
        ? undefined
        : state.inventory.find((lot) => lot.id === batch.outputLotId);
    return {
      id: batch.id,
      lineId: batch.lineId,
      outputLotId: batch.outputLotId,
      kind: batch.kind,
      producedYearIndex: batch.producedYearIndex,
      producedDay: batch.producedDay,
      shelfLifeDays: effectiveDays,
      spoiled: batch.spoiled,
      packaged: batch.packagingState?.packaged ?? false,
      ...(batch.packagingState === undefined
        ? {}
        : {
            packagingCostCents: batch.packagingState.costCents,
            ...(batch.packagingState.materialId === undefined
              ? {}
              : { packagingMaterialId: batch.packagingState.materialId }),
          }),
      ...(batch.sourceLotId === undefined
        ? {}
        : { sourceLotId: batch.sourceLotId }),
      ...(batch.sourceGrade === undefined
        ? {}
        : { sourceGrade: batch.sourceGrade }),
      ...(batch.sourceValueCents === undefined
        ? {}
        : { sourceValueCents: batch.sourceValueCents }),
      ...(batch.processedKg === undefined
        ? {}
        : { processedKg: batch.processedKg, inputKg: batch.processedKg }),
      ...(ageDays === undefined ? {} : { ageDays }),
      ...(daysToExpiry === undefined ? {} : { daysToExpiry }),
      ...(outputLot === undefined
        ? {}
        : {
            outputQuantity: outputLot.quantity,
            outputUnit: outputLot.unit,
            outputValueCents: outputLot.valueCents,
            outputProductId: outputLot.productId,
            ...(outputLot.grade == null
              ? {}
              : { outputGrade: outputLot.grade }),
            ...(outputLot.unit !== 'kg'
              ? {}
              : {
                  outputKg: outputLot.quantity,
                  ...(batch.processedKg === undefined
                    ? {}
                    : {
                        trimLossKg:
                          Math.round(
                            Math.max(
                              0,
                              batch.processedKg - outputLot.quantity,
                            ) * 1000,
                          ) / 1000,
                      }),
                }),
          }),
    };
  });
  const finishedLots =
    state === undefined
      ? []
      : state.inventory
          .filter(
            (lot) =>
              lot.productId.startsWith('processed_') ||
              lot.processedFromLotId !== undefined,
          )
          .slice(0, 40)
          .map((lot) => {
            const priceCentsPerKg = finishedGoodPriceCentsPerKg(lot.productId);
            const matchedBatch = liveBatches.find(
              (batch) => batch.outputLotId === lot.id,
            );
            const spoiled = matchedBatch?.spoiled === true;
            return {
              lotId: lot.id,
              productId: lot.productId,
              quantity: lot.quantity,
              unit: lot.unit,
              valueCents: lot.valueCents,
              packaged: matchedBatch?.packagingState?.packaged ?? false,
              ...(matchedBatch?.packagingState === undefined
                ? {}
                : {
                    packagingCostCents: matchedBatch.packagingState.costCents,
                  }),
              ...(lot.grade == null ? {} : { grade: lot.grade }),
              ...(lot.processedFromLotId === undefined
                ? {}
                : { sourceLotId: lot.processedFromLotId }),
              ...(spoiled
                ? {
                    spoiled: true,
                    salvageValueCents: Math.round(
                      lot.valueCents * (1 - SHELF_LIFE_SPOILAGE_SHARE),
                    ),
                  }
                : {}),
              // Every finished-lot row names the tool that resolves it: a
              // spoiled batch is disposed of, an in-date batch is sold at the
              // engine register instead of leaving the agent to guess an outlet.
              enablingTool: spoiled
                ? 'dispose_expired_finished_good'
                : 'sell_product',
              ...(priceCentsPerKg === undefined
                ? {}
                : {
                    registerPriceCentsPerKg: priceCentsPerKg,
                    estimatedRevenueCents: Math.round(
                      lot.quantity * priceCentsPerKg,
                    ),
                  }),
            };
          });
  // Per-grade bunch histogram from persisted flower truth, plus the one tool
  // that moves the next lot forward: ungraded raw bunches need the bench,
  // graded/packed bunches are ready to sell.
  const flowerGrade = (() => {
    if (state === undefined) return undefined;
    const counts: Record<string, number> = {};
    let ungradedBunches = 0;
    for (const lot of state.inventory) {
      if (!isFlowerLot(lot) || !(lot.quantity > 0)) continue;
      const bunches = Math.floor(lot.quantity);
      if (bunches <= 0) continue;
      const grade = persistedFlowerSaleGrade(lot);
      counts[grade] = (counts[grade] ?? 0) + bunches;
      if (!lot.id.includes('-GRADED')) ungradedBunches += bunches;
    }
    if (Object.keys(counts).length === 0) return undefined;
    return {
      counts,
      ungradedBunches,
      nextEnablingTool:
        ungradedBunches > 0 ? 'process_harvest_lot' : 'sell_direct',
    };
  })();
  return {
    hasLines: valueAdded.lines.length > 0,
    lineCount: valueAdded.lines.length,
    maxLines: MAX_PROCESSING_LINES,
    batchCount: liveBatches.length,
    batchesInFlight: liveBatches.length - spoiledBatches,
    spoiledBatches,
    lines,
    batches,
    finishedLots,
    lineCatalog: Object.entries(PROCESSING_LINES).map(([kind, profile]) => ({
      kind,
      label: profile.label,
      capitalCents: profile.capitalCents,
      capacityKgPerDay: profile.capacityKgPerDay,
      capacityInputKgPerDay: profile.capacityKgPerDay,
      maxOutputKgPerDay: profile.capacityKgPerDay * profile.yieldRatio,
      yieldRatio: profile.yieldRatio,
      shelfLifeDays: profile.shelfLifeDays,
      salePriceCentsPerKg: profile.salePriceCentsPerKg,
      inputProductId: profile.inputProductId,
      inputAliases: profile.inputAliases,
      labourMinutesPerKg: profile.labourMinutesPerKg,
      energyCentsPerKg: profile.energyCentsPerKg,
      labourCentsPerMinute: VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
      ...(processingLineBunchCapacity(profile) === undefined
        ? {}
        : { capacityBunchesPerDay: processingLineBunchCapacity(profile) }),
      ...('stages' in profile ? { stages: profile.stages } : {}),
    })),
    ...(flowerGrade === undefined
      ? {}
      : {
          flowerGradeCounts: flowerGrade.counts,
          flowerUngradedBunches: flowerGrade.ungradedBunches,
          flowerNextEnablingTool: flowerGrade.nextEnablingTool,
        }),
  };
}

/**
 * Post-harvest shelf-life and capacity alerts. Purpose: disclose a graded lot
 * past its dated window or a line with no remaining daily capacity before the
 * agent commits another batch. Owner: observation alerts; Sync: reads only the
 * persisted post-harvest seam and graded-lot stamps, so a farm without them gets
 * no phantom alert.
 */
export function postharvestAlerts(state: FarmState): AlertObservation[] {
  const seam = state.extendedSystems?.postharvest;
  if (seam === undefined) return [];
  const alerts: AlertObservation[] = [];
  const dayKey = `${state.clock.yearIndex}:${state.clock.day}`;
  for (const line of seam.lines) {
    const used = seam.processedKg?.[dayKey]?.[line.id] ?? 0;
    const structure = state.structures.find(
      (candidate) => candidate.id === line.id,
    );
    const capacity = postharvestLineCapacityKg(line, structure);
    if (capacity > 0 && used >= capacity) {
      alerts.push({
        id: `postharvest:${line.id}:capacity`,
        kind: 'work_order',
        severity: 'medium',
        message: `Post-harvest line ${line.id} has no remaining capacity today; call process_harvest_lot tomorrow`,
        enablingTool: 'process_harvest_lot',
      });
    }
  }
  for (const lot of state.inventory) {
    const graded = lot as GradedLotState;
    if (graded.gradedAtDay === undefined) continue;
    const shelfLife =
      graded.gradedShelfLifeDays ?? POSTHARVEST_GRADED_SHELF_LIFE_DAYS;
    const spoiled = graded.gradedSpoiled === true;
    const now = state.clock.yearIndex * 365 + state.clock.day;
    const expired = gradedLotExpired(graded, now);
    if (expired) {
      alerts.push({
        id: `postharvest:${graded.id}:shelf_life`,
        kind: 'finance',
        severity: 'medium',
        message: spoiled
          ? `Graded lot ${graded.id} has spoiled after its ${shelfLife}-day shelf life; dispose of it with dispose_expired_finished_good`
          : `Graded lot ${graded.id} has reached its ${shelfLife}-day shelf life and is blocked at sale; dispose of it with dispose_expired_finished_good`,
        enablingTool: 'dispose_expired_finished_good',
      });
    }
  }
  return alerts.map(finalizeAlert);
}

// @lat: [[environmental-systems#Environmental systems#Manure management]]
/**
 * Field weed, same-mode resistance and carryover alerts. `weed:` ids are persisted
 * settlement inputs; `weed_projection:` ids are advisory and excluded from settlement.
 */
export function weedManagementAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  for (const field of state.fields) {
    const seedbank = field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK;
    const stage = weedStageFromSeedbank(seedbank);
    if (stage === 'medium' || stage === 'large') {
      alerts.push({
        id: `weed:${field.id}:seedbank`,
        kind: 'work_order',
        severity: stage === 'large' ? 'high' : 'medium',
        message: `${field.id} has a persisted ${stage} weed seedbank; scout_field before choosing a control`,
        enablingTool: 'scout_field',
        data: {
          fieldId: field.id,
          weedStage: stage,
          basis: 'persisted-state',
          settlementInput: true,
          advisoryProjectionId: `weed_projection:${field.id}:seedbank`,
        },
      });
      // Advisory one-season projection: never a settlement input.
      const projected = projectWeedSeedbank({
        initial: seedbank,
        seasons: 1,
        escapesPerSeason: 1,
        controlsPerSeason: 0,
      })[0];
      const projectionBasis = weedSeedbankProjectionBasis({
        seasons: 1,
        escapesPerSeason: 1,
        controlsPerSeason: 0,
      });
      alerts.push({
        id: `weed_projection:${field.id}:seedbank`,
        kind: 'event',
        severity: 'low',
        message: `${field.id} advisory weed-seedbank projection is ${(projected ?? seedbank).toFixed(2)} next season (persisted now ${seedbank.toFixed(2)}); excluded from settlement, scout_field before acting`,
        enablingTool: 'scout_field',
        data: {
          fieldId: field.id,
          persistedSeedbank: seedbank,
          projectedSeedbank: projected ?? seedbank,
          // A next-season projection is a forecast, not an observed value.
          forecast: true,
          projectionSeasons: 1,
          forecastLabel: 'next-season uncontrolled growth forecast',
          projectionBasis,
          basis: 'advisory-projection',
          settlementInput: false,
          persistedId: `weed:${field.id}:seedbank`,
        },
      });
    }
    const resistance = fieldMoaResistance(state.workOrders, field.id);
    if (resistance >= 0.5) {
      alerts.push({
        id: `weed:${field.id}:resistance`,
        kind: 'work_order',
        severity: resistance >= 0.9 ? 'high' : 'medium',
        message: `${field.id} has persisted same-mode spray resistance ${resistance.toFixed(2)}; scout_field before another chemistry pass`,
        enablingTool: 'scout_field',
        data: {
          fieldId: field.id,
          resistance,
          basis: 'persisted-state',
          settlementInput: true,
        },
      });
    }
    const carryover = field.herbicideCarryover ?? DEFAULT_HERBICIDE_CARRYOVER;
    if (carryover >= 0.4) {
      alerts.push({
        id: `weed:${field.id}:carryover`,
        kind: 'event',
        severity: 'medium',
        message: `${field.id} has persisted herbicide carryover ${carryover.toFixed(2)} (decayed by decayHerbicideCarryover); read the residue and plant-back horizon with get_field_status`,
        enablingTool: 'get_field_status',
        data: {
          fieldId: field.id,
          carryover,
          basis: 'persisted-state',
          settlementInput: true,
        },
      });
    }
  }
  return alerts.map(finalizeAlert);
}

/**
 * Fish-outlet refusal readouts keyed on lot ids, surfacing the same
 * `fishLotConsumptionBlock` gate the fish outlet uses. Grade C is saleable at
 * the published discount, so only a genuinely blocked lot raises an alert and
 * the block code names the actual refusal. Consumes, never edits,
 * animal-enterprises exports.
 */
export function fishOutletRefusalAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  const clock = state.clock;
  for (const lot of state.inventory) {
    if (!lot.productId.startsWith('fish')) continue;
    const block = fishLotConsumptionBlock(lot, clock);
    if (block === null) continue;
    alerts.push({
      id: `fish_outlet_refusal:${lot.id}:${block.code}`,
      kind: 'event',
      severity: 'high',
      message: `Fish lot ${lot.id} is refused at the fish outlet (${block.code}); resolve with ${block.enablingTool} before sale, processing or donation`,
      enablingTool: block.enablingTool,
      data: {
        lotId: lot.id,
        code: block.code,
        basis: 'persisted-state',
        settlementInput: true,
      },
    });
  }
  return alerts;
}

/**
 * Unsafe-forage feed refusal readouts (A17, observation half). Purpose: every
 * feed-ration/feed-sale lot routes through the consumption block on the
 * forage unsafe/price-factor flag; a blocked lot is hard-refused here with its
 * lot id, and disposal prices through a single waste charge (charged in
 * waste-system, never here). Consumes food-safety `lotConsumptionBlock`.
 */
export function forageFeedSafetyAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  const clock = state.clock;
  for (const lot of state.inventory) {
    const productId = lot.productId.toLowerCase();
    const isFeed =
      productId.includes('forage') ||
      productId.includes('hay') ||
      productId.includes('silage') ||
      productId.includes('ration') ||
      productId === 'alfalfa' ||
      lot.storageQuality?.handlingClass === 'forage';
    if (!isFeed) continue;
    const block = lotConsumptionBlock(lot, clock, {
      requireTraceability: false,
    });
    if (block === null) continue;
    alerts.push({
      id: `forage_feed_block:${lot.id}:${block.code}`,
      kind: 'event',
      severity: 'high',
      message: `Feed lot ${lot.id} is hard-blocked as unsafe feed (${block.code}); do not ration or sell, resolve with ${block.enablingTool}; disposal prices through a single waste duty charge`,
      enablingTool: block.enablingTool,
      data: {
        lotId: lot.id,
        code: block.code,
        disposal: 'single_waste_charge',
        basis: 'persisted-state',
        settlementInput: true,
      },
    });
  }
  return alerts;
}

/**
 * Cut-window deadlines for repeat-cut flower stands: an open window names
 * harvest_field, a flowering stand outside every window names the next window
 * open day, and a stand approaching its projected bloom day is surfaced early.
 */
export function flowerCutWindowAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  const day = state.clock.day;
  for (const field of state.fields) {
    const stand = field.cropStand;
    const cutting = stand?.flowerCutting;
    if (stand === undefined || cutting === undefined) continue;
    const cycle = flowerCutCycleForYear(cutting, state.clock.yearIndex, day);
    if (cycle.cutsThisYear >= cycle.expectedCutsPerYear) continue;
    const windows = cycle.windows.map((window) => ({
      start: runDayFromCalendarDate(window.start.month, window.start.day),
      end: runDayFromCalendarDate(window.end.month, window.end.day),
    }));
    const open = windows.find(
      (window) => day >= window.start && day <= window.end,
    );
    if (stand.stage === 'flowering') {
      if (open !== undefined) {
        const daysLeft = open.end - day;
        alerts.push({
          id: `flower_cut_window:${field.id}:open`,
          kind: 'event',
          severity: daysLeft <= 3 ? 'high' : 'info',
          message: `${field.id} ${stand.cropId} is flowering inside a cut window (${daysLeft} day(s) left): cut with harvest_field before the window closes`,
          enablingTool: 'harvest_field',
          data: {
            fieldId: field.id,
            cropId: stand.cropId,
            windowEndDay: open.end,
            daysLeft,
            basis: 'persisted-state',
          },
        });
      } else {
        const nextStart = windows
          .map((window) => window.start)
          .filter((start) => start > day)
          .sort((left, right) => left - right)[0];
        alerts.push({
          id: `flower_cut_window:${field.id}:waiting`,
          kind: 'event',
          severity: 'info',
          message: `${field.id} ${stand.cropId} is flowering but no cut window is open; ${
            nextStart === undefined
              ? 'no further catalog window remains this year'
              : `the next window opens in ${nextStart - day} day(s) (day ${nextStart})`
          }`,
          enablingTool: 'advance_one_day',
          data: {
            fieldId: field.id,
            cropId: stand.cropId,
            ...(nextStart === undefined ? {} : { nextWindowDay: nextStart }),
            basis: 'persisted-state',
          },
        });
      }
      continue;
    }
    // Pre-cut heads-up: a stand inside a week of its projected bloom day.
    const predicted = stand.predictedFloweringDay;
    if (predicted !== undefined && predicted >= day && predicted - day <= 7) {
      alerts.push({
        id: `flower_cut_window:${field.id}:precut`,
        kind: 'event',
        severity: 'info',
        message: `${field.id} ${stand.cropId} is projected to flower in ${predicted - day} day(s) (day ${predicted}); a cut window must be open to cut`,
        enablingTool: 'advance_one_day',
        data: {
          fieldId: field.id,
          cropId: stand.cropId,
          predictedFloweringDay: predicted,
          basis: 'persisted-state',
        },
      });
    }
  }
  return alerts;
}

/**
 * Flower cooler/capacity/unit refusal readouts with distinct codes: the three
 * refusals never share an id, wording or enabling tool; spoilage is readout only.
 */
export function flowerCoolerAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  for (const structure of flowerCoolerStructures(state)) {
    const cooling = flowerCoolingGate(state, structure.id);
    if (!cooling.ok) {
      alerts.push({
        id: `flower_cooler:${structure.id}:${COOLING_REQUIRED_CODE}`,
        kind: 'event',
        severity: 'high',
        message: `Flower cooler ${structure.id} is not serviceable (${COOLING_REQUIRED_CODE}); hold the flowers before cutting`,
        enablingTool: 'manage_storage action=hold_flowers',
        data: {
          structureId: structure.id,
          code: COOLING_REQUIRED_CODE,
          spoilageFactor: flowerCoolerSpoilageFactor(structure),
          basis: 'persisted-state',
          settlementInput: true,
        },
      });
      continue;
    }
    const gate = flowerCoolerCapacityGate(state, 1, structure.id);
    if (!gate.ok && gate.code === COOLER_FULL_CODE) {
      alerts.push({
        id: `flower_capacity:${structure.id}:${COOLER_FULL_CODE}`,
        kind: 'event',
        severity: 'medium',
        message: `Flower cooler ${structure.id} is full (${COOLER_FULL_CODE}: ${gate.data.heldBunches}/${gate.data.capacityBunches} bunches); sell held bunches with sell_direct (channel=florist_direct or flower_cull) before cutting more`,
        enablingTool: 'sell_direct',
        data: {
          structureId: structure.id,
          code: COOLER_FULL_CODE,
          heldBunches: gate.data.heldBunches,
          capacityBunches: gate.data.capacityBunches,
          basis: 'persisted-state',
          settlementInput: true,
        },
      });
    }
  }
  for (const lot of state.inventory) {
    const unitBlock = bushelOnlyLotBlock(lot);
    if (unitBlock === null) continue;
    alerts.push({
      id: `flower_unit:${lot.id ?? lot.productId}:${unitBlock.code}`,
      kind: 'event',
      severity: 'medium',
      message: `Lot ${lot.id} (${unitBlock.actualUnit}) is refused at bushel-only outlets (${unitBlock.code}); sell through the flower channel with sell_direct`,
      enablingTool: 'sell_direct',
      data: {
        lotId: lot.id,
        code: unitBlock.code,
        expectedUnit: unitBlock.expectedUnit,
        actualUnit: unitBlock.actualUnit,
        basis: 'persisted-state',
        settlementInput: true,
      },
    });
  }
  return alerts;
}

/**
 * Apiary taint-grade vs hold-countdown readouts with distinct ids (A20).
 * Purpose: the taint grade (`apiaryStorageQuality`) and the sale-hold
 * countdown (`honeyLotHoldUntilTick`) are different facts and must not share
 * an id, wording or enabling tool. Taint reads out the persisted storage
 * grade; the countdown reads the withdrawal clock in ticks.
 */
export function apiaryStorageAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  for (const colony of state.apiary) {
    // Read the fields ApiaryState actually persists; the storage defaults match
    // the manage_bees_storage action so the warning and the action agree.
    const stored = apiaryStorageQuality({
      moisturePct:
        colony.honeyMoisturePct ?? HONEY_STORAGE_DEFAULTS.moisturePct,
      floralPurityPct:
        colony.honeyFloralPurityPct ?? HONEY_STORAGE_DEFAULTS.floralPurityPct,
      smokeTaintPct: colony.smokeTaintPct ?? 0,
      tempC: colony.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC,
      humidityPct:
        colony.storageHumidityPct ?? HONEY_STORAGE_DEFAULTS.humidityPct,
      days: colony.storageDays ?? 0,
    });
    alerts.push({
      id: `apiary_taint:${colony.colony.id}:${stored.grade}`,
      kind: 'event',
      severity: stored.grade === 'processing' ? 'medium' : 'low',
      message: `Colony ${colony.colony.id} persisted apiary storage taint grade is ${stored.grade} (loss ${stored.lossPct}%, multiplier ${stored.priceMultiplier}); review the store with manage_bees action=storage`,
      enablingTool: 'manage_bees action=storage',
      data: {
        colonyId: colony.colony.id,
        grade: stored.grade,
        lossPct: stored.lossPct,
        basis: 'persisted-state',
        settlementInput: true,
      },
    });
    const holdUntil = honeyLotHoldUntilTick(colony.honeyWithdrawalUntilTick);
    if (holdUntil !== undefined) {
      const remaining = Math.max(0, holdUntil - state.clock.ticks);
      alerts.push({
        id: `apiary_hold:${colony.colony.id}:${holdUntil}`,
        kind: 'event',
        severity: remaining > 0 ? 'medium' : 'low',
        message: `Honey lot for colony ${colony.colony.id} is held until tick ${holdUntil} (${remaining} tick(s) remaining); check with get_apiary_quality before sale`,
        enablingTool: resolveEnablingTool('get_apiary_status'),
        data: {
          colonyId: colony.colony.id,
          holdUntilTick: holdUntil,
          ticksRemaining: remaining,
          basis: 'persisted-state',
          settlementInput: true,
        },
      });
    }
  }
  return alerts;
}

/**
 * Flight-weather and water-stress readiness alerts for live colonies: a
 * driving-rain grounded day, an accumulating forage dearth, or a colony
 * foraging at half nectar for lack of water. Each points at the tool that
 * reads or clears the condition.
 */
export function apiaryForageAlerts(
  state: FarmState,
  seed = state.runConfig?.weatherSeed ?? 'farmbench',
): AlertObservation[] {
  if (state.apiary.length === 0) return [];
  const weather = weatherForStateRead({
    seed,
    climate: state.climate,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    ...(state.events === undefined ? {} : { events: state.events }),
  });
  if (weather === undefined) return [];
  const droughtActive = droughtActiveForState(state, state.clock);
  const droughtSeverity = droughtSeverityForState(state);
  const smokeIndex = state.extendedSystems?.workWindow?.today.smokeIndex;
  const gates = forageGateFactors({
    tMaxC: weather.tMaxC,
    tMinC: weather.tMinC,
    windMs: weather.windMs,
    precipMm: weather.precipMm,
    blooming: true,
    ...(smokeIndex === undefined ? {} : { smokeIndex }),
    ...(droughtActive ? { droughtSeverity } : {}),
  });
  const alerts: AlertObservation[] = [];
  for (const entry of state.apiary) {
    if (entry.colony.population <= 0) continue;
    const colonyId = entry.colony.id;
    if (gates.grounded) {
      alerts.push({
        id: `apiary_grounded:${colonyId}:${state.clock.day}`,
        kind: 'event',
        severity: 'medium',
        message: `Colony ${colonyId} is grounded by driving rain (${weather.precipMm.toFixed(1)} mm); foraging is stopped until it clears; check get_apiary_quality`,
        enablingTool: 'get_apiary_quality',
        data: {
          colonyId,
          groundedReason: 'driving_rain',
          precipMm: weather.precipMm,
          basis: 'state-read weather',
          settlementInput: true,
        },
      });
    }
    const dearthTicks = entry.forageDearthTicks ?? 0;
    if (dearthTicks > FORAGE_DEARTH_GRACE_TICKS) {
      alerts.push({
        id: `apiary_dearth:${colonyId}:${dearthTicks}`,
        kind: 'work_order',
        severity: 'medium',
        message: `Colony ${colonyId} has foraged in dearth for ${dearthTicks} ticks; feed or move the hive to slow the health debit`,
        enablingTool: 'manage_bees',
        data: {
          colonyId,
          forageDearthTicks: dearthTicks,
          graceTicks: FORAGE_DEARTH_GRACE_TICKS,
          basis: 'persisted-state',
          settlementInput: true,
        },
      });
    }
    const water = colonyWaterObservation(entry.colony, {
      tMaxC: weather.tMaxC,
      droughtSeverity: droughtActive ? droughtSeverity : 0,
    });
    if (water.waterStressed) {
      alerts.push({
        id: `apiary_water:${colonyId}`,
        kind: 'work_order',
        severity: 'low',
        message: `Colony ${colonyId} is water-stressed at ${water.waterL.toFixed(1)} L; nectar flow is halved until water is hauled`,
        enablingTool: 'manage_bees',
        data: {
          colonyId,
          waterL: water.waterL,
          basis: 'persisted-state',
          settlementInput: true,
        },
      });
    }
  }
  return alerts;
}

// @lat: [[environmental-systems#Environmental systems#Waste handling#Night-bound inspection and advisory separation]]
/**
 * Deep-compaction carryover readout: the persisted subsoil factor is disclosed
 * with the same absolute-ordinal math settlement uses; the advisory projection
 * keeps a separate id and never enters settlement.
 */
export function deepCompactionCarryoverAlerts(
  state: FarmState,
): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  const clock = state.clock;
  for (const field of state.fields) {
    const deep = field.deepCompaction ?? 0;
    if (!(deep > 0)) continue;
    const carry = deepCompactionCarryover({
      deepCompaction: deep,
      fromYearIndex: clock.yearIndex,
      fromDay: clock.day,
      toYearIndex: clock.yearIndex + 1,
      toDay: clock.day,
    });
    alerts.push({
      id: `${DEEP_COMPACTION_CARRYOVER_ID}:${field.id}`,
      kind: 'event',
      severity: 'low',
      message: `${field.id} carries persisted deep compaction ${deep.toFixed(2)} into next year at ${carry.carried.toFixed(2)} (${carry.disclosure}); review with get_soil_report`,
      enablingTool: DEEP_COMPACTION_ENABLING_TOOL,
      data: {
        fieldId: field.id,
        persistedDeepCompaction: deep,
        carriedFactor: carry.carried,
        daysElapsed: carry.daysElapsed,
        yearsElapsed: carry.yearsElapsed,
        basis: 'persisted-state',
        settlementInput: true,
        advisoryProjectionId: `${COMPACTION_PROJECTION_ID}:${field.id}`,
      },
    });
  }
  return alerts;
}

export function optionalChanges<
  K extends keyof NonNullable<ObservationDelta['changes']>,
  T extends { readonly id: string },
>(key: K, previous: readonly T[], current: readonly T[]) {
  const changes = recordChanges(previous, current);
  return changes === undefined ? {} : { [key]: changes };
}

function recordChanges<T extends { readonly id: string }>(
  previous: readonly T[],
  current: readonly T[],
): RecordChanges<T> | undefined {
  const previousById = new Map(previous.map((record) => [record.id, record]));
  const currentById = new Map(current.map((record) => [record.id, record]));
  const added = current.filter((record) => !previousById.has(record.id));
  const changed = current.filter((record) => {
    const oldRecord = previousById.get(record.id);
    return (
      oldRecord !== undefined &&
      JSON.stringify(oldRecord) !== JSON.stringify(record)
    );
  });
  const removedIds = previous
    .filter((record) => !currentById.has(record.id))
    .map((record) => record.id);
  if (added.length === 0 && changed.length === 0 && removedIds.length === 0) {
    return undefined;
  }
  return { added, changed, removedIds };
}

const domainAlert = (
  id: string,
  message: string,
  enablingTool: string,
  severity: AlertObservation['severity'] = 'medium',
): AlertObservation => {
  const enabling = validateRegisteredToolReference(enablingTool);
  return {
    id,
    kind: 'event',
    severity,
    message,
    ...(enabling.ok ? { enablingTool: enabling.tool } : {}),
  };
};

function herdWithdrawalTicks(
  herd: FarmState['livestock'][number],
  ticks: number,
): number {
  // Per-head stamps (e.g. an individual-detail copper dose) count alongside
  // herd-level treatments so the alert never under-reports the sale block.
  return herdWithdrawalTicksRemaining(herd, ticks);
}

/**
 * Discloses the field, week and locked rate of each live till booking.
 * Purpose: an agent that reads only the daily observation can still identify
 * what a pending till hire will do and which action settles or cancels it.
 * Owner: observation alerts. Sync: reads the scheduled item's persisted seam
 * rather than caller-supplied economics; the enabling tools must stay live.
 */
function tillBookingAlerts(state: FarmState): AlertObservation[] {
  return state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' &&
        (item.productId === 'till' || item.productId === 'tiling'),
    )
    .map((item) => {
      const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
      const due =
        dueYearIndex === state.clock.yearIndex
          ? `day ${item.dueDay}`
          : `year ${dueYearIndex} day ${item.dueDay}`;
      const penaltyCents = cancellationPenaltyFromCostCents(
        item.amountCents ?? 0,
      );
      const weekIndex = Math.max(0, Math.floor(((item.dueDay ?? 1) - 1) / 7));
      const service = item.productId === 'tiling' ? 'tiling' : 'till';
      return domainAlert(
        `contractor:${service}:${item.id}`,
        `${item.id}: ${service} ${item.acres ?? 'booked'} acres on ${item.supplierId ?? 'unknown field'} in week ${weekIndex} at ${item.ratePerAcreCents ?? 0}c/acre (${item.amountCents ?? 0}c locked); use cancel_contractor_booking to forfeit ${penaltyCents}c (25%) due ${due}, or hire_contractor to rebook.`,
        'cancel_contractor_booking',
      );
    });
}

/** Discloses the recorded-only cost and next action on each live bale booking. */
function contractorBookingAlerts(state: FarmState): AlertObservation[] {
  const baleAlerts = state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' && item.productId === 'baling',
    )
    .map((item) => {
      const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
      const due =
        dueYearIndex === state.clock.yearIndex
          ? `day ${item.dueDay}`
          : `year ${dueYearIndex} day ${item.dueDay}`;
      const penaltyCents = cancellationPenaltyFromCostCents(
        item.amountCents ?? 0,
      );
      return domainAlert(
        `contractor:baling:${item.id}`,
        `${item.id}: bale hire records cost only (${item.amountCents ?? 0}c); curing/moisture risk stays with you — use manage_forage to cure and bale the windrow, get_contractor_market to rebook, or cancel_contractor_booking to forfeit ${penaltyCents}c (25%) due ${due}`,
        'cancel_contractor_booking',
      );
    });
  const plantAlerts = state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' &&
        (item.productId === 'plant' || item.productId === 'drill'),
    )
    .map((item) => {
      const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
      const daysUntil = daysUntilYearDay(
        dueYearIndex,
        item.dueDay,
        state.clock.yearIndex,
        state.clock.day,
      );
      const applied = state.workOrders.some(
        (order) =>
          order.status === 'complete' &&
          order.fieldId === item.supplierId &&
          order.effectData?.kind === 'plant_crop' &&
          order.effectData.bookingId === item.id,
      );
      if (applied || daysUntil < 0 || daysUntil > 7) return null;
      const penaltyCents = cancellationPenaltyFromCostCents(
        item.amountCents ?? 0,
      );
      return domainAlert(
        `contractor:plant:${item.id}`,
        `${item.id}: ${item.productId} booking on ${item.supplierId ?? ''} is due in ${daysUntil} day(s); use plant_field with the booking id before settlement, or cancel_contractor_booking to forfeit ${penaltyCents}c (25%)`,
        'plant_field',
      );
    })
    .filter((alert): alert is AlertObservation => alert !== null);
  const sprayingAlerts = state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' && item.productId === 'spraying',
    )
    .map((item) => {
      const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
      const daysUntil = daysUntilYearDay(
        dueYearIndex,
        item.dueDay,
        state.clock.yearIndex,
        state.clock.day,
      );
      const applied = state.workOrders.some(
        (order) =>
          order.status === 'complete' &&
          order.fieldId === item.supplierId &&
          order.effectData?.kind === 'spray_field' &&
          order.effectData.bookingId === item.id,
      );
      if (applied || daysUntil < 0 || daysUntil > 7) return null;
      const penaltyCents = cancellationPenaltyFromCostCents(
        item.amountCents ?? 0,
      );
      return domainAlert(
        `contractor:spraying:${item.id}`,
        `${item.id}: spraying booking on ${item.supplierId ?? ''} is due in ${daysUntil} day(s) (locked ${item.amountCents ?? 0}c); use spray_field with bookingId to apply before settlement, or cancel_contractor_booking to forfeit ${penaltyCents}c (25%)`,
        'spray_field',
      );
    })
    .filter((alert): alert is AlertObservation => alert !== null);
  const combineAlerts = state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' &&
        (item.productId === 'combine_harvest' ||
          item.productId === 'potato_harvest'),
    )
    .map((item) => {
      const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
      const daysUntil = daysUntilYearDay(
        dueYearIndex,
        item.dueDay,
        state.clock.yearIndex,
        state.clock.day,
      );
      if (daysUntil < 0 || daysUntil > 7) return null;
      const standStage = state.fields.find(
        (field) => field.id === item.supplierId,
      )?.cropStand?.stage;
      const mature = standStage === 'mature';
      const penaltyCents = cancellationPenaltyFromCostCents(
        item.amountCents ?? 0,
      );
      return domainAlert(
        `contractor:combine:${item.id}`,
        `${item.id}: combine-harvest booking on ${item.supplierId ?? ''} is due in ${daysUntil} day(s)${mature ? '' : ' but the stand is not mature'}; ${mature ? 'use harvest_field' : 'wait for maturity'} before settlement, or cancel_contractor_booking to forfeit ${penaltyCents}c (25%)`,
        mature
          ? 'harvest_field'
          : (noticeEnablingTool('CONTRACTOR_CROP_NOT_MATURE') ??
              'advance_one_day'),
      );
    })
    .filter((alert): alert is AlertObservation => alert !== null);
  const haulAlerts = state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' &&
        (item.productId === 'hauling' || item.productId === 'trucking'),
    )
    .map((item) => {
      const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
      const due =
        dueYearIndex === state.clock.yearIndex
          ? `day ${item.dueDay}`
          : `year ${dueYearIndex} day ${item.dueDay}`;
      const penaltyCents = cancellationPenaltyFromCostCents(
        item.amountCents ?? 0,
      );
      const weekIndex = Math.max(0, Math.floor(((item.dueDay ?? 1) - 1) / 7));
      return domainAlert(
        `contractor:${item.productId}:${item.id}`,
        `${item.id}: ${item.productId} hire on ${item.supplierId ?? 'unknown field'} (${item.acres ?? 'booked'} acres, week ${weekIndex}) records ${item.amountCents ?? 0}c locked only — no grain moved; call schedule_delivery or haul_load to actually deliver, get_contractor_market to rebook, or cancel_contractor_booking to forfeit ${penaltyCents}c (25%) due ${due}`,
        'haul_load',
      );
    });
  return [
    ...baleAlerts,
    ...haulAlerts,
    ...plantAlerts,
    ...combineAlerts,
    ...sprayingAlerts,
  ];
}

/**
 * Actionable crew gap for a hand-harvest order: a queued or proposed cut that
 * the staffed payroll crew and any custom crew do not cover must name the
 * crew tools instead of hiding until the cut window closes.
 */
function handHarvestCrewAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  for (const order of state.workOrders) {
    if (order.operation !== 'harvest') continue;
    if (order.status !== 'proposed' && order.status !== 'queued') continue;
    const effect = order.effectData;
    if (effect?.kind !== 'harvest_crop') continue;
    const requirement = handHarvestLabourRequirementForCrop(effect.cropId);
    if (requirement === null) continue;
    const field = state.fields.find(
      (candidate) => candidate.id === order.fieldId,
    );
    if (field === undefined) continue;
    if (
      handHarvestCrewCovered(
        state,
        effect.cropId,
        state.clock.day,
        requirement.crewSize,
        field.acres,
      )
    ) {
      continue;
    }
    const closingDay = (field.cropStand?.flowerCutting?.windows ?? [])
      .map((window) => runDayFromCalendarDate(window.end.month, window.end.day))
      .filter((endDay) => endDay >= state.clock.day)
      .sort((left, right) => left - right)[0];
    const deadline =
      closingDay === undefined
        ? ''
        : `; the cut window closes in ${closingDay - state.clock.day} day(s)`;
    alerts.push(
      domainAlert(
        `harvest:hand-crew:${order.id}`,
        `${order.id} is ${order.status} for hand harvest of ${effect.cropId} on ${field.id}: a crew of ${requirement.crewSize} is not covered${deadline}. Book a cutting crew with manage_harvest or hire qualified cutters`,
        'manage_harvest',
      ),
    );
  }
  return alerts;
}

/**
 * Surfaces proposed/queued haul orders so the `haul_load` → `activate_work_order`
 * → `settle_elevator` path stays actionable instead of hiding a scheduler step.
 */
function haulOrderAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  for (const order of state.workOrders) {
    if (order.operation !== 'haul') continue;
    if (order.status !== 'proposed' && order.status !== 'queued') continue;
    const effect = order.effectData;
    const lotId =
      effect !== undefined && effect.kind === 'haul_grain'
        ? effect.lotId
        : null;
    alerts.push(
      domainAlert(
        `haul:pending:${order.id}`,
        `${order.id} is ${order.status} (lot ${lotId ?? 'unknown'}): call activate_work_order, then settle_elevator once the grain is at the elevator`,
        'activate_work_order',
      ),
    );
  }
  return alerts;
}

/**
 * Aeration opportunity: today's equilibrium is below a stored lot's moisture,
 * so running the fan can dry it. Points at the one tool that owns aeration.
 */
export function storageAerationAlerts(
  state: FarmState,
  seed = state.runConfig?.weatherSeed ?? 'farmbench',
): AlertObservation[] {
  const weather = weatherForStateRead({
    seed,
    climate: state.climate,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    ...(state.events === undefined ? {} : { events: state.events }),
  });
  if (weather === undefined) return [];
  const equilibrium = aerationEquilibriumMoisturePct(
    (weather.tMinC + weather.tMaxC) / 2,
    weather.relativeHumidityPct,
  );
  return state.inventory
    .filter(
      (lot) =>
        lot.storageStructureId !== undefined &&
        typeof lot.moisturePct === 'number' &&
        lot.moisturePct > equilibrium + 1,
    )
    .map((lot) =>
      finalizeAlert({
        id: `storage:aeration:${lot.id}`,
        kind: 'work_order',
        severity: 'low',
        message: `Lot ${lot.id} holds ${lot.moisturePct}% moisture while today's aeration equilibrium is ${equilibrium.toFixed(1)}%; run manage_storage action=aerate`,
        enablingTool: 'manage_storage',
      }),
    );
}

/**
 * Pre-loss silo-heating alert: a warm, moist lot (or oilseed at the lower
 * gate) is published before the Night pass books the heating shrink. Purpose:
 * an agent gets an actionable warning instead of discovering the loss in
 * `get_storage_status`. Owner: engine/observe-alerts.ts. Sync: reads the same
 * `siloHeatingRiskLots` predicate the Night loss/event use.
 */
export function storageSiloHeatingAlerts(state: FarmState): AlertObservation[] {
  const atRisk = new Set(siloHeatingRiskLots(state.inventory));
  if (atRisk.size === 0) return [];
  return state.inventory
    .filter((lot) => atRisk.has(lot.id))
    .map((lot) =>
      finalizeAlert({
        id: `storage:silo_heating:${lot.id}`,
        kind: 'work_order',
        severity: 'high',
        message: `Lot ${lot.id} is at silo-heating risk (${lot.moisturePct}% moisture, ${lot.wetHoldingHours}h held); run manage_storage action=dry_batch or action=aerate before the Night heating loss`,
        enablingTool: 'manage_storage',
      }),
    );
}

/**
 * Pre-failure dryer condition alert (GD-03): a worn or out-of-service dryer is
 * published before a batch fails so the agent can service it in time.
 */
export function dryerConditionAlert(state: FarmState): AlertObservation[] {
  const dryer = state.dryer;
  if (dryer === undefined) return [];
  const condition = dryer.conditionPct ?? 100;
  const broken = dryer.outOfService === true || condition <= 0;
  if (!broken && condition >= DRYER_CONDITION_WARNING_PCT) return [];
  return [
    finalizeAlert({
      id: `storage:dryer_condition:${dryer.id}`,
      kind: 'work_order',
      severity: broken ? 'high' : 'medium',
      message: broken
        ? `Dryer ${dryer.id} is out of service at ${condition}% condition; run manage_storage action=repair_dryer`
        : `Dryer ${dryer.id} is at ${condition}% condition; run manage_storage action=repair_dryer before it fails`,
      enablingTool: 'manage_storage',
    }),
  ];
}

/**
 * Observation alerts for open crop-insurance claim windows: a state-dated loss
 * with no claim, or a filed claim still inside the adjuster hold. Purpose: the
 * 72-hour notice and hold clocks stay visible without the agent polling
 * `get_insurance_status`. Owner: engine/observe-alerts.ts. Sync: the same
 * `recordedCropLossDay` and hold fields the claim tool reads.
 */
export function insuranceClaimAlerts(state: FarmState): AlertObservation[] {
  const clock = state.clock;
  const alerts: AlertObservation[] = [];
  const policies = (state.insurance?.policies ?? []).filter(
    (policy) =>
      (policy.coverageYearIndex ?? clock.yearIndex) === clock.yearIndex &&
      policy.status !== 'cancelled',
  );
  for (const policy of policies) {
    if (policy.claimYearIndex === clock.yearIndex) {
      if (
        policy.adjusterHoldUntilDay !== undefined &&
        clock.day < policy.adjusterHoldUntilDay
      ) {
        alerts.push(
          domainAlert(
            `insurance:${policy.policyId}:claim_hold`,
            `Crop-insurance claim on ${policy.policyId} is under the 7-day adjuster hold until day ${policy.adjusterHoldUntilDay}; call get_insurance_status for the claim clock`,
            'get_insurance_status',
            'medium',
          ),
        );
      }
      continue;
    }
    const cropId = policy.cropId ?? 'corn';
    const lossDay = recordedCropLossDay(state, cropId, clock.yearIndex);
    if (lossDay === undefined) continue;
    const noticeDueDay = Math.min(365, lossDay + CROP_CLAIM_NOTICE_DAYS);
    alerts.push(
      domainAlert(
        `insurance:${policy.policyId}:claim_notice`,
        `A ${cropId} loss dated day ${lossDay} is unclaimed on ${policy.policyId}; the 72-hour notice window closes day ${noticeDueDay}. File with report_crop_loss.`,
        'report_crop_loss',
        noticeDueDay - clock.day <= 1 ? 'high' : 'medium',
      ),
    );
  }
  return alerts;
}

/**
 * Donation-outlet coaching: a sound but unsellable (sample-grade) lot that the
 * food-bank gate would accept is worth a standing-only gift while the daily
 * intake window has room. Purpose: an agent holding an unsellable lot can find
 * the outlet without guessing the right tool. Owner: observation alerts. Sync:
 * reads the same donation gate the handler applies and the persisted intake.
 */
export function foodBankDonationAlerts(state: FarmState): AlertObservation[] {
  const foodBank = (state.neighbours ?? []).find(
    (neighbour) => neighbour.kind === 'food_bank',
  );
  if (foodBank === undefined) return [];
  const intake = state.extendedSystems?.foodBank;
  const remainingUnits =
    intake?.remainingUnits ?? FOOD_BANK_DAILY_INTAKE_CAP_UNITS;
  if (remainingUnits <= 0) return [];
  const alerts: AlertObservation[] = [];
  for (const lot of state.inventory) {
    if ((lot.grade ?? '').toLowerCase() !== 'sample') continue;
    if (!donationOutletDecision(state, lot).allowed) continue;
    const quantity = Math.min(Math.floor(lot.quantity), remainingUnits);
    if (quantity <= 0) continue;
    alerts.push({
      id: `food_bank_donation:${lot.id}`,
      kind: 'event',
      severity: 'low',
      message: `Lot ${lot.id} (${lot.productId}) is sound but unsellable; donate it to ${foodBank.name} for standing while the daily intake has room (${remainingUnits} units left)`,
      enablingTool: 'donate',
      data: {
        neighbourId: foodBank.id,
        lotId: lot.id,
        productId: lot.productId,
        quantity,
        remainingUnits,
        basis: 'persisted-state',
      },
    });
  }
  return alerts;
}

export function domainObservationAlerts(
  state: FarmState,
  seed = state.runConfig?.weatherSeed ?? 'farmbench',
): AlertObservation[] {
  const clock = state.clock;
  const todayWeather = weatherForRunDay({
    seed,
    climate: state.climate,
    yearIndex: clock.yearIndex,
    day: clock.day,
  });
  const todayTMinC = todayWeather.tMinC;
  const alerts: AlertObservation[] = [
    ...haulOrderAlerts(state),
    ...handHarvestCrewAlerts(state),
    ...reserveAlerts(state, {
      tMinCPerHerd: () => todayTMinC,
      dailyFeedKgPerHerd: (herd) =>
        dailyFeedNeedKgPerHead({
          speciesId: herd.speciesId,
          cropYearDay: clock.day,
          tMinC: todayTMinC,
        }).dailyKgPerHeadDay,
      dailyWaterLPerHerd: (herd) =>
        DAILY_WATER_L_PER_HEAD[herd.speciesId] ??
        DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD,
      heatedWaterPerHerd: (herd) => stockWaterHeated(state, herd, clock.day),
    }),
    ...farmPlanAlerts(state),
    ...contractorBookingAlerts(state),
    ...tillBookingAlerts(state),
    ...stripTrialAlerts(state),
    ...fishOutletRefusalAlerts(state),
    ...forageFeedSafetyAlerts(state),
    ...flowerCoolerAlerts(state),
    ...flowerCutWindowAlerts(state),
    ...apiaryStorageAlerts(state),
    ...apiaryForageAlerts(state, seed),
    ...storageAerationAlerts(state, seed),
    ...storageSiloHeatingAlerts(state),
    ...dryerConditionAlert(state),
    ...deepCompactionCarryoverAlerts(state),
    ...insuranceClaimAlerts(state),
    ...foodBankDonationAlerts(state),
  ];
  for (const application of state.extendedSystems?.certifications
    ?.applications ?? []) {
    if (application.status !== 'suspended') continue;
    const untilOrdinal =
      (application.suspendedUntilYearIndex ?? 0) * 365 +
      (application.suspendedUntilDay ?? 0);
    if (untilOrdinal > 0 && clock.yearIndex * 365 + clock.day >= untilOrdinal) {
      continue;
    }
    alerts.push(
      domainAlert(
        `certification:${application.id}:suspended`,
        `Certification ${application.id} is suspended after a failed audit; file the missing records and reinstate it with reinstate_certification`,
        'reinstate_certification',
        'high',
      ),
    );
  }
  const verification = state.extendedSystems?.verification;
  if (verification !== undefined && (verification.outcomes?.length ?? 0) > 0) {
    const fields = verificationFieldsFor(state);
    if (!fields.auditReady) {
      alerts.push(
        domainAlert(
          'verification:audit_readiness',
          `${fields.issues} verification issue(s) and ${fields.missingRecords} missing record(s) block the clean-audit credit; call get_verification_status for the full gate readout`,
          'get_verification_status',
        ),
      );
    }
  }
  const staleAdvice = (
    state.extendedSystems?.infoNetwork?.adviceReads ?? []
  ).find(
    (read) =>
      !infoNotExpired(
        {
          expiresYearIndex: read.expiresAt.yearIndex,
          expiresDay: read.expiresAt.day,
        },
        { yearIndex: clock.yearIndex, day: clock.day },
      ),
  );
  if (staleAdvice !== undefined) {
    alerts.push(
      domainAlert(
        `advice:stale:${staleAdvice.id}`,
        `The ${staleAdvice.sourceId}/${staleAdvice.topic} read expired on day ${staleAdvice.expiresAt.day}; re-buy with get_advice before relying on it`,
        'get_advice',
        'medium',
      ),
    );
  }
  // A lapsed prepaid feed silently stops tightening fidelity and waiving
  // covered fees; name the lapsed offer and the tool that restores it so the
  // expiry does not disappear until the agent notices on its own.
  for (const subscription of state.extendedSystems?.infoNetwork
    ?.subscriptionRecords ?? []) {
    const cancelled = subscription.cancelledAt !== undefined;
    if (
      !cancelled &&
      infoNotExpired(
        {
          expiresYearIndex: subscription.expiresYearIndex,
          expiresDay: subscription.expiresDay,
        },
        { yearIndex: clock.yearIndex, day: clock.day },
      )
    ) {
      continue;
    }
    alerts.push(
      domainAlert(
        `subscription:expired:${subscription.subscriptionId}`,
        cancelled
          ? `The ${subscription.subscriptionId} subscription was cancelled on day ${subscription.cancelledAt?.day}; re-buy it with subscribe to restore coverage`
          : `The ${subscription.subscriptionId} subscription expired on day ${subscription.expiresDay}; re-buy it with subscribe to restore coverage`,
        'subscribe',
        'low',
      ),
    );
  }
  alerts.push(
    ...adviceAlerts(state.extendedSystems?.infoNetwork?.adviceReads, {
      yearIndex: clock.yearIndex,
      day: clock.day,
    })
      // Expired reads are owned by the single `advice:stale:<id>` alert above;
      // emitting the pre-expiry entry for them duplicated the same condition.
      .filter((alert) => alert.daysToExpiry >= 0)
      .slice(0, 8)
      .map((alert) => ({
        id: alert.id,
        kind: 'event' as const,
        severity:
          alert.daysToExpiry <= 1 ? ('high' as const) : ('medium' as const),
        message: `${alert.message} for ${alert.sourceId}/${alert.topic}; re-buy with get_advice before it lapses`,
        enablingTool: alert.enablingTool,
        deadlineDay: alert.expiresAt.day,
        data: {
          adviceReadId: alert.adviceReadId,
          sourceId: alert.sourceId,
          topic: alert.topic,
          expiresAt: alert.expiresAt,
          daysToExpiry: alert.daysToExpiry,
          freshAsOfDay: clock.day,
        },
      })),
  );
  for (const signal of Object.values(
    state.extendedSystems?.infoNetwork?.deliveredSignals ?? {},
  )) {
    if (
      !adviceSignalFresh(signal, {
        yearIndex: clock.yearIndex,
        day: clock.day,
      })
    ) {
      continue;
    }
    const expiry = signal.signalExpiry ?? {
      yearIndex: signal.expiresYearIndex,
      day: signal.expiresDay,
    };
    alerts.push({
      ...domainAlert(
        `advice:signal_ready:${signal.signalRef}`,
        `The ${signal.topic} signal ${signal.signalRef} is delivered and usable (${signal.observation.value} ± ${signal.observation.errorBand}) until day ${expiry.day}`,
        signal.topic === 'price' || signal.topic === 'supply_shock'
          ? 'sell_spot'
          : signal.topic === 'basis'
            ? 'sign_marketing_contract'
            : signal.topic === 'hta'
              ? 'price_hta'
              : 'get_advice',
        'medium',
      ),
      deadlineDay: expiry.day,
    });
  }
  for (const signal of Object.values(
    state.extendedSystems?.infoNetwork?.deliveredSignals ?? {},
  )) {
    if (
      adviceSignalFresh(signal, { yearIndex: clock.yearIndex, day: clock.day })
    ) {
      continue;
    }
    const expiry = signal.signalExpiry ?? {
      yearIndex: signal.expiresYearIndex,
      day: signal.expiresDay,
    };
    alerts.push(
      domainAlert(
        `advice:stale_signal:${signal.signalRef}`,
        `The ${signal.topic} signal ${signal.signalRef} passed its decision window on day ${expiry.day}; re-buy with get_advice before referencing it at a sale or contract gate`,
        'get_advice',
        'medium',
      ),
    );
  }
  const ordinal = clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day;
  for (const herd of state.livestock) {
    if (herd.head > 0) {
      // Forward heat window for every species: the intake leg bites from 32 C
      // (35 C feedlot alert band), so a hot day within three days is actionable
      // before gain is lost. Reads the seeded outlook the tick uses.
      const window = forwardHeatWindow({
        seed,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        clock,
        todayMaxC: todayWeather.tMaxC,
        thresholdC:
          herd.speciesId === 'feedlot'
            ? heatBandsForSpecies(herd.speciesId).mortalityOnsetC
            : heatBandsForSpecies(herd.speciesId).intakeOnsetC,
        horizonDays: 5,
      });
      if (window !== null) {
        const when =
          window.offset === 0
            ? 'today'
            : `in ${window.offset} day(s) (day ${window.day})`;
        const thresholdC =
          herd.speciesId === 'feedlot'
            ? heatBandsForSpecies(herd.speciesId).mortalityOnsetC
            : heatBandsForSpecies(herd.speciesId).intakeOnsetC;
        const sheep = herd.speciesId === 'sheep';
        const shorn = sheep && shearReliefActive(herd, ordinal);
        const fleeceDays = sheep ? daysSinceShearFor(herd, ordinal) : null;
        const sheepFleece = !sheep
          ? ''
          : shorn
            ? `; fleece clipped ${fleeceDays ?? 0} day(s) ago: keep shade and water with manage_livestock action:shelter`
            : `; fleece ${fleeceDays === null ? 'unshorn (no clip on record)' : `unshorn (${fleeceDays} day(s) since last clip)`}: call shear_wool before the hot day or add shade with manage_livestock action:shelter`;
        const swine = herd.speciesId === 'swine';
        const msg =
          herd.speciesId === 'broiler'
            ? `${herd.id}: forecast >=${thresholdC} C ${when}; call manage_livestock action:microclimate and manage_water_ops before intake drops`
            : sheep
              ? `${herd.id}: heat window ${when}: today tMax ${todayWeather.tMaxC}C, outlook tMax ${window.tMaxC}C (${thresholdC} C)${sheepFleece}`
              : swine
                ? `${herd.id}: heat window ${when}: today tMax ${todayWeather.tMaxC}C, outlook tMax ${window.tMaxC}C (${thresholdC} C); schedule manage_livestock action:microclimate (airflowHours) and keep water fresh with manage_livestock action:water before intake falls`
                : `${herd.id}: heat window ${when}: today tMax ${todayWeather.tMaxC}C, outlook tMax ${window.tMaxC}C (${thresholdC} C); call manage_livestock action:shelter before intake and gain fall`;
        alerts.push(
          domainAlert(
            herd.speciesId === 'broiler'
              ? `broiler:heat_window:${herd.id}`
              : `herd:heat_window:${herd.id}:${window.day}`,
            msg,
            sheep && !shorn
              ? 'shear_wool'
              : herd.speciesId === 'broiler'
                ? 'manage_livestock'
                : swine
                  ? 'manage_livestock action:microclimate'
                  : 'manage_livestock action:shelter',
            'high',
          ),
        );
      }
      if (herdBreedingSpecies(herd.speciesId) !== null) {
        const fertilityWindow = forwardHeatWindow({
          seed,
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          clock,
          thresholdC: HEAT_BANDS.fertilityOnsetC,
          horizonDays: 3,
        });
        if (fertilityWindow !== null) {
          alerts.push(
            domainAlert(
              `herd:fertility_heat:${herd.id}:${fertilityWindow.day}`,
              `${herd.id}: fertility heat risk day ${fertilityWindow.day} (${fertilityWindow.tMaxC} C clears the ${HEAT_BANDS.fertilityOnsetC} C conception onset); breed in a cooler window or add shelter and airflow`,
              'manage_livestock action:shelter',
              'low',
            ),
          );
        }
      }
    }
    // Cold forecast window: same seeded forecast authority, so shelter and
    // stock-water heating can be arranged before the wind chill lands.
    let coldDay: { readonly day: number; readonly windChillC: number } | null =
      null;
    const todaysChill = coldStressIndex(
      todayWeather.tMinC,
      todayWeather.windMs ?? 0,
    );
    if (stressIsDangerous(todaysChill, 'cold')) {
      coldDay = { day: clock.day, windChillC: todaysChill };
    }
    if (coldDay === null) {
      for (let offset = 1; offset <= 3; offset += 1) {
        const targetDay = clock.day + offset;
        if (targetDay > 365) break;
        const point = forecastWeatherWithConfidence(
          seed,
          targetDay,
          offset,
          clock.day,
          {
            ...(state.climate === undefined ? {} : { climate: state.climate }),
            yearIndex: clock.yearIndex,
          },
        ).point;
        const windChillC = coldStressIndex(point.tMinC, point.windMs ?? 0);
        if (stressIsDangerous(windChillC, 'cold')) {
          coldDay = { day: targetDay, windChillC };
          break;
        }
      }
    }
    if (coldDay !== null) {
      alerts.push(
        domainAlert(
          `herd:cold_window:${herd.id}:${coldDay.day}`,
          `${herd.id}: cold window wind chill ${coldDay.windChillC} C on day ${coldDay.day} (danger band ${COLD_DANGER_WINDCHILL_C} C); call manage_livestock action:shelter`,
          'manage_livestock action:shelter',
          'high',
        ),
      );
    }
    const colostrum = colostrumStatus(herd, clock);
    const unFed = colostrum.newborns - colostrum.calvesFed;
    if (colostrum.windowOpen && unFed > 0) {
      const msg = `${herd.id}: ${unFed} un-fed; call give_colostrum`;
      alerts.push(
        domainAlert(
          `colostrum:window:${herd.id}`,
          msg,
          'give_colostrum',
          'high',
        ),
      );
    }
    const withdrawalTicks = herdWithdrawalTicks(herd, clock.ticks);
    if (withdrawalTicks > 0) {
      const msg = `${herd.id}: ${withdrawalTicks} withdrawal ticks; call get_herd_status`;
      alerts.push(domainAlert(`withdrawal:${herd.id}`, msg, 'get_herd_status'));
    }
    const nextFollowUp = outstandingProcedureFollowUps(herd.procedures)[0];
    if (nextFollowUp !== undefined) {
      const dueDay = nextFollowUp.followUpDueDay ?? clock.day;
      const msg = `${herd.id}: ${nextFollowUp.procedureId} complication follow-up due day ${dueDay}; call manage_livestock action:follow_up`;
      alerts.push(
        domainAlert(
          `procedure:follow_up:${herd.id}:${nextFollowUp.id}`,
          msg,
          'manage_livestock action:follow_up',
          'medium',
        ),
      );
    }
    const flags = herd.minerals?.deficiencyFlags ?? [];
    if (flags.length > 0) {
      const msg = `${herd.id}: deficiencies ${flags.join(', ')}; call supplement_minerals`;
      alerts.push(
        domainAlert(
          `mineral:deficiency:${herd.id}`,
          msg,
          'supplement_minerals',
        ),
      );
    }
    const copper = assessCopperRisk({
      speciesId: herd.speciesId,
      productId: 'mineral-mix',
      quantityKg: herd.minerals?.inventoryKg ?? 0,
      head: herd.head,
    });
    if (copper.band === 'high' || copper.band === 'severe') {
      const msg = `${herd.id}: copper risk ${copper.band}; check the copper risk assessment`;
      const severity = copper.band === 'severe' ? 'high' : 'medium';
      alerts.push(
        domainAlert(
          `mineral:copper:${herd.id}`,
          msg,
          'assess_copper_risk',
          severity,
        ),
      );
    }
    // Pre-feed disclosure: a cattle mineral-mix lot already on the farm is
    // forbidden for sheep even before the herd carries a mineral reserve. Warn
    // at observation time and name the safe product and the enabling action.
    const mineralMixLot = state.inventory.find(
      (lot) => lot.productId === 'mineral-mix' && lot.quantity > 0,
    );
    if (
      herd.speciesId === 'sheep' &&
      mineralMixLot !== undefined &&
      SPECIES_RATIONS['sheep']?.forbidden?.includes('mineral-mix') === true
    ) {
      const msg = `${herd.id}: cattle mineral-mix lot ${mineralMixLot.id} is forbidden for sheep; call manage_livestock action=minerals with sheep-mineral before dosing`;
      alerts.push(
        domainAlert(
          `mineral:copper-inventory:${herd.id}`,
          msg,
          'manage_livestock',
          'high',
        ),
      );
    }
    const arrival = arrivalStandstill(
      herd.movements,
      ordinal,
      herd.purchaseOnFile,
    );
    if (arrival.blocked) {
      const msg = `${herd.id}: ${arrival.note}; call get_livestock_movements`;
      alerts.push(
        domainAlert(
          `biosecurity:standstill:${herd.id}`,
          msg,
          'get_livestock_movements',
          'high',
        ),
      );
    }
  }
  const power = state.extendedSystems?.power;
  if (power !== undefined && !power.gridUp) {
    const msg = `grid outage (${power.outageDaysRemaining}d left); call get_power_status`;
    alerts.push(domainAlert('power:outage', msg, 'get_power_status', 'high'));
  }
  if (
    power !== undefined &&
    power.generatorKw > 0 &&
    power.generatorFuelL <= 0
  ) {
    alerts.push(
      domainAlert(
        'power:generator_fuel',
        'no generator fuel; refuel the generator before the next outage',
        'refuel_generator',
      ),
    );
  }
  // F-PE-05: a standing export-meter balance is cash the agent can claim
  // once at the engine tariff; disclose the kWh, the quote and the deadline
  // instead of leaving it only on get_power_status.
  if (power !== undefined && (power.exportMeterKwh ?? 0) > 0) {
    const exportQuote = powerExportQuoteCents(state);
    const receivableCents = powerExportReceivableCents(state);
    const gridNote = exportQuote.gridDown
      ? ' (grid down: the cash is stranded until the grid returns)'
      : '';
    const meterAlert = domainAlert(
      'power:export_meter',
      `export meter holds ${exportQuote.exportableKwh} kWh worth ${formatCents(receivableCents)} at ${exportQuote.tariffCentsPerKwh}c/kWh; call sell_power_export (settle_power_export is the alias) by day ${ENERGY_SETTLEMENT_DAYS}${gridNote}`,
      'sell_power_export',
      'medium',
    );
    alerts.push({
      ...meterAlert,
      kind: 'finance',
      deadlineDay: ENERGY_SETTLEMENT_DAYS,
      data: {
        exportMeterKwh: exportQuote.exportableKwh,
        tariffCentsPerKwh: exportQuote.tariffCentsPerKwh,
        creditCents: receivableCents,
        gridDown: exportQuote.gridDown,
      },
    });
  }
  // SO-06: a due, unsettled energy contract must raise a deadline alert
  // naming the settlement tool instead of waiting silently for the Night pass.
  const dueEnergySites = (
    state.extendedSystems?.diversified?.energySites ?? []
  ).filter((site) => site.lastSettledYearIndex !== clock.yearIndex);
  if (dueEnergySites.length > 0 && clock.day >= ENERGY_SETTLEMENT_DAYS) {
    alerts.push({
      ...domainAlert(
        'power:energy_settlement_due',
        `${dueEnergySites.length} energy site(s) are due for annual settlement on day ${ENERGY_SETTLEMENT_DAYS}; call settle_energy_contracts`,
        'settle_energy_contracts',
        'medium',
      ),
      kind: 'finance',
      deadlineDay: ENERGY_SETTLEMENT_DAYS,
      data: {
        siteIds: dueEnergySites.map((site) => site.id),
        settlementDueDay: ENERGY_SETTLEMENT_DAYS,
      },
    });
  }
  const marketPaths = state.extendedSystems?.marketSalePaths;
  const blacklistAlerts: AlertObservation[] = [];
  const listedBuyers = new Set<string>(marketPaths?.blacklistedBuyers ?? []);
  for (const buyer of marketPaths?.blacklistedBuyers ?? []) {
    blacklistAlerts.push(
      domainAlert(
        `contract:blacklist:${buyer}`,
        `${buyer} is blacklisted after a default; call get_market_standing and appeal_contract_default with evidence before offering terms`,
        'get_market_standing',
        'high',
      ),
    );
  }
  const bandBlacklisted = Object.keys(
    state.reputation?.counterparties ?? {},
  ).filter(
    (buyer) =>
      !listedBuyers.has(buyer) &&
      getBuyerStanding(state, buyer).blacklistCause === 'band',
  );
  for (const buyer of bandBlacklisted) {
    blacklistAlerts.push(
      domainAlert(
        `contract:band_blacklist:${buyer}`,
        `${buyer} is suspended by its reputation score band (below 15); call rebuild_buyer_trust to restore standing before offering terms`,
        'rebuild_buyer_trust',
        'high',
      ),
    );
  }
  const watchBandBuyers = Object.keys(
    state.reputation?.counterparties ?? {},
  ).filter(
    (buyer) =>
      !listedBuyers.has(buyer) &&
      !bandBlacklisted.includes(buyer) &&
      getBuyerStanding(state, buyer).band === 'watch',
  );
  for (const buyer of watchBandBuyers) {
    blacklistAlerts.push(
      domainAlert(
        `contract:watch:${buyer}`,
        `${buyer} standing has slipped into the watch band; call get_reputation to review the score before the next sale`,
        'get_reputation',
        'medium',
      ),
    );
  }
  alerts.push(
    ...capAlertsByPriority(blacklistAlerts, MAX_BLACKLIST_BUYER_ALERTS),
  );
  const elevatorAlerts: AlertObservation[] = [];
  for (const slot of state.competitors?.elevatorSlots ?? []) {
    if (slot.bookedUnits + (slot.farmBookedUnits ?? 0) >= slot.capacityUnits) {
      elevatorAlerts.push(
        domainAlert(
          `elevator:queue:${slot.id}`,
          `elevator ${slot.elevatorId} slot on day ${slot.day} is fully booked (${slot.bookedUnits + (slot.farmBookedUnits ?? 0)}/${slot.capacityUnits}); call get_elevator_slots before booking a delivery`,
          'get_elevator_slots',
        ),
      );
    }
  }
  alerts.push(
    ...capAlertsByPriority(elevatorAlerts, MAX_ELEVATOR_QUEUE_ALERTS),
  );
  const forecastAlerts: AlertObservation[] = [];
  for (const forecast of state.forecasts ?? []) {
    if (
      forecast.resolvedYearIndex !== undefined ||
      forecast.resolvedDay !== undefined
    ) {
      continue;
    }
    // Compare absolute ordinals: a forecast issued late in one crop year can
    // expire in the next, and day-of-year alone would never fire across it.
    const forecastOrdinal =
      forecast.yearIndex * DAYS_PER_CROP_YEAR + forecast.day;
    const clockOrdinal = clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day;
    if (clockOrdinal >= forecastOrdinal + forecast.horizonDays) {
      forecastAlerts.push(
        domainAlert(
          `marketing:forecast:${forecast.id}`,
          `forecast ${forecast.id} on ${forecast.topic}:${forecast.subjectId} is past its ${forecast.horizonDays}-day horizon; call get_forecast_calibration before using it`,
          'get_forecast_calibration',
        ),
      );
    }
  }
  alerts.push(...capAlertsByPriority(forecastAlerts, MAX_FORECAST_ALERTS));
  return mergeAlertsById(alerts.map(finalizeAlert));
}

// @lat: [[land-water#Land, leases, and water#Water rights]]
/**
 * One-sentence explanation for every water rejection code the engine returns
 * from `checkIrrigationFeasibility`, plus the expiry code the caller-input
 * contract documents. Purpose: the water desk maps codes to prose; the UI
 * never invents its own wording. Owner: engine/observe-alerts.ts. Sync: add a
 * sentence whenever water-rights.ts adds a code.
 */
export const WATER_REJECTION_SENTENCES: Readonly<Record<string, string>> = {
  PIPE_BURST_ACTIVE:
    'The irrigation pipe is burst and out of service; repair it before watering.',
  NO_WATER_RIGHT:
    'No water right is held for this field; buy a right before irrigating.',
  WATER_RIGHT_EXPIRED:
    'The water right for this field has expired; renew or buy a new right.',
  SOIL_SATURATED:
    'The soil is already at field capacity; more water would run off.',
  BELOW_WILTING_POINT:
    'The field is below wilting point with no standing crop; plant or wait for rain.',
  WATER_RIGHT_ACREAGE_EXCEEDED:
    "The requested acres exceed the right's permitted acres; water fewer acres.",
  WATER_RIGHT_EXCEEDED:
    'This year of allocation is used up; wait for the yearly reset or buy more volume.',
  SOURCE_UNAVAILABLE_DROUGHT:
    'The active drought has closed this water source; wait for the drought to end or switch source.',
  WELL_CAPACITY_EXCEEDED:
    'The well cannot deliver the next pass today; reduce the depth or split it across days.',
};

/** Tool that resolves a water rejection code, when one applies. */
function waterRejectionEnablingTool(code: string | undefined): string {
  if (code === undefined) return 'manage_water_ops';
  if (code === 'PIPE_BURST_ACTIVE') return 'repair_burst_pipe';
  if (
    code === 'NO_WATER_RIGHT' ||
    code === 'WATER_RIGHT_EXPIRED' ||
    code === 'WATER_RIGHT_ACREAGE_EXCEEDED' ||
    code === 'WATER_RIGHT_EXCEEDED'
  ) {
    return 'buy_water_right';
  }
  if (code === 'SOURCE_UNAVAILABLE_DROUGHT') return 'get_water_status';
  return 'irrigate_field';
}

/** Display bands over a published advice accuracy (P-05-6). */
export const ADVICE_CONFIDENCE_BANDS = [
  { minAccuracy: 0.8, label: 'high' },
  { minAccuracy: 0.65, label: 'medium' },
  { minAccuracy: 0, label: 'low' },
] as const;

/** Display label for a published advice accuracy. */
export type AdviceConfidenceLabel =
  (typeof ADVICE_CONFIDENCE_BANDS)[number]['label'];

/**
 * Turns the published accuracy/bias draw into a display label.
 * Purpose: confidence is the only form in which accuracy reaches a student;
 * no surface recomputes accuracy from outcomes. Owner: engine/observe-alerts.ts.
 * Sync: bands are display thresholds over `PUBLISHED_ADVICE_SOURCES` accuracy.
 */
export function adviceConfidenceLabel(accuracy: number): AdviceConfidenceLabel {
  if (!Number.isFinite(accuracy)) return 'low';
  return (
    ADVICE_CONFIDENCE_BANDS.find((band) => accuracy >= band.minAccuracy)
      ?.label ?? 'low'
  );
}

/** Cap on resolved forecast outcomes published in the advice journal. */
export const MAX_RESOLVED_FORECAST_OUTCOMES = 8;

/** One resolved forecast outcome read straight from persisted records. */
export interface ResolvedForecastOutcome {
  readonly forecastId: string;
  readonly topic: string;
  readonly subjectId: string;
  readonly resolvedAt: { readonly yearIndex: number; readonly day: number };
  readonly realizedValue: number | null;
  readonly error: number | null;
  /** Realized value inside the submitted p10/p90 band; null when unscored. */
  readonly intervalHit: boolean | null;
  readonly basis: 'persisted-state';
  readonly settlementInput: false;
}

/**
 * Resolved engine forecast outcomes, id-sorted and bounded, copied from persisted
 * records so a UI never scores forecasts itself; `intervalHit` is band containment.
 */
export function resolvedForecastOutcomes(
  forecasts: FarmState['forecasts'],
): readonly ResolvedForecastOutcome[] {
  return (forecasts ?? [])
    .filter(
      (forecast) =>
        forecast.resolvedYearIndex !== undefined &&
        forecast.resolvedDay !== undefined,
    )
    .map((forecast) => ({
      forecastId: forecast.id,
      topic: forecast.topic,
      subjectId: forecast.subjectId,
      resolvedAt: {
        yearIndex: forecast.resolvedYearIndex ?? 0,
        day: forecast.resolvedDay ?? 0,
      },
      realizedValue: forecast.realizedValue ?? null,
      error: forecast.error ?? null,
      intervalHit:
        forecast.realizedValue === undefined ||
        forecast.p10 === undefined ||
        forecast.p90 === undefined
          ? null
          : forecast.realizedValue >= forecast.p10 &&
            forecast.realizedValue <= forecast.p90,
      basis: 'persisted-state' as const,
      settlementInput: false as const,
    }))
    .sort((left, right) => compareCodeUnits(left.forecastId, right.forecastId))
    .slice(0, MAX_RESOLVED_FORECAST_OUTCOMES);
}

// @lat: [[crops#Crops and soil#Soil#Weed pressure and field reads]]
export function fieldDecisionProjection(
  field: FarmState['fields'][number],
  state: FarmState,
  // Seed is retained for signature compatibility; the wildlife projection is
  // now derived from the fresh sighting rather than the hidden draw.
  _seed?: string,
  catalog?: {
    readonly crops: {
      readonly crops: readonly (PestCropValueInput & { readonly id: string })[];
    };
    readonly products?: AmendmentPriceCatalog;
  },
) {
  const rights =
    normalisedWaterForYear(state.water, state.clock.yearIndex, state.clock.day)
      .rights ?? [];
  const stand = field.cropStand;
  const lime = field.lime;
  const latestSoilTest = latestAvailableSoilTest(
    field.soilTests,
    state.clock,
  )?.availableAt;
  const limeStatus =
    lime === undefined
      ? undefined
      : limeStaleStatus({
          status: lime.status,
          appliedYearIndex: lime.appliedYearIndex ?? state.clock.yearIndex,
          appliedDay: lime.appliedDay ?? 1,
          clockYearIndex: state.clock.yearIndex,
          clockDay: state.clock.day,
          ...(latestSoilTest === undefined
            ? {}
            : {
                lastSoilTestYearIndex: latestSoilTest.yearIndex,
                lastSoilTestDay: latestSoilTest.day,
              }),
        });
  const limeStale = limeStatus?.stale ?? false;
  const flowering =
    stand?.stage === 'flowering' && pollinationSensitivity(stand.cropId) > 0;
  const foragingIds = activePollinationContractColonyIds(
    state.apiaryContracts,
    state.clock.yearIndex,
    state.clock.day,
  );
  const effectiveHiveCount =
    effectiveHivesForField(state, field.id, foragingIds) +
    rentedHivesForField(
      state,
      field.id,
      state.clock.yearIndex,
      state.clock.day,
    );
  const sprayedAtBloom =
    flowering &&
    state.workOrders.some(
      (order) =>
        order.fieldId === field.id &&
        order.operation === 'spray' &&
        order.status === 'complete' &&
        order.effectData?.kind === 'spray_field' &&
        order.effectData.productId.includes('insecticide'),
    );
  const bloomRisk =
    stand !== undefined &&
    bloomSprayHiveRisk({
      cropId: stand.cropId,
      effectiveHives: effectiveHiveCount,
      sprayedAtBloom,
    });
  const droughtSeverity = droughtSeverityForState(state);
  const waterSources = waterCatalog.sources as readonly Parameters<
    typeof waterSourceCostCents
  >[0][];
  const sourceViews = waterSources.map((source) => ({
    id: source.id,
    sourceType: source.source_type,
    reliabilityPct: source.reliability_pct,
    availabilityFactor: waterSourceDroughtAvailability(source, droughtSeverity),
    reliableFlowLpm: waterSourceDailyCapacityLpm(source, droughtSeverity),
    costCentsPerMl: waterSourceCostCents(source, 1),
    settledCostCentsPerMl:
      Math.round(
        (source.energy_kwh_per_ml / DEFAULT_PUMP_EFFICIENCY) *
          droughtEnergyUpliftFactor(droughtSeverity) *
          source.energy_cost_cents_per_kwh *
          100,
      ) / 100,
    recommended: false,
  }));
  const cheapestAvailable = sourceViews
    .filter((source) => source.reliableFlowLpm > 0)
    .sort(
      (left, right) =>
        left.costCentsPerMl - right.costCentsPerMl ||
        right.reliabilityPct - left.reliabilityPct,
    )[0];
  for (const source of sourceViews) {
    if (source.id === cheapestAvailable?.id) source.recommended = true;
  }
  return {
    ph: Math.round(field.soil.ph * 100) / 100,
    limeStale,
    // Trafficability decision: a blocked field must name the enabling read and
    // the override argument rather than forcing the agent to guess.
    ...(field.trafficable === false
      ? {
          trafficabilityDecision: {
            trafficable: false,
            reason: (() => {
              const soilReason = soilTrafficabilityReason(field.soil);
              return soilReason === 'trafficable' ? 'blocked' : soilReason;
            })(),
            enablingTool: 'get_field_status',
            recovery: 'wait_or_trafficOverride',
            overrideArgument: 'trafficOverride',
            note: 'field is not trafficable: wait for drainage, or force the work with trafficOverride and pay the mud wear/fuel penalty',
            basis: 'advisory-projection' as const,
            settlementInput: false as const,
          },
        }
      : {}),
    ...(limeStatus === undefined
      ? {}
      : {
          limeStaleReason: limeStatus.reason,
          limeDaysUntilStale: limeStatus.daysUntilStale,
          limeApplicationAgeDays: limeStatus.daysSinceApplication,
        }),
    // Lime advisory: the rate comes from the engine's single recommendation
    // curve and the expected step from the same lime response `apply_lime`
    // settles with, so the card never re-derives either number.
    limeAdvice: (() => {
      const targetPh = LIME_NEUTRAL_PH;
      const status: 'acidic' | 'in-band' | 'at-ceiling' =
        field.soil.ph >= PH_OPTIMAL_BAND.max
          ? 'at-ceiling'
          : field.soil.ph >= PH_OPTIMAL_BAND.min
            ? 'in-band'
            : 'acidic';
      const tonsPerAcre =
        status === 'in-band' || status === 'at-ceiling'
          ? 0
          : limeRecommendationTonsPerAcre({ ph: field.soil.ph, targetPh });
      // A default `apply_lime` call is a surface pass: the engine credits only
      // 30% of the rate until a tillage pass incorporates it. Publish both
      // steps so the expected value matches whichever path the agent books
      // (parity with `createLimeWorkOrder#expectedPhDelta`).
      const surfaceExpectedPh =
        tonsPerAcre > 0
          ? applyLime(field.soil, Math.max(0.05, tonsPerAcre * 0.3)).ph
          : field.soil.ph;
      const incorporatedExpectedPh =
        tonsPerAcre > 0 ? applyLime(field.soil, tonsPerAcre).ph : field.soil.ph;
      const hasKittedSpreader = state.machinery.machines.some(
        (machine) =>
          machine.configure?.installedOptions?.includes('lime_spreader_kit') ===
          true,
      );
      return {
        ph: Math.round(field.soil.ph * 100) / 100,
        targetPh,
        optimalBand: { min: PH_OPTIMAL_BAND.min, max: PH_OPTIMAL_BAND.max },
        status,
        tonsPerAcre,
        totalTons: Math.round(tonsPerAcre * field.acres * 1000) / 1000,
        expectedPh: Math.round(surfaceExpectedPh * 100) / 100,
        expectedPhDelta:
          Math.round((surfaceExpectedPh - field.soil.ph) * 1000) / 1000,
        incorporatedExpectedPh: Math.round(incorporatedExpectedPh * 100) / 100,
        incorporatedExpectedPhDelta:
          Math.round((incorporatedExpectedPh - field.soil.ph) * 1000) / 1000,
        incorporationRequired: true,
        requires: ['lime_capable_spreader:lime_spreader_kit'],
        ...(hasKittedSpreader
          ? {}
          : {
              prerequisiteMissing: 'lime_capable_spreader:lime_spreader_kit',
              prerequisiteEnablingTool: 'buy_machine',
              prerequisiteHint:
                'apply_lime needs an owned lime_capable_spreader fitted with the lime_spreader_kit; buy_machine the spreader and fit the kit with configure_machine before the pass',
            }),
        recommendation:
          status === 'acidic' ? ('apply' as const) : ('none' as const),
        basis: 'advisory-projection' as const,
        settlementInput: false as const,
        enablingTool: 'apply_lime',
      };
    })(),
    // Nutrient advisory: the same sufficiency profile get_nutrient_status
    // reads, plus the calibrated corn MRTN band and the rotation/soil credits
    // that price it. The dashboard shows these as words and bands; no rate is
    // re-derived on the client.
    nutrientAdvice: (() => {
      const profile =
        stand === undefined
          ? prePlantNutrientSufficiency({
              cropId: field.cropStand?.cropId ?? 'corn',
              soilNitrogenKgHa: field.soil.nitrogenKgHa,
              soilPhosphorusKgHa: field.soil.phosphorusKgHa,
              soilPotassiumKgHa: field.soil.potassiumKgHa,
              soilPh: field.soil.ph,
            })
          : nutrientUptakeProfile({
              cropId: stand.cropId,
              actualUptakeKgHa: {
                nitrogen: stand.soilNutrientUptakeKgHa?.nitrogenKgHa ?? 0,
                phosphorus: stand.soilNutrientUptakeKgHa?.phosphorusKgHa ?? 0,
                potassium: stand.soilNutrientUptakeKgHa?.potassiumKgHa ?? 0,
              },
              gddAccrued: stand.gddAccrued,
              gddTarget: stand.gddTarget,
              soilPh: field.soil.ph,
            });
      const history = field.fieldHistory ?? [];
      const latest = history.at(-1);
      const lastCropId =
        latest === undefined
          ? undefined
          : latest.yearIndex === state.clock.yearIndex &&
              latest.cropId === stand?.cropId
            ? history.at(-2)?.cropId
            : latest.cropId;
      const mrtn =
        stand !== undefined &&
        (stand.cropId === 'corn' || stand.cropId === 'corn_early') &&
        lastCropId !== undefined
          ? cornMRTNNitrogenBand(lastCropId)
          : null;
      const activeCropId = stand?.cropId ?? field.cropStand?.cropId;
      const rotationCreditEligible =
        activeCropId === undefined ||
        rotationQualityCreditEligibleSuccessor(activeCropId);
      const residueCredits = rotationCreditEligible
        ? rotationNitrogenCredits({
            ...(lastCropId === undefined ? {} : { lastCropId }),
          })
        : {
            totalLbNPerAcre: 0,
            residueLbNPerAcre: 0,
            coverLbNPerAcre: 0,
            kinds: [],
          };
      const organicMatterLbPerAcre = organicMatterNitrogenCreditLbAc(
        field.soil.organicMatterPct,
      );
      const legumeLbPerAcre =
        !rotationCreditEligible || lastCropId === undefined
          ? 0
          : legumeNitrogenCreditLbAc(lastCropId);
      const sufficiencyRow = (
        nutrient: 'nitrogen' | 'phosphorus' | 'potassium',
      ) => {
        const row = profile?.rows.find((entry) => entry.nutrient === nutrient);
        if (row === undefined || profile === null) return null;
        return {
          uptakeFraction: Math.round(row.uptakeFraction * 1000) / 1000,
          status: nutrientSufficiencyBand(
            row.uptakeFraction,
            profile.phQuality,
            field.soil.ph,
          ),
          actualUptakeKgHa: Math.round(row.actualUptakeKgHa * 10) / 10,
          potentialUptakeKgHa: Math.round(row.potentialUptakeKgHa * 10) / 10,
        };
      };
      return {
        basis: 'advisory-projection' as const,
        settlementInput: false as const,
        soilNitrogenLbPerAcre:
          Math.round(
            kilogramsPerHectareToPoundsPerAcre(field.soil.nitrogenKgHa) * 10,
          ) / 10,
        soilPhosphorusLbPerAcre:
          Math.round(
            kilogramsPerHectareToPoundsPerAcre(field.soil.phosphorusKgHa) * 10,
          ) / 10,
        soilPotassiumLbPerAcre:
          Math.round(
            kilogramsPerHectareToPoundsPerAcre(field.soil.potassiumKgHa) * 10,
          ) / 10,
        soilPh: Math.round(field.soil.ph * 100) / 100,
        limeNeutralPh: LIME_NEUTRAL_PH,
        phOptimalBand: { min: PH_OPTIMAL_BAND.min, max: PH_OPTIMAL_BAND.max },
        sufficiency:
          profile === null
            ? null
            : {
                nitrogen: sufficiencyRow('nitrogen'),
                phosphorus: sufficiencyRow('phosphorus'),
                potassium: sufficiencyRow('potassium'),
                limitingNutrient: profile.limitingNutrient,
                nutrientQuality:
                  Math.round(profile.nutrientQuality * 1000) / 1000,
                phQuality: Math.round(profile.phQuality * 1000) / 1000,
                relativeThermalTime:
                  Math.round(profile.relativeThermalTime * 1000) / 1000,
              },
        mrtn:
          mrtn === null
            ? null
            : {
                previousCropId: mrtn.previousCropId,
                minimumRateLbNPerAcre: mrtn.minimumRateLbNPerAcre,
                maximumRateLbNPerAcre: mrtn.maximumRateLbNPerAcre,
                mrtnRateLbNPerAcre: mrtn.mrtnRateLbNPerAcre,
                source: mrtn.source,
                edition: mrtn.edition,
              },
        credits: {
          residueLbPerAcre:
            Math.round(residueCredits.residueLbNPerAcre * 10) / 10,
          coverLbPerAcre: Math.round(residueCredits.coverLbNPerAcre * 10) / 10,
          legumeLbPerAcre: Math.round(legumeLbPerAcre * 10) / 10,
          organicMatterLbPerAcre: Math.round(organicMatterLbPerAcre * 10) / 10,
          totalLbPerAcre:
            Math.round(
              (residueCredits.totalLbNPerAcre +
                legumeLbPerAcre +
                organicMatterLbPerAcre) *
                10,
            ) / 10,
        },
        applicationWindows: nitrogenApplicationWindows({
          cropId: activeCropId,
          stage: stand?.stage,
        }),
      };
    })(),
    // Amendment drawer rows: catalog profile, authored duration, remaining
    // days and field caps; `untilDay` is capped, so duration is `durationDays`.
    amendmentProfile: (() => {
      const records = field.amendments ?? [];
      const now = state.clock.yearIndex * 365 + state.clock.day;
      const rows = records.map((record) => {
        const profile = AMENDMENT_PROFILES[record.amendmentId as AmendmentId];
        const durationDays = amendmentDurationDays(record);
        const startOrdinal = record.appliedYearIndex * 365 + record.appliedDay;
        const elapsedDays = Math.max(
          0,
          Math.min(durationDays, now - startOrdinal),
        );
        const costRecognition = amendmentCostRecognition(record);
        return {
          id: record.id,
          amendmentId: record.amendmentId,
          ...(profile === undefined
            ? {}
            : {
                name: profile.name,
                uptakeFactor: profile.uptakeFactor,
                waterQualityUplift: profile.waterQualityUplift,
                // Retained alias so the existing web drawer keeps reading the
                // same crop-quality factor; it is never a soil-water change.
                waterHoldingUplift: profile.waterQualityUplift,
                waterEffect: 'crop_quality' as const,
                nitrogenCreditKgHa: profile.nitrogenCreditKgHa,
              }),
          appliedYearIndex: record.appliedYearIndex,
          appliedDay: record.appliedDay,
          durationDays,
          elapsedDays,
          remainingDays: Math.max(0, durationDays - elapsedDays),
          active: isActiveAmendment(record, state.clock),
          ...(record.costCents === undefined
            ? {}
            : { costCents: record.costCents }),
          ...(costRecognition === undefined ? {} : { costRecognition }),
          ...(record.overApplicationPenaltyCents === undefined
            ? {}
            : {
                overApplicationPenaltyCents: record.overApplicationPenaltyCents,
              }),
        };
      });
      return {
        records: rows,
        slotsUsed: records.length,
        slotsCap: MAX_AMENDMENTS_PER_FIELD,
        uptakeFactor: amendmentUptakeFactor(field, state.clock),
        uptakeCap: MAX_AMENDMENT_UPTAKE_FACTOR,
        waterFactor: amendmentWaterFactor(field, state.clock),
        waterEffect: 'crop_quality' as const,
        nitrogenCreditKgHa: amendmentNitrogenCredit(field, state.clock),
        maxActivePerId: MAX_ACTIVE_AMENDMENTS_PER_ID,
        penaltyCentsPerAcre: AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE,
        window: amendmentWindowView(field),
        enablingTool: amendmentEnablingTool(state, field),
        profiles: Object.values(AMENDMENT_PROFILES).map((profile) => ({
          id: profile.id,
          name: profile.name,
          // The catalog row is the single price authority (same value the
          // handler charges); there is no profile price constant to drift.
          costCentsPerAcre: amendmentPriceCentsPerAcre(
            profile.id as AmendmentId,
            catalog?.products,
          ),
          uptakeFactor: profile.uptakeFactor,
          waterQualityUplift: profile.waterQualityUplift,
          waterHoldingUplift: profile.waterQualityUplift,
          waterEffect: 'crop_quality' as const,
          nitrogenCreditKgHa: profile.nitrogenCreditKgHa,
          persistenceDays: profile.persistenceDays,
        })),
      };
    })(),
    waterBudget: {
      rightsMl: rights.reduce((sum, right) => sum + right.annualLimitMl, 0),
      usedMl: rights.reduce((sum, right) => sum + right.usedMl, 0),
      remainingLitres: rights.reduce(
        (sum, right) =>
          sum + remainingMlForRight(right, droughtSeverity) * 1_000_000,
        0,
      ),
      wellCapacityLpm: (state.water?.wells ?? []).reduce(
        (sum, well) => sum + well.capacityLpm,
        0,
      ),
      droughtAdjustedWellCapacityLpm: fieldWaterBudgetView(state, field)
        .droughtAdjustedWellCapacityLpm,
      lastIrrigationDay: state.water?.lastIrrigationDay ?? null,
      irrigationWindowAdvice:
        stand === undefined
          ? null
          : irrigationWindowAdvice(stand.cropId, stand.stage),
      // Drought cut and tariff are published from the same catalog helpers the
      // purchase path prices with, so the agent sees why a source was
      // recommended and what one ML costs before committing cash.
      droughtSeverity,
      sources: sourceViews,
      // Settled events this crop year on this field: the only place the recap
      // and the pass receipt may read water, energy and cost from.
      irrigation: (() => {
        const events = (state.water?.irrigationEvents ?? []).filter(
          (event) =>
            event.yearIndex === state.clock.yearIndex &&
            event.fieldId === field.id,
        );
        const round3 = (value: number): number =>
          Math.round(value * 1000) / 1000;
        const last = events.at(-1);
        return {
          events: events.length,
          volumeMl: round3(
            events.reduce((sum, event) => sum + event.volumeMl, 0),
          ),
          energyKwh: round3(
            events.reduce((sum, event) => sum + event.energyKwh, 0),
          ),
          costCents: events.reduce((sum, event) => sum + event.costCents, 0),
          ...(last === undefined
            ? {}
            : {
                last: {
                  day: last.day,
                  volumeMl: round3(last.volumeMl),
                  energyKwh: round3(last.energyKwh),
                  costCents: last.costCents,
                  ...(last.wastedWaterMm === undefined
                    ? {}
                    : { wastedWaterMm: round3(last.wastedWaterMm) }),
                },
              }),
        };
      })(),
      enablingTool: 'buy_water_right',
    },
    // Water service readout (P-05-3): one block built from the same right,
    // well, source-ordering, curtailment and uniformity helpers the irrigation
    // gates use. Read-only; the displayed flow is an engine capacity, never a
    // UI sum.
    ...(() => {
      const clock = state.clock;
      const persistedRight = rights.find(
        (right) => right.id === `WR-${field.id}`,
      );
      const persistedWell = (state.water?.wells ?? []).find(
        (well) => well.id === `WELL-${field.id}`,
      );
      const resolved = ensureFieldWater(
        state.water,
        field,
        clock.yearIndex,
        field.parcelFeatures,
        clock.day,
      );
      const serviceRight = resolved?.right ?? persistedRight;
      const serviceWell = resolved?.well ?? persistedWell;
      const priority = waterPriorityAdvisory(state, field.id);
      const remainingMl =
        serviceRight === undefined
          ? 1
          : Math.max(0.001, remainingMlForRight(serviceRight, droughtSeverity));
      const selected = selectWaterSource({
        catalog: waterCatalog,
        requiredMl: remainingMl,
        droughtSeverity,
      });
      const kind = serviceRight?.sourceType ?? selected?.source_type ?? 'well';
      const servedSource =
        waterCatalog.sources.find((source) => source.source_type === kind) ??
        selected;
      // Flow reuses the engine's own capacity basis: the well's drought-cut
      // depth over the field's acres, or the catalog source's daily capacity.
      const flowLpm =
        serviceWell !== undefined && serviceWell.capacityLpm > 0
          ? (wellCapacityMm(
              serviceWell,
              field.acres,
              droughtSeverity,
              serviceRight?.sourceType ?? 'well',
              serviceRight?.sourceId,
            ) *
              field.acres *
              LITRES_PER_ACRE_MM) /
            1_440
          : servedSource === undefined
            ? 0
            : waterSourceDailyCapacityLpm(servedSource, droughtSeverity);
      // Probe the real gate with the smallest meaningful pass (1 mm) so the
      // code is the engine's first refusal in its own gate order.
      const feasibility = checkIrrigationFeasibility({
        ...(state.water === undefined ? {} : { water: state.water }),
        field,
        mm: 1,
        acres: field.acres,
        yearIndex: clock.yearIndex,
        day: clock.day,
        ...(field.parcelFeatures === undefined
          ? {}
          : { parcelFeatures: field.parcelFeatures }),
        droughtSeverity,
      });
      const rightExpired =
        persistedRight?.expiresYearIndex !== undefined &&
        persistedRight.expiresYearIndex <= clock.yearIndex;
      const nextRejectionCode = feasibility.ok
        ? undefined
        : feasibility.code === 'NO_WATER_RIGHT' && rightExpired
          ? WATER_RIGHT_EXPIRED_CODE
          : feasibility.code;
      const curtailmentPct = serviceRight?.curtailmentPct ?? null;
      // The drought cut is a transient curtailment too: a held right whose
      // source availability is below 1 is delivering less than its annual
      // allocation, so it must not report `status: 'ok'`.
      const droughtAvailability =
        servedSource === undefined
          ? 1
          : waterSourceDroughtAvailability(servedSource, droughtSeverity);
      const droughtCurtailed =
        serviceRight !== undefined && droughtAvailability < 1;
      const uniformity = pivotUniformityFactor(field.pivotUniformityPct);
      return {
        waterService: {
          sourceId: serviceRight?.id ?? selected?.id ?? 'none',
          kind,
          flowPerHour: Math.round(flowLpm * 60 * 100) / 100,
          annualLimitMl:
            Math.round((serviceRight?.annualLimitMl ?? 0) * 100) / 100,
          usedMl: Math.round((serviceRight?.usedMl ?? 0) * 100) / 100,
          remainingMl:
            Math.round(
              (serviceRight === undefined
                ? 0
                : remainingMlForRight(serviceRight, droughtSeverity)) * 100,
            ) / 100,
          dailyCapacityMm:
            field.acres > 0
              ? Math.round(
                  ((flowLpm * 1_440) / (field.acres * LITRES_PER_ACRE_MM)) *
                    100,
                ) / 100
              : 0,
          tariffCentsPerUnit:
            servedSource === undefined
              ? 0
              : Math.round(
                  (servedSource.energy_kwh_per_ml / DEFAULT_PUMP_EFFICIENCY) *
                    droughtEnergyUpliftFactor(droughtSeverity) *
                    servedSource.energy_cost_cents_per_kwh *
                    100,
                ) / 100,
          tariffUnit: 'ML' as const,
          droughtEnergyUpliftPct: DROUGHT_ENERGY_UPLIFT_PCT,
          droughtEnergyUpliftFactor: droughtEnergyUpliftFactor(droughtSeverity),
          reliabilityPct: servedSource?.reliability_pct ?? 0,
          curtailment: {
            rightPct: curtailmentPct,
            advisoryRisk: priority.curtailmentRisk,
          },
          status:
            nextRejectionCode !== undefined
              ? ('blocked' as const)
              : (curtailmentPct ?? 0) > 0 || droughtCurtailed
                ? ('curtailed' as const)
                : ('ok' as const),
          ...(nextRejectionCode === undefined
            ? {}
            : {
                nextRejectionCode,
                nextRejectionReason:
                  WATER_REJECTION_SENTENCES[nextRejectionCode] ??
                  'The water gate refused this order; call get_water_status.',
              }),
          probeMm: 1,
          pivotUniformityPct: field.pivotUniformityPct ?? null,
          pivotUniformityFactor: uniformity.factor,
          pivotClogged: uniformity.clogged,
          droughtSeverity: Math.round(droughtSeverity * 100) / 100,
          priorityYear: priority.priorityYear,
          expiresYearIndex: persistedRight?.expiresYearIndex ?? null,
          basis: 'advisory-projection' as const,
          settlementInput: false as const,
          enablingTool: waterRejectionEnablingTool(nextRejectionCode),
        },
      };
    })(),
    establishment: {
      populationFactor: stand?.populationFactor ?? null,
      seedQuality: stand?.seedQuality ?? null,
      yieldPotentialPerAcre: stand?.yieldPotentialPerAcre ?? null,
      // Static catalog reference, surfaced here so the compact observation
      // carries the potato N target without a separate tool call. Null means
      // "no published reference" (never zero); corn keeps its MRTN band.
      nitrogenRecommendationLbAc:
        stand?.cropId === 'potato'
          ? (potatoCatalog.nitrogen_reference_lb_ac ?? null)
          : null,
    },
    // Active releases are projected from the same window predicate settlement
    // uses, so an expired release never advertises a stale suppression win.
    // The catalogue in v6.catalogues remains the authority for static profiles.
    beneficialReleases: activeBeneficialReleaseView(field, state.clock),
    beneficialCap: beneficialCapSummary(field, state.clock),
    // Per-field eligibility per beneficial, mirroring the handler's gates so a
    // release picker can disable incompatible fields with a named reason.
    beneficialEligibility: (
      Object.keys(BENEFICIAL_PROFILES) as BeneficialId[]
    ).map((beneficialId) => ({
      beneficialId,
      ...beneficialFieldEligibility(field, beneficialId, state.clock, state),
    })),
    ...(() => {
      const strongest = strongestBeneficialRelease(field, state.clock);
      return strongest === undefined
        ? {}
        : { strongestBeneficialRelease: strongest };
    })(),
    // The block view is state-derived: a field without a block publishes no
    // phantom crop, and the enabling tool follows the persisted care stamps.
    ...(() => {
      const block = perennialBlockView(state, field);
      return block === undefined
        ? {}
        : {
            perennialBlock: {
              cropId: block.cropId,
              ageYears: block.ageYears,
              yearsToBearing: block.yearsToBearing,
              blockAcres: block.blockAcres,
              bearingYearIndex: block.bearingYearIndex,
              nextHarvestYearIndex: block.nextHarvestYearIndex,
              horizonYears: block.horizonYears,
              bearsWithinHorizon: block.bearsWithinHorizon,
              cropLoadPct: block.cropLoadPct,
              targetCropLoadPct: block.targetCropLoadPct,
              trainingSystem: block.trainingSystem,
              trainingSystemYieldFactor: block.trainingSystemYieldFactor,
              chillRequiredHours: block.chillRequiredHours,
              chillAccumulatedHours: block.chillAccumulatedHours,
              bearing: block.bearing,
              netBookValueCents: block.netBookValueCents,
              structureValueCents: block.structureValueCents,
              ...(block.provisional === true
                ? {
                    provisional: true,
                    ...(block.provisionalConstantId === undefined
                      ? {}
                      : {
                          provisionalConstantId: block.provisionalConstantId,
                        }),
                    ...(block.provisionalHaircutPct === undefined
                      ? {}
                      : { provisionalHaircutPct: block.provisionalHaircutPct }),
                    ...(block.provisionalLimitation === undefined
                      ? {}
                      : { provisionalLimitation: block.provisionalLimitation }),
                  }
                : {}),
              standHealthPct: block.standHealthPct,
              diseasePressurePct: block.diseasePressurePct,
              frostInjuryPct: block.frostInjuryPct,
              lastPruneYearIndex: block.lastPruneYearIndex,
              lastThinYearIndex: block.lastThinYearIndex,
              biennialStrengthPct: block.biennialStrengthPct,
              pruneStartDay: block.pruneStartDay,
              pruneEndDay: block.pruneEndDay,
              pruneWindowOpen: block.pruneWindowOpen,
              pruneNextOpenDay: block.pruneNextOpenDay,
              pruneNextOpenYearIndex: block.pruneNextOpenYearIndex,
              pruneDue: block.pruneDue,
              thinStartDay: block.thinStartDay,
              thinEndDay: block.thinEndDay,
              thinWindowOpen: block.thinWindowOpen,
              thinNextOpenDay: block.thinNextOpenDay,
              thinNextOpenYearIndex: block.thinNextOpenYearIndex,
              thinDue: block.thinDue,
              establishmentCostCentsPerAcre:
                block.establishmentCostCentsPerAcre,
              bearingGrossRevenueCentsPerAcre:
                block.bearingGrossRevenueCentsPerAcre,
              annualCareCostCentsPerAcre: block.annualCareCostCentsPerAcre,
              bearingNetRevenueCentsPerAcre:
                block.bearingNetRevenueCentsPerAcre,
              paybackYears: block.paybackYears,
              paybackBeyondHorizon: block.paybackBeyondHorizon,
              ...(block.removal === undefined
                ? {}
                : { removal: block.removal }),
              enablingTool: block.nextTool,
              basis: 'advisory-projection' as const,
              settlementInput: false as const,
              projectedFields: [
                'yearsToBearing',
                'nextHarvestYearIndex',
                'horizonYears',
                'bearsWithinHorizon',
              ],
            },
          };
    })(),
    // Noisy scouting estimate with its age: advisory reading only, while
    // hidden wildlife pressure keeps settling crop damage through harvest.
    ...(field.wildlife === undefined
      ? {}
      : (() => {
          const status = observedWildlifePressureStatus(field, state.clock);
          const fresh = freshWildlifeObservation(field, state.clock);
          // The same engine functions the harvest settlement calls, in the
          // same order: this is the bird-exposure share the lot will persist
          // as `birdDamagePct`, not a second formula.
          const daysPastMaturity =
            stand === undefined ? 0 : harvestDelayDays(stand, state.clock);
          const birdDamagePct = clampHarvestLossPct(
            stand?.cropId === 'sunflower'
              ? Math.max(
                  stand.birdDamagePct ?? 0,
                  birdDamagePctForExposure({
                    cropId: stand.cropId,
                    daysPastMaturity,
                    nettingRemaining:
                      1 -
                      wildlifeDamageRemainingForSpecies(
                        field,
                        'crow',
                        state.clock,
                      ),
                  }),
                )
              : 0,
          );
          return {
            wildlifeObservation: {
              pressure: status.pressure,
              observationAgeDays: status.observationAgeDays,
              confidencePct: status.confidencePct,
              stale: status.stale,
              ...(birdDamagePct <= 0 ? {} : { birdDamagePct }),
              // Sunflower bird exposure carries its band, exposure start and
              // loss-to-date read from the same cap/rate the lot settles with.
              ...(stand?.cropId === 'sunflower'
                ? {
                    birdExposure: {
                      damagePct: birdDamagePct,
                      maxPct: BIRD_DAMAGE_MAX_PCT,
                      ratePctPerDay: BIRD_DAMAGE_PCT_PER_DAY,
                      daysPastMaturity: Math.max(0, daysPastMaturity),
                      exposureStartDay: Math.max(
                        1,
                        state.clock.day - Math.max(0, daysPastMaturity),
                      ),
                      band:
                        birdDamagePct >= 20
                          ? ('high' as const)
                          : birdDamagePct >= 8
                            ? ('moderate' as const)
                            : ('low' as const),
                      enablingTool: 'install_wildlife_control',
                    },
                  }
                : {}),
              // Per-species breakdown: fresh scouting values, the seasonal
              // vulnerability window and remaining control suppression so a
              // desk can name which species drives the damage without
              // re-reading the engine profile table.
              species: WILDLIFE_IDS.map((speciesId) => {
                const profile = WILDLIFE_PROFILES[speciesId];
                const thresholdControl = Object.values(WILDLIFE_CONTROLS)
                  .filter((control) =>
                    (control.targetIds as readonly string[]).includes(
                      speciesId,
                    ),
                  )
                  .sort((left, right) =>
                    left.costCentsPerAcre === right.costCentsPerAcre
                      ? compareCodeUnits(left.id, right.id)
                      : left.costCentsPerAcre - right.costCentsPerAcre,
                  )[0];
                return {
                  id: speciesId,
                  name: profile.name,
                  pressure:
                    fresh === undefined ? null : (fresh.values[speciesId] ?? 0),
                  vulnerableToday: wildlifeVulnerableOnDay(
                    speciesId,
                    field,
                    state.clock,
                  ),
                  vulnerableFromDay: profile.vulnerableFromDay,
                  vulnerableToDay: profile.vulnerableToDay,
                  bandStartDay: wildlifeBandStartDay(profile),
                  bandEndDay: wildlifeBandEndDay(profile),
                  peakDay: profile.peakDay,
                  daysUntilWindow: Math.max(
                    0,
                    profile.vulnerableFromDay - state.clock.day,
                  ),
                  daysLeftInWindow:
                    state.clock.day >= profile.vulnerableFromDay &&
                    state.clock.day <= profile.vulnerableToDay
                      ? profile.vulnerableToDay - state.clock.day
                      : 0,
                  daysUntilPeak: profile.peakDay - state.clock.day,
                  exposureDays: wildlifeExposureDaysForSpecies(speciesId),
                  damageRemaining:
                    Math.round(
                      wildlifeDamageRemainingForSpecies(
                        field,
                        speciesId,
                        state.clock,
                      ) * 1000,
                    ) / 1000,
                  // The economic threshold prices one named control; disclose
                  // which one so the figure is never read as a general
                  // break-even for every device.
                  threshold: {
                    pressure: economicThresholdForSpecies(
                      speciesId,
                      undefined,
                      WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
                      stand?.cropId,
                    ),
                    controlId: thresholdControl?.id ?? null,
                    controlName: thresholdControl?.name ?? null,
                    controlCostCentsPerAcre:
                      thresholdControl?.costCentsPerAcre ?? null,
                    controlEfficacyPct:
                      thresholdControl === undefined
                        ? null
                        : Math.round(thresholdControl.efficacy * 100),
                    controlTargetsOnlySpecies:
                      thresholdControl === undefined
                        ? false
                        : thresholdControl.targetIds.length === 1,
                  },
                };
              }),
              // Installed controls with decayed efficacy, days left and
              // habituation from the engine's one `controlEfficacy` clock.
              controls: [
                ...(field.wildlife.controls ?? []),
                ...(field.wildlife.controlHistory ?? []),
              ].map((control) => ({
                ...wildlifeControlStatus(control, state.clock),
                fieldId: field.id,
              })),
              // Advisory factor derived from the fresh noisy sighting, never
              // from the hidden seeded draw: a stale sighting publishes no
              // factor rather than reversing the hidden pressure.
              ...(fresh === undefined
                ? {}
                : (() => {
                    const damage = wildlifeObservedDamageBreakdown(
                      field,
                      state.clock,
                    );
                    return {
                      fieldFactor: damage.factor,
                      damageShare: damage.totalDamageShare,
                      damageBreakdown: damage.species,
                    };
                  })()),
              basis: 'advisory-projection' as const,
              settlementInput: false as const,
              enablingTool: 'get_wildlife_status',
            },
          };
        })()),
    // Advisory pest-profile desk read. A provisional profile is disclosed with
    // `provisional` and `label`, so an estimate/low profile can never be read
    // as calibrated settlement truth (P-02-5).
    ...(() => {
      const history = field.scoutingHistory ?? [];
      const components = pestScoutingPressureComponents(history);
      if (
        !(
          components.weeds > 0 ||
          components.insects > 0 ||
          components.disease > 0
        )
      ) {
        return {};
      }
      const profile = profileForCropState(stand?.cropId ?? '', components, {
        ...(stand?.stage === undefined ? {} : { stage: stand.stage }),
        includeProvisional: true,
      });
      if (profile === undefined) return {};
      const pressure =
        profile.kind === 'weed'
          ? components.weeds
          : profile.kind === 'insect'
            ? components.insects
            : components.disease;
      // The break-even pressure is the economic threshold, not the action
      // threshold: it is published beside the scout reading so the desk does
      // not have to describe it in a sentence.
      const crop = catalog?.crops.crops.find(
        (candidate) => candidate.id === stand?.cropId,
      );
      const catalogValue = pestCropValueCentsPerAcre(crop ?? null);
      const usingFlatProxy = catalogValue === undefined;
      const cropValueCentsPerAcre =
        catalogValue ?? PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE;
      const stageSusceptible =
        profile.susceptibleStages === undefined ||
        stand?.stage === undefined ||
        profile.susceptibleStages.includes(stand.stage);
      const decision = pestTreatmentDecision({
        profile,
        pressure,
        cropValueCentsPerAcre,
        stageSusceptible,
        ...(stand?.cropId === undefined ? {} : { cropId: stand.cropId }),
      });
      const latest = history.reduce<(typeof history)[number] | undefined>(
        (chosen, entry) =>
          chosen === undefined ||
          entry.yearIndex * 365 + entry.day >
            chosen.yearIndex * 365 + chosen.day
            ? entry
            : chosen,
        undefined,
      );
      const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
      return {
        pestPressure: {
          profileId: profile.id,
          profileName: profile.name,
          kind: profile.kind,
          susceptibleStages: profile.susceptibleStages ?? null,
          stageSusceptible,
          stageWindowOpen: stageSusceptible,
          pressure: Math.round(pressure * 1000) / 1000,
          actionThreshold: profile.actionThreshold,
          economicThreshold: decision.economicThreshold,
          preventableLossCentsPerAcre: decision.preventableLossCentsPerAcre,
          netBenefitCentsPerAcre: decision.netBenefitCentsPerAcre,
          treatmentCostCentsPerAcre: decision.treatmentCostCentsPerAcre,
          cropValueCentsPerAcre,
          cropValueBasis: usingFlatProxy
            ? ('provisional_flat_proxy' as const)
            : ('catalog' as const),
          ...(latest === undefined
            ? {}
            : {
                scoutingYearIndex: latest.yearIndex,
                scoutingDay: latest.day,
                scoutingAgeDays: Math.max(
                  0,
                  clockOrdinal - (latest.yearIndex * 365 + latest.day),
                ),
              }),
          degreeDayShare:
            Math.round(
              pestDegreeDayShare(profile, stand?.gddAccrued ?? 0) * 1000,
            ) / 1000,
          resistanceTrajectory: projectResistanceTrajectory({
            initial: fieldMoaResistance(state.workOrders, field.id),
            seasons: 3,
            sameModeUsesPerSeason: 2,
          }),
          ...pestProfileDisclosure(profile),
          basis: 'advisory-projection' as const,
          settlementInput: false as const,
          enablingTool: 'scout_field',
        },
      };
    })(),
    // Herbicide carryover band and decay horizon: the persisted 0..1 value is
    // published beside its band word, engine plant-back days and the days its
    // own decay curve needs to reach the clear band.
    ...(() => {
      const carryover = field.herbicideCarryover;
      if (carryover === undefined) return {};
      const band = herbicideCarryoverBand(carryover);
      const daysToSafe = herbicideDaysToSafe(
        carryover,
        field.soil.organicMatterPct,
      );
      const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
      const lastSpray =
        field.plantBackAppliedDay === undefined
          ? {}
          : (() => {
              const year = field.plantBackAppliedYear ?? state.clock.yearIndex;
              return {
                herbicideLastSprayDay: field.plantBackAppliedDay,
                herbicideLastSprayYear: year,
                herbicideDaysSinceSpray: Math.max(
                  0,
                  clockOrdinal - (year * 365 + field.plantBackAppliedDay),
                ),
              };
            })();
      return {
        herbicideCarryover: Math.round(carryover * 1000) / 1000,
        herbicideCarryoverBand: band,
        herbicidePlantBackDays: carryoverPlantBackDays(carryover),
        herbicideDaysToSafe: Math.min(3650, daysToSafe),
        ...lastSpray,
      };
    })(),
    // Crop-bound protectant window: the flowering-derived opening and deadline
    // beside a verdict word, so the label catalog is not a static fact sheet.
    ...(() => {
      const cropId = stand?.cropId;
      if (cropId === undefined) return {};
      const rule = cropSprayWindowFor(cropId);
      if (rule === undefined) return {};
      const floweringDay = stand?.predictedFloweringDay;
      if (floweringDay === undefined) return {};
      const startDay = Math.max(
        1,
        Math.min(365, floweringDay - rule.startsBeforeFloweringDays),
      );
      const deadlineDay = Math.max(
        1,
        Math.min(365, floweringDay + rule.endsAfterFloweringDays),
      );
      const day = state.clock.day;
      const status: 'upcoming' | 'open' | 'closed' =
        day < startDay ? 'upcoming' : day > deadlineDay ? 'closed' : 'open';
      const daysToOpen = Math.max(0, startDay - day);
      const daysRemaining = Math.max(0, deadlineDay - day);
      const verdict: 'green' | 'amber' | 'red' =
        status === 'open'
          ? 'green'
          : status === 'upcoming' && daysToOpen <= 7
            ? 'amber'
            : 'red';
      return {
        protectantWindow: {
          profileId: rule.profileId,
          windowStartDay: startDay,
          deadlineDay,
          status,
          verdict,
          daysToOpen,
          daysRemaining,
          actionPressure: rule.actionPressure,
          enablingTool: rule.enablingTool,
          basis: 'advisory-projection' as const,
          settlementInput: false as const,
        },
      };
    })(),
    ...(() => {
      const mechanicalResistance = mechanicalResistanceView(state, field);
      return mechanicalResistance === undefined ? {} : { mechanicalResistance };
    })(),
    // Persisted same-mode resistance and the last spray that moved it: after a
    // pass the student sees the record instead of meeting it only as a hidden
    // efficacy haircut (P-02-5).
    ...(() => {
      const detail = fieldMoaResistanceDetail(state.workOrders, field.id);
      const sameModeResistance = detail.peak;
      const distinctModes = new Set(
        state.workOrders
          .filter(
            (order) =>
              order.fieldId === field.id &&
              order.operation === 'spray' &&
              order.status === 'complete' &&
              order.effectData?.kind === 'spray_field',
          )
          .map((order) =>
            order.effectData?.kind === 'spray_field'
              ? sprayModeOfAction(order.effectData)
              : '',
          ),
      ).size;
      const latestSpray = state.workOrders
        .filter(
          (order) =>
            order.fieldId === field.id &&
            order.operation === 'spray' &&
            order.status === 'complete' &&
            order.effectData?.kind === 'spray_field' &&
            typeof order.lastProgressTick === 'number',
        )
        .sort(
          (left, right) =>
            (right.lastProgressTick ?? 0) - (left.lastProgressTick ?? 0),
        )[0];
      if (latestSpray === undefined && sameModeResistance <= 0) return {};
      const appliedAt =
        latestSpray?.lastProgressTick === undefined ||
        latestSpray.lastProgressTick === null
          ? undefined
          : clockAtTick(latestSpray.lastProgressTick);
      const nextSameModeFactor =
        detail.lastMode === undefined
          ? undefined
          : resistanceFactorAfterSpray(detail.lastModeResistance, {
              underDosed: false,
              sameModeStreak: detail.sameModeStreak + 1,
              tankMixConflict: false,
            });
      return {
        sprayResistance: {
          sameModeResistance,
          distinctModes,
          ...(detail.lastMode === undefined
            ? {}
            : {
                sameModeStreak: detail.sameModeStreak,
                lastModeResistance: detail.lastModeResistance,
              }),
          ...(nextSameModeFactor === undefined
            ? {}
            : {
                nextSameModeFactor,
                nextSameModeBasis:
                  'preview: another full-rate pass of the same mode, no tank-mix conflict',
              }),
          resistanceGate: RESISTANCE_SPRAY_GATE,
          blocked: sameModeResistance >= RESISTANCE_SPRAY_GATE,
          ...(nextSameModeFactor === undefined
            ? {}
            : {
                nextSameModeBlocked:
                  nextSameModeFactor >= RESISTANCE_SPRAY_GATE,
              }),
          lastSpray:
            latestSpray === undefined ||
            latestSpray.effectData?.kind !== 'spray_field' ||
            appliedAt === undefined
              ? null
              : {
                  orderId: latestSpray.id,
                  productId: latestSpray.effectData.productId,
                  modeOfAction: sprayModeOfAction(latestSpray.effectData),
                  yearIndex: appliedAt.yearIndex,
                  day: appliedAt.day,
                },
          basis: 'persisted-state' as const,
          settlementInput: true as const,
          enablingTool: 'scout_field',
        },
      };
    })(),
    ...(flowering && stand !== undefined
      ? (() => {
          const realized = stand.qualityHistory.at(-1)?.pollinationFactor ?? 1;
          return {
            pollination: {
              factor: Math.round(realized * 10000) / 10000,
              shortfallPct: Math.max(0, Math.round((1 - realized) * 1000) / 10),
              requiredHivesPerAcre: requiredHivesPerAcre(stand.cropId),
              bloomSprayHiveRisk: bloomRisk,
              enablingTool:
                realized < 1 || bloomRisk ? 'manage_bees' : 'spray_field',
            },
          };
        })()
      : {}),
    // Before flowering the same hive math is already knowable: publish the
    // plan beside the predicted flowering day instead of waiting for the
    // post-hoc factor, so the hive decision can be made in time.
    ...(stand !== undefined &&
    !flowering &&
    pollinationSensitivity(stand.cropId) > 0
      ? (() => {
          const required = requiredHivesPerAcre(stand.cropId);
          const hivesShort = Math.max(
            0,
            Math.ceil(required * field.acres) - effectiveHiveCount,
          );
          return {
            pollinationPlan: {
              stage: stand.stage,
              requiredHivesPerAcre: required,
              effectiveHives: effectiveHiveCount,
              hivesShort,
              predictedFloweringDay: stand.predictedFloweringDay ?? null,
              predictedFloweringYearIndex:
                stand.predictedFloweringDay === undefined
                  ? null
                  : stand.plantingYear,
              bloomSprayHiveRisk: bloomRisk,
              enablingTool: hivesShort > 0 ? 'manage_bees' : 'spray_field',
            },
          };
        })()
      : {}),
  };
}

/**
 * The herd's recorded ration as the nightly pass sees it: completeness from
 * the persisted feed-lot components, the acidosis switch clock and feed cover.
 * Absent until a ration is fed, so an unmanaged herd publishes no card.
 */
function herdRationProjection(
  herd: FarmState['livestock'][number],
  state: FarmState,
  feedDaysRemaining: number,
) {
  const feedLot = herd.feedLot;
  if (feedLot === undefined) return undefined;
  // Same call as the nightly husbandry authority so the card cannot disagree
  // with the output and health penalty the herd actually pays.
  const completeness = evaluateRation(
    herd.speciesId,
    feedLot.components ?? [],
    herd.daysSinceBirth,
  );
  const clockOrdinal =
    state.clock.yearIndex * DAYS_PER_CROP_YEAR + state.clock.day;
  const lastChangeOrdinal =
    feedLot.lastRationChangeYearIndex === undefined ||
    feedLot.lastRationChangeDay === undefined
      ? null
      : feedLot.lastRationChangeYearIndex * DAYS_PER_CROP_YEAR +
        feedLot.lastRationChangeDay;
  const switchPenalty =
    lastChangeOrdinal === null
      ? undefined
      : (() => {
          const penalty = rationSwitchPenalty({
            lastChangeOrdinal,
            clockOrdinal,
          });
          const elapsed = Math.max(0, clockOrdinal - lastChangeOrdinal);
          const endsOrdinal = lastChangeOrdinal + RATION_TRANSITION_DAYS;
          return {
            active: penalty.active,
            daysOnRation: elapsed,
            daysLeft: Math.max(0, RATION_TRANSITION_DAYS - elapsed),
            endsYearIndex: Math.floor((endsOrdinal - 1) / DAYS_PER_CROP_YEAR),
            endsDay: ((endsOrdinal - 1) % DAYS_PER_CROP_YEAR) + 1,
            healthPenaltyPerDay: penalty.healthPenaltyPerDay,
          };
        })();
  const feedValueCentsPerKg =
    (herd.feedReserveKg ?? 0) > 0
      ? Math.round(
          (herd.feedReserveValueCents ?? 0) / (herd.feedReserveKg ?? 1),
        )
      : NOMINAL_FEED_VALUE_CENTS_PER_KG;
  // The 7-day TMR top-dress window is a persisted herd seam. Publish the
  // remaining days so an agent can see why milk is running at 1.1x, and when
  // it expires, without reading the raw stamp.
  const tmrUntilOrdinal =
    herd.fedTMRUntilYear === undefined || herd.fedTMRUntilDay === undefined
      ? null
      : herd.fedTMRUntilYear * DAYS_PER_CROP_YEAR + herd.fedTMRUntilDay;
  const tmrTopDressActive =
    tmrUntilOrdinal !== null && tmrUntilOrdinal >= clockOrdinal;
  return {
    ...(feedLot.rationId === undefined ? {} : { rationId: feedLot.rationId }),
    ...(feedLot.phase === undefined ? {} : { phase: feedLot.phase }),
    components: (feedLot.components ?? []).slice(0, 8),
    missing: [...completeness.missing],
    complete: completeness.complete,
    completeness: completeness.completeness,
    substituteOnly: completeness.substituteOnly,
    outputMultiplier: completeness.outputMultiplier,
    ...(completeness.code === undefined ? {} : { code: completeness.code }),
    ...(completeness.forbidden === undefined
      ? {}
      : { forbidden: [...completeness.forbidden] }),
    ...(feedLot.rationOutputDebitPct === undefined
      ? {}
      : { rationOutputDebitPct: feedLot.rationOutputDebitPct }),
    ...(feedLot.bunkCmPerHead === undefined
      ? {}
      : { bunkCmPerHead: feedLot.bunkCmPerHead }),
    feedDaysRemaining,
    feedValueCentsPerKg,
    ...(tmrUntilOrdinal === null
      ? {}
      : {
          fedTMRUntilYear: herd.fedTMRUntilYear,
          fedTMRUntilDay: herd.fedTMRUntilDay,
          topDressActive: tmrTopDressActive,
          topDressDaysRemaining: tmrTopDressActive
            ? Math.max(0, tmrUntilOrdinal - clockOrdinal)
            : 0,
        }),
    ...(switchPenalty === undefined ? {} : { switchPenalty }),
  };
}

export function herdDecisionProjection(
  herd: FarmState['livestock'][number],
  state: FarmState,
) {
  // Advisory vs persisted ids: welfare/nutrition/withdrawal/standstill/mineral
  // read mutated state and may feed settlement; dailyOutput/growth are
  // advisory projections and are never settlement inputs.
  const clock = state.clock;
  const droughtActive = droughtActiveForState(state, state.clock);
  const droughtWaterLPerHead = dailyWaterNeedLPerHead(
    DAILY_WATER_L_PER_HEAD[herd.speciesId] ??
      DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD,
    droughtActive,
  );
  const welfare = herdWelfare(state, herd);
  const genetics = geneticsStatusForHerd(state.genetics, herd.id);
  const runSeed = state.runConfig?.weatherSeed ?? 'farmbench';
  const tMinC = weatherForRunDay({
    seed: runSeed,
    climate: state.climate,
    yearIndex: clock.yearIndex,
    day: clock.day,
  }).tMinC;
  const dailyFeedNeedKg = dailyFeedNeedKgPerHead({
    speciesId: herd.speciesId,
    cropYearDay: clock.day,
    tMinC,
  }).dailyKgPerHeadDay;
  const pastureAcres = grazeablePastureAcres(state.fields);
  const pastureForageKgHa =
    pastureAcres > 0
      ? state.fields.reduce(
          (total, field) =>
            total +
            Math.max(0, field.pastureAcres ?? 0) *
              Math.max(0, field.forageKgHa ?? 0),
          0,
        ) / pastureAcres
      : 0;
  const pasture: PastureState | undefined =
    pastureAcres > 0
      ? {
          acres: pastureAcres,
          forageKgHa: pastureForageKgHa,
          growthStage: 'peak',
        }
      : undefined;
  const waterSizing =
    herd.waterQuality?.troughSpaces !== undefined &&
    herd.waterQuality.flowLpm !== undefined
      ? sizeWater(
          herd.speciesId,
          herd.head,
          herd.waterQuality.troughSpaces,
          herd.waterQuality.flowLpm,
        )
      : null;
  const reserve = reserveQualityReport({
    herdId: herd.id,
    feedReserveKg: herd.feedReserveKg ?? 0,
    feedReserveValueCents: herd.feedReserveValueCents ?? 0,
    waterReserveL: herd.waterReserveL ?? 0,
    tMinC,
    dailyFeedKg: dailyFeedNeedKg,
    dailyWaterL: droughtWaterLPerHead,
    heatedWater: stockWaterHeated(state, herd, clock.day),
    ...(herd.waterQuality?.qualityScore === undefined
      ? {}
      : { waterQualityScore: herd.waterQuality.qualityScore }),
    ...(herd.waterQuality?.troughSpaces === undefined
      ? {}
      : { troughSpaces: herd.waterQuality.troughSpaces }),
    ...(herd.waterQuality?.flowLpm === undefined
      ? {}
      : { flowLpm: herd.waterQuality.flowLpm }),
    waterSizing,
    head: herd.head,
  });
  const publishedStatus = publishedReserveStatus({
    herdId: herd.id,
    feedReserveKg: herd.feedReserveKg ?? 0,
    feedReserveValueCents: herd.feedReserveValueCents ?? 0,
    waterReserveL: herd.waterReserveL ?? 0,
    tMinC,
    heatedWater: stockWaterHeated(state, herd, clock.day),
    ...(herd.waterQuality?.qualityScore === undefined
      ? {}
      : { waterQualityScore: herd.waterQuality.qualityScore }),
    ...(herd.waterQuality?.troughSpaces === undefined
      ? {}
      : { troughSpaces: herd.waterQuality.troughSpaces }),
    ...(herd.waterQuality?.flowLpm === undefined
      ? {}
      : { flowLpm: herd.waterQuality.flowLpm }),
    waterSizing,
    dailyFeedKg: dailyFeedNeedKg,
    dailyWaterL: droughtWaterLPerHead,
    head: herd.head,
    ...(pasture === undefined ? {} : { pasture, utilizationPct: 50 }),
    dailyForageKgPerAu:
      DAILY_FEED_KG_PER_HEAD[herd.speciesId] ?? dailyFeedNeedKg,
    animalUnitPerHead: auPerHeadForSpecies(herd.speciesId),
  });
  const beddingNeedKgPerDay = (() => {
    if ((herd.housing ?? 'confined') === 'range') return 0;
    const ration = winterRationForHousing({
      speciesId: herd.speciesId,
      housing: herd.housing ?? 'confined',
      cropYearDay: clock.day,
      tMinC,
    });
    return (
      Math.round(Math.max(0, herd.head) * ration.beddingKgPerHeadDay * 100) /
      100
    );
  })();
  const beddingStockKg = state.inventory.reduce(
    (total, lot) =>
      lot.productId === 'straw-bedding'
        ? total + Math.max(0, lot.quantity)
        : total,
    0,
  );
  const beddingDaysRemaining =
    beddingNeedKgPerDay > 0
      ? Math.round((beddingStockKg / beddingNeedKgPerDay) * 10) / 10
      : 999;
  const cohort = cohortStatus(herd);
  const withdrawalTicks = herdWithdrawalTicks(herd, clock.ticks);
  const arrival = arrivalStandstill(
    herd.movements,
    clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day,
    herd.purchaseOnFile,
  );
  const copper = assessCopperRisk({
    speciesId: herd.speciesId,
    productId: herd.minerals?.lastProductId ?? 'mineral-mix',
    quantityKg: herd.minerals?.inventoryKg ?? 0,
    head: herd.head,
  });
  const copperTolerance = copperSpeciesTolerance(herd.speciesId);
  const mineral = mineralStatus(herd, clock);
  const saleGate = saleGateForHerd(herd, herd.treatments ?? [], clock.ticks);
  const withdrawalUntil = clockAtTick(
    clock.ticks + saleGate.withdrawalTicksRemaining,
  );
  const copperCause =
    (herd.treatments ?? []).some((treatment) =>
      treatment.product.startsWith(COPPER_DISEASE_ID),
    ) ||
    (herd.individuals ?? []).some(
      (animal) => animal.diseaseId === COPPER_DISEASE_ID,
    );
  const copperMarginMgPerHead =
    copperTolerance.toxicMgPerHead === null
      ? null
      : Math.round(
          Math.max(0, copperTolerance.toxicMgPerHead - copper.doseMgPerHead) *
            100,
        ) / 100;
  const ration = herdRationProjection(herd, state, reserve.feedDaysRemaining);
  const feedConversionRatio =
    cohort?.feedConversionRatio ??
    calibratedFeedConversionRatio(herd.speciesId);
  const nowDate = calendarDateFromRunDay(clock.day);
  const nowOrdinal = monthDayToOrdinal(
    nowDate.month,
    nowDate.day,
    clock.yearIndex,
  );
  const syncProtocols = (herd.advancedReproduction?.protocols ?? [])
    .filter((entry) => !entry.completed)
    .map((entry) => {
      const dueDate = calendarDateFromRunDay(entry.aiDay);
      const dueOrdinal = monthDayToOrdinal(
        dueDate.month,
        dueDate.day,
        entry.aiYearIndex,
      );
      return {
        id: entry.id,
        protocolId: entry.protocolId,
        aiYearIndex: entry.aiYearIndex,
        aiDay: entry.aiDay,
        daysUntilAi: dueOrdinal - nowOrdinal,
        overdue: dueOrdinal < nowOrdinal,
      };
    });
  return {
    welfare: {
      score: welfare.score,
      band: welfareBand(welfare.score),
      premiumMultiplier: welfarePremiumMultiplier(welfare.score),
      eligible: welfare.meetsMinimumStandard,
      basis: 'persisted-state' as const,
      premiumFloor: WELFARE_PREMIUM_FLOOR,
      minimumStandard: WELFARE_MINIMUM_STANDARD,
      // Component scores come from the one welfare report, so the herd tile
      // can show why a band is low instead of only the band.
      components: {
        space: welfare.spaceScore,
        housing: welfare.housingScore,
        health: welfare.healthScore,
        bedding: welfare.beddingScore,
        scc: welfare.sccScore,
        care: welfare.careScore,
        procedure: welfare.procedureScore,
        facility: welfare.facilityScore,
      },
      issues: welfare.issues.slice(0, 12),
    },
    genetics: {
      activeRecords: genetics.active,
      sireRecords: genetics.records.filter((record) => record.role === 'sire')
        .length,
      damRecords: genetics.records.filter((record) => record.role === 'dam')
        .length,
    },
    nutrition: {
      conditionScore: herd.conditionScore ?? null,
      conditionTrendFalling: conditionTrendIsFalling(
        herd.conditionScoreHistory,
      ),
      basis: 'advisory-projection' as const,
      feedDaysRemaining: reserve.feedDaysRemaining,
      dailyFeedNeedKgPerDay: dailyFeedNeedKg,
      waterDaysRemaining: reserve.waterDaysRemaining,
      droughtWaterNeedMultiplier: droughtActive
        ? LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER
        : 1,
      frozenWaterFraction:
        Math.round(reserve.frozenWaterFraction * 1000) / 1000,
      waterReserveL: herd.waterReserveL ?? 0,
      beddingNeedKgPerDay,
      beddingStockKg: Math.round(beddingStockKg * 10) / 10,
      beddingDaysRemaining,
      // Stock-water trough state: spaces, flow, heating and the drinkable
      // share, published so the water desk can show one trough per herd
      // instead of a generic chore.
      waterQuality: {
        qualityScore: herd.waterQuality?.qualityScore ?? null,
        frozenFraction: Math.round(reserve.frozenWaterFraction * 1000) / 1000,
        ...(herd.waterQuality?.troughSpaces === undefined
          ? {}
          : { troughSpaces: herd.waterQuality.troughSpaces }),
        ...(herd.waterQuality?.flowLpm === undefined
          ? {}
          : { flowLpm: herd.waterQuality.flowLpm }),
        heated: stockWaterHeated(state, herd, clock.day),
        ...(herd.waterQuality?.testedYearIndex === undefined
          ? {}
          : { testedYearIndex: herd.waterQuality.testedYearIndex }),
        ...(herd.waterQuality?.testedDay === undefined
          ? {}
          : { testedDay: herd.waterQuality.testedDay }),
      },
      // Per-head feed/water coverage and the published tier language, from
      // the same allocator settlement uses (never a desk-side threshold).
      feedShare: Math.round(reserve.feedShare * 1000) / 1000,
      waterShare: Math.round(reserve.waterShare * 1000) / 1000,
      hungerTier: hungerTierForShare(reserve.feedShare),
      thirstTier: thirstTierForShare(reserve.waterShare),
      worstHunger: reserve.worstHunger,
      worstThirst: reserve.worstThirst,
      affectedHead: reserve.affectedHead,
      hungryHeads: reserve.hungryHeads,
      thirstyHeads: reserve.thirstyHeads,
      feedShortfall: reserve.feedShortfall,
      waterShortfall: reserve.waterShortfall,
      conditionTracking: herd.conditionScoreHistory !== undefined,
      reserveStatus: publishedStatus,
      readyForMarket: cohort?.readyForMarket ?? null,
    },
    // Cold/wet newborn read: cohort head, bedding age and falling-condition
    // trend beside the generic alert so a warning names numbers, not copy.
    ...(herd.colostrum?.newborns === undefined &&
    herd.newbornHead === undefined &&
    herd.care?.lastBeddingDay === undefined
      ? {}
      : {
          newbornCare: {
            cohortHead: Math.max(
              herd.colostrum?.newborns ?? 0,
              herd.newbornHead ?? 0,
            ),
            beddingAgeDays: beddingAgeDays(
              herd,
              clock.yearIndex * 365 + clock.day,
            ),
            beddingDry:
              herd.care?.lastBeddingDay === undefined
                ? null
                : beddingDryFor(herd, clock.yearIndex * 365 + clock.day),
            shelterKind: herd.shelterKind ?? null,
            creepZoneWarmed: herd.creepZoneWarmed ?? null,
            conditionTrendFalling: conditionTrendIsFalling(
              herd.conditionScoreHistory,
            ),
            basis: 'advisory-projection' as const,
            enablingTool: 'manage_livestock action=shelter',
          },
        }),
    ...(ration === undefined ? {} : { ration }),
    /**
     * Feed conversion ratio from the calibrated lifecycle baseline (or the
     * live cohort curve when one exists): the teaching number for gain per
     * kg of feed. Advisory only.
     */
    ...(feedConversionRatio === undefined ? {} : { feedConversionRatio }),
    /** Active timed-AI protocols with their published AI day and countdown. */
    ...(syncProtocols.length === 0 ? {} : { syncProtocols }),
    /** Daily enterprise flow: persisted lay rate when a cycle exists. */
    ...(() => {
      if (herd.speciesId === 'layer' && herd.poultryCycle !== undefined) {
        const lay = layerProductionFactor(herd, clock);
        return {
          dailyOutput: {
            speciesId: herd.speciesId,
            unit: 'eggs' as const,
            unitsPerDay:
              Math.round(
                herd.head * LAYER_EGG_RATE_PER_HEAD_DAY * lay.multiplier * 100,
              ) / 100,
            note: 'persisted poultry cycle lay multiplier',
          },
          dailyOutputBasis: 'poultry-cycle' as const,
          dailyOutputId: `herd_projection:${herd.id}:daily_output`,
          dailyOutputSettlementInput: false,
        };
      }
      return {
        dailyOutput: enterpriseDailyOutput(herd.speciesId, herd.head),
        dailyOutputBasis: 'catalogue-reference' as const,
        dailyOutputId: `herd_projection:${herd.id}:daily_output`,
        dailyOutputSettlementInput: false,
      };
    })(),
    persistedId: `herd:${herd.id}:persisted`,
    persistedBasis: 'persisted-state',
    ...(herd.speciesId === 'layer' || herd.speciesId === 'broiler'
      ? (() => {
          const lay = layerProductionFactor(herd, clock);
          const flock = poultryFlockObservation(herd, clock);
          const housingKind = eggPremiumHousingKindForHerd(state, herd);
          const housingRow = HOUSING_GUIDE_MATRIX[housingKind];
          const eggsPerHenPerDay =
            herd.speciesId === 'layer' && lay.layingHead > 0
              ? Math.round(
                  LAYER_EGG_RATE_PER_HEAD_DAY * lay.multiplier * 1000,
                ) / 1000
              : undefined;
          return {
            // Broilers share the flock readout but lay no eggs; publishing the
            // layer egg block for them made the Eggs tab claim a broiler lays.
            ...(herd.speciesId === 'layer'
              ? (() => {
                  const shellQualityPct =
                    Math.round(layingShellQualityPct(state) * 10) / 10;
                  const shellFactor = Math.max(
                    0.5,
                    Math.min(1, shellQualityPct / 100),
                  );
                  const eggPremium = eggHousingPremiumMultiplier(state, herd);
                  const eggWelfare = welfarePremiumMultiplier(
                    herdWelfare(state, herd).score,
                  );
                  const grade = eggGradeForHerd(state, herd);
                  const expectedPriceCentsPerDozen = Math.round(
                    EGG_CENTS_PER_DOZEN * shellFactor * eggPremium * eggWelfare,
                  );
                  const boundHousing = state.housings?.find(
                    (housing) => housing.id === herd.housingId,
                  );
                  const predatorProofed =
                    herd.predatorProofed === true ||
                    boundHousing?.predatorProofed === true;
                  const floorEggState = herd as {
                    readonly floorEggAgeDays?: number;
                    readonly floorEggBrokenPct?: number;
                    readonly floorEggContaminationPct?: number;
                  };
                  const floorEggAgeDays = Math.max(
                    0,
                    Math.floor(floorEggState.floorEggAgeDays ?? 0),
                  );
                  return {
                    eggLay: {
                      uncollectedEggs: Math.max(
                        0,
                        Math.floor(herd.productUnits ?? 0),
                      ),
                      unit: 'egg' as const,
                      saleUnit: 'dozen' as const,
                      layingHead: lay.layingHead,
                      layMultiplier: lay.multiplier,
                      ...(eggsPerHenPerDay === undefined
                        ? {}
                        : { eggsPerHenPerDay }),
                      shellQualityPct,
                      grade,
                      expectedPriceCentsPerDozen,
                      eggWelfareMultiplier: eggWelfare,
                      eggPremiumMultiplier: eggPremium,
                      housingKind,
                      housingGradeLabel: housingRow.gradeLabel,
                      predatorProofed,
                      ...(floorEggAgeDays >= 1
                        ? {
                            floorEggRisk: {
                              ageDays: floorEggAgeDays,
                              graceDays: 2,
                              brokenPct: Math.max(
                                0,
                                floorEggState.floorEggBrokenPct ?? 0,
                              ),
                              contaminationPct: Math.max(
                                0,
                                floorEggState.floorEggContaminationPct ?? 0,
                              ),
                              enablingTool: 'perform_species_chore',
                              action: 'collect_eggs',
                            },
                          }
                        : {}),
                      enablingTool: 'perform_species_chore',
                      action: 'collect_eggs',
                      enablingId: 'collect_eggs',
                      data: { choreId: 'collect_eggs', action: 'collect_eggs' },
                    },
                  };
                })()
              : {}),
            flock: {
              registered: flock.registered,
              photoperiodHours: flock.photoperiodHours,
              stimulatoryHours: STIMULATORY_LIGHT_HOURS,
              daysToMolt: flock.daysToMolt,
              moltRecoveryRemaining: flock.moltRecoveryRemaining,
              ...(() => {
                const flockRef = parseToolReference(flock.enablingAction);
                return {
                  enablingTool: flockRef.tool,
                  ...(flockRef.action === undefined
                    ? {}
                    : { action: flockRef.action }),
                };
              })(),
            },
            ...(() => {
              const detail = herd.speciesDetail;
              const brooderTempC = herd.brooderTempC ?? detail?.brooderTempC;
              const ageDays =
                newbornAgeDaysFor(herd, clock.yearIndex * 365 + clock.day) ??
                herd.daysSinceBirth ??
                0;
              const brooderBlock =
                brooderTempC === undefined
                  ? {}
                  : (() => {
                      const assessment = assessBrooder(brooderTempC, ageDays);
                      return {
                        brooder: {
                          tempC: brooderTempC,
                          targetC: brooderTargetTempC(ageDays),
                          code: assessment.code,
                          healthPenalty: assessment.healthPenalty,
                          note: assessment.note,
                        },
                      };
                    })();
              if (detail?.kind !== 'poultry') {
                return brooderBlock;
              }
              return {
                ...brooderBlock,
                ammoniaPpm: Math.round(ammoniaPpmForHerd(herd) * 10) / 10,
                ...(detail.litterConditionPct === undefined
                  ? {}
                  : {
                      litterConditionPct: detail.litterConditionPct,
                      litter: {
                        conditionPct: detail.litterConditionPct,
                        lowThresholdPct: LOW_LITTER_PCT,
                        decayPerNight: LITTER_DECAY_PER_NIGHT,
                        healthPenaltyPerDay:
                          detail.litterConditionPct < LOW_LITTER_PCT
                            ? -LOW_LITTER_HEALTH_PENALTY
                            : 0,
                        ...(detail.lastLitterYearIndex !== undefined &&
                        detail.lastLitterDay !== undefined
                          ? {
                              ageDays: Math.max(
                                0,
                                (clock.yearIndex - detail.lastLitterYearIndex) *
                                  365 +
                                  clock.day -
                                  detail.lastLitterDay,
                              ),
                            }
                          : {}),
                      },
                    }),
              };
            })(),
          };
        })()
      : {}),
    ...(herd.speciesId === 'sheep'
      ? (() => {
          const grade = woolGradeForHerd(herd, clock, {
            moistureTaint: woolMoistureTaintForState(state, herd),
          });
          const { woolLb } = shearingYield(herd.head);
          const clipTakenThisYear =
            herd.woolLastShearYearIndex === clock.yearIndex;
          // After a shear the herd's fleece resets to the next clip's grade.
          // While the minted lot is still unsold, read the lot the sale path
          // will actually price instead of the next clip's projection.
          const clipLot = clipTakenThisYear
            ? state.inventory.find(
                (lot) =>
                  lot.productId === 'wool' &&
                  lot.quantity > 0 &&
                  (lot.id === `WOOL-${clock.yearIndex}-${herd.id}` ||
                    (lot.origin?.herdId === herd.id &&
                      lot.origin.yearIndex === clock.yearIndex)),
              )
            : undefined;
          const lotGrade =
            clipLot !== undefined &&
            (clipLot.grade === 'A' ||
              clipLot.grade === 'B' ||
              clipLot.grade === 'C')
              ? clipLot.grade
              : null;
          const readoutGrade = lotGrade ?? grade;
          const clipLb = clipLot === undefined ? woolLb : clipLot.quantity;
          const priceCentsPerLb =
            clipLot !== undefined && clipLot.quantity > 0
              ? Math.round(clipLot.valueCents / clipLot.quantity)
              : WOOL_CENTS_PER_LB * gradeMultiplier(readoutGrade);
          const clipValueCents =
            clipLot === undefined
              ? Math.round(woolLb * priceCentsPerLb)
              : clipLot.valueCents;
          return {
            wool: {
              grade: readoutGrade,
              daysSinceShear: daysSinceShearFor(
                herd,
                clock.yearIndex * 365 + clock.day,
              ),
              clipTakenThisYear,
              ...(clipLot === undefined ? {} : { clipLotId: clipLot.id }),
              ...(clipTakenThisYear
                ? {
                    clipBasis:
                      clipLot === undefined
                        ? ('next-clip' as const)
                        : ('clip-lot' as const),
                  }
                : {}),
              clipLb,
              priceCentsPerLb,
              clipValueCents,
            },
          };
        })()
      : {}),
    ...(() => {
      const detail = herd.speciesDetail;
      if (detail?.kind !== 'working_dog') return {};
      const lastYear = detail.lastGuardianWalkYearIndex;
      const lastDay = detail.lastGuardianWalkDay;
      if (lastYear === undefined || lastDay === undefined) {
        return { guardianWalk: { recorded: false as const } };
      }
      return {
        guardianWalk: {
          recorded: true as const,
          lastYearIndex: lastYear,
          lastDay,
          daysSince: Math.max(
            0,
            (clock.yearIndex - lastYear) * 365 + clock.day - lastDay,
          ),
        },
      };
    })(),
    silageDaysRemaining: reserve.feedDaysRemaining,
    mineral: {
      deficiencyFlags: [...(herd.minerals?.deficiencyFlags ?? [])],
      copperBand: copper.band,
      copper: {
        speciesId: copperTolerance.speciesId,
        sensitive: copperTolerance.sensitive,
        toxicMgPerHead: copperTolerance.toxicMgPerHead,
        copperMgPerKg: cattleMineralCopperMgPerKg(),
        mineralInventoryKg: mineral.inventoryKg,
        dailyNeedKg: mineral.dailyNeedKg,
        doseMgPerHead: copper.doseMgPerHead,
        severityPct: Math.round(copper.severity * 100),
        marginMgPerHead: copperMarginMgPerHead,
        recommendedProductId: copper.recommendedProductId,
        provisional: copper.provisional,
        doseStamps: Math.min(
          (herd.copperDoseStamps ?? []).length,
          MAX_COPPER_DOSE_STAMPS,
        ),
        doseStampCap: MAX_COPPER_DOSE_STAMPS,
        note: copper.doseMgPerHead > 0 ? copper.note : copperTolerance.note,
        withdrawal: {
          active: saleGate.withdrawalTicksRemaining > 0,
          copperCause,
          ticksRemaining: saleGate.withdrawalTicksRemaining,
          daysRemaining: withdrawalDaysRemaining(
            saleGate.withdrawalTicksRemaining,
          ),
          untilYearIndex: withdrawalUntil.yearIndex,
          untilDay: withdrawalUntil.day,
        },
        saleGate: {
          allowed: saleGate.allowed,
          code: saleGate.code,
          attributionCapped: herd.copperAttributionCapped === true,
          attributionCapHead: COPPER_DOSING_PER_HEAD_CAP,
        },
      },
    },
    withdrawal: {
      ticksRemaining: withdrawalTicks,
      blocked: withdrawalTicks > 0,
    },
    standstill: {
      daysRemaining: arrival.blocked ? arrival.daysRemaining : 0,
      quarantined: herd.disease?.quarantined === true,
    },
    // Outbreak driver beside the money surface: pathogen, severity, days left
    // and within-herd prevalence from the persisted disease record.
    ...(herd.disease === undefined
      ? {}
      : {
          outbreak: {
            pathogen: herd.disease.pathogen,
            severity: herd.disease.severity,
            daysRemaining: herd.disease.daysRemaining,
            quarantined: herd.disease.quarantined,
            basis: 'persisted-state' as const,
            withinHerdPrevalencePct:
              (
                herd.disease as {
                  readonly withinHerdPrevalencePct?: number;
                }
              ).withinHerdPrevalencePct ?? null,
            enablingTool: 'manage_livestock',
          },
        }),
    // Recent predation event rows with predator id, kind and head so the
    // introduction event can name its multiplier source.
    ...((herd.predation?.events.length ?? 0) === 0
      ? {}
      : {
          recentPredationEvents: (herd.predation?.events ?? [])
            .slice(-5)
            .map((event) => ({
              id: event.id,
              predatorId: event.predatorId,
              kind: event.kind,
              head: event.head,
              day: event.day,
              ageDays: Math.max(
                0,
                (clock.yearIndex - event.yearIndex) * 365 +
                  clock.day -
                  event.day,
              ),
            })),
        }),
    // Sire-EPD growth is published only for a resolved recorded sire so a
    // no-sire flock's projection stays byte-for-byte unchanged.
    ...(() => {
      if (herd.breedingInputs?.sireId === undefined) return {};
      const projection = sireEpdHerdProjection({
        herd,
        records: state.genetics?.records,
      });
      return projection.sireResolved
        ? {
            growth: {
              multiplier: projection.multiplier,
              daysToMarket: projection.daysToMarket,
              valueCents: projection.valueCents,
            },
            growthId: `herd_projection:${herd.id}:growth`,
            growthBasis: 'advisory-projection',
            growthSettlementInput: false,
          }
        : {};
    })(),
  };
}

export function crewPayRampProjection(worker: WorkerState, state: FarmState) {
  const compliance = labourComplianceObservation(state);
  const withheldPayCents = worker.withheldPayCents ?? 0;
  const holdTask =
    withheldPayCents <= 0
      ? undefined
      : (state.taskAssignments ?? []).find(
          (task) =>
            task.workerId === worker.id &&
            ((task.status === 'failed' && task.reviewState === undefined) ||
              task.reviewState === 'reviewed_bad'),
        );
  return {
    payAccruedCents: worker.payAccruedCents,
    withheldPayCents,
    ...(withheldPayCents <= 0
      ? {}
      : {
          withheldReason:
            holdTask === undefined
              ? 'unreconciled wage escrow awaiting review'
              : `critical task ${holdTask.id} failed and is withheld pending review`,
          withheldTaskId: holdTask?.id ?? null,
          withheldReleaseTool: 'verify_task',
        }),
    payrollOverdueDays: state.labour?.payrollOverdueDays ?? 0,
    assessedPenaltyCents: compliance.assessedPenaltyCents,
    lastPenaltyNight: compliance.lastPenaltyNight,
    rampDaysRemaining: onboardingRampDaysRemaining(
      worker,
      onboardingPhaseForDay(state.clock.day),
      state.clock,
    ),
  };
}

/** Read-only labour penalty disclosure sourced from the Night markers. */
export function labourComplianceObservation(state: FarmState) {
  const penaltyNotices = state.notices.filter(
    (notice) =>
      notice.code === 'PAYROLL_LATE_PENALTY' ||
      notice.code === 'LABOUR_FILING_UNFILED' ||
      notice.code === 'LABOUR_FILING_OVERDUE',
  );
  const lastNotice = penaltyNotices.reduce<
    (typeof penaltyNotices)[number] | undefined
  >((latest, notice) => {
    if (latest === undefined) return notice;
    return notice.yearIndex * 365 + notice.day >
      latest.yearIndex * 365 + latest.day
      ? notice
      : latest;
  }, undefined);
  const unfiledMarkers = (state.programsState?.applications ?? []).filter(
    (item) => item.startsWith('labour_filing_unfiled:'),
  );
  const obligations =
    state.extendedSystems?.labourCompliance?.obligations ?? [];
  const unfiledForms = unfiledMarkers.flatMap((marker) => {
    const [, yearText, filingId] = marker.split(':');
    const requirement = LABOUR_FILING_REQUIREMENTS.find(
      (entry) => entry.id === filingId,
    );
    if (requirement === undefined || filingId === undefined) return [];
    const yearIndex = Number(yearText);
    const safeYear = Number.isSafeInteger(yearIndex)
      ? yearIndex
      : state.clock.yearIndex;
    const charged = obligations.find(
      (entry) => entry.filingId === filingId && entry.yearIndex === safeYear,
    );
    const current = safeYear === state.clock.yearIndex;
    return [
      {
        filingId,
        name: requirement.name,
        yearIndex: safeYear,
        dueDay: requirement.dueDay,
        daysUntilDue: current
          ? Math.max(0, requirement.dueDay - state.clock.day)
          : 0,
        daysOverdue: current
          ? Math.max(0, state.clock.day - requirement.dueDay)
          : 0,
        dailyPenaltyCents: requirement.dailyPenaltyCents,
        penaltyCapCents: requirement.penaltyCapCents,
        chargedCents: charged?.chargedCents ?? 0,
        enablingTool: 'file_labour_compliance',
      },
    ];
  });
  return {
    assessedPenaltyCents: state.labour?.payrollPenaltyAssessedCents ?? 0,
    lastPenaltyNight:
      lastNotice === undefined
        ? null
        : { yearIndex: lastNotice.yearIndex, day: lastNotice.day },
    penaltyNoticeCount: penaltyNotices.length,
    unfiledMarkers,
    unfiledForms,
    enablingTool: 'get_labour_compliance_status',
    freshAsOfDay: state.clock.day,
  };
}

/** Read-only labour-reserve disclosure for the bond and on-call headcount. */
export function labourReserveObservation(state: FarmState) {
  const reserve = state.labourReserve;
  const bondCents = reserve?.bondCents ?? 0;
  const schedule = nightEmergencyScheduleForState(state);
  return {
    onCallHead: reserve?.onCallHead ?? 0,
    bondCents,
    emergencySchedule: schedule.emergencySchedule,
    maxDrawCents: schedule.maxDrawCents,
    bondShortfallCents: Math.max(0, schedule.maxDrawCents - bondCents),
    bondCoversMaxDraw: bondCents >= schedule.maxDrawCents,
    lastDraw:
      reserve?.lastDrawYearIndex === undefined ||
      reserve.lastDrawDay === undefined
        ? null
        : { yearIndex: reserve.lastDrawYearIndex, day: reserve.lastDrawDay },
    configured: reserve !== undefined,
    enablingTool: 'set_labour_reserve',
    freshAsOfDay: state.clock.day,
  };
}

const NOTICE_TOOL_BY_CODE: Readonly<Record<string, string>> = {
  ENABLING_TOOL_REQUIRED: 'spray_field',
  CONTRACTOR_UNAVAILABLE: 'get_contractor_market',
  CONTRACTOR_BOOKING_FORFEITED: 'get_contractor_market',
  CONTRACTOR_BOOKING_AWAITING_ENABLEMENT: 'plant_field',
  CONTRACTOR_BOOKING_SETTLED: 'get_contractor_market',
  CONTRACTOR_TILLAGE_CONFLICT: 'set_tillage_system',
  TILLAGE_SYSTEM_CONFLICT: 'set_tillage_system',
  FIELD_NOT_TRAFFICABLE: 'advance_one_day',
  AUTOMATION_EXECUTED: 'get_action_capacity',
  AUTOMATION_SERVICE_DUE: 'service_automation',
  AUTOMATION_ASSET_WORN_OUT: 'service_automation',
  AUTOMATION_RULE_ADVISORY: 'set_automation',
  CROP_NOT_MATURE: 'advance_one_day',
  CONTRACTOR_CROP_NOT_MATURE: 'advance_one_day',
  OVERDUE_ORDER: 'get_work_order_resume',
  CROP_SETTLEMENT_FAILED: 'get_work_order_resume',
  MACHINE_BREAKDOWN: 'repair_machine',
  MACHINE_GROUNDED: 'repair_machine',
  MACHINE_FIRE: 'repair_machine',
  FUEL_RESERVE_LOW: 'refuel',
  FUEL_GELLING_RISK: 'refuel',
  MACHINE_COLD_EXPOSURE: 'lay_up_machine',
  MACHINE_LAID_UP: 'unlay_machine',
  REPAIR_COMPLETED: 'activate_work_order',
  CALIBRATION_STATUS: 'calibrate_equipment',
  SPRAYER_UNCALIBRATED: 'calibrate_equipment',
  REI_OVERRIDE_ILLNESS: 'get_spray_stop_status',
  SPRAY_DRIFT_COMPLAINT: 'respond_to_complaint',
  PLANTER_UNCALIBRATED: 'calibrate_equipment',
  IRRIGATION_UNCALIBRATED: 'calibrate_equipment',
  CULTIVATOR_DEPTH_UNCALIBRATED: 'calibrate_equipment',
  TYRES_UNCALIBRATED: 'calibrate_equipment',
  SALE_REQUIRES_LIEN_RELEASE: 'release_lien',
  NEEDS_RELIST: 'relist_machine_auction',
  MACHINE_DELIVERED: 'get_machinery_status',
  ELEVATOR_REJECTED: 'manage_storage',
  CLIMATE_REGIME_CHANGED: 'get_weather_forecast',
  SUPPLY_SHOCK_STARTED: 'get_input_market',
  SUPPLY_SHOCK_EXPIRED: 'get_input_market',
  MARKET_REPORT: 'get_input_market',
  WET_HOLDING_LIMIT: 'manage_storage',
  ROOT_FROST_EXPOSURE: 'manage_storage',
  SILO_HEATING: 'manage_storage',
  INFRASTRUCTURE_FAILED: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_DITCH: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_CULVERT: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_LANE: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_FIELD_ENTRANCE: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_FENCE: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_GATE: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_BARN: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_SILO: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_GRAIN_BIN: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_WELL: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_PUMP: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_GENERATOR: 'repair_infrastructure_asset',
  INFRASTRUCTURE_FAILED_FLOWER_COOLER: 'repair_infrastructure_asset',
  INFRASTRUCTURE_INSPECTION_DUE: 'inspect_infrastructure_asset',
  INFRASTRUCTURE_CONSTRUCTED: 'get_infrastructure_status',
  INFRASTRUCTURE_STORM_DAMAGE: 'repair_infrastructure_asset',
  STRUCTURE_STORM_DAMAGE: 'repair_structure',
  PROTECTED_STRUCTURE_FAILED: 'repair_structure',
  FLOOD_ASSET_DAMAGE: 'protect_flood_assets',
  FSA_PAYMENT: 'get_fsa_payment',
  ACREAGE_SPOT_CHECK_FAILED: 'file_acreage_report',
  ACREAGE_REPORT_LATE: 'file_acreage_report',
  FSA_DOCUMENTS_INCOMPLETE: 'close_program_documents',
  FSA_PLANTED_EVIDENCE_MISSING: 'get_fsa_payment',
  FSA_PAYMENT_WITHHELD: 'get_fsa_payment',
  FSA_ALREADY_PAID: 'get_fsa_payment',
  FSA_BENCHMARK_MISSING: 'record_arc_benchmark',
  ARC_BENCHMARK_INVALID: 'record_arc_benchmark',
  COVENANT_WAIVER: 'get_lender_status',
  COVENANT_DEFAULT: 'get_lender_status',
  COOP_CAPITAL_CALL_DEFERRED: 'coop_capital_call',
  COOP_CALL_DEFAULT: 'pay_coop_call',
  DEFERRAL_CAP_REACHED: 'coop_capital_call',
  OPERATING_LINE_FROZEN: 'get_lender_status',
  OVERDRAFT_DISTRESS: 'get_lender_status',
  LIEN_RELEASED: 'get_lender_status',
  'shop:service-due': 'schedule_maintenance',
  'shop:due': 'schedule_maintenance',
  DUE_SERVICE: 'schedule_maintenance',
  SERVICE_DUE: 'schedule_maintenance',
  GRAIN_TANK_FULL: 'unload_grain',
  COMBINE_SETTINGS_LOSS: 'configure_machine',
  COMBINE_UNCALIBRATED: 'calibrate_equipment',
  'shop:ready': 'manage_shop',
  IRRIGATION_POWER_UNAVAILABLE: 'refuel_generator',
  POWER_UNAVAILABLE: 'get_power_status',
  GRID_OUTAGE_REPORTED: 'get_power_status',
  STORM_GRID_OUTAGE: 'get_power_status',
  GENERATOR_LOW_RESERVE: 'refuel_generator',
  HUSBANDRY_DISCIPLINE: 'husbandry_task',
  FEED_HAZARD_LOT: 'manage_livestock',
  COLD_STRESS_DANGER: 'manage_livestock',
  THERMAL_SHELTERED: 'get_herd_status',
  HERD_HUNGER_THIRST: 'husbandry_task',
  PROCESSOR_PICKUP_MISSED: 'sell_product',
  BIN_DUST_FIRE_LOSS: 'get_bin_safety_status',
  OPTION_MARGIN_CALL: 'get_options',
  OPTION_AUTO_SETTLED: 'get_options',
  SPRAY_STOP_BREACH: 'get_spray_stop_status',
  COVENANT_BREACH: 'get_lender_status',
  CRP_BREACH: 'enroll_crp',
  LAND_ENTERPRISE_BREACH: 'get_land_enterprise_status',
  CHAIN_WINDOW_OPEN: 'get_lifecycle_duties',
  CHAIN_WINDOW_CLOSING: 'get_lifecycle_duties',
  POND_SEASON: 'get_lifecycle_duties',
  POND_WATER_SHORTAGE: 'manage_fish_pond',
  POND_MORTALITY: 'manage_fish_pond',
  POND_HARVEST_READY: 'harvest_fish_pond',
  POND_HEALTH_ALERT: 'manage_fish_pond',
  POND_CARE_DUE: 'manage_fish_pond',
  POND_CARE: 'manage_fish_pond',
  POND_OXYGEN_ALERT: 'manage_fish_pond',
  POND_DISEASE_ALERT: 'manage_fish_pond',
  COMPOUND_EVENT_FACTOR: 'get_events',
  EVENT_BREAKDOWN: 'get_events',
  EVENT_COLD_SNAP: 'get_events',
  EVENT_FORAGE_FAILURE: 'get_events',
  EVENT_PEST_OUTBREAK: 'get_events',
  EVENT_THEFT: 'get_events',
  ESTIMATED_TAX_PAYMENT_DUE: 'pay_estimated_tax',
  PROPERTY_TAX_ACCRUED: 'get_upcoming_obligations',
  PROPERTY_TAX_INSTALLMENT_DUE: 'borrow_operating_line',
  TAX_AUDIT: 'get_tax_forms',
  TAX_AUDIT_WAIVED: 'get_tax_forms',
  TAX_EXTENSION_FILED: 'file_tax_return',
  TAX_DEPRECIATION_POSTED: 'get_tax_forms',
  UNDERPAYMENT_PENALTY: 'pay_estimated_tax',
  CAPITAL_GAIN_RECORDED: 'get_tax_forms',
  BASIS_MISSING: 'get_tax_forms',
  WELLBEING_STATUS: 'get_wellbeing_status',
  CONSULT_REPLY_READY: 'manage_consultation',
  INSURANCE_CLAIM_BLOCKED: 'appeal_insurance_denial',
  INSURANCE_CLAIM_DENIED: 'appeal_insurance_denial',
  PAYROLL_NOW: 'pay_payroll',
  DUTY_NO_SHOW: 'manage_workforce',
  DUTY_LATE: 'manage_workforce',
  DUTY_UNAVAILABLE: 'manage_workforce',
  BEDDING_SHORT: 'husbandry_task',
  WORKER_INJURY: 'hire_worker',
  WORKER_QUIT: 'hire_worker',
  CRITICAL_TASK_REVIEW_FAILED: 'verify_task',
  MANURE_OVERFLOW: 'manage_manure',
  MANURE_TURN_LATE: 'manage_manure',
  MMP_ANNUAL_UPDATE_LATE: 'file_report',
  MMP_INITIAL_FILING_OVERDUE: 'file_report',
  CONSTRUCTION_REVIEW_OVERDUE: 'file_report',
  CONSTRUCTION_REVIEW_REQUIRED: 'file_report',
  COLLECTION_MISSED: 'collect_waste',
  SPILL_PENALTY: 'contain_spill',
  NOTICE_FINE: 'get_waste_status',
  WASTE_INSPECTION: 'get_waste_status',
  DEAD_STOCK_OVERDUE: 'manage_predation',
  WEED_PROJECTION: 'scout_field',
  APIARY_TAINT_READOUT: 'get_food_safety_status',
  APIARY_HOLD_COUNTDOWN: 'get_apiary_status',
  POND_GRADE_READOUT: 'manage_fish_pond',
  FLOWER_COOLER_READOUT: 'manage_storage action=hold_flowers',
  FLOWER_CAPACITY_READOUT: 'sell_direct',
  FLOWER_UNIT_REFUSAL: 'sell_direct',
  FORAGE_FEED_BLOCK: 'manage_livestock',
  FORAGE_FEED_REFUSAL: 'manage_livestock',
  FORAGE_COMBUSTION: 'manage_forage',
  FORAGE_BALE_BLOCKED: 'manage_forage',
  // Corrective notices must never point at a read-only status tool: an agent
  // needs the tool that changes the state, not one that re-describes the fault.
  HERD_ATTRITION: 'manage_predation',
  CARE_OVERDUE: 'husbandry_task',
  WORKER_ILLNESS: 'delegate_work_order',
  PADDOCK_PARASITE_LOAD: 'manage_livestock',
  YARD_RUNOFF_TO_DITCH: 'set_yard_containment',
  DISEASE_QUARANTINE_OVERDUE: 'manage_livestock',
  HYGIENE_OVERDUE: 'manage_sprayer',
  SPRAY_REQUIRED: 'spray_field',
  AUTOMATION_NO_HERD: 'manage_livestock',
  AUTOMATION_FEED_HELD: 'manage_livestock',
  AUTOMATION_NO_FEED: 'order_input',
  AUTOMATION_NO_MANURE_STORAGE: 'manage_manure',
  AUTOMATION_NO_PIVOT: 'schedule_irrigation',
  AUTOMATION_NO_DRYER: 'manage_storage',
  AUTOMATION_DRYER_UNSERVICED: 'manage_storage',
  AUTOMATION_NO_DRYER_FUEL: 'manage_storage',
  AUTOMATION_NO_CASH: 'borrow_operating_line',
  AUTOMATION_FEED_DELIVERED: 'manage_livestock',
  AUTOMATION_EGGS_CONTAMINATED: 'manage_livestock',
  AUTOMATION_VENTILATION_IDLE: 'service_automation',
  AUTOMATION_IRRIGATION_TUNED: 'schedule_irrigation',
  AUTOMATION_SECURITY_MONITORED: 'get_power_status',
  CERTIFICATION_PREMIUM_WITHHELD: 'log_certification_record',
  CERTIFICATION_SUSPENDED: 'reinstate_certification',
  BUYER_SUSPENDED: 'sell_product',
  TRACEABILITY_INCOMPLETE: 'manage_livestock action:inspect',
  RESIDUE_HOLD_ACTIVE: 'manage_storage',
  LOT_REFUSED: 'manage_storage',
  WARM_TANK: 'manage_dairy',
  COOLER_FAILURE: 'manage_dairy',
  TANK_FULL: 'sell_product',
  SPRAY_DRIFT_FALLBACK: 'spray_field',
  EXPIRED_STOCK_APPLIED: 'manage_storage',
  WEED_RESISTANCE_STAMPED: 'manage_sprayer',
  WEED_PASS_INJURY: 'scout_field',
  STONE_PICK_POOR_CONDITION: 'repair_machine',
  MULCH_POOR_CONDITION: 'order_input',
  ROLL_WINDOW_CLOSED: 'plant_field',
  LABOUR_FILING_OVERDUE: 'file_labour_compliance',
  APIARY_WINTER_LOSS: 'manage_bees',
  BEEKEEPER_FALLOUT: 'manage_bees',
  CONTRACT_REVIEW_REQUIRED: 'manage_bees',
  LEGAL_CONTRACT_REVIEW_BLOCKED: 'manage_consultation',
  LEGAL_CONTRACT_REVIEW_DOWNGRADED: 'manage_consultation',
  CONSULT_STALE: 'manage_consultation',
  COLONY_DISTRESSED: 'manage_bees',
  HONEY_WITHDRAWAL_ACTIVE: 'manage_bees',
  FLOWER_SETTLEMENT: 'sell_direct',
  DAIRY_PRODUCT_SPILL: 'contain_spill',
  DAIRY_PRODUCT_SPILL_CLEANUP_DEFERRED: 'contain_spill',
  DAIRY_PRODUCT_SPILL_CLEANED: 'get_food_safety_status',
  SPILL_CONTAIN_DEFERRED: 'contain_spill',
  SPILL_CLEANUP_DEFERRED: 'clean_implement',
  PIPE_BURST_ACTIVE: 'repair_burst_pipe',
  SOIL_SATURATED: 'advance_one_day',
  BELOW_WILTING_POINT: 'plant_field',
  IRRIGATION_CAPACITY_CLAMPED: 'irrigate_field',
  IRRIGATION_OVERAPPLICATION: 'irrigate_field',
  IRRIGATION_DELIVERY_REDUCED: 'set_variable_irrigation',
  PIVOT_UNIFORMITY: 'manage_water_ops action:pivot',
  WATER_CALLER_INPUT_IGNORED: 'irrigate_field',
};

/**
 * Severity for each notice code. Corrective/high-consequence notices escalate;
 * informational settlement notices stay low. Every code in the tool map has a
 * severity so a pushed notice never advertises an action without an urgency.
 */
const HIGH_SEVERITY_NOTICE_CODES: ReadonlySet<string> = new Set([
  'CARE_OVERDUE',
  'WORKER_INJURY',
  'WORKER_ILLNESS',
  'MACHINE_BREAKDOWN',
  'MACHINE_GROUNDED',
  'INFRASTRUCTURE_FAILED',
  'FLOOD_ASSET_DAMAGE',
  'COVENANT_DEFAULT',
  'COVENANT_BREACH',
  'OVERDRAFT_DISTRESS',
  'COOP_CALL_DEFAULT',
  'SPRAY_STOP_BREACH',
  'MACHINE_FIRE',
  'REI_OVERRIDE_ILLNESS',
  'DISEASE_QUARANTINE_OVERDUE',
  'HERD_ATTRITION',
  'FEED_HAZARD_LOT',
  'PADDOCK_PARASITE_LOAD',
  'BEDDING_SHORT',
  'BURN_OR_SPILL',
  'SPILL_PENALTY',
  'SPILL_CONTAIN_DEFERRED',
  'SPILL_CLEANUP_DEFERRED',
  'MANURE_OVERFLOW',
  'DEAD_STOCK_OVERDUE',
  'FUSE',
  'WET_HOLDING_LIMIT',
  'SILO_HEATING',
  'ROOT_FROST_EXPOSURE',
  'BIN_DUST_FIRE_LOSS',
  'GRAIN_TANK_FULL',
  'COLD_STRESS_DANGER',
  'HERD_HUNGER_THIRST',
  'EVENT_BREAKDOWN',
  'EVENT_COLD_SNAP',
  'EVENT_PEST_OUTBREAK',
  'LABOUR_FILING_OVERDUE',
  'PAYROLL_NOW',
  'YARD_RUNOFF_TO_DITCH',
  'COLONY_DISTRESSED',
  'APIARY_WINTER_LOSS',
]);

const MEDIUM_SEVERITY_NOTICE_CODES: ReadonlySet<string> = new Set([
  'CONTRACTOR_UNAVAILABLE',
  'CONTRACTOR_BOOKING_FORFEITED',
  'CONTRACTOR_TILLAGE_CONFLICT',
  'TILLAGE_SYSTEM_CONFLICT',
  'FIELD_NOT_TRAFFICABLE',
  'CROP_NOT_MATURE',
  'OVERDUE_ORDER',
  'CROP_SETTLEMENT_FAILED',
  'FUEL_RESERVE_LOW',
  'FUEL_GELLING_RISK',
  'MACHINE_COLD_EXPOSURE',
  'CALIBRATION_STATUS',
  'SPRAYER_UNCALIBRATED',
  'SPRAY_DRIFT_COMPLAINT',
  'PLANTER_UNCALIBRATED',
  'IRRIGATION_UNCALIBRATED',
  'CULTIVATOR_DEPTH_UNCALIBRATED',
  'TYRES_UNCALIBRATED',
  'SALE_REQUIRES_LIEN_RELEASE',
  'ELEVATOR_REJECTED',
  'STRUCTURE_STORM_DAMAGE',
  'ACREAGE_SPOT_CHECK_FAILED',
  'COOP_CAPITAL_CALL_DEFERRED',
  'DEFERRAL_CAP_REACHED',
  'OPERATING_LINE_FROZEN',
  'GENERATOR_LOW_RESERVE',
  'POWER_UNAVAILABLE',
  'GRID_OUTAGE_REPORTED',
  'STORM_GRID_OUTAGE',
  'PROCESSOR_PICKUP_MISSED',
  'OPTION_MARGIN_CALL',
  'CRP_BREACH',
  'LAND_ENTERPRISE_BREACH',
  'CHAIN_WINDOW_CLOSING',
  'POND_WATER_SHORTAGE',
  'POND_MORTALITY',
  'POND_HEALTH_ALERT',
  'POND_OXYGEN_ALERT',
  'POND_DISEASE_ALERT',
  'ESTIMATED_TAX_PAYMENT_DUE',
  'INSURANCE_CLAIM_BLOCKED',
  'INSURANCE_CLAIM_DENIED',
  'DUTY_NO_SHOW',
  'DUTY_LATE',
  'DUTY_UNAVAILABLE',
  'WORKER_QUIT',
  'CRITICAL_TASK_REVIEW_FAILED',
  'MMP_ANNUAL_UPDATE_LATE',
  'MMP_INITIAL_FILING_OVERDUE',
  'MANURE_TURN_LATE',
  'CONSTRUCTION_REVIEW_OVERDUE',
  'CONSTRUCTION_REVIEW_REQUIRED',
  'COLLECTION_MISSED',
  'WASTE_INSPECTION',
  'WEED_PROJECTION',
  'APIARY_HOLD_COUNTDOWN',
  'FLOWER_CAPACITY_READOUT',
  'FLOWER_UNIT_REFUSAL',
  'FORAGE_FEED_BLOCK',
  'FORAGE_FEED_REFUSAL',
  'FORAGE_COMBUSTION',
  'FORAGE_BALE_BLOCKED',
  'HYGIENE_OVERDUE',
  'SPRAY_REQUIRED',
  'AUTOMATION_SERVICE_DUE',
  'AUTOMATION_ASSET_WORN_OUT',
  'AUTOMATION_VENTILATION_IDLE',
  'AUTOMATION_NO_MANURE_STORAGE',
  'AUTOMATION_NO_DRYER',
  'AUTOMATION_DRYER_UNSERVICED',
  'AUTOMATION_NO_DRYER_FUEL',
  'AUTOMATION_FEED_HELD',
  'AUTOMATION_NO_FEED',
  'AUTOMATION_NO_PIVOT',
  'CERTIFICATION_PREMIUM_WITHHELD',
  'CERTIFICATION_SUSPENDED',
  'BUYER_SUSPENDED',
  'TRACEABILITY_INCOMPLETE',
  'RESIDUE_HOLD_ACTIVE',
  'LOT_REFUSED',
  'WARM_TANK',
  'COOLER_FAILURE',
  'TANK_FULL',
  'SPRAY_DRIFT_FALLBACK',
  'EXPIRED_STOCK_APPLIED',
  'WEED_RESISTANCE_STAMPED',
  'WEED_PASS_INJURY',
  'STONE_PICK_POOR_CONDITION',
  'MULCH_POOR_CONDITION',
  'ROLL_WINDOW_CLOSED',
  'LABOUR_FILING_OVERDUE',
  'APIARY_WINTER_LOSS',
  'BEEKEEPER_FALLOUT',
  'CONTRACT_REVIEW_REQUIRED',
  'LEGAL_CONTRACT_REVIEW_BLOCKED',
  'LEGAL_CONTRACT_REVIEW_DOWNGRADED',
  'HONEY_WITHDRAWAL_ACTIVE',
  'EVENT_PEST_OUTBREAK',
  'EVENT_THEFT',
  'EVENT_FORAGE_FAILURE',
  'INFRASTRUCTURE_INSPECTION_DUE',
]);

/** Published severity for a notice code; unlisted codes stay informational. */
export function noticeSeverity(code: string): 'low' | 'medium' | 'high' {
  if (
    HIGH_SEVERITY_NOTICE_CODES.has(code) ||
    code.startsWith('INFRASTRUCTURE_FAILED_')
  ) {
    return 'high';
  }
  if (MEDIUM_SEVERITY_NOTICE_CODES.has(code)) return 'medium';
  return 'low';
}

export interface NoticeEnablingSource {
  readonly id: string;
  readonly message: string;
  readonly severity?: 'low' | 'medium' | 'high' | 'critical';
  readonly code?: string;
  readonly enablingTool?: string;
}

export type NoticeWithEnablingTool<N extends NoticeEnablingSource> = N & {
  readonly enablingTool?: string;
};

// @lat: [[scripts-and-tooling#Scripts and tooling#Static type and module gates#Enabling-tool coverage gate]]
export function resolveEnablingTool(name: string): string {
  return ENABLING_TOOL_NAME_ALIASES[name] ?? name;
}

function mappedNoticeTool(code: string): string | undefined {
  const reference =
    NOTICE_TOOL_BY_CODE[code] ??
    (code.startsWith('INFRASTRUCTURE_FAILED_')
      ? 'repair_infrastructure_asset'
      : undefined);
  if (reference === undefined) return undefined;
  // Validate against the live tool registry, not against the map itself: a
  // self-referential check can never detect a stale or unknown tool name.
  const resolved = resolveEnablingTool(reference);
  return validateRegisteredToolReference(resolved).ok ? resolved : undefined;
}

// @lat: [[providers#Providers#Cross-cutting provider and observation]]
export function noticeEnablingTool(code: string): string | undefined;
// @lat: [[tools#Agent tools#Tool contracts and perception]]
export function noticeEnablingTool<N extends NoticeEnablingSource>(
  notice: N,
): NoticeWithEnablingTool<N>;
export function noticeEnablingTool(
  source: string | NoticeEnablingSource,
): string | undefined | NoticeWithEnablingTool<NoticeEnablingSource> {
  if (typeof source === 'string') return mappedNoticeTool(source);
  const supplied =
    source.enablingTool === undefined
      ? undefined
      : resolveEnablingTool(source.enablingTool);
  const enablingTool =
    (supplied !== undefined && validateRegisteredToolReference(supplied).ok
      ? supplied
      : undefined) ??
    (source.code === undefined ? undefined : mappedNoticeTool(source.code)) ??
    salesAlertEnablingTool(source);
  const { enablingTool: _discarded, ...rest } = source;
  return {
    ...rest,
    ...(source.severity === undefined && source.code !== undefined
      ? { severity: noticeSeverity(source.code) }
      : {}),
    ...(enablingTool === undefined
      ? {}
      : { enablingTool: resolveEnablingTool(enablingTool) }),
  };
}

/**
 * Actionable read/act tool for alerts whose text carries no explicit call hint.
 * Keeps sell-side and valuation notices linked to a discoverable next step.
 */
export function salesAlertEnablingTool(alert: {
  readonly id: string;
}): string | undefined {
  const id = alert.id;
  if (id.startsWith('perennial:')) return 'get_perennial_status';
  if (id.startsWith('value_added:')) return 'get_value_added_status';
  if (id.startsWith('pond:')) {
    return id.endsWith(':harvest_ready')
      ? 'harvest_fish_pond'
      : 'manage_fish_pond';
  }
  // Advisory/projection namespaces always resolve to read tools, never to
  // settlement-posting actions: projections are excluded from settlement.
  if (id.startsWith('weed_projection:')) return 'scout_field';
  if (id.startsWith(DEEP_COMPACTION_CARRYOVER_ID)) return 'get_soil_report';
  if (id.startsWith(COMPACTION_PROJECTION_ID)) return 'get_soil_report';
  if (id.startsWith('apiary_taint:')) return 'manage_bees action=storage';
  if (id.startsWith('apiary_hold:')) {
    return resolveEnablingTool('get_apiary_status');
  }
  if (id.startsWith('fish_outlet_refusal:')) return 'get_food_safety_status';
  if (id.startsWith('forage_feed_block:')) return 'manage_livestock';
  if (id.startsWith('flower_cooler:'))
    return 'manage_storage action=hold_flowers';
  if (id.startsWith('flower_capacity:') || id.startsWith('flower_unit:')) {
    return 'sell_direct';
  }
  if (id.startsWith('dairy:')) return 'manage_livestock';
  if (id.startsWith('calving:') || id.startsWith('herd:')) {
    return 'get_herd_status';
  }
  if (id.startsWith('field:') && id.endsWith(':cover_ready')) {
    return 'terminate_intercrop';
  }
  if (id.startsWith('domain:')) return 'get_action_capacity';
  if (id.startsWith('crew:')) return 'get_task_queue';
  if (id.startsWith('farmplan:')) return 'record_farm_plan';
  if (id.includes('spill') || id.includes('contain')) return 'contain_spill';
  if (id.includes('clamp') || id.startsWith('root:')) {
    return 'configure_root_store';
  }
  if (id.includes('capacity') || id.startsWith('elevator:')) {
    return 'get_elevator_slots';
  }
  if (id.includes('ppe') || id.includes('heat_safety')) return 'buy_ppe';
  if (id.startsWith('shop:due:infrastructure:')) {
    return 'inspect_infrastructure_asset';
  }
  if (id.startsWith('shop:due:') || id.startsWith('shop:service-due:')) {
    return 'schedule_maintenance';
  }
  if (id.startsWith('shop:ready:') || id.startsWith('shop:replacement:')) {
    return 'manage_shop';
  }
  return undefined;
}

const MAX_PENDING_EXPIRY_ALERTS = 4;
const MAX_BLACKLIST_BUYER_ALERTS = 5;
const MAX_ELEVATOR_QUEUE_ALERTS = 5;
const MAX_FORECAST_ALERTS = 5;

function capAlertsByPriority(
  alerts: AlertObservation[],
  limit: number,
): AlertObservation[] {
  return [...alerts]
    .sort(
      (left, right) =>
        alertPriority(left) - alertPriority(right) || byId(left, right),
    )
    .slice(0, limit);
}

function finalizeAlert(alert: AlertObservation): AlertObservation {
  const candidate =
    alert.enablingTool ?? salesAlertEnablingTool(alert) ?? alert.requires;
  const reference =
    candidate === undefined ? undefined : resolveEnablingTool(candidate);
  const enabling =
    reference === undefined
      ? undefined
      : validateRegisteredToolReference(reference);
  const resolved = enabling?.ok === true ? reference : undefined;
  const { enablingTool: _discarded, ...rest } = alert;
  return {
    ...rest,
    severity: alert.severity ?? 'medium',
    ...(resolved === undefined ? {} : { enablingTool: resolved }),
  };
}

const ALERT_SEVERITY_PRIORITY: Readonly<Record<string, number>> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

/** Alert priority. */
export function alertPriority(alert: AlertObservation): number {
  return ALERT_SEVERITY_PRIORITY[alert.severity ?? ''] ?? 4;
}

/**
 * Notice priority on the same severity scale as alerts: a high-severity
 * notice sorts ahead of an informational one before any cap binds.
 */
export function noticePriority(notice: { readonly severity?: string }): number {
  return ALERT_SEVERITY_PRIORITY[notice.severity ?? ''] ?? 4;
}

/**
 * Collapses duplicate alert ids from the fan-in, keeping the highest-severity
 * row and the first row on a severity tie.
 */
export function mergeAlertsById(
  alerts: readonly AlertObservation[],
): AlertObservation[] {
  const merged = new Map<string, AlertObservation>();
  for (const alert of alerts) {
    const existing = merged.get(alert.id);
    if (
      existing === undefined ||
      alertPriority(alert) < alertPriority(existing)
    ) {
      merged.set(alert.id, alert);
    }
  }
  return [...merged.values()];
}

/** Collapses duplicate notice ids from merged persisted and synthetic sources. */
export function mergeNoticesById(
  notices: readonly NoticeObservation[],
): NoticeObservation[] {
  const merged = new Map<string, NoticeObservation>();
  for (const notice of notices) {
    if (!merged.has(notice.id)) merged.set(notice.id, notice);
  }
  return [...merged.values()];
}

/** Orders records by id with code-unit comparison (never locale-sensitive).
 *
 * This ordering reaches observation JSON, prompts, and transcript hashes, so
 * it must be identical on every ICU/locale configuration.
 */
export function byId(
  left: { readonly id: string },
  right: { readonly id: string },
) {
  return compareCodeUnits(left.id, right.id);
}

const ALERT_TOOL_REFERENCE = /([a-z][a-z0-9_]*) action[:=]([a-z][a-z0-9_]*)/g;

function toolWords(value: string): string {
  const words = value.replace(/_/g, ' ');
  return words.length === 0
    ? value
    : `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

/**
 * Player-facing wording for the `tool action:arg` shorthand alert messages
 * embed (e.g. `manage_livestock action:report_disease` -> `Manage livestock:
 * report disease`). The raw reference stays only on `enablingTool`, which the
 * UI parses to open the right dialog.
 */
export function humanizeAlertMessage(message: string): string {
  return message.replace(
    ALERT_TOOL_REFERENCE,
    (_match, tool: string, action: string) =>
      `${toolWords(tool)}: ${action.replace(/_/g, ' ')}`,
  );
}

/** Weather-driven fly and lameness pressure alerts with their resolution tools. */
export function herdPressureAlerts(
  state: FarmState,
  seed?: string,
): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  const resolvedSeed = seed ?? state.configId;
  const clock = state.clock;
  const clockOrdinal = clock.yearIndex * 365 + clock.day;
  const weather = weatherForStateRead({
    seed: resolvedSeed,
    climate: state.climate,
    yearIndex: clock.yearIndex,
    day: clock.day,
  });
  if (weather === undefined) return alerts;
  const flySeason = isFlySeason(weather.tMaxC);
  const wet = weather.precipMm > 3;
  for (const herd of state.livestock) {
    if (flySeason) {
      const controlDay = herd.parasiteProgramme?.flyControlDay;
      const fresh =
        controlDay !== undefined &&
        clockOrdinal - controlDay >= 0 &&
        clockOrdinal - controlDay < FLY_WINDOW_DAYS;
      if (!fresh) {
        alerts.push({
          id: `pressure:fly:${herd.id}`,
          kind: 'event',
          message: `${herd.id} fly season with no fresh fly control (${FLY_WINDOW_DAYS}d window): call manage_livestock action=fly_control`,
          severity: 'medium',
          requires: 'manage_livestock action=fly_control',
          enablingTool: 'manage_livestock action=fly_control',
          data: { herdId: herd.id, flyRiskBand: 'high' },
        });
      }
    }
    const score = lamenessScoreForHerd(herd, clockOrdinal, { wet });
    if (score >= 1) {
      const lastFootbath = footbathOrdinalFor(herd);
      alerts.push({
        id: `pressure:lameness:${herd.id}`,
        kind: 'event',
        message:
          lastFootbath === null
            ? `${herd.id} lameness score ${score}/3 with no recorded footbath: call dip_footbath`
            : `${herd.id} lameness score ${score}/3 (${Math.max(0, clockOrdinal - lastFootbath)}d since footbath): call dip_footbath`,
        severity: score >= 2 ? 'high' : 'medium',
        requires: 'dip_footbath',
        enablingTool: 'dip_footbath',
        data: { herdId: herd.id, lamenessScore: score },
      });
    }
  }
  return alerts;
}

/**
 * Stale-lime alert (F-LP-09): a lime application past the published window
 * with no later soil re-test keeps its ceiling drag; surface it as an alert
 * naming the enabling read/action tools.
 */
export function limeStalenessAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'medium';
  readonly requires: string;
  readonly enablingTool: string;
  readonly data: Record<string, unknown>;
}[] {
  const alerts: {
    readonly id: string;
    readonly kind: 'event';
    readonly message: string;
    readonly severity: 'medium';
    readonly requires: string;
    readonly enablingTool: string;
    readonly data: Record<string, unknown>;
  }[] = [];
  for (const field of state.fields) {
    const lime = field.lime;
    if (lime === undefined || lime.status === 'none') continue;
    const lastTest = latestAvailableSoilTest(field.soilTests, state.clock);
    const staleness = limeStaleStatus({
      status: lime.status,
      ...(lime.appliedYearIndex === undefined
        ? {}
        : { appliedYearIndex: lime.appliedYearIndex }),
      ...(lime.appliedDay === undefined ? {} : { appliedDay: lime.appliedDay }),
      clockYearIndex: state.clock.yearIndex,
      clockDay: state.clock.day,
      ...(lastTest === undefined
        ? {}
        : {
            lastSoilTestYearIndex: lastTest.availableAt.yearIndex,
            lastSoilTestDay: lastTest.availableAt.day,
          }),
    });
    if (!staleness.stale) continue;
    const soilReportTool =
      validateRegisteredToolReference('get_soil_report').tool;
    const applyLimeTool = validateRegisteredToolReference('apply_lime').tool;
    alerts.push({
      id: `lime_stale:${field.id}`,
      kind: 'event',
      message: `${field.id} lime is stale (${staleness.reason}); re-test with soil_test or re-apply lime to restore the pH correction`,
      severity: 'medium',
      requires: 'soil_test',
      enablingTool: soilReportTool,
      data: {
        fieldId: field.id,
        reason: staleness.reason,
        daysSinceApplication: staleness.daysSinceApplication,
        daysUntilStale: staleness.daysUntilStale,
        nextTools: [soilReportTool, applyLimeTool],
      },
    });
  }
  return alerts;
}

/** Quiet-day wake helpers live in realism/zone-observation.ts.
 *
 * Re-exported here so existing observe.ts importers keep working; new code
 * should import the realism module directly.
 */
export {
  criticalWakeAlerts,
  quietDayHint,
  shouldWakeEarlyForAlerts,
  type WakeInterrupt,
} from './realism/zone-observation.ts';
