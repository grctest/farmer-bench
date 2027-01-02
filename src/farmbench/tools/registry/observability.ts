/** Reporting: paginated zone/grid/herd observability and NAV report tools.
 * Surface-only except `variable_rate_apply`, which persists approved per-zone
 * plans for per-zone `fertilise_field`. All lists cap at 25 items; new tools are
 * additive and existing tools keep legacy defaults for omitted params.
 */

import {
  cropCalendarWindow,
  cropHarvestRunDayWindow,
  findCropDefinition,
  isSpecialtyCrop,
} from '../../catalog/crops.ts';
import {
  cropEconomicIndicators,
  provenanceGaps,
} from '../../catalog/economics.ts';
import { evidenceStatusFor } from '../../catalog/evidence-status.ts';
import { seedBlendComponentsForCrop } from '../../catalog/seed-populations.ts';
import {
  daylightHoursForRunDay,
  janDayOfYearFromRunDay,
  runDayFromJanDayOfYear,
} from '../../core/calendar.ts';
import { poundsPerAcreToKilogramsPerHectare } from '../../core/units.ts';
import {
  CHILLING_SOIL_TEMP_C,
  etWaterQualityCounterfactual,
  WINTER_WHEAT_CHILLING_HOURS,
  WINTER_WHEAT_CRITICAL_DAY_HOURS,
  WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
  waterStressKyDiagnostics,
} from '../../engine/agronomy.ts';
import {
  blowoutProbabilityForField,
  nightlyBlowoutRisk,
} from '../../engine/agronomy-field-weather.ts';
import {
  assessHiveSiting,
  hiveSitingLandscape,
} from '../../engine/apiary-quality.ts';
import {
  carryoverPlantBackDays,
  DEFAULT_WEED_SEEDBANK,
  sprayLabelPolicy,
  weedStageFromSeedbank,
} from '../../engine/application-constraints.ts';
import {
  activePollinationContractColonyIds,
  bloomSprayHiveRisk,
  effectiveHivesForField,
  foragingColoniesNearField,
  pollinationHiveDeficit,
  pollinationSensitivity,
  pollinationSensitivityForEffect,
  rentedHivesForField,
  requiredHivesPerAcre,
} from '../../engine/bees.ts';
import { activeBeneficialReleaseView } from '../../engine/beneficials.ts';
import { binDustFireRisk } from '../../engine/bin-entry.ts';
import {
  crpAnnualPaymentCents,
  crpContractYears,
  crpPaymentDay,
  crpRentalCentsPerAcre,
  fsaSignupOpen,
} from '../../engine/calibrated-finance.ts';
import {
  AMES_ANCHOR,
  amesAnchorGapForSeason,
  amesPrecipitationAnchorGapForSeason,
  DEFAULT_ENABLED_EXTREME_PACK,
  LIVE_NORMAL_ANNUAL_PRECIP_MM,
} from '../../engine/calibrated-weather.ts';
import { WARM_NIGHT_CHILL_SHARE } from '../../engine/chill-photoperiod.ts';
import {
  nearestSensitiveNeighbour,
  waterSetbackGate,
} from '../../engine/community.ts';
import { completedFertilizerApplications } from '../../engine/compliance.ts';
import {
  COVER_MIX_SERVICE_CREDIT_MIN_BIOMASS_FRACTION,
  coverMixServiceCreditFraction,
} from '../../engine/cover-mix-credit.ts';
import {
  harvestDelayDays,
  hasOpenContractForCrop,
} from '../../engine/crop-completion.ts';
import { hailReplantRecommendedForStand } from '../../engine/crop-kill-gates.ts';
import { barleyProteinPctFromNitrogen } from '../../engine/crop-nutrients.ts';
import { mechanicalResistanceView } from '../../engine/crop-operations.ts';
import {
  alfalfaStandAgeFactor,
  ambientProduceHoldingConditions,
  grainGradeAfterStorageDays,
  MALTING_PROTEIN_BAND_PCT,
  potatoCurePhase,
  produceHoldingLoss,
  produceHoldingProfileForCrop,
  produceHoldingWindowStatus,
  ROTATION_INTERVAL_YEARS,
  ROTATION_PATHOGEN_HOST_GROUPS,
  rootHoldingWindowStatus,
  rotationPathogenPressure,
  rotationQualityCreditEligibleSuccessor,
  SUGAR_BEET_QUALITY_BANDS,
  soilWaterFraction,
  specialtyCropEconomicsBand,
  sugarBeetQuality,
} from '../../engine/crop-quality.ts';
import {
  crustRiskAdvisoryForField,
  DEFAULT_FROST_DAY,
  describeManagementZoneSeam,
  fieldZoneStands,
  floweringHeatGroup,
  representativeFieldStand,
  stripGuideText,
  ZONE_GDD_TARGETS,
  ZONE_SAFE_MOISTURE_PCT,
} from '../../engine/crop-zones.ts';
import { energyCapacityFactor } from '../../engine/diversified-enterprises.ts';
import {
  aerationEquilibriumMoisturePct,
  aerationStampView,
  dryingFuelRateBand,
  grainHandlingCropIdFor,
  grainStorageRiskReadout,
  lotIsStagedOutdoor,
  maxDryingAirTempCForCrop,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from '../../engine/drying.ts';
import { validateRegisteredToolReference } from '../../engine/enabling-tool-integrity.ts';
import {
  droughtActiveForState,
  HEAT_DOME_REQUIRED_HOT_DAYS,
  heatDomeArmedForYear,
  hotDayStreak,
  isEventActive,
} from '../../engine/events.ts';
import {
  plantingRotationQuality,
  rotationAcceptance,
  rotationDiversityAdvisory,
} from '../../engine/field-history.ts';
import {
  FLOWER_SALE_UNIT,
  isFlowerCropId,
  isFlowerLot,
} from '../../engine/flower-contract.ts';
import {
  herdWithdrawalActive,
  PROVISIONAL_GRAIN_TEMPERATURE_C,
} from '../../engine/food-safety.ts';
import { POTATO_GRADE_DISCOUNTS } from '../../engine/grade-discounts.ts';
import { sproutDamagePctForHarvest } from '../../engine/harvest.ts';
import {
  failedStorageSpoilageFactor,
  flowerCutNextEnablingTool,
  flowerLotCoolingGate,
} from '../../engine/infrastructure-assets.ts';
import { intercropSummaryFor } from '../../engine/intercropping.ts';
import { parcelSaleEstimate } from '../../engine/land-sale.ts';
import { lienSaleStatusForLot } from '../../engine/lender.ts';
import { dairyPerCow } from '../../engine/livestock-cohorts.ts';
import {
  terrainFuelUplift,
  weatherWearMultiplier,
} from '../../engine/machinery.ts';
import {
  cropPotentialNutrientUptakeKgHa,
  cropUptakeBaseline,
  nutrientSufficiencyBand,
  nutrientUptakeProfile,
  prePlantNutrientSufficiency,
} from '../../engine/nutrient-demand.ts';
import {
  phosphorusPotassiumLimeGuidance,
  SMALL_GRAIN_N_CROPS,
  smallGrainNitrogenRecommendation,
} from '../../engine/nutrient-recommendations.ts';
import {
  fertilizerMaxRateLbPerAcre,
  nitrogenApplicationWindows,
  splitNitrogenEfficacy,
} from '../../engine/nutrient-timing.ts';
import {
  type DrainageRetentionReadout,
  type DriftGeometryReadout,
  fieldPondDepthMm,
  fieldRiskProjection,
  fieldTrafficabilityReason,
  floweringProjectionFor,
  flowerOutlookFor,
  harvestExplainView,
  imageryObservation,
  type NectarWindowReadout,
  type PopulationBonusSplitReadout,
  projectEnvironmentalDerived,
  type VernalizationReadout,
} from '../../engine/observe-views.ts';
import {
  drainageAssessmentCents,
  practicePremiumCentsPerAcre,
  seedProductionContractCents,
} from '../../engine/parcel-transfers.ts';
import {
  isPerennialCropId,
  PERENNIAL_PROFILES,
  perennialBlockView,
  perennialQualityFactorForField,
} from '../../engine/perennial-blocks.ts';
import {
  projectResistanceTrajectory,
  sclerotiniaAffectsCrop,
  sclerotiniaDiseasePressure,
} from '../../engine/pests.ts';
import {
  alfalfaForageStageForGdd,
  CALIBRATED_DAILY_GDD,
  COVER_MIX_FULL_BIOMASS_KG_HA,
  type CropStand,
  coverMixBiomassKgHa,
  coverMixGddFraction,
  coverMixStageForStand,
  frostEscapeProjectionFor,
  STAGE_GDD_FRACTIONS,
  stageHoldForStand,
  vernalizationProgress,
  vernalizationSatisfied,
} from '../../engine/phenology.ts';
import {
  crpContractFor,
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  FSA_ENROLMENT_DEADLINE_DAY,
} from '../../engine/programs.ts';
import {
  FROST_BUFFER_C,
  frostBufferC,
  PROTECTED_STRUCTURES,
} from '../../engine/protected-cultivation.ts';
import { microclimateGridCouplingEnabledFor } from '../../engine/run-config.ts';
import {
  type NavBreakdown,
  reconcileNavBreakdown,
  scoringPolicyIdentity,
} from '../../engine/scoring.ts';
import {
  applyErosionSoilDebit,
  coverFractionForField,
  DENITRIFICATION_ONSET_WFPS,
  dailyDenitrificationLossKgHa,
  dailyNitrogenMineralizationKgHa,
  elementalKKgHaToK2OLbPerAcre,
  elementalPKgHaToP2O5LbPerAcre,
  erosionLossKgHaPerYear,
  herbicideCarryoverBand,
  herbicideDaysToSafe,
  hydraulicConductivityMmPerHour,
  infiltrationCapacityMm,
  k2oKgHaToElementalKKgHa,
  nitrateLeachingKgHa,
  nitrogenStress,
  p2o5KgHaToElementalPKgHa,
  phQualityFactor,
  plantAvailableWaterFraction,
  projectWeedSeedbank,
  runoffDepthForEvent,
  runoffForField,
  slopePctForField,
  TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
  TRAFFICABILITY_MAX_WFPS,
  waterFilledPoreSpace,
  waterStress,
  weedSeedbankProjectionBasis,
} from '../../engine/soil.ts';
import {
  compactionSettlementUplift,
  compactionYieldFactor,
  deepCompactionLayerView,
  FRUIT_STONE_SENSITIVE_CROPS,
  stoneBruiseDockagePct,
  stoneBruiseRiskPct,
  stoneCeilingByCrop,
  stoneDamageProbability,
} from '../../engine/soil-grading.ts';
import {
  latestAvailableSoilTest,
  soilTestResultAvailable,
} from '../../engine/soil-test.ts';
import { kgHaToLbAc } from '../../engine/soil-variable-rate.ts';
import {
  GRID_DAY_CLOSE_SAMPLES,
  type GridFieldEntry,
  gridEntryFor,
  zoneStripsForField,
} from '../../engine/spatial/grid-tick.ts';
import { standardCellWeatherFor } from '../../engine/spatial/weather-field.ts';
import {
  N_BURN_RATIO_TRIGGER,
  PK_BURN_MIN_SOIL_KGHA,
  PK_BURN_RATIO_TRIGGER,
  SPRAY_DAMAGE_CAP,
  SPRAY_OVER_RATE_TRIGGER,
  spatialNutrientSprayThresholdTable,
} from '../../engine/spatial-nutrients-spray-health.ts';
import { SPECIALTY_PROGRAMME_TERMS } from '../../engine/specialty-contracts.ts';
import {
  formatSprayStopRule,
  sprayStopBreach,
  weatherForSprayStop,
} from '../../engine/spray-ticket-terms.ts';
import { pollinatorNoticeDaysRemaining } from '../../engine/sprayer-hygiene.ts';
import { HIVE_SITE_KINDS } from '../../engine/state/foundation-seams.ts';
import { detailedNavSync, navSnapshot } from '../../engine/state/nav.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  binPrepSpoilageMultiplier,
  isRootWeightUnit,
  storageAirForDay,
} from '../../engine/storage-logistics.ts';
import { recommendedVarietyForCrop } from '../../engine/strip-trials.ts';
import {
  derivedDrainageGeometry,
  effectiveDrainageCoefficientMmPerDay,
  estimatedDaysToTrafficable,
  waterwaySedimentLossForField,
  yardRunoffObservation,
  yardRunoffStateForFarm,
} from '../../engine/tile-drainage.ts';
import { tillagePolicyFor } from '../../engine/tillage-policy.ts';
import {
  CALIBRATED_PLANTING_WINDOWS,
  CONTRACT_DISCOUNTED_CROPS,
  CONTRACT_FALLBACK_FACTOR,
  CONTRACT_SALE_STRICT_CROPS,
  contractSaleMode,
  contractSettlementMode,
  crustingEmergenceLossFraction,
  finalPlantingDayForCrop,
  floweringHeatRecordedFactor,
  PLANTING_SLOPES,
  REPLANT_TRIGGERS,
  replantFeasibleForDay,
  replantTargetForCrop,
  replantTriggered,
} from '../../engine/timing-curves.ts';
import { canonicalVarietiesForCrop } from '../../engine/varieties.ts';
import {
  droughtSeverityForState,
  fieldWaterBudgetView,
  frostHardinessForCrop,
  frostHardinessIsProvisional,
  isFrostTenderCrop,
} from '../../engine/water-rights.ts';
import {
  convectiveCellForDay,
  convectiveRainCorrelation,
  type dailyWeather,
  fieldLocationFromId,
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  frostPocketOffsetForProfile,
  hailSwathGeometry,
  hailSwathIntensity,
  heatDomeSpellWindow,
  NEUTRAL_RELATIVE_HUMIDITY_PCT,
  publishedFieldWeatherForField,
  weatherForField,
  weatherForStateRead,
} from '../../engine/weather.ts';
import { assessWorkWindow } from '../../engine/work-windows.ts';
import {
  buildZoneAlerts,
  lotNavLines,
  OBS_ERRORS,
  paginate,
  pagingError,
  sensorScopeNote,
  ZONE_ALERT_TYPES,
  zoneFlowerCutReadout,
  zoneGrowingLines,
} from '../../engine/zone-observability.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';
import { sprayResistanceDecision } from './field-work-resistance.ts';
import { observeToolEntries } from './observe.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';
import { storageIntakeRuleReadout } from './storage.ts';
import {
  aquacultureForField,
  establishmentBlockFor,
  irrigationWindowForField,
  predictedHarvestMoistureFor,
  w3ReadToolEntries,
  waterBudgetFor,
} from './w3-read-tools.ts';

const soilReportTool = observeToolEntries.find(
  (entry) => entry.tool.name === 'get_soil_report',
)?.tool;

/**
 * Bounded per-zone rotation readout for observability: the stored zone history
 * plus the acceptance verdict for the crop currently on (or last known on) the
 * zone. Fresh zones return an empty array rather than a fabricated crop.
 */
function zoneRotationReadout(
  zone: {
    readonly cropId?: string;
    readonly cropStand?: { readonly cropId: string };
    readonly priorCropHistory?: readonly {
      readonly cropId: string;
      readonly yearIndex: number;
      readonly yieldPerAcre?: number;
    }[];
  },
  currentYearIndex: number,
): {
  readonly priorCropHistory: readonly {
    readonly cropId: string;
    readonly yearIndex: number;
    readonly yieldPerAcre?: number;
  }[];
  readonly rotationAcceptance: {
    readonly cropId: string;
    readonly accepted: boolean;
    readonly yearsSince: number | null;
    readonly requiredIntervalYears: number;
    readonly consecutiveYears: number;
    readonly reasons: readonly string[];
    readonly penaltyFactor: number;
  } | null;
} {
  const priorCropHistory = (zone.priorCropHistory ?? [])
    .slice(-4)
    .map((entry) => ({
      cropId: entry.cropId,
      yearIndex: entry.yearIndex,
      ...(entry.yieldPerAcre === undefined
        ? {}
        : { yieldPerAcre: entry.yieldPerAcre }),
    }));
  const cropId = zone.cropStand?.cropId ?? zone.cropId;
  if (cropId === undefined || cropId.length === 0) {
    return { priorCropHistory, rotationAcceptance: null };
  }
  const verdict = rotationAcceptance({
    history: priorCropHistory,
    cropId,
    currentYearIndex,
  });
  return {
    priorCropHistory,
    rotationAcceptance: {
      cropId,
      accepted: verdict.accepted,
      yearsSince: verdict.yearsSince,
      requiredIntervalYears: verdict.requiredIntervalYears,
      consecutiveYears: verdict.consecutiveYears,
      reasons: verdict.reasons,
      penaltyFactor: verdict.penaltyFactor,
    },
  };
}

/**
 * Per-field rotation readout: the acceptance verdict for the crop currently on
 * (or last known on) the field, plus the bounded diversity advisory. Purpose:
 * publish the same penalty factor the planting/quality seam prices so the agent
 * does not have to recompute the documented formula; new ground reports a
 * neutral factor with `yearsSince: null`.
 */
function fieldRotationReadout(
  field: FarmState['fields'][number],
  currentYearIndex: number,
): {
  readonly cropId: string | null;
  readonly penaltyFactor: number;
  readonly yearsSince: number | null;
  readonly rotationAcceptance: {
    readonly cropId: string;
    readonly accepted: boolean;
    readonly yearsSince: number | null;
    readonly requiredIntervalYears: number;
    readonly consecutiveYears: number;
    readonly reasons: readonly string[];
    readonly penaltyFactor: number;
  } | null;
  readonly rotationDiversityIndex: number | null;
  readonly rotationDiversityAdvisory: ReturnType<
    typeof rotationDiversityAdvisory
  >;
} {
  const advisory = rotationDiversityAdvisory(field);
  const cropId =
    field.cropStand?.cropId ?? field.fieldHistory?.at(-1)?.cropId ?? null;
  const diversityIndex = advisory.diversityIndex ?? null;
  if (cropId === null) {
    return {
      cropId: null,
      penaltyFactor: 1,
      yearsSince: null,
      rotationAcceptance: null,
      rotationDiversityIndex: diversityIndex,
      rotationDiversityAdvisory: advisory,
    };
  }
  const verdict = rotationAcceptance({
    history: field.fieldHistory,
    cropId,
    currentYearIndex,
  });
  return {
    cropId,
    penaltyFactor: verdict.penaltyFactor,
    yearsSince: verdict.yearsSince,
    rotationAcceptance: {
      cropId,
      accepted: verdict.accepted,
      yearsSince: verdict.yearsSince,
      requiredIntervalYears: verdict.requiredIntervalYears,
      consecutiveYears: verdict.consecutiveYears,
      reasons: verdict.reasons,
      penaltyFactor: verdict.penaltyFactor,
    },
    rotationDiversityIndex: diversityIndex,
    rotationDiversityAdvisory: advisory,
  };
}

/** Read cursor limit. */
function readCursorLimit(input: Record<string, unknown>): {
  cursor: number;
  limit: number;
} {
  const cursor =
    typeof input['cursor'] === 'number'
      ? input['cursor']
      : typeof input['offset'] === 'number'
        ? (input['offset'] as number)
        : 0;
  const limit =
    typeof input['limit'] === 'number' ? (input['limit'] as number) : 25;
  return { cursor, limit };
}

/** Minimal stand shape needed for the vernalization readout. */
type VernalizationStandInput = {
  readonly cropId: string;
  readonly vernalizationIncluded?: boolean;
  readonly vernalizationHours?: number;
  readonly gddAccrued: number;
  readonly gddTarget: number;
  readonly flowerCutting?: CropStand['flowerCutting'];
};

/** True when a stand carries the winter-wheat chilling requirement. */
function isVernalizingStand(
  stand: VernalizationStandInput | undefined,
): boolean {
  return (
    stand !== undefined &&
    (stand.vernalizationIncluded === true || stand.cropId === 'winter_wheat')
  );
}

/** Chilling progress, satisfaction and stage hold shared by every stand read. */
function vernalizationStandReadout(
  stand: VernalizationStandInput | undefined,
): Record<string, unknown> {
  if (stand === undefined || !isVernalizingStand(stand)) return {};
  const hours = stand.vernalizationHours ?? 0;
  const progress = vernalizationProgress(hours, WINTER_WHEAT_CHILLING_HOURS);
  const satisfied = vernalizationSatisfied(hours, WINTER_WHEAT_CHILLING_HOURS);
  const hold = stageHoldForStand(
    {
      vernalizationIncluded: stand.vernalizationIncluded,
      vernalizationHours: stand.vernalizationHours,
      ...(stand.flowerCutting === undefined
        ? {}
        : { flowerCutting: stand.flowerCutting }),
    },
    stand.gddAccrued,
    stand.gddTarget,
    WINTER_WHEAT_CHILLING_HOURS,
  );
  return {
    vernalizationHours: Math.round(hours * 100) / 100,
    vernalizationFraction: progress,
    vernalizationProgress: progress,
    vernalizationSatisfied: satisfied,
    ...(hold === undefined ? {} : { stageHold: hold }),
  };
}

/** Cross-year horizon notice published on every field and zone read. */
function harvestHorizonNoticeForCrop(
  crop: ReturnType<typeof findCropDefinition> | undefined,
): Record<string, unknown> | undefined {
  if (crop === undefined || crop.harvest.kind !== 'date_range') {
    return undefined;
  }
  const window = cropHarvestRunDayWindow(
    crop.harvest.window,
    crop.harvest.year_offset ?? 0,
  );
  if (window.endDay <= 365) return undefined;
  return {
    code: 'HARVEST_OUTSIDE_HORIZON',
    requiredAbsoluteDay: window.endDay,
    enablingTool: 'season --days 730',
  };
}

/** Field list. */
function fieldList(state: FarmState, input: Record<string, unknown>) {
  const rawIds = input['field_ids'] ?? input['fieldIds'];
  const ids: string[] = Array.isArray(rawIds)
    ? rawIds.filter((v): v is string => typeof v === 'string')
    : [];
  const single = stringArgAny(input, 'fieldId', 'field_id');
  const wanted =
    ids.length > 0 ? ids : single.length > 0 ? [single] : undefined;
  return wanted === undefined
    ? state.fields
    : state.fields.filter((field) => wanted.includes(field.id));
}

/**
 * Provisional warm-grain temperature (C) when a lot has no recorded bin
 * temperature. Purpose: the storage-status readout scores each lot on its own
 * grain temperature, falling back to the same 20 C assumption the sale-grade
 * gate and `preSaleStorageRiskView` use, never on the day's air temperature.
 * Shared with the storage registry readout; never declare another copy.
 */
export const PROVISIONAL_WARM_GRAIN_TEMP_C = PROVISIONAL_GRAIN_TEMPERATURE_C;

const getStorageStatus: OrderedToolDefinition = {
  order: 1.4,
  tool: {
    name: 'get_storage_status',
    domain: 'observe',
    action: 'get_storage_status',
    phase: '*',
    description:
      'Read-only per-lot grain storage risk: moisture, wet-holding clock, mycotoxin index, silo heating, next-day spoilage and sample-grade suspicion, plus grade, stored days, storage-loss share and the storage-days ladder projection, and aeration equilibrium moisture from today’s weather. Also publishes root, flower and produce cool-holding lots with their holding window, recorded condition and projected grade.',
    readOnly: true,
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const lotId = stringArgAny(input, 'lotId', 'lot_id');
      const lots =
        lotId.length > 0
          ? state.inventory.filter((lot) => lot.id === lotId)
          : state.inventory;
      if (lotId.length > 0 && lots.length === 0) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId } };
      }
      // One regime-aware weather authority: the storage read must resolve the
      // same day aeration and the observation do, not raw normal-regime weather.
      // Equilibrium uses the same phase air as `manage_storage action=aerate`
      // so the readout and the mutation cannot disagree.
      const weather = weatherForRead(state, context);
      const air = storageAirForDay({}, weather, state.clock.phase);
      const airTemperatureC = air.airTemperatureC;
      const relativeHumidityPct = air.relativeHumidityPct;
      const airSource = air.source;
      const equilibriumMoisturePct = aerationEquilibriumMoisturePct(
        airTemperatureC,
        relativeHumidityPct,
      );
      const storageSensitive = (cropId: string): boolean =>
        context?.catalog === undefined
          ? false
          : (findCropDefinition(context.catalog.crops, cropId)?.flags.includes(
              'storage_sensitive',
            ) ?? false);
      const grainLots = lots.flatMap((lot) => {
        // Produce lots live in cool holding with their own readout below;
        // grain-shaped fields (moisture, wet-holding, mycotoxin) are noise.
        if (lot.storageQuality?.handlingClass === 'produce') return [];
        const recordedTemperature =
          typeof lot.grainTemperatureC === 'number' &&
          Number.isFinite(lot.grainTemperatureC)
            ? lot.grainTemperatureC
            : undefined;
        const grainTemperatureC =
          recordedTemperature ?? PROVISIONAL_WARM_GRAIN_TEMP_C;
        const grainTemperatureSource =
          recordedTemperature === undefined
            ? ('provisional_assumption' as const)
            : ('lot_reading' as const);
        const stagedOutdoor = lotIsStagedOutdoor(lot, state.structures);
        const linkedStructure =
          lot.storageStructureId === undefined
            ? undefined
            : state.structures.find(
                (candidate) => candidate.id === lot.storageStructureId,
              );
        const prepMultiplier =
          stagedOutdoor || linkedStructure === undefined
            ? 1
            : binPrepSpoilageMultiplier(linkedStructure, state.clock) *
              failedStorageSpoilageFactor(state, linkedStructure.id);
        const readout = grainStorageRiskReadout(
          lot,
          grainTemperatureC,
          storageSensitive(lot.productId),
          {
            stagedOutdoor,
            prepMultiplier,
            ...(weather?.precipMm === undefined
              ? {}
              : { rainMm: weather.precipMm }),
            ...(weather?.relativeHumidityPct === undefined
              ? {}
              : { relativeHumidityPct: weather.relativeHumidityPct }),
          },
        );
        const quality = lot.storageQuality;
        const grainSensitive = storageSensitive(lot.productId);
        const storedDays =
          quality?.storedYearIndex === undefined ||
          quality?.storedDay === undefined
            ? null
            : Math.max(
                0,
                (state.clock.yearIndex - quality.storedYearIndex) * 365 +
                  state.clock.day -
                  quality.storedDay,
              );
        return {
          ...readout,
          // Same lien badge every sale outlet enforces: a pledged lot reads as
          // encumbered on the storage readout too.
          lien: lienSaleStatusForLot(state, lot.id),
          // Same dust/fire score the entry gates and observation publish, on
          // the lot's own grain atmosphere when recorded.
          binDustFireRiskIndex: binDustFireRisk(
            lot,
            grainTemperatureC,
            lot.grainHumidityPct ?? relativeHumidityPct,
          ),
          grainTemperatureC,
          grainTemperatureSource,
          grainTemperatureIsEstimate:
            grainTemperatureSource === 'provisional_assumption',
          equilibriumMoisturePct:
            readout.moisturePct === null ? null : equilibriumMoisturePct,
          // Storage-aging readout: current grade, elapsed stored days, the
          // hidden settlement loss share and the ladder projection, so the
          // agent sees the same numbers the Night pass and settlement dock use.
          grade: lot.grade ?? null,
          daysStored: storedDays,
          storageLossPct: quality?.storageLossPct ?? 0,
          storageSensitive: grainSensitive,
          projectedGrade30d:
            storedDays === null || lot.grade === null || lot.grade === undefined
              ? null
              : grainGradeAfterStorageDays(
                  lot.grade,
                  storedDays + 30,
                  grainSensitive,
                ),
          ...aerationStampView(lot, state.clock),
        };
      });
      const rootLots = lots.flatMap((lot) => {
        if (!isRootWeightUnit(lot.unit) || lot.storageQuality === undefined) {
          return [];
        }
        const quality = lot.storageQuality;
        const window = rootHoldingWindowStatus(lot, state.clock);
        const storedYear = quality.storedYearIndex ?? state.clock.yearIndex;
        const storedDay = quality.storedDay ?? state.clock.day;
        return [
          {
            lotId: lot.id,
            lien: lienSaleStatusForLot(state, lot.id),
            cropId: lot.productId,
            structureId: lot.storageStructureId ?? null,
            quantity: lot.quantity,
            unit: lot.unit,
            storability: quality.storability ?? null,
            curingDays: quality.curingDays ?? null,
            storageLossPct: quality.storageLossPct ?? 0,
            holdingTempC: quality.holdingTempC ?? null,
            holdingRhPct: quality.holdingRhPct ?? null,
            ventilationOn: quality.ventilationOn ?? true,
            elapsedHoldingDays: window.elapsedDays,
            holdingWindowDays: window.windowDays,
            holdingWindowMinDays: window.windowMinDays,
            holdingWindowMaxDays: window.windowMaxDays,
            storedYearIndex: storedYear,
            storedDay,
            ...(lot.productId === 'potato'
              ? (() => {
                  const cure = potatoCurePhase({
                    elapsedDays: window.elapsedDays,
                    ...(quality.curingDays === undefined
                      ? {}
                      : { curingDays: quality.curingDays }),
                    ...(quality.holdingTempC === undefined
                      ? {}
                      : { temperatureC: quality.holdingTempC }),
                    ...(quality.holdingRhPct === undefined
                      ? {}
                      : { relativeHumidityPct: quality.holdingRhPct }),
                  });
                  return {
                    curePhase: cure.phase,
                    cureElapsedDays: cure.cureElapsedDays,
                    cureDaysRemaining: cure.cureDaysRemaining,
                    cureTemperatureInBand: cure.temperatureInBand,
                    cureHumidityInBand: cure.humidityInBand,
                    ...(quality.curedAtOrdinal === undefined
                      ? {}
                      : { curedAtOrdinal: quality.curedAtOrdinal }),
                  };
                })()
              : {}),
            ...(window.exceeded
              ? {
                  alert: {
                    code: 'ROOT_HOLDING_WINDOW_EXCEEDED',
                    message:
                      `${lot.productId} lot ${lot.id} held ${window.elapsedDays}d ` +
                      `past its ${window.windowDays}d catalog window`,
                    enablingTool: CONTRACT_DISCOUNTED_CROPS.has(lot.productId)
                      ? 'sign_marketing_contract'
                      : 'sell_spot',
                  },
                }
              : {}),
          },
        ];
      });
      const flowerLots = lots.flatMap((lot) => {
        if (!isFlowerLot(lot)) return [];
        const flower = lot.storageQuality?.flowerQuality;
        const cooling = flowerLotCoolingGate(state, lot);
        const graded = lot as {
          readonly gradedAtYearIndex?: number;
          readonly gradedAtDay?: number;
          readonly gradedShelfLifeDays?: number;
        };
        const gradedShelfLifeDays = graded.gradedShelfLifeDays;
        const gradedDaysRemaining =
          graded.gradedAtYearIndex === undefined ||
          graded.gradedAtDay === undefined ||
          gradedShelfLifeDays === undefined
            ? null
            : Math.max(
                0,
                graded.gradedAtYearIndex * 365 +
                  graded.gradedAtDay +
                  gradedShelfLifeDays -
                  (state.clock.yearIndex * 365 + state.clock.day),
              );
        const currentOrdinal = state.clock.yearIndex * 365 + state.clock.day;
        const storedQuality = lot.storageQuality;
        const nightsHeld =
          storedQuality?.storedYearIndex === undefined ||
          storedQuality.storedDay === undefined
            ? 0
            : Math.max(
                0,
                currentOrdinal -
                  (storedQuality.storedYearIndex * 365 +
                    storedQuality.storedDay),
              );
        const coolingEnablingTool = cooling.ok
          ? 'sell_direct'
          : cooling.data.enablingTool;
        return [
          {
            lotId: lot.id,
            lien: lienSaleStatusForLot(state, lot.id),
            cropId: lot.productId,
            unit: lot.unit === FLOWER_SALE_UNIT ? lot.unit : FLOWER_SALE_UNIT,
            quantity: lot.quantity,
            structureId: lot.storageStructureId ?? null,
            storageStructureId: lot.storageStructureId ?? null,
            nightsHeld,
            holdingMode:
              lot.storageQuality?.holdingMode ??
              (cooling.ok ? cooling.mode : null),
            coolerGate: cooling.ok
              ? {
                  ok: true,
                  mode: cooling.mode,
                  structureId:
                    'structureId' in cooling ? cooling.structureId : null,
                  holdingTempC: cooling.holdingTempC,
                  holdingRhPct: cooling.holdingRhPct,
                  enablingTool: 'sell_direct',
                }
              : {
                  ok: false,
                  code: cooling.code,
                  reason: cooling.data.reason,
                  enablingTool: cooling.data.enablingTool,
                },
            grade: flower?.grade ?? lot.grade ?? null,
            vaseLifeDaysRemaining: flower?.remainingVaseLifeDays ?? null,
            initialVaseLifeDays: flower?.initialVaseLifeDays ?? null,
            turgorPct: flower?.turgorPct ?? null,
            damagePct: flower?.damagePct ?? null,
            holdingTempC: lot.storageQuality?.holdingTempC ?? null,
            holdingRhPct: lot.storageQuality?.holdingRhPct ?? null,
            ...(gradedShelfLifeDays === undefined
              ? {}
              : { gradedShelfLifeDays }),
            ...(gradedDaysRemaining === null ? {} : { gradedDaysRemaining }),
            enablingTool: coolingEnablingTool,
            enablingTools: [
              coolingEnablingTool,
              ...(coolingEnablingTool === 'sell_direct'
                ? ['process_harvest_lot']
                : ['process_harvest_lot', 'sell_direct']),
            ],
          },
        ];
      });
      const produceLots = lots.flatMap((lot) => {
        if (lot.storageQuality?.handlingClass !== 'produce') return [];
        const cropId = lot.storageQuality.cropId ?? lot.productId;
        const profile = produceHoldingProfileForCrop(cropId);
        if (profile === undefined) return [];
        const window = produceHoldingWindowStatus(lot, state.clock);
        if (window === undefined) return [];
        const ambient = ambientProduceHoldingConditions(state, state.clock);
        const produceTemperatureC =
          lot.storageQuality.holdingTempC ?? ambient?.temperatureC;
        const produceRelativeHumidityPct =
          lot.storageQuality.holdingRhPct ?? ambient?.relativeHumidityPct;
        const elapsedHours = window.elapsedDays * 24;
        const outcome = produceHoldingLoss({
          profile,
          holdingHours: elapsedHours,
          ...(produceTemperatureC === undefined
            ? {}
            : { temperatureC: produceTemperatureC }),
          ...(produceRelativeHumidityPct === undefined
            ? {}
            : { relativeHumidityPct: produceRelativeHumidityPct }),
        });
        return [
          {
            lotId: lot.id,
            lien: lienSaleStatusForLot(state, lot.id),
            cropId,
            quantity: lot.quantity,
            unit: lot.unit,
            grade: lot.grade ?? null,
            storageLossPct: lot.storageQuality.storageLossPct ?? 0,
            chillingPct: lot.storageQuality.chillingPct ?? 0,
            holdingTempC: produceTemperatureC ?? null,
            holdingRhPct: produceRelativeHumidityPct ?? null,
            holdingConditionSource:
              lot.storageQuality.holdingTempC !== undefined
                ? ('recorded' as const)
                : ('ambient' as const),
            safeTemperatureC: profile.safe_storage_temperature_c,
            safeRelativeHumidityPct: profile.safe_storage_relative_humidity_pct,
            elapsedHoldingDays: window.elapsedDays,
            elapsedHoldingHours: elapsedHours,
            holdingWindowDays: window.windowDays,
            holdingWindowHours: profile.short_term_holding_hours,
            holdingWindowExceeded: window.exceeded,
            projectedLossPct: Math.round(outcome.lossPct * 10000) / 10000,
            projectedGrade: outcome.grade,
            enablingTool: 'hold_produce',
            ...(window.exceeded
              ? {
                  alert: {
                    code: 'PRODUCE_HOLDING_WINDOW_EXCEEDED',
                    message:
                      `${cropId} lot ${lot.id} held ${window.elapsedDays}d ` +
                      `past its ${window.windowDays}d produce holding window`,
                    enablingTool: 'sell_spot',
                  },
                }
              : {}),
          },
        ];
      });
      return {
        state,
        code: 'OK',
        data: {
          airTemperatureC,
          relativeHumidityPct,
          airSource,
          equilibriumMoisturePct,
          mycotoxinSampleGradeThreshold: SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
          fuelRateBand: dryingFuelRateBand(),
          fuelRateSource: 'calibrated_midpoint',
          ...(state.dryer === undefined
            ? {}
            : {
                dryer: {
                  id: state.dryer.id,
                  capacityBuPerHour: state.dryer.capacityBuPerHour,
                  fuelLitresPerBu: state.dryer.fuelLitresPerBu,
                  fuelRateBand: dryingFuelRateBand(),
                  fuelRateSource: 'calibrated_midpoint',
                  ...(state.dryer.conditionPct === undefined
                    ? {}
                    : { conditionPct: state.dryer.conditionPct }),
                  outOfService: state.dryer.outOfService === true,
                  ...(state.dryer.airTemperatureC === undefined
                    ? {}
                    : { airTemperatureC: state.dryer.airTemperatureC }),
                  ...(state.dryer.fuelGallonsAvailable === undefined
                    ? {}
                    : {
                        fuelGallonsAvailable: state.dryer.fuelGallonsAvailable,
                      }),
                },
              }),
          // The heating estimate is scored on a lot's own grain temperature
          // (P66-M1); when no bin reading is recorded it assumes a warm 25 C
          // and says so. The day's air temperature only sets the aeration
          // equilibrium shown alongside, never the grain a stored lot holds.
          provisionalGrainTemperatureC: PROVISIONAL_WARM_GRAIN_TEMP_C,
          grainTemperatureBasis:
            'lot grainTemperatureC when recorded, else the labelled provisional warm-grain assumption; never air temperature',
          ...(input['grainTemperatureC'] === undefined
            ? {}
            : { ignoredArgs: ['grainTemperatureC'] }),
          lots: grainLots,
          intakeRules: storageIntakeRuleReadout(state),
          rootLots,
          flowerLots,
          produceLots,
          ...(flowerLots.length > 0
            ? {
                flowerEnablingTools: [
                  'manage_storage action=hold_flowers',
                  'manage_storage',
                ],
              }
            : {}),
        },
      };
    },
  },
};

/**
 * Harvest-style delay for a standing crop, derived from persisted quality
 * history rather than a caller label. Purpose: sucrose/tare projections for a
 * standing beet field use the same maturity crossing as harvest settlement.
 * Owner: field observation; Sync: mirrors `crop-completion#harvestDelayDays`.
 */
function standingHarvestDelayDays(
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
  clock: FarmState['clock'],
): number {
  return harvestDelayDays(stand, clock);
}

/**
 * Advisory weed pressure read for one field: persisted seedbank and carryover,
 * same-mode resistance, and a three-season projection. No settlement occurs.
 */
function weedRiskView(
  state: FarmState,
  field: FarmState['fields'][number],
): {
  readonly seedbank: number;
  readonly stage: string;
  readonly carryover: number;
  readonly resistance: number;
  readonly projection: readonly number[];
  readonly projectionBasis: {
    readonly label: string;
    readonly seasons: number;
    readonly escapesPerSeason: number;
    readonly controlsPerSeason: number;
    readonly coverCrop: boolean;
    readonly seasonDays: number;
    readonly modelledDaysPerSeason: number;
    readonly escapeGrowthPerDay: number;
    readonly baselineGrowthPerDay: number;
    readonly controlPerPass: number;
    readonly settlementInput: false;
  };
  /** Persisted mechanical-resistance stamp, when this field carries one. */
  readonly mechanicalResistance?: {
    readonly factor: number;
    readonly mode: 'weeder' | 'hoe';
    readonly sameModeStreak: number;
    readonly orderId: string;
    readonly machineId?: string;
    readonly yearIndex: number;
    readonly day: number;
    readonly efficacyShare: number;
    readonly nextSameModeFactor: number;
    readonly nextSameModeEfficacyShare: number;
    readonly carrier?: {
      readonly fieldId: string;
      readonly factor: number;
      readonly mode: 'weeder' | 'hoe';
      readonly sameModeStreak: number;
      readonly orderId: string;
      readonly yearIndex: number;
      readonly day: number;
      readonly crossFieldUplift: number;
    };
    readonly basis: 'persisted-state';
    readonly enablingTool: 'manage_sprayer clean';
  };
  readonly alerts: readonly {
    readonly code: string;
    readonly detail: string;
    readonly enablingTool: string;
  }[];
  readonly advisory: true;
} {
  const seedbank = field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK;
  const carryover = field.herbicideCarryover ?? 0;
  const resistance = sprayResistanceDecision(state, field.id);
  const alerts: {
    code: string;
    detail: string;
    enablingTool: string;
  }[] = [];
  if (seedbank >= 0.5) {
    alerts.push({
      code: 'WEED_SEEDBANK_HIGH',
      detail: `seedbank ${seedbank.toFixed(2)} reached the ${weedStageFromSeedbank(seedbank)} stage`,
      enablingTool: 'scout_field',
    });
  }
  if (resistance.blocked) {
    alerts.push({
      code: 'WEED_RESISTANCE_LIMIT',
      detail: `same-mode resistance ${resistance.resistance.toFixed(2)} blocks another spray`,
      enablingTool: 'scout_field',
    });
  } else if (resistance.resistance >= 0.5) {
    alerts.push({
      code: 'WEED_RESISTANCE_BUILDING',
      detail: `same-mode resistance ${resistance.resistance.toFixed(2)} is approaching the spray gate`,
      enablingTool: 'scout_field',
    });
  }
  if (carryover >= 0.4) {
    alerts.push({
      code: 'HERBICIDE_CARRYOVER_HIGH',
      detail: `herbicide carryover ${carryover.toFixed(2)} may injure the following crop`,
      enablingTool: 'get_field_status',
    });
  }
  const mechanicalResistance = mechanicalResistanceView(state, field);
  return {
    seedbank,
    stage: weedStageFromSeedbank(seedbank),
    carryover,
    resistance: resistance.resistance,
    projection: projectWeedSeedbank({
      initial: seedbank,
      seasons: 3,
      escapesPerSeason: 1,
      controlsPerSeason: 0,
    }),
    projectionBasis: weedSeedbankProjectionBasis({
      seasons: 3,
      escapesPerSeason: 1,
      controlsPerSeason: 0,
    }),
    ...(mechanicalResistance === undefined ? {} : { mechanicalResistance }),
    alerts,
    advisory: true,
  };
}

/**
 * Pre-event hail threat/swath outlook: daily hail probability, the seeded band
 * centre/width for the next days, and this field's projected swath intensity.
 * Advisory only; the swath is computed from the same `hailSwathGeometry`
 * helper the agronomy tick uses, so the outlook and the hit agree.
 */
function hailOutlookForField(
  state: FarmState,
  field: FarmState['fields'][number],
  seed: string,
  catalog: ToolInvocationContext['catalog'],
): {
  readonly advisory: true;
  readonly eventId: 'hail';
  readonly annualProbability: number;
  readonly nextDayProbability: number;
  readonly locationM: { readonly xM: number; readonly yM: number };
  readonly hailActive: boolean;
  readonly activeSwathIntensity01: number;
  readonly days: readonly {
    readonly day: number;
    readonly windDirectionDeg: number;
    readonly swathWidthM: number;
    readonly bandCentreM: { readonly xM: number; readonly yM: number };
    readonly fieldSwathIntensity01: number;
  }[];
  readonly enablingTool: 'get_weather_forecast';
} {
  const profile = fieldWeatherProfileForField(field);
  const locationM = profile.locationM ?? fieldLocationFromId(field.id);
  const annualProbability =
    catalog?.events.events.find((event) => event.id === 'hail')
      ?.annual_probability ?? 0;
  const currentDay = state.clock.day;
  const days: {
    day: number;
    windDirectionDeg: number;
    swathWidthM: number;
    bandCentreM: { xM: number; yM: number };
    fieldSwathIntensity01: number;
  }[] = [];
  for (let offset = 0; offset < 4; offset += 1) {
    const day = currentDay + offset;
    if (day > 365) break;
    const forecast = forecastWeatherWithConfidence(
      seed,
      day,
      offset,
      currentDay,
      {
        fieldId: field.id,
        profile,
        climate: state.climate,
        yearIndex: state.clock.yearIndex,
      },
    );
    const windDirectionDeg = forecast.point.windDirectionDeg;
    const geometry = hailSwathGeometry({
      seed,
      day,
      windDirectionDeg,
    });
    days.push({
      day,
      windDirectionDeg,
      swathWidthM: geometry.widthM,
      bandCentreM: geometry.centreM,
      fieldSwathIntensity01:
        Math.round(
          hailSwathIntensity({
            seed,
            day,
            fieldId: field.id,
            windDirectionDeg,
            locationM,
          }) * 1000,
        ) / 1000,
    });
  }
  return {
    advisory: true,
    eventId: 'hail',
    annualProbability,
    nextDayProbability: Math.round((annualProbability / 365) * 1e6) / 1e6,
    locationM,
    hailActive: isEventActive(state.events, 'hail', state.clock.ticks),
    activeSwathIntensity01:
      Math.round(
        hailSwathIntensity({
          seed,
          day: currentDay,
          fieldId: field.id,
          locationM,
        }) * 1000,
      ) / 1000,
    days,
    enablingTool: 'get_weather_forecast',
  };
}

/** Bounded day-close receipt for one field (never per-cell arrays). */
function fieldDayCloseView(entry: GridFieldEntry | undefined): unknown {
  const receipt = entry?.lastDayClose ?? null;
  if (receipt === null) return null;
  const round = (value: number): number => Math.round(value * 1000) / 1000;
  return {
    cellsClosed: receipt.cellsClosed,
    channels: receipt.channels.map((channel) => ({
      id: channel.id,
      mean: round(channel.mean),
    })),
    channelsByZone: Object.fromEntries(
      Object.entries(receipt.channelsByZone ?? {}).map(([zoneId, channels]) => [
        zoneId,
        Object.fromEntries(
          Object.entries(channels).map(([id, mean]) => [id, round(mean)]),
        ),
      ]),
    ),
    thermalFallbackCells: receipt.thermalFallbackCells,
    gddWeight: round(receipt.gddWeight),
    zeroGdd: receipt.zeroGdd,
    etMm: round(receipt.etMm),
    precipMm: round(receipt.precipMm),
    sampledCells: receipt.sampledCells
      .slice(0, GRID_DAY_CLOSE_SAMPLES)
      .map((cell) => ({
        cellIndex: cell.cellIndex,
        qDay: round(cell.qDay),
        thermalFallback: cell.thermalFallback,
        channels: Object.fromEntries(
          Object.entries(cell.channels).map(([id, value]) => [
            id,
            round(value),
          ]),
        ),
      })),
  };
}

const getFieldStatus: OrderedToolDefinition = {
  order: 1.5,
  tool: {
    name: 'get_field_status',
    domain: 'observe',
    action: 'get_field_status',
    phase: '*',
    description:
      'Paginated field status with per-zone soil/stand/prescription summary plus establishment factors, water budget/irrigation window, seven-day predicted harvest moisture and pond view when present. Erosion exposure is included on each field row (slopePct, coverPct, runoffPKgHa, runoffKKgHa, erosionLossKgHa, soilLostKgHa); use get_erosion_status for the full erosion/waterway view. weedRisk is advisory only: persisted seedbank/carryover, same-mode resistance and a three-season projection with actionable alerts, never a settlement. Includes locationM, a heatDome arming/active/spell context and an advisory hailOutlook (daily hail probability, seeded swath band centre/width and this field projected swath intensity). Accepts field_ids[]; include_zones adds zone rows (each carrying its own soil block, settled grid `qDay` and bounded `burn` receipt). The field row publishes a `spatial` block with gridEnabled/cellM/zones/perCellBurn plus the settled qDay and burn receipt; use get_burn_thresholds for the numeric thresholds. Cursor pages at 25 items; sensor-covered zones note tighter reads.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const err = pagingError(
        input['cursor'] ?? input['offset'],
        input['limit'],
      );
      if (err !== null) {
        return {
          state,
          code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
          data: {
            reason:
              err === 'BATCH_TOO_LARGE'
                ? 'limit must be <= 25 items per call'
                : 'cursor/limit must be non-negative safe integers',
          },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const includeZones =
        (input['include_zones'] ?? input['includeZones']) !== false;
      const fields = fieldList(state, input);
      const water = waterBudgetFor(state);
      const weather = weatherForRead(state, context);
      const requestedFieldId = stringArgAny(input, 'fieldId', 'field_id');
      const requestedFieldIds = input['fieldIds'] ?? input['field_ids'];
      if (
        (input['field_ids'] !== undefined ||
          input['fieldIds'] !== undefined ||
          requestedFieldId.length > 0) &&
        fields.length === 0
      ) {
        const firstRequestedField =
          requestedFieldId.length > 0
            ? requestedFieldId
            : Array.isArray(requestedFieldIds)
              ? String(requestedFieldIds[0] ?? '')
              : '';
        return {
          state,
          code: 'UNKNOWN_ID',
          data: {
            message: 'unknown field',
            tool: 'get_field_status',
            enablingTool: 'get_fields',
            fieldId: firstRequestedField,
            fields: [],
          },
        };
      }
      const described = describeManagementZoneSeam(state);
      const enabledExtremePack =
        state.climate?.enabledExtremePack ??
        state.runConfig?.enabledExtremePack ??
        DEFAULT_ENABLED_EXTREME_PACK;
      const heatDome = {
        armedThisYear:
          context?.seed !== undefined &&
          heatDomeArmedForYear(
            context.seed,
            state.clock.yearIndex,
            enabledExtremePack,
          ),
        active: isEventActive(state.events, 'heat_dome', state.clock.ticks),
        hotDayStreak:
          context?.seed === undefined
            ? null
            : hotDayStreak(
                context.seed,
                state.climate,
                state.clock.yearIndex,
                state.clock.day,
              ),
        requiredHotDays: HEAT_DOME_REQUIRED_HOT_DAYS,
        spellWindow:
          context?.seed === undefined
            ? null
            : (heatDomeSpellWindow(
                context.seed,
                state.clock.yearIndex,
                enabledExtremePack,
              ) ?? null),
      };
      const droughtActive = droughtActiveForState(state, state.clock);
      const droughtSeverity = droughtActive
        ? droughtSeverityForState(state)
        : 0;
      const rows = fields.map((rawField) => {
        // The default realism farm stores its crop stand on each active zone
        // (`field.zones[].cropStand`), not `field.cropStand`. Shadow the field
        // with a representative zone stand so field-level crop, GDD and heat
        // keys are not reported as fallow.
        const zoneStand = representativeFieldStand(rawField);
        const field =
          rawField.cropStand === undefined && zoneStand !== undefined
            ? {
                ...rawField,
                cropStand: zoneStand,
                gddAccrued: zoneStand.gddAccrued,
              }
            : rawField;
        // Field-level population roll-up from the zone stands. The representative
        // zone stand drives crop/GDD reads, but emergence, target and crusting
        // must not report one zone as the whole field.
        const zoneStandRollup = (() => {
          if (rawField.cropStand !== undefined) return undefined;
          const zoneRows = (rawField.zones ?? []).filter(
            (zone) => zone.cropStand !== undefined,
          );
          if (zoneRows.length === 0) return undefined;
          let emergedSum = 0;
          let emergedAcres = 0;
          let targetSum = 0;
          let targetAcres = 0;
          let crustSeen = false;
          let crustLoss = 0;
          let replantRecommended: boolean | null = null;
          for (const zone of zoneRows) {
            const stand = zone.cropStand;
            if (stand === undefined) continue;
            const acres = zone.acres > 0 ? zone.acres : 1;
            if (stand.emergedPlantsPerAcre !== undefined) {
              emergedSum += stand.emergedPlantsPerAcre * acres;
              emergedAcres += acres;
            }
            const target =
              stand.targetPlantsPerAcre ?? replantTargetForCrop(stand.cropId);
            if (target !== undefined) {
              targetSum += target * acres;
              targetAcres += acres;
            }
            if (stand.crustLossPct !== undefined) {
              crustSeen = true;
              crustLoss = Math.max(crustLoss, stand.crustLossPct);
            }
            if (stand.replantRecommended === true) {
              replantRecommended = true;
            } else if (replantRecommended === null) {
              replantRecommended = false;
            }
          }
          return {
            emergedPlantsPerAcre:
              emergedAcres > 0 ? emergedSum / emergedAcres : null,
            targetPlantsPerAcre:
              targetAcres > 0 ? targetSum / targetAcres : null,
            crustLossPct: crustSeen ? crustLoss : null,
            replantRecommended,
          };
        })();
        const catalogParcel = context?.catalog?.parcels.parcels.find(
          (parcel) => parcel.id === field.parcelId,
        );
        const parcelFeatures = catalogParcel?.features ?? field.parcelFeatures;
        const heldParcel = state.land.parcels.find(
          (parcel) => parcel.parcelId === field.parcelId,
        );
        const detail = described.fields.find(
          (candidateField) => candidateField.fieldId === field.id,
        );
        const pendingZoneTests = (field.soilTests ?? []).filter(
          (test) =>
            test.samplingMode === 'precision_grid' &&
            !soilTestResultAvailable(test, state.clock),
        );
        const prescriptionsPending = pendingZoneTests.length > 0;
        // A pending precision test hides only the prescriptions it covers: a
        // zone-scoped test must not blank every other zone's rows.
        const zonePending = (zoneId: string): boolean =>
          pendingZoneTests.some(
            (test) => test.zoneId === undefined || test.zoneId === zoneId,
          );
        const verifiedZones = new Set(
          (detail?.zones ?? [])
            .filter(
              (zone) => soilVerificationFor(state, field, zone.id).verified,
            )
            .map((zone) => zone.id),
        );
        // Settled grid quality seam for this field: q_day, season mean and the
        // bounded burn receipt are read from `state.gridQuality`, never from
        // the M/A/E tick placeholder `lastGridTickStats`.
        const fieldGridQuality = state.gridQuality?.fields[field.id];
        const fieldGridEntry =
          context?.gridWorld !== undefined && context.seed !== undefined
            ? gridEntryFor(context.seed, field.id, context.gridWorld)
            : undefined;
        const zoneBurn = (zoneId: string): unknown =>
          fieldGridQuality?.burn?.byZone?.[zoneId] ?? null;
        const zones =
          includeZones && !prescriptionsPending
            ? detail?.zones.map((zone) => {
                const liveZone = (rawField.zones ?? []).find(
                  (candidate) => candidate.id === zone.id,
                );
                return {
                  zoneId: zone.id,
                  acres: zone.acres,
                  qDay: fieldGridQuality?.qDayByZone?.[zone.id] ?? null,
                  qDayMin: fieldGridQuality?.qDayMinByZone?.[zone.id] ?? null,
                  qDayMax: fieldGridQuality?.qDayMaxByZone?.[zone.id] ?? null,
                  nutrientQ:
                    fieldGridQuality?.nutrientQByZone?.[zone.id] ?? null,
                  qualityChannels:
                    fieldGridEntry?.lastDayClose?.channelsByZone?.[zone.id] ??
                    null,
                  burn: zoneBurn(zone.id),
                  sprayDamage:
                    (liveZone as { readonly sprayDamage?: number } | undefined)
                      ?.sprayDamage ?? null,
                  applicationLog: Object.values(field.zoneApplicationLogs ?? {})
                    .flat()
                    .filter((entry) => entry.zoneId === zone.id)
                    .slice(-10),
                  cropId:
                    zone.cropStand?.cropId ??
                    zone.cropId ??
                    field.cropStand?.cropId ??
                    null,
                  stage:
                    zone.cropStand?.stage ?? field.cropStand?.stage ?? null,
                  standStatus: liveZone?.standStatus ?? null,
                  plantingDay: liveZone?.plantingDay ?? null,
                  plantingYear: liveZone?.plantingYear ?? null,
                  yieldPotentialPct: zone.yieldPotentialPct,
                  ...zoneRotationReadout(
                    liveZone ?? {
                      ...(zone.cropId === null ? {} : { cropId: zone.cropId }),
                      ...(zone.cropStand === undefined
                        ? {}
                        : { cropStand: zone.cropStand }),
                    },
                    state.clock.yearIndex,
                  ),
                  // A zoned cover_mix stand needs the same biomass, N-credit
                  // potential, stage and termination window a whole-field
                  // stand publishes, or the default zoned opening scenario is
                  // invisible to the agent.
                  ...(() => {
                    const zoneStand = liveZone?.cropStand;
                    if (zoneStand?.cropId !== 'cover_mix') return {};
                    const catalogCrop =
                      context?.catalog === undefined
                        ? undefined
                        : findCropDefinition(
                            context.catalog.crops,
                            'cover_mix',
                          );
                    const biomassKgHa = coverMixBiomassKgHa(zoneStand);
                    const fraction = coverMixGddFraction(zoneStand);
                    const biomassFraction =
                      COVER_MIX_FULL_BIOMASS_KG_HA > 0
                        ? Math.max(
                            0,
                            Math.min(
                              1,
                              biomassKgHa / COVER_MIX_FULL_BIOMASS_KG_HA,
                            ),
                          )
                        : 0;
                    const serviceCentsAc =
                      catalogCrop?.soil_service_credit_cents_ac ?? 0;
                    return {
                      coverMix: {
                        forageKgHa: Math.round(biomassKgHa),
                        biomassFraction:
                          Math.round(biomassFraction * 1000) / 1000,
                        nitrogenCreditPotentialLbAc:
                          Math.round(
                            (catalogCrop?.nitrogen_credit_lb_ac ?? 0) *
                              fraction *
                              100,
                          ) / 100,
                        serviceCreditCents: Math.round(
                          serviceCentsAc *
                            zone.acres *
                            coverMixServiceCreditFraction(
                              biomassFraction,
                              zoneStand.stage,
                            ),
                        ),
                        serviceCreditFullCents: Math.round(
                          serviceCentsAc * zone.acres,
                        ),
                        serviceCreditMinBiomassFraction:
                          COVER_MIX_SERVICE_CREDIT_MIN_BIOMASS_FRACTION,
                        ...(catalogCrop === undefined
                          ? {}
                          : {
                              components:
                                seedBlendComponentsForCrop(catalogCrop),
                            }),
                        stage: coverMixStageForStand(
                          zoneStand,
                          state.clock.day,
                        ),
                        terminationWindow: {
                          season:
                            catalogCrop?.harvest.kind === 'season'
                              ? catalogCrop.harvest.season
                              : 'spring',
                          startDay: 60,
                          endDay: 151,
                        },
                        nextTool: 'terminate_crop',
                        unsellable: true,
                        harvestMeans: 'termination_or_grazing',
                        enablingTool: 'terminate_crop',
                      },
                    };
                  })(),
                  ...(() => {
                    const flowerCut = zoneFlowerCutReadout(
                      state,
                      field,
                      zone.id,
                      zone.cropStand?.flowerCutting,
                    );
                    return flowerCut === undefined
                      ? {}
                      : {
                          flowerCutting: {
                            ...flowerCut,
                            expectedCutsPerYear: flowerCut.expectedCuts,
                          },
                        };
                  })(),
                  soilTempC:
                    Math.round(
                      (field.zoneSoils?.[zone.id] ?? field.soil).temperatureC *
                        10,
                    ) / 10,
                  soil: (() => {
                    const zoneSoil = field.zoneSoils?.[zone.id] ?? field.soil;
                    const zoneCropId =
                      zone.cropStand?.cropId ??
                      field.cropStand?.cropId ??
                      'corn';
                    const zoneProfile =
                      zone.cropStand === undefined
                        ? prePlantNutrientSufficiency({
                            cropId: zoneCropId,
                            soilNitrogenKgHa: zoneSoil.nitrogenKgHa,
                            soilPhosphorusKgHa: zoneSoil.phosphorusKgHa,
                            soilPotassiumKgHa: zoneSoil.potassiumKgHa,
                            soilPh: zoneSoil.ph,
                          })
                        : nutrientUptakeProfile({
                            cropId: zoneCropId,
                            actualUptakeKgHa: {
                              nitrogen:
                                zone.cropStand.soilNutrientUptakeKgHa
                                  ?.nitrogenKgHa ?? 0,
                              phosphorus:
                                zone.cropStand.soilNutrientUptakeKgHa
                                  ?.phosphorusKgHa ?? 0,
                              potassium:
                                zone.cropStand.soilNutrientUptakeKgHa
                                  ?.potassiumKgHa ?? 0,
                            },
                            gddAccrued: zone.cropStand.gddAccrued,
                            gddTarget: zone.cropStand.gddTarget,
                            soilPh: zoneSoil.ph,
                          });
                    return {
                      verified: verifiedZones.has(zone.id),
                      ...(verifiedZones.has(zone.id)
                        ? {
                            nitrogenKgHa:
                              Math.round(zoneSoil.nitrogenKgHa * 10) / 10,
                            phosphorusKgHa:
                              Math.round(zoneSoil.phosphorusKgHa * 10) / 10,
                            potassiumKgHa:
                              Math.round(zoneSoil.potassiumKgHa * 10) / 10,
                            // 2 dp keeps a sub-6.0 pH visible (5.96 must not read 6.0).
                            ph: Math.round(zoneSoil.ph * 100) / 100,
                            organicMatterPct:
                              Math.round(zoneSoil.organicMatterPct * 100) / 100,
                          }
                        : {}),
                      advisoryBands: {
                        ph: phAdvisoryBand(zoneSoil.ph),
                        organicMatter: organicMatterAdvisoryBand(
                          zoneSoil.organicMatterPct,
                        ),
                        water: moistureAdvisoryBand(
                          zoneSoil.waterMm,
                          zoneSoil.fieldCapacityMm,
                          zoneSoil.wiltingPointMm,
                        ),
                      },
                      phQuality:
                        Math.round(phQualityFactor(zoneSoil.ph) * 1000) / 1000,
                      nitrogenSufficiency: nutrientSufficiencyBand(
                        zoneProfile?.rows.find(
                          (row) => row.nutrient === 'nitrogen',
                        )?.uptakeFraction ?? 1,
                        zoneProfile?.phQuality ?? phQualityFactor(zoneSoil.ph),
                        zoneSoil.ph,
                      ),
                      phosphorusSufficiency: nutrientSufficiencyBand(
                        zoneProfile?.rows.find(
                          (row) => row.nutrient === 'phosphorus',
                        )?.uptakeFraction ?? 1,
                        zoneProfile?.phQuality ?? phQualityFactor(zoneSoil.ph),
                        zoneSoil.ph,
                      ),
                      potassiumSufficiency: nutrientSufficiencyBand(
                        zoneProfile?.rows.find(
                          (row) => row.nutrient === 'potassium',
                        )?.uptakeFraction ?? 1,
                        zoneProfile?.phQuality ?? phQualityFactor(zoneSoil.ph),
                        zoneSoil.ph,
                      ),
                    };
                  })(),
                  trafficable: liveZone?.trafficable ?? field.trafficable,
                  ...(field.trafficabilityWrittenTick === undefined
                    ? {}
                    : {
                        trafficableSourceTick: field.trafficabilityWrittenTick,
                      }),
                  ...(zone.cropStand === undefined
                    ? {
                        gddAccrued: null,
                        gddTarget: null,
                        cumulativeQuality: null,
                      }
                    : (() => {
                        const ky = waterStressKyDiagnostics({
                          cropId: zone.cropStand.cropId,
                          stage: zone.cropStand.stage,
                        });
                        return {
                          gddAccrued: Math.round(zone.cropStand.gddAccrued),
                          gddTarget: zone.cropStand.gddTarget,
                          ...(() => {
                            const longDay =
                              zone.cropStand.vernalizationIncluded === true ||
                              zone.cropStand.cropId === 'winter_wheat';
                            return {
                              responseClass: longDay
                                ? ('long_day' as const)
                                : ('day_neutral' as const),
                              ...vernalizationStandReadout(zone.cropStand),
                            };
                          })(),
                          ...(() => {
                            const catalogCrop =
                              context?.catalog === undefined
                                ? undefined
                                : findCropDefinition(
                                    context.catalog.crops,
                                    zone.cropStand.cropId,
                                  );
                            const notice =
                              harvestHorizonNoticeForCrop(catalogCrop);
                            return notice === undefined
                              ? {}
                              : { harvestHorizonNotice: notice };
                          })(),
                          predictedFloweringDay:
                            zone.cropStand.predictedFloweringDay ?? null,
                          floweringHotDays:
                            zone.cropStand.floweringHotDays ?? null,
                          shatterPct: zone.cropStand.shatterPct ?? null,
                          cumulativeQuality: zone.cropStand.cumulativeQuality,
                          waterStressKyStage:
                            zone.cropStand.waterStressKyStage ?? null,
                          etDeficitFactor:
                            zone.cropStand.etDeficitFactor ?? null,
                          waterStressKy: ky.ky,
                          kyStageFallback: ky.kyStageFallback,
                          emergedPlantsPerAcre:
                            zone.cropStand.emergedPlantsPerAcre ?? null,
                          targetPlantsPerAcre:
                            zone.cropStand.targetPlantsPerAcre ??
                            replantTargetForCrop(zone.cropStand.cropId) ??
                            null,
                          crustLossPct: zone.cropStand.crustLossPct ?? null,
                          replantRecommended:
                            zone.cropStand.replantRecommended ?? null,
                          leafWetnessHours:
                            zone.cropStand.leafWetnessHours ?? null,
                          infectionPressure:
                            zone.cropStand.infectionPressure ?? null,
                          blightPressure: zone.cropStand.blightPressure ?? null,
                        };
                      })()),
                  ...(zonePending(zone.id)
                    ? { prescriptionsPending: true }
                    : {}),
                  limeStatus: field.lime?.status ?? 'none',
                };
              })
            : undefined;
        const prescriptions = includeZones
          ? (
              (field.prescriptions ?? []) as readonly {
                readonly id: string;
                readonly zoneId: string;
                readonly productId: string;
                readonly ratePerAcre: number;
                readonly status: string;
              }[]
            )
              .filter((prescription) => !zonePending(prescription.zoneId))
              .map((prescription) => ({ ...prescription }))
          : undefined;
        const sensors = ((
          state.extendedSystems?.infoNetwork as
            | { sensors?: readonly { fieldId: string | null }[] }
            | undefined
        )?.sensors ?? []) as readonly { fieldId: string | null }[];
        // An absent measurement is "not published", not a real zero/cleared
        // flag: null keeps that distinction visible to the agent.
        const notPublishedFieldMetrics = [
          ...(field.cropStand?.soilLostKgHa === undefined
            ? ['soilLostKgHa']
            : []),
          ...((
            zoneStandRollup !== undefined
              ? zoneStandRollup.crustLossPct === null
              : field.cropStand?.crustLossPct === undefined
          )
            ? ['crustLossPct']
            : []),
          ...((
            zoneStandRollup !== undefined
              ? zoneStandRollup.replantRecommended === null
              : field.cropStand?.replantRecommended === undefined
          )
            ? ['replantRecommended']
            : []),
        ];
        const fieldRunoff = runoffForField({
          field,
          precipMm: runoffDepthForEvent({ precipMm: weather?.precipMm ?? 0 }),
        });
        const energySite = (
          state.extendedSystems?.diversified?.energySites ?? []
        ).find((site) => site.fieldId === field.id);
        const energyStructure =
          energySite === undefined
            ? undefined
            : state.structures.find(
                (structure) => structure.id === energySite.id,
              );
        const energyCondition = energyStructure?.condition ?? 100;
        const soilVerification = soilVerificationFor(state, field);
        return {
          fieldId: field.id,
          acres: field.acres,
          forageKgHa: Math.round((field.forageKgHa ?? 0) * 100) / 100,
          ...(field.intercrop === undefined
            ? {}
            : {
                intercrop: intercropSummaryFor(
                  field,
                  state,
                  state.clock,
                  context?.seed ?? 'farmbench',
                ),
                intercropCompanion: field.intercrop.companionId,
              }),
          beneficialReleases: activeBeneficialReleaseView(field, state.clock),
          energyUse: field.energyUse ?? null,
          energySiteId: energySite?.id ?? null,
          energy:
            energySite === undefined
              ? null
              : {
                  technology: energySite.technology,
                  siteId: energySite.id,
                  installedDay: energySite.installedDay,
                  condition: energyCondition,
                  conditionFactor: energyCapacityFactor(energyCondition),
                  enablingTool: 'get_enterprise_status',
                },
          energyEnablingTool:
            field.energyUse === undefined
              ? 'convert_field_to_energy'
              : 'get_enterprise_status',
          microclimate: publishedFieldWeatherForField(field),
          localWeather:
            context?.seed === undefined
              ? null
              : (() => {
                  const local = weatherForField({
                    seed: context.seed,
                    ...(state.climate === undefined
                      ? {}
                      : { climate: state.climate }),
                    yearIndex: state.clock.yearIndex,
                    day: state.clock.day,
                    fieldId: field.id,
                    profile: fieldWeatherProfileForField(field),
                  });
                  return {
                    tMinC: local.tMinC,
                    tMaxC: local.tMaxC,
                    precipMm: local.precipMm,
                    windMs: local.windMs,
                    windDirectionDeg: local.windDirectionDeg,
                    relativeHumidityPct: local.relativeHumidityPct,
                    isWetDay: local.isWetDay ?? null,
                  };
                })(),
          regionalWeather:
            weather === undefined
              ? null
              : {
                  tMinC: weather.tMinC,
                  tMaxC: weather.tMaxC,
                  precipMm: weather.precipMm,
                  windMs: weather.windMs,
                },
          ...(perennialBlockView(state, field) === undefined
            ? {}
            : {
                perennialBlock: perennialBlockView(state, field),
                perennialQualityFactor: perennialQualityFactorForField(
                  state,
                  field,
                  context?.seed,
                ),
              }),
          trafficable: field.trafficable,
          ...(field.trafficabilityWrittenTick === undefined
            ? {}
            : { trafficableSourceTick: field.trafficabilityWrittenTick }),
          residueKgHa: Math.round((field.residueKgHa ?? 0) * 100) / 100,
          phosphorusStratification: field.phosphorusStratification ?? 0.2,
          ...(soilVerification.verified
            ? { soilWaterMm: Math.round(field.soil.waterMm * 10) / 10 }
            : {}),
          soilWaterBand: moistureAdvisoryBand(
            field.soil.waterMm,
            field.soil.fieldCapacityMm,
            field.soil.wiltingPointMm,
          ),
          soilTempC: Math.round(field.soil.temperatureC * 10) / 10,
          soilWater: (() => {
            const slug = field.soil.texture.replaceAll('_', '-');
            const fieldCapacityMm = field.soil.fieldCapacityMm;
            const wiltingPointMm = field.soil.wiltingPointMm;
            return {
              fieldCapacityMm,
              wiltingPointMm,
              availableWaterMm:
                Math.round((fieldCapacityMm - wiltingPointMm) * 10) / 10,
              hydraulicConductivityMmPerHour:
                Math.round(
                  hydraulicConductivityMmPerHour(
                    field.soil.texture,
                    field.soil.organicMatterPct,
                  ) * 1000,
                ) / 1000,
              infiltrationCapacityMmPerHour:
                Math.round(
                  infiltrationCapacityMm(
                    field.soil.texture,
                    field.soil.organicMatterPct,
                  ) * 1000,
                ) / 1000,
              evidence: {
                fieldCapacityMm: evidenceStatusFor(
                  `soil-${slug}-field-capacity-mm`,
                ),
                wiltingPointMm: evidenceStatusFor(
                  `soil-${slug}-wilting-point-mm`,
                ),
                hydraulicConductivityMmPerHour: evidenceStatusFor(
                  `soil-${slug}-hydraulic-conductivity-mm-hr`,
                ),
                infiltrationCapacityMmPerHour: evidenceStatusFor(
                  `soil-${slug}-infiltration-capacity-mm`,
                ),
              },
            };
          })(),
          soil: {
            texture: field.soil.texture,
            verified: soilVerification.verified,
            ...(soilVerification.testId === undefined
              ? {}
              : { verifiedByTestId: soilVerification.testId }),
            ...(soilVerification.verified
              ? {
                  organicMatterPct:
                    Math.round(field.soil.organicMatterPct * 100) / 100,
                  nitrogenKgHa: Math.round(field.soil.nitrogenKgHa * 10) / 10,
                  nitrateNitrogenKgHa:
                    Math.round(
                      (field.soil.nitrateNitrogenKgHa ??
                        field.soil.nitrogenKgHa) * 10,
                    ) / 10,
                  ammoniumNitrogenKgHa:
                    Math.round(field.soil.ammoniumNitrogenKgHa * 10) / 10,
                  activeOrganicNitrogenKgHa:
                    Math.round(field.soil.activeOrganicNitrogenKgHa * 10) / 10,
                  waterFilledPoreSpace:
                    Math.round(
                      (field.soil.lastProcessFlux
                        ?.preDrainWaterFilledPoreSpace ??
                        waterFilledPoreSpace(field.soil)) * 1000,
                    ) / 1000,
                }
              : {}),
            advisoryBands: {
              ph: phAdvisoryBand(field.soil.ph),
              organicMatter: organicMatterAdvisoryBand(
                field.soil.organicMatterPct,
              ),
              water: moistureAdvisoryBand(
                field.soil.waterMm,
                field.soil.fieldCapacityMm,
                field.soil.wiltingPointMm,
              ),
            },
            saturationBand: (() => {
              const wfps =
                field.soil.lastProcessFlux?.preDrainWaterFilledPoreSpace ??
                waterFilledPoreSpace(field.soil);
              return wfps >= 0.8
                ? 'saturated'
                : wfps >= 0.75
                  ? 'wet'
                  : wfps >= 0.35
                    ? 'field capacity'
                    : 'recharging';
            })(),
            ...(() => {
              const pending = (field.soilTests ?? [])
                .filter((test) => !soilTestResultAvailable(test, state.clock))
                .sort(
                  (left, right) =>
                    left.availableAt.yearIndex * 365 +
                    left.availableAt.day -
                    (right.availableAt.yearIndex * 365 + right.availableAt.day),
                )[0];
              return pending === undefined
                ? {}
                : {
                    pendingSoilTest: {
                      testId: pending.id,
                      availableYearIndex: pending.availableAt.yearIndex,
                      availableDay: pending.availableAt.day,
                      ...(pending.zoneId === undefined
                        ? {}
                        : { zoneId: pending.zoneId }),
                    },
                  };
            })(),
            ...(soilVerification.verified
              ? {
                  phosphorusKgHa:
                    Math.round(field.soil.phosphorusKgHa * 10) / 10,
                  potassiumKgHa: Math.round(field.soil.potassiumKgHa * 10) / 10,
                  // 2 dp keeps a sub-6.0 pH visible (5.96 must not read 6.0).
                  ph: Math.round(field.soil.ph * 100) / 100,
                }
              : {}),
            ...(() => {
              const cropId = field.cropStand?.cropId ?? 'corn';
              const profile =
                field.cropStand === undefined
                  ? prePlantNutrientSufficiency({
                      cropId,
                      soilNitrogenKgHa: field.soil.nitrogenKgHa,
                      soilPhosphorusKgHa: field.soil.phosphorusKgHa,
                      soilPotassiumKgHa: field.soil.potassiumKgHa,
                      soilPh: field.soil.ph,
                    })
                  : nutrientUptakeProfile({
                      cropId,
                      actualUptakeKgHa: {
                        nitrogen:
                          field.cropStand.soilNutrientUptakeKgHa
                            ?.nitrogenKgHa ?? 0,
                        phosphorus:
                          field.cropStand.soilNutrientUptakeKgHa
                            ?.phosphorusKgHa ?? 0,
                        potassium:
                          field.cropStand.soilNutrientUptakeKgHa
                            ?.potassiumKgHa ?? 0,
                      },
                      gddAccrued: field.cropStand.gddAccrued,
                      gddTarget: field.cropStand.gddTarget,
                      soilPh: field.soil.ph,
                    });
              const phQuality =
                profile?.phQuality ?? phQualityFactor(field.soil.ph);
              return {
                phQuality: Math.round(phQuality * 1000) / 1000,
                nitrogenSufficiency: nutrientSufficiencyBand(
                  profile?.rows.find((row) => row.nutrient === 'nitrogen')
                    ?.uptakeFraction ?? 1,
                  phQuality,
                  field.soil.ph,
                ),
                phosphorusSufficiency: nutrientSufficiencyBand(
                  profile?.rows.find((row) => row.nutrient === 'phosphorus')
                    ?.uptakeFraction ?? 1,
                  phQuality,
                  field.soil.ph,
                ),
                potassiumSufficiency: nutrientSufficiencyBand(
                  profile?.rows.find((row) => row.nutrient === 'potassium')
                    ?.uptakeFraction ?? 1,
                  phQuality,
                  field.soil.ph,
                ),
                limitingNutrient: profile?.limitingNutrient ?? null,
              };
            })(),
          },
          ...(field.zoneSoils === undefined || !soilVerification.verified
            ? {}
            : {
                zoneSoilsRollup: (() => {
                  const entries = Object.entries(field.zoneSoils ?? {});
                  if (entries.length === 0) return null;
                  let totalAcres = 0;
                  let nitrogen = 0;
                  let phosphorus = 0;
                  let potassium = 0;
                  let ph = 0;
                  for (const [zoneId, zoneSoil] of entries) {
                    const acres =
                      field.zones?.find((zone) => zone.id === zoneId)?.acres ??
                      0;
                    if (acres <= 0) continue;
                    totalAcres += acres;
                    nitrogen += zoneSoil.nitrogenKgHa * acres;
                    phosphorus += zoneSoil.phosphorusKgHa * acres;
                    potassium += zoneSoil.potassiumKgHa * acres;
                    ph += zoneSoil.ph * acres;
                  }
                  if (totalAcres <= 0) return null;
                  return {
                    nitrogenKgHa: Math.round((nitrogen / totalAcres) * 10) / 10,
                    phosphorusKgHa:
                      Math.round((phosphorus / totalAcres) * 10) / 10,
                    potassiumKgHa:
                      Math.round((potassium / totalAcres) * 10) / 10,
                    ph: Math.round((ph / totalAcres) * 100) / 100,
                  };
                })(),
              }),
          soilClass: field.soilClass,
          // Parcel-level acquisition/tenure read: before purchase the catalog
          // price and soil class are visible, after purchase the same row
          // carries the NAV market value and the live sale quote so the field
          // read never hides what the acreage is worth or costs.
          ...(heldParcel === undefined
            ? {}
            : {
                parcel: (() => {
                  const owned = heldParcel.tenure === 'owned';
                  const estimate = parcelSaleEstimate(
                    state,
                    heldParcel,
                    catalogParcel?.purchase_price_cents_per_acre,
                  );
                  const priced =
                    Number.isSafeInteger(estimate.salePriceCents) &&
                    estimate.salePriceCents > 0;
                  return {
                    parcelId: heldParcel.parcelId,
                    acres: heldParcel.acres,
                    soilClass: heldParcel.soilClass,
                    tenure: heldParcel.tenure,
                    ...(heldParcel.marketValueCents === undefined
                      ? {}
                      : { marketValueCents: heldParcel.marketValueCents }),
                    ...(catalogParcel?.purchase_price_cents_per_acre == null
                      ? {}
                      : {
                          purchasePriceCentsPerAcre:
                            catalogParcel.purchase_price_cents_per_acre,
                        }),
                    ...(owned && priced
                      ? {
                          salePriceCents: estimate.salePriceCents,
                          closingCostsCents: estimate.closingCostsCents,
                          netCashCents: estimate.netCashCents,
                          enablingTool: 'sell_land',
                        }
                      : {}),
                  };
                })(),
              }),
          ...(parcelFeatures === undefined || parcelFeatures.length === 0
            ? {}
            : {
                parcelFeatures: [...parcelFeatures],
                // Yard/shed/hopper are descriptive parcel labels; publish the
                // structure each maps to and the tool that inspects or repairs
                // it so a feature is never a dead display-only string.
                parcelFeatureDetails: parcelFeatures.flatMap((feature) => {
                  if (feature === 'home_yard') {
                    return [
                      {
                        feature,
                        label:
                          'home yard: farmstead well and house setback ground',
                        enablingTool: 'get_structure_status',
                        structureId: 'water_system',
                      },
                    ];
                  }
                  if (feature === 'shed') {
                    return [
                      {
                        feature,
                        label: 'machine shed ground (descriptive label)',
                        enablingTool: 'repair_structure',
                        structureId: 'machine_shed',
                      },
                    ];
                  }
                  if (feature === 'hopper') {
                    return [
                      {
                        feature,
                        label: 'hopper grain bin ground (descriptive label)',
                        enablingTool: 'repair_structure',
                        structureId: 'grain_bin_hopper',
                      },
                    ];
                  }
                  return [];
                }),
                ...(parcelFeatures.includes('flood_risk')
                  ? {
                      floodRisk: true,
                      floodRiskNote:
                        'catalog flood_risk parcel: surface water and trafficability deserve a conservative read',
                    }
                  : {}),
                ...(parcelFeatures.includes('program_eligible')
                  ? { programEligible: true }
                  : {}),
                ...(parcelFeatures.includes('erodible')
                  ? {
                      erodible: true,
                      erosionRiskNote:
                        'catalog erodible parcel: steep, low-cover ground loses soil; keep residue or cover and read get_erosion_status',
                    }
                  : {}),
              }),
          // Conservation use (CRP) status: the field read carries the same
          // persisted enrollment and next-step disclosure `get_programs`
          // publishes, so a program-eligible parcel never hides its CRP path.
          conservationUse: (() => {
            const applications = state.programsState?.applications ?? [];
            const enrolled = applications.includes(`crp:${field.parcelId}`);
            const eligible =
              parcelFeatures?.includes('program_eligible') === true;
            const contract = crpContractFor(applications, field.parcelId);
            return {
              program: 'crp',
              eligible,
              enrolled,
              ...(enrolled
                ? {
                    use: 'cover_mix',
                    annualPaymentCents: crpAnnualPaymentCents(field.acres),
                    rentalCentsPerAcre: crpRentalCentsPerAcre(),
                    paymentDay: crpPaymentDay(),
                    contractYears: crpContractYears(),
                    ...(contract === null
                      ? {}
                      : { contractStartYearIndex: contract.startYearIndex }),
                    nextEnablingTool: 'get_programs',
                  }
                : {}),
              ...(eligible && !enrolled
                ? {
                    requiredReportCrop: 'cover_mix',
                    acreageReportDeadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
                    enrolmentDeadlineDay: FSA_ENROLMENT_DEADLINE_DAY,
                    signupOpen:
                      fsaSignupOpen(state.clock.day) ||
                      state.clock.day <= FSA_ENROLMENT_DEADLINE_DAY,
                    nextEnablingTool: 'enroll_crp',
                  }
                : {}),
            };
          })(),
          landRightsAdvisory: {
            advisory: true,
            advisoryOnly: true,
            settlementAuthority: 'none',
            drainageAssessmentCents: drainageAssessmentCents(
              field.drainage?.tileInstalled === true ? field.acres : 0,
            ),
            practicePremiumCents:
              field.tillageSystem === 'no_till' ||
              field.tillageSystem === 'reduced'
                ? practicePremiumCentsPerAcre() * field.acres
                : 0,
            seedProductionContractQuoteCents: seedProductionContractCents(
              Math.round(field.acres * 1000),
            ),
            seedProductionContractEnablingTools: [
              'condition_seed_lot',
              'sell_seed',
            ],
            note: 'published provisional land-rights quotes; advisory only, no ledger posting; certified seed revenue settles through condition_seed_lot then sell_seed',
            noLedgerPosting: true,
          },
          drainage: field.drainage === undefined ? null : { ...field.drainage },
          fieldWaterBudget: fieldWaterBudgetView(state, field),
          weedRisk: weedRiskView(state, field),
          waterFilledPoreSpace:
            Math.round(waterFilledPoreSpace(field.soil) * 1000) / 1000,
          pondDepthMm: Math.round(fieldPondDepthMm(field) * 10) / 10,
          ...(field.drainage?.pondDepthMm === undefined
            ? {}
            : { pondedMm: field.drainage.pondDepthMm }),
          trafficabilityReason: fieldTrafficabilityReason(state, field),
          trafficabilityMaxWfps: TRAFFICABILITY_MAX_WFPS,
          trafficabilityMaxWaterFraction:
            TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
          daysToTrafficable: estimatedDaysToTrafficable(field, state.clock.day),
          workWindow: assessWorkWindow(state, field.trafficable),
          ...(() => {
            const wearContext = {
              waterFraction:
                field.soil.fieldCapacityMm > 0
                  ? field.soil.waterMm / field.soil.fieldCapacityMm
                  : undefined,
              plantAvailableWaterFraction: plantAvailableWaterFraction(
                field.soil,
              ),
              temperatureC: field.soil.temperatureC,
              trafficabilityReason: fieldTrafficabilityReason(state, field),
            };
            const paw = plantAvailableWaterFraction(field.soil);
            const muddy = paw >= TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION;
            return {
              workWearMultiplier: weatherWearMultiplier(wearContext),
              terrainFuelUpliftPct: Math.round(
                terrainFuelUplift(wearContext) * 100,
              ),
              mudRisk: muddy ? 'mud' : 'firm',
              ...(muddy
                ? {
                    dryBeforeWork: true,
                    dryBeforeWorkHint:
                      'wet ground is non-trafficable: wait for drainage, or force with trafficOverride and pay mud wear and fuel',
                  }
                : {}),
            };
          })(),
          ...(() => {
            const cropId = representativeFieldStand(field)?.cropId;
            const stoneLoad = field.stoneLoad ?? 0;
            const afterPick = Math.max(0, Math.min(3, stoneLoad) - 1);
            return {
              stoneLoad,
              stoneCeiling: stoneCeilingByCrop(cropId),
              stoneBruiseRiskPct: stoneBruiseRiskPct(stoneLoad, cropId),
              stoneBruiseDockageShare: stoneBruiseDockagePct(stoneLoad),
              stoneStrikeOddsPct:
                Math.round(stoneDamageProbability(stoneLoad) * 1000) / 10,
              stoneAfterPick: afterPick,
              stoneBruiseRiskAfterPickPct: stoneBruiseRiskPct(
                afterPick,
                cropId,
              ),
              stonePick: {
                enablingTool: 'start_work_order',
                operation: 'stone_pick',
                requiredMachineCapability: 'stone_pick',
                requiredMachineKind: 'stone_picker',
                machineOwned: state.machinery.machines.some(
                  (machine) => machine.equipmentId === 'stone_picker',
                ),
                picksOneLoadClass: true,
              },
            };
          })(),
          ...(field.cropStand !== undefined &&
          FRUIT_STONE_SENSITIVE_CROPS.has(field.cropStand.cropId)
            ? {
                stoneDockageNote:
                  'Hand-picked fruit: stony ground bruises fruit at a gentler 0.6x dock; clean ground carries no stone dock.',
              }
            : {}),
          compaction: field.compaction ?? 0,
          compactionSettlementUplift: compactionSettlementUplift({
            compaction: field.compaction ?? 0,
            waterFilledPoreSpace: plantAvailableWaterFraction(field.soil),
            saturation: field.soil.saturation,
          }),
          // Publish the compaction projection and subsoil state on the status
          // read too, so orientation sees the same yield drag as observation.
          ...(field.compaction === undefined
            ? {}
            : {
                compactionProjection: {
                  compaction: field.compaction,
                  band: (field.compaction >= 0.67
                    ? 'high'
                    : field.compaction >= 0.34
                      ? 'moderate'
                      : 'low') as 'low' | 'moderate' | 'high',
                  yieldFactor:
                    Math.round(compactionYieldFactor(field.compaction) * 1000) /
                    1000,
                  ...(field.lastTillageYearIndex === undefined
                    ? {}
                    : { lastTillageYearIndex: field.lastTillageYearIndex }),
                  ...(field.lastTillageDay === undefined
                    ? {}
                    : { lastTillageDay: field.lastTillageDay }),
                  basis: 'persisted-state' as const,
                  settlementInput: true as const,
                  enablingTool: 'get_soil_report',
                },
              }),
          ...(field.deepCompaction === undefined
            ? {}
            : { deepCompaction: field.deepCompaction }),
          ...(field.rootingDepthCm === undefined
            ? {}
            : { rootingDepthCm: field.rootingDepthCm }),
          deepCompactionLayer: deepCompactionLayerView(field),
          seedbedPrepared: field.seedbedPrepared === true,
          seedbedQuality: field.seedbedQuality ?? 0,
          seedbedCurrentYear:
            field.seedbedPrepared === true &&
            field.seedbedYearIndex === state.clock.yearIndex,
          limeStatus: field.lime?.status ?? 'none',
          rainMmLast24h:
            (field as { rainMmLast24h?: number }).rainMmLast24h ?? 0,
          rainMmLast48h:
            (field as { rainMmLast48h?: number }).rainMmLast48h ?? 0,
          seasonPrecipMm:
            (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
          seasonAnchorGapMm:
            Math.round(
              amesPrecipitationAnchorGapForSeason(
                (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
                state.clock.day,
              ) * 10,
            ) / 10,
          amesAnchorGapMm:
            Math.round(
              amesAnchorGapForSeason(
                (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
                state.clock.day,
              ) * 10,
            ) / 10,
          anchorBasis: 'live-normal-805mm' as const,
          liveNormalAnnualPrecipMm: LIVE_NORMAL_ANNUAL_PRECIP_MM,
          relativeHumidityPct:
            weather?.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT,
          tileInstalled: field.drainage?.tileInstalled ?? false,
          tileBlowout: field.drainage?.tileBlowout ?? false,
          tileConditionPct:
            field.drainage?.tileInstalled === true
              ? Math.round((field.drainage.tileCondition ?? 1) * 100)
              : null,
          effectiveDrainageMmPerDay:
            field.drainage === undefined
              ? 0
              : Math.round(
                  effectiveDrainageCoefficientMmPerDay(
                    field.drainage,
                    state.clock.day,
                  ) * 10,
                ) / 10,
          waterwayConditionPct: Math.round(
            (field.drainage?.waterwayCondition ?? 1) * 100,
          ),
          erosionLossKgHa: fieldErosionExposureKgHa(field),
          erosionBasis:
            field.erosionLossKgHa === undefined
              ? ('estimated' as const)
              : ('persisted' as const),
          soilLostKgHa: field.cropStand?.soilLostKgHa ?? null,
          slopePct: slopePctForField(field),
          coverPct: Math.round(coverFractionForField(field) * 1000) / 1000,
          runoffPKgHa: Math.round(fieldRunoff.phosphorusKgHa * 100) / 100,
          runoffKKgHa: Math.round(fieldRunoff.potassiumKgHa * 100) / 100,
          crustLossPct:
            zoneStandRollup?.crustLossPct ??
            field.cropStand?.crustLossPct ??
            null,
          ...(notPublishedFieldMetrics.length > 0
            ? {
                notPublished: [...notPublishedFieldMetrics],
                source: 'field_state:unpublished' as const,
              }
            : {}),
          emergedPlantsPerAcre:
            zoneStandRollup?.emergedPlantsPerAcre ??
            field.cropStand?.emergedPlantsPerAcre ??
            null,
          targetPlantsPerAcre:
            zoneStandRollup?.targetPlantsPerAcre ??
            field.cropStand?.targetPlantsPerAcre ??
            (field.cropStand === undefined
              ? null
              : (replantTargetForCrop(field.cropStand.cropId) ?? null)),
          replantRecommended:
            zoneStandRollup?.replantRecommended ??
            field.cropStand?.replantRecommended ??
            null,
          leafWetnessHours: field.cropStand?.leafWetnessHours ?? null,
          infectionPressure: field.cropStand?.infectionPressure ?? null,
          // Shared-host rotation pressure and the settled Sclerotinia band are
          // published here so an agent can plan a fungicide before harvest.
          rotationPathogenPressure:
            Math.round(
              rotationPathogenPressure(
                field.fieldHistory,
                field.cropStand?.cropId ?? '',
              ) * 1000,
            ) / 1000,
          sclerotiniaPressure: sclerotiniaAffectsCrop(field.cropStand?.cropId)
            ? Math.round(
                sclerotiniaDiseasePressure({
                  infectionPressure: field.cropStand?.infectionPressure ?? null,
                  leafWetnessHours: field.cropStand?.leafWetnessHours ?? null,
                }) * 1000,
              ) / 1000
            : null,
          hailDamagePct: field.cropStand?.hailDamagePct ?? null,
          hailReplantRecommended: hailReplantRecommendedForStand(
            field.cropStand,
          ),
          locationM:
            fieldWeatherProfileForField(field).locationM ??
            fieldLocationFromId(field.id),
          ...(context?.seed === undefined
            ? {}
            : {
                hailOutlook: hailOutlookForField(
                  state,
                  field,
                  context.seed,
                  context?.catalog,
                ),
              }),
          frostDamagePct: field.cropStand?.frostDamagePct ?? null,
          // Field-resolved settled/forecast night low so a status-only poll
          // surfaces the freeze and its structural buffer (FR-06 / FR-08).
          weatherOutlook: (() => {
            const seed = context?.seed ?? state.runConfig?.weatherSeed;
            if (seed === undefined) return null;
            const settled = weatherForField({
              seed,
              ...(state.climate === undefined
                ? {}
                : { climate: state.climate }),
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
              fieldId: field.id,
              profile: fieldWeatherProfileForField(field),
              ...(weather === undefined ? {} : { regional: weather }),
            });
            const convectiveCell = convectiveCellForDay(seed, state.clock.day);
            const location =
              fieldWeatherProfileForField(field).locationM ??
              fieldLocationFromId(field.id);
            const distanceKm =
              Math.hypot(
                location.xM - convectiveCell.xM,
                location.yM - convectiveCell.yM,
              ) / 1000;
            return {
              fieldId: field.id,
              day: state.clock.day,
              settled: { tMinC: settled.tMinC, tMaxC: settled.tMaxC },
              forecast: { tMinC: settled.tMinC, tMaxC: settled.tMaxC },
              convectiveCellIntensity:
                Math.round(convectiveCell.intensity * 1000) / 1000,
              convectiveCorrelation:
                Math.round(convectiveRainCorrelation(distanceKm) * 1000) / 1000,
              frostBufferC: frostBufferC(field),
              frostHardinessC:
                field.cropStand === undefined
                  ? null
                  : frostHardinessForCrop(field.cropStand.cropId),
              frostTender:
                field.cropStand === undefined
                  ? null
                  : isFrostTenderCrop(field.cropStand.cropId),
              enablingTool: 'get_weather_forecast',
            };
          })(),
          crustRisk: crustRiskAdvisoryForField({
            seed: context?.seed,
            field,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            ...(state.climate === undefined ? {} : { climate: state.climate }),
          }),
          frostBufferC: frostBufferC(field),
          maxFrostBufferC:
            Math.min(
              1,
              (PROTECTED_STRUCTURES.greenhouse.coveredAcres ?? 0) /
                Math.max(1, field.acres),
            ) * FROST_BUFFER_C.greenhouse,
          floweringHotDays: field.cropStand?.floweringHotDays ?? null,
          heatDome,
          droughtSeverity,
          floweringHeatRisk: (() => {
            const stand = field.cropStand;
            if (stand === undefined) return null;
            const group = floweringHeatGroup(stand.cropId);
            if (group === undefined) return null;
            const factor = floweringHeatRecordedFactor(
              group.crop,
              stand.floweringHotDays ?? 0,
            );
            return {
              cropId: stand.cropId,
              stage: stand.stage,
              hotDays: stand.floweringHotDays ?? 0,
              factor: Math.round(factor * 1000) / 1000,
              lossPct: Math.round((1 - factor) * 1000) / 10,
              enablingTool: 'get_field_status',
            };
          })(),
          ...(() => {
            const projection = floweringProjectionFor(
              field,
              state,
              context?.seed,
            );
            if (projection === undefined) {
              return {
                predictedFloweringDay:
                  field.cropStand?.predictedFloweringDay ?? null,
                floweringProjection: null,
              };
            }
            return {
              predictedFloweringDay: projection.predictedFloweringDay,
              floweringProjection: projection,
            };
          })(),
          ...(field.cropStand?.flowerCutting === undefined
            ? {}
            : {
                flowerCutting: {
                  cutsThisYear: field.cropStand.flowerCutting.cutsThisYear,
                  expectedCutsPerYear:
                    field.cropStand.flowerCutting.expectedCutsPerYear,
                  gddToNextCut: Math.max(
                    0,
                    Math.round(
                      (field.cropStand.gddTarget *
                        STAGE_GDD_FRACTIONS.flowering -
                        field.cropStand.gddAccrued) *
                        10,
                    ) / 10,
                  ),
                  enablingTool: flowerCutNextEnablingTool(
                    state,
                    field.cropStand,
                    state.clock.day,
                    state.clock.yearIndex,
                  ),
                },
              }),
          ...(() => {
            const outlook = flowerOutlookFor(state, field);
            return outlook === null ? {} : { flowerOutlook: outlook };
          })(),
          // Projected grain protein is the decisive malting gate, so it rides
          // the primary field read. Persisted N-program protein wins; the
          // fallback derives it from soil N via the published response surface.
          projectedGrainProteinPct: (() => {
            const growsBarley =
              field.cropStand?.cropId === 'barley' ||
              (field.zones ?? []).some(
                (zone) => zone.cropStand?.cropId === 'barley',
              );
            if (!growsBarley) return null;
            const recorded = field.proteinInputs?.proteinPct;
            if (recorded !== undefined) return Math.round(recorded * 100) / 100;
            return barleyProteinPctFromNitrogen({
              nitrogenRateLbAc: field.proteinInputs?.nitrogenRateLbAc ?? 0,
              ...(field.proteinInputs?.nitrogenTiming === undefined
                ? {}
                : { nitrogenTiming: field.proteinInputs.nitrogenTiming }),
              soilNSupplyLbAc: kgHaToLbAc(field.soil.nitrogenKgHa),
            });
          })(),
          projectedGrainProteinHint:
            field.cropStand?.cropId === 'barley' ||
            (field.zones ?? []).some(
              (zone) => zone.cropStand?.cropId === 'barley',
            )
              ? {
                  maltingBandPct: [
                    MALTING_PROTEIN_BAND_PCT.min,
                    MALTING_PROTEIN_BAND_PCT.max,
                  ],
                  enablingTools: ['get_malting_n_guidance', 'fertilise_field'],
                  nitrogenEnablingTools: [
                    'buy_machine',
                    'unlay_machine',
                    'configure_machine',
                    'fertilise_field',
                  ],
                }
              : null,
          ...(() => {
            const stand = field.cropStand;
            if (
              stand === undefined ||
              pollinationSensitivity(stand.cropId) <= 0
            ) {
              return {};
            }
            if (stand.stage !== 'flowering') {
              const plannedHives =
                effectiveHivesForField(state, field.id) +
                rentedHivesForField(
                  state,
                  field.id,
                  state.clock.yearIndex,
                  state.clock.day,
                );
              const plannedRequirement = pollinationHiveDeficit({
                cropId: stand.cropId,
                acres: field.acres,
                effectiveHives: plannedHives,
              });
              const shortfallHives = Math.max(
                0,
                plannedRequirement.requiredHives - plannedHives,
              );
              return {
                pollinationPlanning: {
                  cropId: stand.cropId,
                  stage: stand.stage,
                  predictedFloweringDay: stand.predictedFloweringDay ?? null,
                  requiredHivesPerAcre: plannedRequirement.requiredHivesPerAcre,
                  requiredHives: plannedRequirement.requiredHives,
                  hivesEffective: Math.round(plannedHives * 1000) / 1000,
                  shortfallHives: Math.round(shortfallHives * 1000) / 1000,
                  deficit: plannedRequirement.deficit,
                  note: plannedRequirement.deficit
                    ? 'crop is pollination-sensitive and short of the required hive density: book hives (manage_bees action=offers) before bloom'
                    : 'crop is pollination-sensitive: re-check hive coverage as flowering approaches',
                  enablingTool: 'manage_bees',
                },
              };
            }
            const foragingIds = activePollinationContractColonyIds(
              state.apiaryContracts,
              state.clock.yearIndex,
              state.clock.day,
            );
            const hives =
              effectiveHivesForField(state, field.id, foragingIds) +
              rentedHivesForField(
                state,
                field.id,
                state.clock.yearIndex,
                state.clock.day,
              );
            const factor = stand.qualityHistory.at(-1)?.pollinationFactor ?? 1;
            const roundedFactor = Math.round(factor * 10_000) / 10_000;
            const sprayedAtBloom = state.workOrders.some(
              (order) =>
                order.fieldId === field.id &&
                order.operation === 'spray' &&
                order.status === 'complete' &&
                order.effectData?.kind === 'spray_field' &&
                order.effectData.productId.includes('insecticide'),
            );
            const hiveRequirement = pollinationHiveDeficit({
              cropId: stand.cropId,
              acres: field.acres,
              effectiveHives: hives,
            });
            const hivesRequired = hiveRequirement.requiredHives;
            const hiveRisk = bloomSprayHiveRisk({
              cropId: stand.cropId,
              effectiveHives: hives,
              sprayedAtBloom,
            });
            const deficit = roundedFactor < 1 || hiveRequirement.deficit;
            return {
              pollination: {
                factor: roundedFactor,
                pollinationFactor: roundedFactor,
                shortfallPct: Math.max(
                  0,
                  Math.round((1 - roundedFactor) * 1000) / 10,
                ),
                hivesRequired,
                requiredHivesPerAcre: hiveRequirement.requiredHivesPerAcre,
                hivesEffective: hives,
                bloomSprayHiveRisk: hiveRisk,
                enablingTool:
                  deficit || hiveRisk ? 'manage_bees' : 'spray_field',
              },
              pollinationDeficit: deficit
                ? {
                    code: 'pollination_deficit',
                    cropId: stand.cropId,
                    pollinationFactor: roundedFactor,
                    hivesRequired,
                    hivesEffective: hives,
                    enablingTool: 'manage_bees',
                  }
                : null,
            };
          })(),
          ...(() => {
            const cropId = field.cropStand?.cropId;
            if (
              cropId === undefined ||
              !CONTRACT_DISCOUNTED_CROPS.has(cropId)
            ) {
              return {};
            }
            const hasContract = hasOpenContractForCrop(state, cropId);
            const mode = contractSettlementMode(cropId, hasContract);
            const saleMode = contractSaleMode(cropId, hasContract);
            return {
              contractSettlement: {
                cropId,
                mode,
                fallbackFactor: CONTRACT_FALLBACK_FACTOR,
                note:
                  mode === 'contract'
                    ? 'signed buyer contract earns the full settlement band'
                    : saleMode === 'no_contract'
                      ? 'strict contract crop: an open buyer contract is required before this crop can be lifted or sold; no 0.8x fallback value is booked'
                      : `no open contract: harvest and sale still work at the ${CONTRACT_FALLBACK_FACTOR}x spot/feed fallback, not a hard gate`,
                enablingTool: 'sign_marketing_contract',
              },
            };
          })(),
          ...(() => {
            if (field.plowRequiredNext !== true) return {};
            return {
              plowRequiredAlert: {
                code: 'plow_required_next',
                message:
                  'A compacted pan from the previous root crop must be ploughed before the next plant; a till work order clears the flag and avoids the published yield haircut.',
                enablingTool: 'start_work_order',
                operation: 'till',
              },
            };
          })(),
          ...(() => {
            const stand = field.cropStand;
            const pressure = field.cropQuality?.blightPressure;
            if (
              stand?.cropId !== 'potato' ||
              typeof pressure !== 'number' ||
              pressure < 0.3 ||
              stand.predictedFloweringDay === undefined
            ) {
              return {};
            }
            return {
              blightProtectantWindow: {
                startDay: stand.predictedFloweringDay - 10,
                endDay: stand.predictedFloweringDay + 14,
                blightPressure: pressure,
                enablingTool: 'spray_field',
                note: 'A fungicide completed inside this humid/flowering window protects grade; a missed window downgrades high-pressure lots.',
              },
            };
          })(),
          ...(() => {
            const stand = field.cropStand;
            if (stand === undefined) return {};
            const projection = frostEscapeProjectionFor({
              plantingDay: stand.plantingDay,
              gddTarget: stand.gddTarget,
              frostDay: runDayFromJanDayOfYear(DEFAULT_FROST_DAY),
              frostPocketOffsetC: frostPocketOffsetForProfile(
                fieldWeatherProfileForField(field),
              ),
              mature: stand.stage === 'mature',
            });
            return {
              predictedMaturityDay: projection.predictedMaturityDay,
              frostEscapeMarginDays: projection.frostEscapeMarginDays,
              frostRisk: projection.frostRisk,
            };
          })(),
          ...(field.cropStand?.cropId === 'sorghum' ||
          field.cropStand?.cropId === 'sugar_beet'
            ? (() => {
                const stand = field.cropStand;
                const waterStressIndex =
                  stand.etDeficitFactor === undefined
                    ? waterStress(field.soil)
                    : 1 - stand.etDeficitFactor;
                const nitrogenStressIndex = nitrogenStress(
                  field.soil,
                  cropUptakeBaseline(stand.cropId)?.nitrogenKgHa ?? 0,
                );
                return {
                  waterStress:
                    Math.round(
                      Math.max(0, Math.min(1, waterStressIndex)) * 1000,
                    ) / 1000,
                  nitrogenStress: Math.round(nitrogenStressIndex * 1000) / 1000,
                  daysBehind: Math.max(
                    0,
                    Math.round(
                      (stand.gddTarget - stand.gddAccrued) /
                        CALIBRATED_DAILY_GDD,
                    ),
                  ),
                  nextEnablingTool:
                    nitrogenStressIndex > 0.25
                      ? 'fertilise_field'
                      : waterStressIndex > 0.25
                        ? 'irrigate_field'
                        : null,
                };
              })()
            : {}),
          waterStressKyStage: field.cropStand?.waterStressKyStage ?? null,
          ...(() => {
            const stand = field.cropStand;
            if (stand === undefined) return {};
            const ky = waterStressKyDiagnostics({
              cropId: stand.cropId,
              stage: stand.stage,
            });
            return {
              waterStressKy: ky.ky,
              kyStageFallback: ky.kyStageFallback,
            };
          })(),
          etDeficitFactor: field.cropStand?.etDeficitFactor ?? null,
          ...(() => {
            const stand = field.cropStand;
            if (stand === undefined) return {};
            const et0Mm = weather?.et0Mm ?? 0;
            const deficit = stand.etDeficitFactor;
            return {
              etDemandMm: Math.round(et0Mm * 10) / 10,
              etActualMm:
                deficit === undefined
                  ? null
                  : Math.round(et0Mm * deficit * 1000) / 1000,
              etPotentialMm: et0Mm,
              etDeficitMm:
                deficit === undefined
                  ? null
                  : Math.round(et0Mm * (1 - deficit) * 1000) / 1000,
            };
          })(),
          ...(() => {
            const stand = field.cropStand;
            if (stand === undefined) return {};
            const et0Mm = weather?.et0Mm ?? 0;
            const deficit = stand.etDeficitFactor;
            if (deficit === undefined || et0Mm <= 0) return {};
            const counterfactual = etWaterQualityCounterfactual({
              cropId: stand.cropId,
              stage: stand.stage,
              legacyWaterQuality: 1,
              etActualMm: et0Mm * deficit,
              etPotentialMm: et0Mm,
            });
            return {
              etWaterQualityCounterfactual: {
                rainfedFactor:
                  Math.round(counterfactual.rainfedFactor * 1000) / 1000,
                irrigatedFactor:
                  Math.round(counterfactual.irrigatedFactor * 1000) / 1000,
                ky: counterfactual.ky,
                kyStageFallback: counterfactual.kyStageFallback,
              },
            };
          })(),
          weedSeedbank: field.weedSeedbank ?? null,
          herbicideCarryover: field.herbicideCarryover ?? null,
          herbicideCarryoverBand: herbicideCarryoverBand(
            field.herbicideCarryover ?? 0,
          ),
          herbicidePlantBackDays: carryoverPlantBackDays(
            field.herbicideCarryover ?? 0,
          ),
          herbicideDaysToSafe: herbicideDaysToSafe(
            field.herbicideCarryover ?? 0,
            field.soil.organicMatterPct,
          ),
          sprayApplications: field.sprayApplications ?? 0,
          rei: field.rei === undefined ? null : { ...field.rei },
          tillageSystem: field.tillageSystem ?? null,
          gddAccrued: Math.round(field.gddAccrued),
          gddTarget: field.cropStand?.gddTarget ?? null,
          latitudeDeg: AMES_ANCHOR.latitudeDeg,
          dayLengthHours:
            Math.round(daylightHoursForRunDay(state.clock.day) * 100) / 100,
          solarMjToday: weather?.solarMj ?? null,
          ...(() => {
            const stand = field.cropStand;
            if (stand === undefined) return {};
            const longDay =
              stand.vernalizationIncluded === true ||
              stand.cropId === 'winter_wheat';
            return {
              gddCurve: {
                targetGdd: stand.gddTarget,
                accruedGdd: stand.gddAccrued,
                dailyDemandGdd: CALIBRATED_DAILY_GDD,
                dailyDemandBasis: 'flat-calibrated-rate' as const,
                currentStage: stand.stage,
                stages: (
                  Object.entries(STAGE_GDD_FRACTIONS) as [string, number][]
                ).map(([stage, fraction]) => ({
                  stage,
                  fraction,
                  gdd: Math.round(stand.gddTarget * fraction * 10) / 10,
                })),
              },
              responseClass: longDay
                ? ('long_day' as const)
                : ('day_neutral' as const),
              ...vernalizationStandReadout(stand),
              ...(longDay
                ? {
                    photoperiodFactor:
                      Math.round(
                        Math.max(
                          0,
                          Math.min(
                            1 + WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
                            daylightHoursForRunDay(state.clock.day) /
                              WINTER_WHEAT_CRITICAL_DAY_HOURS,
                          ),
                        ) * 1000,
                      ) / 1000,
                  }
                : {}),
            };
          })(),
          cumulativeQuality: field.cropStand?.cumulativeQuality ?? null,
          shatterPct: field.cropStand?.shatterPct ?? null,
          floweringHeatYieldFactor:
            field.cropStand?.floweringHeatYieldFactor ?? null,
          crop: field.cropStand
            ? {
                id: field.cropStand.cropId,
                stage: field.cropStand.stage,
                ...(finalPlantingDayForCrop(field.cropStand.cropId) === null
                  ? {}
                  : {
                      finalPlantingDay: finalPlantingDayForCrop(
                        field.cropStand.cropId,
                      ),
                    }),
                ...(field.cropStand.varietyId === undefined
                  ? {}
                  : { varietyId: field.cropStand.varietyId }),
              }
            : null,
          ...(fieldZoneStands(rawField).length === 0
            ? {}
            : {
                zoneStands: fieldZoneStands(rawField).map(
                  ({ zoneId, stand }) => ({
                    zoneId,
                    cropId: stand.cropId,
                    stage: stand.stage,
                    gddAccrued: Math.round(stand.gddAccrued),
                    gddTarget: stand.gddTarget,
                    predictedFloweringDay: stand.predictedFloweringDay ?? null,
                    floweringHotDays: stand.floweringHotDays ?? null,
                    shatterPct: stand.shatterPct ?? null,
                    cumulativeQuality: stand.cumulativeQuality,
                  }),
                ),
              }),
          ...(() => {
            const explain = harvestExplainView(field, state, context?.seed);
            return explain === undefined ? {} : { explain };
          })(),
          ...(() => {
            const stand = field.cropStand;
            if (stand?.cropId !== 'sugar_beet') return {};
            const quality = sugarBeetQuality({
              cumulativeQuality: stand.cumulativeQuality,
              soilNitrogenKgHa: field.soil.nitrogenKgHa,
              soilWaterFraction: soilWaterFraction(field),
              daysDelayed: standingHarvestDelayDays(stand, state.clock),
            });
            const observedGdd = stand.qualityHistory
              .map((record) => record.growthGdd ?? 0)
              .filter((gdd) => gdd > 0);
            const dailyGdd =
              observedGdd.length > 0
                ? observedGdd.reduce((total, gdd) => total + gdd, 0) /
                  observedGdd.length
                : CALIBRATED_DAILY_GDD;
            const daysToGdd = (fraction: number): number =>
              Math.max(
                0,
                Math.ceil(
                  (stand.gddTarget * fraction - stand.gddAccrued) /
                    Math.max(0.1, dailyGdd),
                ),
              );
            const projected = {
              sugarContentPct: Math.round(quality.sugarContentPct * 100) / 100,
              tarePct: Math.round(quality.tarePct * 100) / 100,
              grade: quality.grade,
              valueFactor: Math.round(quality.valueFactor * 1000) / 1000,
              rootBulkingStage: 'grain_fill',
              predictedBulkingDay:
                state.clock.day + daysToGdd(STAGE_GDD_FRACTIONS.grain_fill),
              predictedMaturityDay:
                state.clock.day + daysToGdd(STAGE_GDD_FRACTIONS.mature),
            };
            return { ...projected, sugarBeetQuality: projected };
          })(),
          ...(field.cropStand?.cropId === 'alfalfa'
            ? (() => {
                const stand = field.cropStand;
                if (stand === undefined) return {};
                const standAgeYears =
                  state.clock.yearIndex - stand.plantingYear + 1;
                return {
                  standAgeYears,
                  standAgeFactor: alfalfaStandAgeFactor(standAgeYears),
                  expectedCutsPerYear:
                    stand.valuation?.expectedCutsPerYear ?? null,
                  standLifeYears: stand.valuation?.standLifeYears ?? null,
                  cutIndex: stand.cutIndex ?? 0,
                  forageStage:
                    stand.forageStage ??
                    alfalfaForageStageForGdd(
                      stand.gddAccrued,
                      stand.gddTarget,
                      stand.forageDormant ?? state.clock.day >= 330,
                    ),
                };
              })()
            : {}),
          ...(() => {
            const stand = field.cropStand;
            if (stand === undefined || context?.catalog === undefined) {
              return {};
            }
            const catalogCrop = findCropDefinition(
              context.catalog.crops,
              stand.cropId,
            );
            if (catalogCrop === undefined) return {};
            const vernalizing =
              catalogCrop.gdd.vernalization_included === true ||
              stand.vernalizationIncluded === true;
            const satisfied = vernalizationSatisfied(
              stand.vernalizationHours,
              WINTER_WHEAT_CHILLING_HOURS,
            );
            const yearOffsetValue =
              catalogCrop.harvest.kind === 'date_range'
                ? (catalogCrop.harvest.year_offset ?? 0)
                : 0;
            const harvestWindow =
              catalogCrop.harvest.kind === 'date_range'
                ? cropHarvestRunDayWindow(
                    catalogCrop.harvest.window,
                    yearOffsetValue,
                    stand.plantingYear ?? 0,
                  )
                : null;
            const requiresMultiYear =
              catalogCrop.harvest.kind === 'date_range' &&
              cropHarvestRunDayWindow(
                catalogCrop.harvest.window,
                yearOffsetValue,
              ).endDay > 365;
            return {
              ...(vernalizing
                ? {
                    vernalizationProgress:
                      Math.round(
                        vernalizationProgress(
                          stand.vernalizationHours ?? 0,
                          WINTER_WHEAT_CHILLING_HOURS,
                        ) * 1000,
                      ) / 1000,
                    vernalizationSatisfied: satisfied,
                    ...(satisfied
                      ? {}
                      : {
                          vernalizationEnablingTool: 'get_field_status',
                          vernalizationDiagnosis:
                            'stand has not accumulated the catalog chilling requirement; GDD stays gated until a cold night accrues the remaining hours',
                        }),
                  }
                : {}),
              ...(harvestWindow === null
                ? {}
                : {
                    harvestWindowRunDays: harvestWindow,
                    yearOffset: yearOffsetValue,
                    requiresMultiYear,
                    yieldCeiling: catalogCrop.yield_ceiling,
                    ...(requiresMultiYear
                      ? {
                          harvestHorizonNotice: {
                            code: 'HARVEST_OUTSIDE_HORIZON',
                            requiredAbsoluteDay: harvestWindow.endDay,
                            enablingTool: 'season --days 730',
                          },
                        }
                      : {}),
                  }),
            };
          })(),
          ...(() => {
            const standCropId = field.cropStand?.cropId;
            if (standCropId !== 'winter_wheat' && standCropId !== 'soybean') {
              return {};
            }
            const predicted = predictedHarvestMoistureFor(
              state,
              field,
              context,
            );
            if (predicted === null) return {};
            const sproutRiskPct = sproutDamagePctForHarvest({
              moisturePct: predicted.pct,
            });
            return {
              sproutRiskPct,
              ...(sproutRiskPct > 0
                ? { sproutRiskEnablingTool: 'manage_harvest' }
                : {}),
            };
          })(),
          blightPressure: field.cropQuality?.blightPressure ?? null,
          ...(field.cropQuality?.peakBlightPressure === undefined
            ? {}
            : { peakBlightPressure: field.cropQuality.peakBlightPressure }),
          ...(field.cropQuality?.peakBlightDay === undefined
            ? {}
            : { peakBlightDay: field.cropQuality.peakBlightDay }),
          cropQuality:
            field.cropQuality === undefined ? null : { ...field.cropQuality },
          fieldHistory: (field.fieldHistory ?? []).slice(-4).map((entry) => ({
            cropId: entry.cropId,
            yearIndex: entry.yearIndex,
            ...(entry.yieldPerAcre === undefined
              ? {}
              : { yieldPerAcre: entry.yieldPerAcre }),
          })),
          // Advisory acceptance factor for the stand's crop, published before
          // the next planting so rotation pressure is visible (not applied twice).
          ...(field.cropStand?.cropId === undefined
            ? {}
            : {
                rotationQualityFactor:
                  Math.round(
                    plantingRotationQuality(
                      field,
                      field.cropStand.cropId,
                      state.clock.yearIndex,
                    ) * 1000,
                  ) / 1000,
              }),
          rotation: fieldRotationReadout(field, state.clock.yearIndex),
          ...(() => {
            const stand = field.cropStand;
            if (stand?.cropId !== 'cover_mix') return {};
            const catalogCrop =
              context?.catalog === undefined
                ? undefined
                : findCropDefinition(context.catalog.crops, 'cover_mix');
            const biomassKgHa = field.forageKgHa ?? coverMixBiomassKgHa(stand);
            const fraction = coverMixGddFraction(stand);
            const creditLbAc =
              (catalogCrop?.nitrogen_credit_lb_ac ?? 0) * fraction;
            const biomassFraction =
              COVER_MIX_FULL_BIOMASS_KG_HA > 0
                ? Math.max(
                    0,
                    Math.min(1, biomassKgHa / COVER_MIX_FULL_BIOMASS_KG_HA),
                  )
                : 0;
            const serviceCentsAc =
              catalogCrop?.soil_service_credit_cents_ac ?? 0;
            return {
              coverMix: {
                forageKgHa: Math.round(biomassKgHa),
                biomassFraction: Math.round(biomassFraction * 1000) / 1000,
                nitrogenCreditPotentialLbAc: Math.round(creditLbAc * 100) / 100,
                serviceCreditCents: Math.round(
                  serviceCentsAc *
                    field.acres *
                    coverMixServiceCreditFraction(biomassFraction, stand.stage),
                ),
                serviceCreditFullCents: Math.round(
                  serviceCentsAc * field.acres,
                ),
                serviceCreditMinBiomassFraction:
                  COVER_MIX_SERVICE_CREDIT_MIN_BIOMASS_FRACTION,
                ...(catalogCrop === undefined
                  ? {}
                  : {
                      components: seedBlendComponentsForCrop(catalogCrop),
                    }),
                stage: coverMixStageForStand(stand, state.clock.day),
                terminationWindow: {
                  season:
                    catalogCrop?.harvest.kind === 'season'
                      ? catalogCrop.harvest.season
                      : 'spring',
                  startDay: 60,
                  endDay: 151,
                },
                nextTool: 'terminate_crop',
                unsellable: true,
                harvestMeans: 'termination_or_grazing',
                economicLoop: 'soil_service_credit_plus_next_crop_credit',
                enablingTool: 'terminate_crop',
                ...(field.serviceCreditPostedYearIndex === undefined
                  ? {}
                  : {
                      serviceCreditPostedYearIndex:
                        field.serviceCreditPostedYearIndex,
                    }),
              },
            };
          })(),
          plowRequiredNext: field.plowRequiredNext === true,
          fieldRisk: fieldRiskProjection(state, field, context?.catalog),
          zoneCount: prescriptionsPending ? 0 : (detail?.zoneCount ?? 0),
          headlandAcres: prescriptionsPending
            ? field.acres
            : Math.round(
                Math.max(
                  0,
                  field.acres -
                    (detail?.zones.reduce((sum, zone) => sum + zone.acres, 0) ??
                      0),
                ) * 100,
              ) / 100,
          ...(zones === undefined ? {} : { zones }),
          spatial: {
            gridEnabled:
              field.gridRef !== undefined && field.zones !== undefined,
            cellM: field.gridRef?.cellM ?? null,
            zones: field.zones?.length ?? 0,
            perCellBurn:
              field.gridRef !== undefined && field.zones !== undefined,
            qDay: fieldGridQuality?.qDay ?? null,
            qDayByZone: fieldGridQuality?.qDayByZone ?? {},
            qDayMinByZone: fieldGridQuality?.qDayMinByZone ?? null,
            qDayMaxByZone: fieldGridQuality?.qDayMaxByZone ?? null,
            nutrientQByZone: fieldGridQuality?.nutrientQByZone ?? null,
            seasonQDay: fieldGridQuality?.seasonQDay ?? null,
            seasonQDayByZone: fieldGridQuality?.seasonQDayByZone ?? {},
            burn: fieldGridQuality?.burn ?? null,
            dayClose: fieldDayCloseView(fieldGridEntry),
            enablingTool: 'get_burn_thresholds',
          },
          ...(zones === undefined
            ? {}
            : {
                actionGates: {
                  workWindow: assessWorkWindow(state, field.trafficable),
                  machinesLaidUp: state.machinery.machines
                    .filter(
                      (machine) =>
                        machine.laidUp === true &&
                        machine.layUpYearIndex === state.clock.yearIndex,
                    )
                    .map((machine) => machine.machineId),
                  unlayEnablingTool: 'unlay_machine',
                  workWindowEnablingTool: 'manage_work_windows',
                },
              }),
          ...(prescriptions === undefined ? {} : { prescriptions }),
          ...(prescriptionsPending ? { prescriptionsPending: true } : {}),
          sensor: sensorScopeNote(sensors, field.id).note,
          ...imageryObservation(state, field, state.clock),
          waterBudget: water,
          irrigationWindow: irrigationWindowForField(field),
          ...(() => {
            const establishment = establishmentBlockFor(
              field,
              context?.catalog,
            );
            return establishment === null ? {} : { establishment };
          })(),
          ...(() => {
            const predicted = predictedHarvestMoistureFor(
              state,
              field,
              context,
            );
            return predicted === null
              ? {}
              : { predictedHarvestMoisture: predicted };
          })(),
          ...(() => {
            const pond = aquacultureForField(state, field);
            return pond === null ? {} : { aquaculture: pond };
          })(),
          hiveSiting: hiveSitingForField(state, field),
          ...derivedForField(state, field, weather),
        };
      });
      const page = paginate(rows, cursor, limit);
      return {
        state,
        code: 'OK',
        data: {
          fields: page.rows,
          total: page.total,
          nextCursor: page.nextCursor,
          sprayLabelPolicy: sprayLabelPolicy(
            state.runConfig?.labelPolicy ?? 'standard',
          ),
        },
      };
    },
  },
};

const getZoneDetail: OrderedToolDefinition = {
  order: 1.6,
  tool: {
    name: 'get_zone_detail',
    domain: 'observe',
    action: 'get_zone_detail',
    phase: '*',
    description:
      'Paginated per-zone detail: soil/stand/prescription/progress plus sensor scope. zoneId required; fieldId scopes the lookup. Cells page at 25.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const err = pagingError(
        input['cursor'] ?? input['offset'],
        input['limit'],
      );
      if (err !== null) {
        return {
          state,
          code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
          data: { reason: 'cursor/limit invalid or limit > 25' },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const zoneId = stringArgAny(input, 'zoneId', 'zone_id');
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      if (zoneId.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'zoneId', reason: 'zoneId is required' },
        };
      }
      const fields =
        fieldId.length > 0
          ? state.fields.filter((field) => field.id === fieldId)
          : state.fields;
      if (fieldId.length > 0 && fields.length === 0) {
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      }
      if (fieldId.length === 0) {
        // Zone ids are only field-scoped; refuse to guess between fields.
        const matchingFieldIds = fields
          .filter((field) =>
            (field.zones ?? field.managementZones ?? []).some(
              (zone) => zone.id === zoneId,
            ),
          )
          .map((field) => field.id);
        if (matchingFieldIds.length > 1) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              zoneId,
              reason: 'zoneId is field-scoped and matches several fields',
              candidateFieldIds: matchingFieldIds,
            },
          };
        }
      }
      let pendingZone:
        | {
            readonly fieldId: string;
            readonly availableAt: {
              readonly yearIndex: number;
              readonly day: number;
            };
          }
        | undefined;
      for (const field of fields) {
        const pendingTests = (field.soilTests ?? []).filter(
          (test) =>
            test.samplingMode === 'precision_grid' &&
            !soilTestResultAvailable(test, state.clock),
        );
        const pendingTest = pendingTests[0];
        const availableZones =
          field.zones ??
          (pendingTest === undefined ? field.managementZones : undefined) ??
          [];
        const zones = availableZones as readonly {
          readonly id: string;
          readonly acres: number;
          readonly cropId?: string;
          readonly priorCropHistory?: readonly {
            readonly cropId: string;
            readonly yearIndex: number;
            readonly yieldPerAcre?: number;
          }[];
          readonly cropStand?: {
            readonly cropId: string;
            readonly stage: string;
            readonly gddAccrued: number;
            readonly gddTarget: number;
            readonly vernalizationIncluded?: boolean;
            readonly vernalizationHours?: number;
            readonly flowerCutting?: CropStand['flowerCutting'];
            readonly soilNutrientUptakeKgHa?: {
              readonly nitrogenKgHa: number;
              readonly phosphorusKgHa: number;
              readonly potassiumKgHa: number;
            };
            readonly predictedFloweringDay?: number;
            readonly floweringHotDays?: number;
            readonly shatterPct?: number;
            readonly cumulativeQuality: number;
            readonly waterStressKyStage?: string;
            readonly etDeficitFactor?: number;
            readonly leafWetnessHours?: number;
            readonly infectionPressure?: number;
            readonly blightPressure?: number;
          };
          readonly yieldPotentialPct?: number;
          readonly standStatus?: 'active' | 'failed' | 'terminated' | 'fallow';
          readonly plantingDay?: number;
          readonly plantingYear?: number;
          readonly pestLevel?: number;
          readonly diseaseLevel?: number;
          readonly lastScoutedYearIndex?: number;
          readonly lastScoutedDay?: number;
          readonly progress?: Readonly<Record<string, number>>;
        }[];
        const pendingGridZone = pendingTests.find(
          (test) =>
            test.pendingManagementZones?.some(
              (candidate) => candidate.id === zoneId,
            ) === true,
        );
        if (pendingGridZone !== undefined) {
          pendingZone = {
            fieldId: field.id,
            availableAt: { ...pendingGridZone.availableAt },
          };
          continue;
        }
        const zone = zones.find((zone) => zone.id === zoneId);
        if (zone === undefined) {
          if (
            pendingTest !== undefined &&
            field.managementZones?.some((candidate) => candidate.id === zoneId)
          ) {
            pendingZone = {
              fieldId: field.id,
              availableAt: { ...pendingTest.availableAt },
            };
          }
          continue;
        }
        // A pending test only hides prescriptions for the zone it covers; a
        // zone-scoped test must not blank every other zone's prescriptions.
        const prescriptionsPending = pendingTests.some(
          (test) => test.zoneId === undefined || test.zoneId === zone.id,
        );
        const zoneVerification = soilVerificationFor(state, field, zone.id);
        const prescriptions = prescriptionsPending
          ? []
          : (
              (field.prescriptions ?? []) as readonly {
                readonly id: string;
                readonly zoneId: string;
                readonly productId: string;
                readonly ratePerAcre: number;
                readonly status: string;
              }[]
            ).filter((prescription) => prescription.zoneId === zoneId);
        const gridRef = field.gridRef as
          | {
              readonly widthCells: number;
              readonly heightCells: number;
              readonly cellM: number;
            }
          | undefined;
        const fieldCells =
          gridRef !== undefined
            ? gridRef.widthCells * gridRef.heightCells
            : Math.max(1, Math.round(field.acres * 2));
        // A zone page contains the zone's own share of the field grid, not
        // every field cell relabelled with the zone id. The share is the
        // zone's acre fraction, so page rows always belong to the zone and
        // the cursor walks the zone's list.
        const zoneShare =
          field.acres > 0
            ? Math.max(0, Math.min(1, zone.acres / field.acres))
            : 1;
        const totalCells = Math.max(
          1,
          Math.min(fieldCells, Math.round(fieldCells * zoneShare)),
        );
        // Page over the index range directly: even a single-zone field
        // covers the whole grid, so materialising every cell per request was
        // O(field cells) for a 25-row page.
        const pageOf = (pageCursor: number, pageLimit: number) => {
          const safeCursor = Number.isFinite(pageCursor)
            ? Math.max(0, Math.floor(pageCursor))
            : 0;
          const safeLimit = Number.isFinite(pageLimit)
            ? Math.max(1, Math.min(500, Math.floor(pageLimit)))
            : 1;
          const start = Math.min(safeCursor, totalCells);
          const count = Math.max(0, Math.min(safeLimit, totalCells - start));
          const rows = Array.from({ length: count }, (_, index) => ({
            cellIdx: start + index,
            zoneId,
          }));
          const nextIndex = start + count;
          return {
            rows,
            nextCursor: nextIndex < totalCells ? nextIndex : null,
            total: totalCells,
            cursor: safeCursor,
            limit: safeLimit,
            normalized: safeCursor !== pageCursor || safeLimit !== pageLimit,
          };
        };
        const zoneStrips =
          gridRef === undefined
            ? undefined
            : zoneStripsForField(
                {
                  grid: {
                    rows: gridRef.heightCells,
                    cols: gridRef.widthCells,
                  },
                },
                field.acres,
                zones.map((candidate) => ({
                  id: candidate.id,
                  acres: candidate.acres,
                })),
              )[zone.id];
        const page = pageOf(cursor, limit);
        // A page-walk audit proves the cursor sequence covers the zone: rows
        // are a contiguous index range, so the walk is arithmetic rather than
        // O(cells). Count the pages at the caller's limit and confirm the last
        // page closes the cursor at exactly totalCells.
        const pageAudit = (() => {
          const pageLimit = page.limit;
          const pages = Math.max(1, Math.ceil(totalCells / pageLimit));
          const last = pageOf((pages - 1) * pageLimit, pageLimit);
          return {
            pages,
            cellsCovered: totalCells,
            cellsTotal: totalCells,
            complete: last.nextCursor === null,
            duplicate: false,
          };
        })();
        const sensors = ((
          state.extendedSystems?.infoNetwork as
            | { sensors?: readonly { fieldId: string | null }[] }
            | undefined
        )?.sensors ?? []) as readonly { fieldId: string | null }[];
        return {
          state,
          code: 'OK',
          data: {
            fieldId: field.id,
            zoneId: zone.id,
            acres: zone.acres,
            soil: (() => {
              const zoneSoil = field.zoneSoils?.[zone.id] ?? field.soil;
              const zoneCropId =
                zone.cropStand?.cropId ?? field.cropStand?.cropId ?? 'corn';
              const zoneProfile =
                zone.cropStand === undefined
                  ? prePlantNutrientSufficiency({
                      cropId: zoneCropId,
                      soilNitrogenKgHa: zoneSoil.nitrogenKgHa,
                      soilPhosphorusKgHa: zoneSoil.phosphorusKgHa,
                      soilPotassiumKgHa: zoneSoil.potassiumKgHa,
                      soilPh: zoneSoil.ph,
                    })
                  : nutrientUptakeProfile({
                      cropId: zoneCropId,
                      actualUptakeKgHa: {
                        nitrogen:
                          zone.cropStand.soilNutrientUptakeKgHa?.nitrogenKgHa ??
                          0,
                        phosphorus:
                          zone.cropStand.soilNutrientUptakeKgHa
                            ?.phosphorusKgHa ?? 0,
                        potassium:
                          zone.cropStand.soilNutrientUptakeKgHa
                            ?.potassiumKgHa ?? 0,
                      },
                      gddAccrued: zone.cropStand.gddAccrued,
                      gddTarget: zone.cropStand.gddTarget,
                      soilPh: zoneSoil.ph,
                    });
              const phQuality =
                zoneProfile?.phQuality ?? phQualityFactor(zoneSoil.ph);
              return {
                verified: zoneVerification.verified,
                ...(zoneVerification.testId === undefined
                  ? {}
                  : { verifiedByTestId: zoneVerification.testId }),
                ...(zoneVerification.verified
                  ? {
                      nitrogenKgHa: Math.round(zoneSoil.nitrogenKgHa * 10) / 10,
                      phosphorusKgHa:
                        Math.round(zoneSoil.phosphorusKgHa * 10) / 10,
                      potassiumKgHa:
                        Math.round(zoneSoil.potassiumKgHa * 10) / 10,
                      ph: Math.round(zoneSoil.ph * 100) / 100,
                      organicMatterPct:
                        Math.round(zoneSoil.organicMatterPct * 100) / 100,
                    }
                  : {}),
                advisoryBands: {
                  ph: phAdvisoryBand(zoneSoil.ph),
                  organicMatter: organicMatterAdvisoryBand(
                    zoneSoil.organicMatterPct,
                  ),
                  water: moistureAdvisoryBand(
                    zoneSoil.waterMm,
                    zoneSoil.fieldCapacityMm,
                    zoneSoil.wiltingPointMm,
                  ),
                },
                phQuality: Math.round(phQuality * 1000) / 1000,
                nitrogenSufficiency: nutrientSufficiencyBand(
                  zoneProfile?.rows.find((row) => row.nutrient === 'nitrogen')
                    ?.uptakeFraction ?? 1,
                  phQuality,
                  zoneSoil.ph,
                ),
                phosphorusSufficiency: nutrientSufficiencyBand(
                  zoneProfile?.rows.find((row) => row.nutrient === 'phosphorus')
                    ?.uptakeFraction ?? 1,
                  phQuality,
                  zoneSoil.ph,
                ),
                potassiumSufficiency: nutrientSufficiencyBand(
                  zoneProfile?.rows.find((row) => row.nutrient === 'potassium')
                    ?.uptakeFraction ?? 1,
                  phQuality,
                  zoneSoil.ph,
                ),
              };
            })(),
            cropId:
              zone.cropStand?.cropId ??
              zone.cropId ??
              field.cropStand?.cropId ??
              null,
            stage: zone.cropStand?.stage ?? field.cropStand?.stage ?? null,
            standStatus: zone.standStatus ?? null,
            trafficable: zone.trafficable ?? null,
            plantingDay: zone.plantingDay ?? null,
            plantingYear: zone.plantingYear ?? null,
            yieldPotentialPct: zone.yieldPotentialPct ?? 100,
            ...zoneRotationReadout(zone, state.clock.yearIndex),
            limeStatus: field.lime?.status ?? 'none',
            ...(() => {
              const flowerCut = zoneFlowerCutReadout(
                state,
                field,
                zone.id,
                zone.cropStand?.flowerCutting,
              );
              return flowerCut === undefined
                ? {}
                : {
                    flowerCutting: {
                      ...flowerCut,
                      expectedCutsPerYear: flowerCut.expectedCuts,
                    },
                  };
            })(),
            pestLevel: zone.pestLevel ?? null,
            diseaseLevel: zone.diseaseLevel ?? null,
            sprayDamage:
              (zone as { readonly sprayDamage?: number }).sprayDamage ?? null,
            applicationLog: Object.values(field.zoneApplicationLogs ?? {})
              .flat()
              .filter((entry) => entry.zoneId === zone.id)
              .slice(-25),
            ...(zone.cropStand === undefined
              ? {
                  gddAccrued: null,
                  gddTarget: null,
                  cumulativeQuality: null,
                }
              : (() => {
                  const ky = waterStressKyDiagnostics({
                    cropId: zone.cropStand.cropId,
                    stage: zone.cropStand.stage,
                  });
                  return {
                    gddAccrued: Math.round(zone.cropStand.gddAccrued),
                    gddTarget: zone.cropStand.gddTarget,
                    ...vernalizationStandReadout(zone.cropStand),
                    predictedFloweringDay:
                      zone.cropStand.predictedFloweringDay ?? null,
                    floweringHotDays: zone.cropStand.floweringHotDays ?? null,
                    shatterPct: zone.cropStand.shatterPct ?? null,
                    cumulativeQuality: zone.cropStand.cumulativeQuality,
                    waterStressKyStage:
                      zone.cropStand.waterStressKyStage ?? null,
                    etDeficitFactor: zone.cropStand.etDeficitFactor ?? null,
                    waterStressKy: ky.ky,
                    kyStageFallback: ky.kyStageFallback,
                    leafWetnessHours: zone.cropStand.leafWetnessHours ?? null,
                    infectionPressure: zone.cropStand.infectionPressure ?? null,
                    blightPressure: zone.cropStand.blightPressure ?? null,
                  };
                })()),
            ...(() => {
              const cropId = zone.cropStand?.cropId;
              if (cropId === undefined || context?.catalog === undefined) {
                return {};
              }
              const catalogCrop = findCropDefinition(
                context.catalog.crops,
                cropId,
              );
              if (
                catalogCrop === undefined ||
                catalogCrop.harvest.kind !== 'date_range'
              ) {
                return {};
              }
              const yearOffset = catalogCrop.harvest.year_offset ?? 0;
              const window = cropHarvestRunDayWindow(
                catalogCrop.harvest.window,
                yearOffset,
                zone.cropStand?.plantingYear ?? 0,
              );
              const requiresMultiYear =
                cropHarvestRunDayWindow(catalogCrop.harvest.window, yearOffset)
                  .endDay > 365;
              const notice = harvestHorizonNoticeForCrop(catalogCrop);
              return {
                harvestWindowRunDays: window,
                yearOffset,
                requiresMultiYear,
                ...(notice === undefined
                  ? {}
                  : { harvestHorizonNotice: notice }),
              };
            })(),
            lastScouted:
              zone.lastScoutedDay !== undefined
                ? {
                    yearIndex: zone.lastScoutedYearIndex ?? 0,
                    day: zone.lastScoutedDay,
                  }
                : null,
            progress: zone.progress ?? {},
            prescriptions,
            ...(prescriptionsPending ? { prescriptionsPending: true } : {}),
            grid:
              gridRef === undefined
                ? null
                : {
                    cellM: gridRef.cellM,
                    widthCells: gridRef.widthCells,
                    heightCells: gridRef.heightCells,
                    totalCells,
                    // Settled grid quality for this zone, read from
                    // `state.gridQuality` so a zone report shows the same
                    // q_day the field row and grid status publish.
                    qDay:
                      state.gridQuality?.fields[field.id]?.qDayByZone?.[
                        zone.id
                      ] ?? null,
                    qDayMin:
                      state.gridQuality?.fields[field.id]?.qDayMinByZone?.[
                        zone.id
                      ] ?? null,
                    qDayMax:
                      state.gridQuality?.fields[field.id]?.qDayMaxByZone?.[
                        zone.id
                      ] ?? null,
                    ...(zoneStrips === undefined || zoneStrips.length === 0
                      ? {}
                      : {
                          strips: zoneStrips.map((strip) => ({
                            startRow: strip.startRow,
                            endRow: strip.startRow + strip.rows - 1,
                            startCol: strip.startCol,
                            rows: strip.rows,
                            cols: strip.cols,
                            stripWidthM: gridRef.cellM * strip.cols,
                          })),
                        }),
                  },
            cells: page.rows,
            cellsTotal: page.total,
            nextCursor: page.nextCursor,
            pageAudit,
            sensor: sensorScopeNote(sensors, field.id, zoneId).note,
          },
        };
      }
      if (pendingZone !== undefined) {
        return {
          state,
          code: 'SOIL_TEST_PENDING',
          data: { zoneId, ...pendingZone },
        };
      }
      return {
        state,
        code: OBS_ERRORS.zoneNotFound,
        data: { zoneId, ...(fieldId.length > 0 ? { fieldId } : {}) },
      };
    },
  },
};

/** Optional live-grid summary; null for standard/direct calls without a world. */
import { variableRateApply } from './observability-variable-rate.ts';

/**
 * Every scored NAV bucket, named explicitly. Neutral (zero) buckets are kept
 * so a run without automation/sensors/water rights still reconciles to the
 * same total as computeNav; no bucket is invented without a live mechanic in
 * NavBreakdown.
 */
function navComponents(nav: NavBreakdown): Record<string, number> {
  return {
    cash: nav.cash,
    inventory: nav.inventory,
    machinery: nav.machinery,
    structures: nav.structures,
    livestock: nav.livestock,
    apiary: nav.apiary,
    weanedHeadPremium: nav.weanedHeadPremium ?? 0,
    growingCrops: nav.growingCrops,
    perennialStands: nav.perennialStands,
    flower: nav.flower ?? 0,
    land: nav.land,
    receivables: nav.receivables,
    prepaidExpenses: nav.prepaidExpenses,
    coopEquity: nav.coopEquity,
    automationAssets: nav.automationAssets ?? 0,
    sensors: nav.sensors ?? 0,
    waterRights: nav.waterRights ?? 0,
    infrastructureAssets: nav.infrastructureAssetNavCents ?? 0,
    manureFacilities: nav.manureFacilityNavCents ?? 0,
    // Audit alias already inside `structures`: published so the breakdown
    // names every emitted bucket, never added to the total a second time.
    fieldTileNavCents: nav.fieldTileNavCents ?? 0,
    margin: nav.margin ?? 0,
    ecosystemCredits: nav.ecosystemCredits ?? nav.ecosystemCreditsNavCents ?? 0,
    environmentalQuality: nav.environmentalQuality ?? 0,
    npcCapacityAdjustmentCents: nav.npcCapacityAdjustmentCents ?? 0,
    landEnterpriseReceivable: nav.landEnterpriseReceivable ?? 0,
    leaseRentLiability: nav.leaseRentLiability ?? 0,
    termLoanDebt: nav.termLoanDebt,
    debt: nav.debt,
    obligations: nav.obligations,
  };
}

function memoOnlyNavLines(nav: NavBreakdown) {
  return {
    landEnterpriseReceivableCents: nav.landEnterpriseReceivable ?? 0,
    leaseRentLiabilityCents: nav.leaseRentLiability ?? 0,
    note: 'audited at haircut basis but excluded from totalCents: annual land-enterprise payment is already in cash; contracted lease rent is already in obligations',
  };
}

/** One labelled NAV basis with a reconciled, named-component breakdown. */
function navBasisSection(nav: NavBreakdown, basis: 'holding' | 'forced') {
  return {
    basis,
    totalCents: nav.total,
    components: navComponents(nav),
    memoOnly: memoOnlyNavLines(nav),
    reconciliation: reconcileNavBreakdown(nav),
  };
}

const getNavBreakdown: OrderedToolDefinition = {
  order: 6.6,
  tool: {
    name: 'get_nav_breakdown',
    domain: 'observe',
    action: 'get_nav_breakdown',
    phase: '*',
    description:
      'NAV with holding and forced-liquidation bases, named reconciled buckets, and per-zone/per-lot/per-head lines. Basis sections are always present; list sections page at 25 and reconcile to computeNav.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const err = pagingError(
        input['cursor'] ?? input['offset'],
        input['limit'],
      );
      if (err !== null) {
        return {
          state,
          code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
          data: { reason: 'cursor/limit invalid or limit > 25' },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const section =
        typeof input['section'] === 'string' ? input['section'] : 'all';
      // Price the state against the run's immutable opening state so this
      // read equals the mark `scoreFarmRun` publishes; a state-only mark
      // silently disagrees on the herd-condition term.
      const openingState = context?.openingState ?? state;
      const snapshot = navSnapshot(state, openingState);
      // The one NAV helper the prompt cites is the readout path's anchor.
      const detailed = detailedNavSync(state, openingState);
      const nav = { ...detailed, ...snapshot.holding };
      const forcedNav = snapshot.forced;
      const zones =
        section === 'all' || section === 'zones'
          ? paginate(zoneGrowingLines(state).lines, cursor, limit)
          : null;
      const lots =
        section === 'all' || section === 'lots'
          ? paginate(lotNavLines(state).lines, cursor, limit)
          : null;
      return {
        state,
        code: 'OK',
        data: {
          basis: 'holding',
          totalCents: nav.total,
          components: navComponents(nav),
          memoOnly: memoOnlyNavLines(nav),
          reconciliation: reconcileNavBreakdown(nav),
          holding: navBasisSection(nav, 'holding'),
          forced: navBasisSection(forcedNav, 'forced'),
          // The haircut table and identity the two bases above are priced
          // under, so the agent can see which policy produces the forced mark.
          scoringPolicy: scoringPolicyIdentity(),
          ...(zones === null
            ? {}
            : {
                zones: zones.rows,
                zonesTotal: zones.total,
                zonesNextCursor: zones.nextCursor,
              }),
          ...(lots === null
            ? {}
            : {
                lots: lots.rows,
                lotsTotal: lots.total,
                lotsNextCursor: lots.nextCursor,
              }),
          ...(section === 'all' || section === 'heads'
            ? (() => {
                const heads = paginate(nav.headLines, cursor, limit);
                return {
                  heads: heads.rows,
                  headsTotal: heads.total,
                  headsNextCursor: heads.nextCursor,
                };
              })()
            : {}),
        },
      };
    },
  },
};

const getZoneAlerts: OrderedToolDefinition = {
  order: 4.5,
  tool: {
    name: 'get_zone_alerts',
    domain: 'observe',
    action: 'get_zone_alerts',
    phase: '*',
    description:
      'Briefing deltas ZONE_COMPLETE / ZONE_STRESS_ALERT / PEN_HEALTH_ALERT / WITHDRAWAL_ACTIVE / FLOWER_CUT_STATUS with cause chains. Filter by type; paginated at 25.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const err = pagingError(
        input['cursor'] ?? input['offset'],
        input['limit'],
      );
      if (err !== null) {
        return {
          state,
          code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
          data: { reason: 'cursor/limit invalid or limit > 25' },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const type =
        typeof input['type'] === 'string' ? input['type'] : undefined;
      const all = buildZoneAlerts(state).filter(
        (alert) => type === undefined || alert.type === type,
      );
      const page = paginate(all, cursor, limit);
      return {
        state,
        code: 'OK',
        data: {
          alerts: page.rows,
          total: page.total,
          nextCursor: page.nextCursor,
          types: [...ZONE_ALERT_TYPES],
          ...(page.cursorReset ? { cursorReset: true } : {}),
        },
      };
    },
  },
};

const milkTest: OrderedToolDefinition = {
  order: 81.5,
  tool: {
    name: 'milk_test',
    domain: 'livestock',
    action: 'milk_test',
    phase: '*',
    available: (state) =>
      state.livestock.some((herd) => herd.speciesId === 'dairy_cow'),
    prerequisite: 'livestock',
    description:
      'Lab milk quality per cow plus tank aggregate: fat, protein, SCC, residue. Treated/withdrawal cows are reported dumped per head; tank sums saleable cows only.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const herdId = stringArgAny(input, 'herdId', 'herd_id');
      const herd =
        herdId.length > 0
          ? state.livestock.find((herd) => herd.id === herdId)
          : (state.livestock.find((herd) => herd.speciesId === 'dairy_cow') ??
            state.livestock[0]);
      if (herd === undefined) {
        return { state, code: 'UNKNOWN_ID', data: { herdId } };
      }
      if (herd.speciesId !== 'dairy_cow') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { herdId: herd.id, reason: 'milk_test applies to dairy_cow' },
        };
      }
      const individuals = (herd.individuals ?? []) as readonly {
        readonly id: string;
        readonly cohortId?: string;
        readonly lactationDay?: number;
        readonly milkLbDay?: number;
        readonly scc?: number;
        readonly status?: string;
      }[];
      const perCow =
        individuals.length > 0
          ? dairyPerCow(
              individuals.map((animal) => ({
                id: animal.id,
                herdId: herd.id,
                ...(animal.cohortId === undefined
                  ? {}
                  : { cohortId: animal.cohortId }),
                ...(animal.lactationDay === undefined
                  ? {}
                  : { lactationDay: animal.lactationDay }),
                ...(animal.milkLbDay === undefined
                  ? {}
                  : { milkLbDay: animal.milkLbDay }),
                ...(animal.scc === undefined ? {} : { scc: animal.scc }),
                status: (animal.status ?? 'active') as
                  | 'active'
                  | 'sold'
                  | 'dead'
                  | 'culled',
              })),
              { currentTick: state.clock.ticks },
            )
          : null;
      const err = pagingError(
        input['cursor'] ?? input['offset'],
        input['limit'],
      );
      if (err !== null) {
        return {
          state,
          code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
          data: { reason: 'cursor/limit invalid or limit > 25' },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const cows =
        perCow !== null ? paginate(perCow.cows, cursor, limit) : null;
      const withdrawalActive = herdWithdrawalActive(herd, state.clock.ticks);
      return {
        state,
        code: 'OK',
        data: {
          herdId: herd.id,
          bulkScc: herd.scc ?? null,
          milkFatPct: herd.milkFatPct ?? null,
          milkProteinPct: herd.milkProteinPct ?? null,
          residueScreen: withdrawalActive ? 'REQUIRED' : 'CLEAR',
          residueRiskPct: withdrawalActive ? 65 : 0,
          residueEnablingTool: 'get_residue_status',
          ...(perCow === null
            ? {
                basis: 'herd aggregate (no per-head table)',
                tankLbDay: null,
                dumpedLbDay: null,
              }
            : {
                basis: 'per-cow + tank aggregate of saleable cows',
                tankLbDay: perCow.tankLbDay,
                dumpedLbDay: perCow.dumpedLbDay,
                cows: cows?.rows,
                cowsTotal: cows?.total,
                nextCursor: cows?.nextCursor,
              }),
        },
      };
    },
  },
};

const getCropGuide: OrderedToolDefinition = {
  order: 7.5,
  tool: {
    name: 'get_crop_guide',
    domain: 'observe',
    action: 'get_crop_guide',
    phase: '*',
    description:
      'Reference bulletin: stages, GDD targets, planting windows, intercrop strip options and zone harvest thresholds. Mechanics only, no agronomic judgment. For per-cell nutrient burn and spray phytotoxicity thresholds use get_burn_thresholds.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const crop = stringArgAny(input, 'crop', 'cropId', 'crop_id') || 'corn';
      const catalogCrop =
        context?.catalog === undefined
          ? undefined
          : findCropDefinition(context.catalog.crops, crop);
      const gddTarget = ZONE_GDD_TARGETS[crop] ?? null;
      const window =
        catalogCrop === undefined
          ? null
          : {
              planting: {
                start: catalogCrop.planting.window.start,
                end: catalogCrop.planting.window.end,
              },
              optimal:
                catalogCrop.planting.optimal_window === null
                  ? null
                  : {
                      start: catalogCrop.planting.optimal_window.start,
                      end: catalogCrop.planting.optimal_window.end,
                    },
              harvest: {
                start:
                  catalogCrop.harvest.kind === 'date_range'
                    ? catalogCrop.harvest.window.start
                    : null,
                end:
                  catalogCrop.harvest.kind === 'date_range'
                    ? catalogCrop.harvest.window.end
                    : null,
              },
              toMaturityGDays: catalogCrop.gdd.to_maturity_c_days,
              ...(catalogCrop.id === 'sorghum'
                ? { finalPlantingDay: finalPlantingDayForCrop(catalogCrop.id) }
                : {}),
            };
      const windowRunDays =
        catalogCrop === undefined
          ? null
          : {
              planting: cropCalendarWindow(catalogCrop.planting.window),
              optimal:
                catalogCrop.planting.optimal_window === null
                  ? null
                  : cropCalendarWindow(catalogCrop.planting.optimal_window),
              harvest:
                catalogCrop.harvest.kind === 'date_range'
                  ? cropHarvestRunDayWindow(
                      catalogCrop.harvest.window,
                      catalogCrop.harvest.year_offset ?? 0,
                    )
                  : null,
            };
      const advisoryEconomics = (() => {
        if (
          catalogCrop === undefined ||
          context?.catalog === undefined ||
          catalogCrop.yield_ceiling === null ||
          catalogCrop.base_price === null
        ) {
          return null;
        }
        const indicators = cropEconomicIndicators(
          catalogCrop,
          context.catalog.products,
          context.catalog.equipment,
        );
        const costCentsPerAcre = indicators.variableCostCentsPerAcre;
        if (costCentsPerAcre === null) return null;
        return {
          ...specialtyCropEconomicsBand({
            cropId: crop,
            centralYieldPerAcre: catalogCrop.yield_ceiling.quantity,
            priceCentsPerUnit: catalogCrop.base_price.amount_cents,
            costCentsPerAcre,
          }),
          basis: 'catalog estimate; sale settles from settledLotPriceCents',
        };
      })();
      const stages =
        catalogCrop === undefined
          ? []
          : catalogCrop.id === 'cover_mix'
            ? [
                { stage: 'interseeded', when: 'planted before fall emergence' },
                { stage: 'emergence', when: 'GDD fraction < 0.15' },
                {
                  stage: 'vegetative_biomass',
                  when: 'GDD fraction 0.15..1.0 (target 750 °C-days)',
                },
                { stage: 'winter_dormancy', when: 'crop days 320..45' },
                { stage: 'spring_regrowth', when: 'crop days 46..109' },
                { stage: 'terminated', when: 'terminated or failed stand' },
              ]
            : (
                Object.keys(
                  STAGE_GDD_FRACTIONS,
                ) as (keyof typeof STAGE_GDD_FRACTIONS)[]
              ).map((stage) => ({
                stage,
                gddTarget: Math.round(
                  STAGE_GDD_FRACTIONS[stage] *
                    catalogCrop.gdd.to_maturity_c_days,
                ),
              }));
      const handlingProfile =
        catalogCrop === undefined || context?.catalog === undefined
          ? undefined
          : context.catalog.grainHandling.profiles.find(
              (profile) =>
                profile.crop_id === grainHandlingCropIdFor(catalogCrop.id),
            );
      const catalogDetail =
        catalogCrop === undefined
          ? null
          : {
              name: catalogCrop.name,
              seedRates: catalogCrop.planting.seed_rates,
              typicalFinalStandFraction:
                catalogCrop.planting.typical_final_stand_fraction,
              fs25ReferenceSeedRate:
                catalogCrop.planting.fs25_reference_seed_rate,
              fs25ReferenceNote:
                catalogCrop.planting.fs25_reference_seed_rate === undefined
                  ? null
                  : 'provenance-only FS25 rate; not used for planted population',
              gdd: catalogCrop.gdd,
              harvestMonths:
                catalogCrop.harvest.kind === 'months'
                  ? catalogCrop.harvest.months
                  : null,
              cutting: catalogCrop.cutting ?? null,
              yieldCeiling: catalogCrop.yield_ceiling,
              basePriceCentsPerUnit:
                catalogCrop.base_price?.amount_cents ?? null,
              basePriceUnit: catalogCrop.base_price?.unit ?? null,
              pollinationEffect: catalogCrop.pollination_effect,
              pollinationSensitivityFromFlag:
                pollinationSensitivityForEffect(
                  catalogCrop.pollination_effect,
                ) ?? pollinationSensitivity(catalogCrop.id),
              nitrogenCreditLbAc: catalogCrop.nitrogen_credit_lb_ac,
              nitrogenReferenceLbAc: catalogCrop.nitrogen_reference_lb_ac,
              flags: catalogCrop.flags,
              varieties: canonicalVarietiesForCrop({
                cropId: catalogCrop.id,
                cropGddToMaturity: catalogCrop.gdd.to_maturity_c_days,
                ...(context?.catalog === undefined
                  ? {}
                  : { catalog: context.catalog.varieties }),
              }).map((variety) => ({
                id: variety.id,
                gddToMaturity: variety.gddToMaturity,
                yieldPotentialFactor: variety.yieldPotentialFactor,
              })),
              specialtyProgrammes: SPECIALTY_PROGRAMME_TERMS.filter((terms) =>
                terms.programmeId.includes(catalogCrop.id),
              ).map((terms) => ({
                programmeId: terms.programmeId,
                name: terms.name,
                premiumCentsPerBu: terms.premiumCentsPerBu,
              })),
              handlingProfile: handlingProfile ?? null,
            };
      const cropGuide =
        catalogCrop === undefined
          ? null
          : {
              cropId: catalogCrop.id,
              plantingWindow: catalogCrop.planting.window,
              optimalWindow: catalogCrop.planting.optimal_window,
              finalPlantingDay: finalPlantingDayForCrop(catalogCrop.id),
              // A completed strip trial that cleared zero publishes a variety
              // winner on the public seam; surface it as the planting default.
              stripTrialRecommendation:
                recommendedVarietyForCrop(state, catalogCrop.id) ?? null,
              harvestWindow:
                catalogCrop.harvest.kind === 'date_range'
                  ? catalogCrop.harvest.window
                  : null,
              ...(catalogCrop.harvest.kind === 'date_range'
                ? {
                    harvestWindowRunDays: cropHarvestRunDayWindow(
                      catalogCrop.harvest.window,
                      catalogCrop.harvest.year_offset ?? 0,
                    ),
                    harvestYearOffset: catalogCrop.harvest.year_offset ?? 0,
                  }
                : {}),
              basePrice: catalogCrop.base_price,
              basePriceCentsPerUnit:
                catalogCrop.base_price?.amount_cents ?? null,
              safeStorageMoisturePct: catalogCrop.flags.includes('root_crop')
                ? null
                : (handlingProfile?.safe_storage_moisture_pct?.max ??
                  ZONE_SAFE_MOISTURE_PCT),
              maxDryingAirTempC: catalogCrop.flags.includes('root_crop')
                ? null
                : maxDryingAirTempCForCrop(catalogCrop.id),
              testWeight: handlingProfile?.test_weight_lb_per_bu?.max ?? null,
              // Published potato grade ladder so the agent sees the US No. 2 /
              // sample haircut the settlement path applies.
              ...(catalogCrop.id === 'potato'
                ? { gradeDiscounts: { ...POTATO_GRADE_DISCOUNTS } }
                : {}),
              // Structured cure band from the handling profile so the agent
              // sees the 13-16 C / 90-95% RH / 10-14 day cure the Night pass
              // treats as a protected phase rather than warm storage.
              ...(handlingProfile?.cure_temperature_c === undefined &&
              handlingProfile?.cure_relative_humidity_pct === undefined &&
              handlingProfile?.cure_days === undefined
                ? {}
                : {
                    cure: {
                      temperatureC: handlingProfile?.cure_temperature_c ?? null,
                      relativeHumidityPct:
                        handlingProfile?.cure_relative_humidity_pct ?? null,
                      days: handlingProfile?.cure_days ?? null,
                    },
                  }),
              storageSensitive: catalogCrop.flags.includes('storage_sensitive'),
              specialtyCrop: isSpecialtyCrop(catalogCrop.id),
              rootCrop: catalogCrop.flags.includes('root_crop'),
              ...(catalogCrop.flags.includes('root_crop')
                ? {
                    rootContractTerms: {
                      settlementBasis: 'cooperative_contract',
                      basePriceCentsPerUnit:
                        catalogCrop.base_price?.amount_cents ?? null,
                      basePriceUnit: catalogCrop.base_price?.unit ?? null,
                      withoutContractFactor: CONTRACT_FALLBACK_FACTOR,
                      enablingTool: 'sign_marketing_contract',
                      strictContractSale: CONTRACT_SALE_STRICT_CROPS.has(
                        catalogCrop.id,
                      ),
                      note: CONTRACT_SALE_STRICT_CROPS.has(catalogCrop.id)
                        ? 'Root lots store through store_root_crop. This is a strict contract crop: sign an open buyer contract before sale or the sale is refused NO_CONTRACT; the harvest books a fallback value, but signing after harvest does not restore it.'
                        : 'Root lots store through store_root_crop and settle at the published coop basis with an open contract; otherwise the spot/feed fallback factor applies.',
                    },
                  }
                : {}),
              sharedPathogenNote:
                catalogCrop.id === 'dry_bean'
                  ? 'Dry beans share Sclerotinia with sunflower; a preceding sunflower raises rotation pathogen pressure.'
                  : null,
              ...(catalogCrop.id === 'cover_mix'
                ? {
                    coverMixBulletin: {
                      unsellable: true,
                      harvestMeans: 'termination_or_grazing',
                      economicLoop: 'soil_service_credit_plus_next_crop_credit',
                      enablingTool: 'terminate_crop',
                      plantingWindow: catalogCrop.planting.window,
                      interseedAllowed: catalogCrop.planting.interseed_allowed,
                      seedRates: catalogCrop.planting.seed_rates,
                      nitrogenCreditLbAc: catalogCrop.nitrogen_credit_lb_ac,
                      serviceCreditCentsAc:
                        catalogCrop.soil_service_credit_cents_ac,
                      terminationWindow: {
                        season:
                          catalogCrop.harvest.kind === 'season'
                            ? catalogCrop.harvest.season
                            : 'spring',
                        startDay: 60,
                        endDay: 151,
                      },
                      note: 'No sale exists: terminating (or grazing) this mix banks a one-time soil-service credit plus N, quality and weed-pressure carryover into the following crop.',
                    },
                  }
                : {}),
            };
      const harvestHorizon =
        catalogCrop === undefined || catalogCrop.harvest.kind !== 'date_range'
          ? null
          : (() => {
              const runDays = cropHarvestRunDayWindow(
                catalogCrop.harvest.window,
                catalogCrop.harvest.year_offset ?? 0,
              );
              return {
                runDays,
                yearOffset: catalogCrop.harvest.year_offset ?? 0,
                requiresMultiYear: runDays.endDay > 365,
                enablingTool: 'season --days 730',
              };
            })();
      const strips = state.fields.flatMap((field) =>
        (
          (field.zones ?? []) as readonly {
            readonly id: string;
            readonly acres: number;
            readonly cropId?: string;
            readonly stripWidthM?: number;
            readonly companionZoneId?: string;
            readonly cropStand?: { readonly cropId: string };
          }[]
        ).map((zone) => ({
          id: zone.id,
          acres: zone.acres,
          stripWidthM: zone.stripWidthM,
          cropStand: zone.cropStand,
          cropId: zone.cropId,
          companionZoneId: zone.companionZoneId,
        })),
      );
      return {
        state,
        code: 'OK',
        data: {
          crop,
          gddTarget,
          window,
          windowRunDays,
          // Ornamental cut-flower plan published before seed purchase: the
          // repeat-cut windows, expected cuts and the cooler/hold/sell steps.
          ...(catalogCrop !== undefined && isFlowerCropId(catalogCrop.id)
            ? {
                flowerCutting: {
                  cropId: catalogCrop.id,
                  maturityStage:
                    catalogCrop.cutting?.maturity_stage ?? 'flowering',
                  expectedCutsPerYear:
                    catalogCrop.cutting?.expected_cuts_per_year ?? null,
                  cutWindows: (catalogCrop.cutting?.windows ?? []).map(
                    (cutWindow) => ({
                      start: cutWindow.start,
                      end: cutWindow.end,
                      runDays: cropCalendarWindow(cutWindow),
                    }),
                  ),
                  saleUnit: catalogCrop.base_price?.unit ?? FLOWER_SALE_UNIT,
                  saleChannels: ['florist_direct', 'flower_cull'],
                  coolerRequired: true,
                  enablingTool: 'build_structure',
                  steps: [
                    'order_input (seed or plugs) then plant_field (or raise_transplants)',
                    'build_structure structureKind=flower_cooler (repeatable for more capacity)',
                    'harvest_field inside a cut window, one zone at a time',
                    'manage_storage action=hold_flowers (optional quantity to cool a partial lot)',
                    'sell_direct channel=florist_direct or flower_cull',
                  ],
                },
              }
            : {}),
          // Rotation memory published before planting: the interval table and
          // the shared-host groups let a planner choose a sequence without
          // guessing thresholds. Unknown crops get no fabricated interval.
          rotationIntervals: ROTATION_INTERVAL_YEARS,
          rotationHostGroups: ROTATION_PATHOGEN_HOST_GROUPS,
          rotationRule: {
            interval: 'years between repeated plantings of the same crop',
            legumePredecessorCredit: {
              creditPct: 2,
              predecessors: ['soybean', 'alfalfa', 'cover_mix'],
              ineligibleSuccessors: ['canola'],
            },
          },
          ...(ROTATION_INTERVAL_YEARS[crop] === undefined
            ? {}
            : {
                rotationIntervalYears: ROTATION_INTERVAL_YEARS[crop],
                rotationHostGroup: ROTATION_PATHOGEN_HOST_GROUPS[crop] ?? null,
                legumeCreditEligible:
                  rotationQualityCreditEligibleSuccessor(crop),
              }),
          // Per-crop frost tolerance published before planting so a rotation
          // can weigh the tender gates without inferring them from refusals
          // (FR-07).
          frostHardinessC: frostHardinessForCrop(crop),
          frostTender: isFrostTenderCrop(crop),
          hardinessProvisional: frostHardinessIsProvisional(crop),
          ...(catalogCrop === undefined && context?.catalog !== undefined
            ? { unknownId: true, reason: 'no catalog crop matches this id' }
            : {}),
          ...(catalogCrop === undefined
            ? {}
            : {
                catalogWindow: window,
                harvestWindowRunDays: harvestHorizon?.runDays ?? null,
                harvestWindow: harvestHorizon?.runDays ?? null,
                yearOffset: harvestHorizon?.yearOffset ?? 0,
                requiresMultiYear: harvestHorizon?.requiresMultiYear ?? false,
                harvestHorizon,
                vernalizationIncluded:
                  catalogCrop.gdd.vernalization_included === true,
                photoperiod: (() => {
                  const responseClass =
                    catalogCrop.gdd.photoperiod_response ??
                    (catalogCrop.gdd.vernalization_included
                      ? 'long_day'
                      : 'day_neutral');
                  const longDay = responseClass === 'long_day';
                  return {
                    responseClass,
                    criticalDayLengthHours: longDay
                      ? WINTER_WHEAT_CRITICAL_DAY_HOURS
                      : null,
                    sensitivity: longDay
                      ? WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY
                      : null,
                  };
                })(),
                vernalization: catalogCrop.gdd.vernalization_included
                  ? {
                      requiredChillingHours: WINTER_WHEAT_CHILLING_HOURS,
                      soilTempC: CHILLING_SOIL_TEMP_C,
                      soilTempBandC: CHILLING_SOIL_TEMP_C,
                      warmNightShare: WARM_NIGHT_CHILL_SHARE,
                    }
                  : null,
                yieldCeiling: catalogCrop.yield_ceiling,
                ...(catalogCrop.id === 'winter_wheat'
                  ? {
                      wheatNote:
                        'Feekes 10.5.1 (flowering) is the fungicide head stage; a fungicide booked at that stage inside the heading window is the only one that earns the Fusarium protection factor.',
                    }
                  : {}),
                ...(catalogCrop.id === 'barley'
                  ? {
                      barleyNote:
                        'Spring barley: vegetative=tillering and flowering=heading; 16-20% field moisture, 12.5-13% ideal, 15% severe gate. Stubble, straw and wet-storage behaviour are catalog flags.',
                      stageAliasesForSpringGrains: {
                        vegetative: 'tillering',
                        flowering: 'heading',
                      },
                      moistureGates: {
                        fieldHarvestPct:
                          handlingProfile?.typical_harvest_moisture_pct ?? null,
                        idealHarvestPct:
                          handlingProfile?.ideal_harvest_moisture_pct ?? null,
                        severeGatePct:
                          handlingProfile?.elevator_severe_moisture_pct ?? null,
                      },
                      soilTempGatesC: {
                        canonical: PLANTING_SLOPES.barley.minSoilTempC,
                        calibratedSpringGrain:
                          CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC,
                      },
                      moistureSettlementNote:
                        'moistureDiscountCents is a preview-only per-point estimate; cash dockage comes from the elevator buyer terms and scale ticket.',
                    }
                  : {}),
                ...(CONTRACT_DISCOUNTED_CROPS.has(catalogCrop.id)
                  ? {
                      contractSettlementNote: CONTRACT_SALE_STRICT_CROPS.has(
                        catalogCrop.id,
                      )
                        ? 'Strict contract crop: a signed open buyer contract is required before sale; without one a sale attempt is refused.'
                        : `A signed buyer contract earns the full settlement band; without one this crop remains harvestable and saleable at the ${CONTRACT_FALLBACK_FACTOR}x spot/feed fallback (no hard gate).`,
                      enablingTool: 'sign_marketing_contract',
                    }
                  : {}),
              }),
          advisoryEconomics,
          ...(cropGuide === null ? {} : { cropGuide }),
          catalog: catalogDetail,
          provenance: catalogCrop?.provenance ?? null,
          provenanceGaps:
            catalogCrop === undefined ? [] : provenanceGaps(catalogCrop),
          stages,
          ...(isPerennialCropId(crop)
            ? {
                perennial: {
                  cropId: crop,
                  ...PERENNIAL_PROFILES[crop],
                  noMonetizationPath:
                    PERENNIAL_PROFILES[crop].bearingAgeYears > 1,
                  enablingTool: 'get_perennial_profiles',
                },
              }
            : {}),
          bulletin: {
            stages: isFlowerCropId(catalogCrop?.id ?? '')
              ? // Flower stands hold at `flowering` until a cut resets them to
                // `planted`; the forage bud/bloom/dormancy ladder never exists.
                ['planted', 'vegetative', 'flowering']
              : catalogCrop?.id === 'cover_mix'
                ? [
                    'interseeded',
                    'emergence',
                    'vegetative_biomass',
                    'winter_dormancy',
                    'spring_regrowth',
                    'terminated',
                  ]
                : catalogCrop?.gdd.basis === 'per_cut'
                  ? [
                      'planted',
                      'establishment',
                      'vegetative',
                      'bud',
                      'bloom',
                      'dormancy',
                    ]
                  : [
                      'planted',
                      'emergence',
                      'vegetative',
                      ...(catalogCrop?.water_sensitivity_peak === 'boot'
                        ? (['boot'] as const)
                        : []),
                      'flowering',
                      'grain_fill',
                      ...(catalogCrop?.id === 'sugar_beet'
                        ? (['root_bulking'] as const)
                        : []),
                      'mature',
                    ],
            stageAliases:
              catalogCrop?.id === 'alfalfa'
                ? 'bud/bloom = flowering; dormancy = resting stand; the canonical machine stage stays mature at a ready cut'
                : isFlowerCropId(catalogCrop?.id ?? '')
                  ? 'flowering = the bloom hold for a cut; a non-final cut resets the stand to planted and starts the next bloom cycle'
                  : catalogCrop?.id === 'dry_bean'
                    ? 'pod fill = grain_fill (dry bean reproductive stage; machine stage id unchanged)'
                    : catalogCrop?.id === 'pumpkin'
                      ? 'pod fill = grain_fill (soybean reproductive stage); vine = vegetative, fruit set = flowering (pumpkin observation aliases; canonical stages unchanged)'
                      : catalogCrop?.id === 'potato'
                        ? 'tuber initiation/bulking = vegetative/grain_fill (potato observation alias); vine kill = mature; canonical machine stage ids unchanged'
                        : catalogCrop?.id === 'sugar_beet'
                          ? 'root bulking = grain_fill (sugar-beet observation alias); canonical machine stage ids unchanged'
                          : 'pod fill = grain_fill (soybean reproductive stage)',
            ...(['canola', 'dry_bean', 'soybean', 'sunflower'].includes(
              catalogCrop?.id ?? '',
            )
              ? {
                  stageAliasMap: {
                    'pod fill': 'grain_fill',
                    'pod-fill': 'grain_fill',
                    pod_fill: 'grain_fill',
                  },
                }
              : {}),
            ...(handlingProfile?.handling_class === 'oilseed' &&
            catalogCrop?.pollination_effect !== null &&
            catalogCrop?.pollination_effect !== undefined
              ? {
                  oilseedPollination:
                    `${catalogCrop.id} is pollination-dependent: place hives at bloom with manage_bees or book a pollination contract; ` +
                    'get_field_status and get_observation publish the realized pollination factor, hive need and shortfall.',
                }
              : {}),
            ...(catalogCrop?.id === 'sugar_beet'
              ? {
                  sugarBeetNote: {
                    sugarContentPctBand: [
                      SUGAR_BEET_QUALITY_BANDS.sugarContentPct.min,
                      SUGAR_BEET_QUALITY_BANDS.sugarContentPct.max,
                    ],
                    tarePctBand: [
                      SUGAR_BEET_QUALITY_BANDS.tarePct.min,
                      SUGAR_BEET_QUALITY_BANDS.tarePct.max,
                    ],
                    gradeBands: {
                      'US No. 1': `sugar >= ${SUGAR_BEET_QUALITY_BANDS.usNo1.minSugarPct}% and tare <= ${SUGAR_BEET_QUALITY_BANDS.usNo1.maxTarePct}%`,
                      'US No. 2': `sugar >= ${SUGAR_BEET_QUALITY_BANDS.usNo2.minSugarPct}% and tare <= ${SUGAR_BEET_QUALITY_BANDS.usNo2.maxTarePct}%`,
                      sample: 'otherwise',
                    },
                    valueFactorBand: [
                      SUGAR_BEET_QUALITY_BANDS.valueFactor.min,
                      SUGAR_BEET_QUALITY_BANDS.valueFactor.max,
                    ],
                    enablingTool: 'get_field_status',
                  },
                }
              : {}),
            intercrop:
              'strip intercrop: 2–6 adjacent zones with companion links; manage/spray/harvest each zone separately; true within-row mixing is not modeled',
            strips:
              strips.length > 0
                ? stripGuideText(
                    strips.map((strip) => ({
                      id: strip.id,
                      acres: strip.acres,
                      ...(strip.stripWidthM === undefined
                        ? {}
                        : { stripWidthM: strip.stripWidthM }),
                      ...(strip.cropStand === undefined
                        ? {}
                        : { cropStand: strip.cropStand as never }),
                      ...(strip.cropId === undefined
                        ? {}
                        : { cropId: strip.cropId }),
                      ...(strip.companionZoneId === undefined
                        ? {}
                        : { companionZoneId: strip.companionZoneId }),
                    })),
                  )
                : null,
            zonePlanting:
              'zone tools accept zoneId; plant/harvest/terminate/replant each zone separately with its own acres. ' +
              'Whole-field verbs on heterogeneous fields book and fan out per zone with per-zone outcome lines plus a MIXED_FIELD_USE_ZONE_TOOL notice (never a refusal). ' +
              '2-zone rotation demo: plant Z-01 to corn and Z-02 to soybean, manage/spray each strip separately, harvest two lots. ' +
              'Failed stands need terminate/replant per zone; neighbors keep growing.',
            lotsAndMarkets:
              'harvest returns one lot per zone (L-{field}-{zone}-{crop}) with per-zone grade/moisture/dock; sell_spot and haul accept lotId for separate sales. ' +
              'Zone yields aggregate for field-level insurance; price per lot for marketing.',
            thresholds: {
              zoneHarvest:
                'mature stage; PHI cleared; failed stands need terminate/replant (ZONE_FAILED)',
              moisture: (() => {
                const safe =
                  catalogCrop?.id === 'sorghum'
                    ? handlingProfile?.safe_storage_moisture_pct
                    : undefined;
                if (safe === null || safe === undefined) {
                  return `safe storage ≤ ${ZONE_SAFE_MOISTURE_PCT}%; high-moisture lots dock 6% (sample 12%)`;
                }
                return `safe storage ${safe.min}–${safe.max}%; high-moisture lots dock 6% (sample 12%)`;
              })(),
              replant:
                'refused only when remaining GDD cannot finish the crop before frost',
            },
            options: [
              'single-zone whole field',
              '2-zone intercrop strips',
              'variable-rate per zone via variable_rate_apply + fertilise_field',
            ],
          },
        },
      };
    },
  },
};

const getMaltingNGuidance: OrderedToolDefinition = {
  order: 7.6,
  tool: {
    name: 'get_malting_n_guidance',
    domain: 'observe',
    action: 'get_malting_n_guidance',
    phase: '*',
    readOnly: true,
    description:
      'Malting-barley N guidance: published protein response surface, the N-rate band hitting the 9–12.5% protein spec, timing uplifts and germination derived from a real seed lot record. Read-only; no rate is applied.',
    inputSchema: schemaWithExtraArgs('get_malting_n_guidance', 'observe', {
      fieldId: { type: 'string' },
      field_id: { type: 'string' },
      soilNSupplyLbAc: { type: 'number' },
      soil_n_supply_lb_ac: { type: 'number' },
      nitrogenTiming: {
        type: 'string',
        enum: ['pre_plant', 'side_dress', 'top_dress'],
      },
      nitrogen_timing: {
        type: 'string',
        enum: ['pre_plant', 'side_dress', 'top_dress'],
      },
      seedLotId: { type: 'string' },
      seed_lot_id: { type: 'string' },
      lotId: { type: 'string' },
      lot_id: { type: 'string' },
      seedLotKey: { type: 'string' },
      seed_lot_key: { type: 'string' },
    }),
    invoke: (state, args) => {
      const input = asRecord(args);
      const timingRaw = input['nitrogenTiming'] ?? input['nitrogen_timing'];
      const timing =
        timingRaw === 'top_dress' || timingRaw === 'side_dress'
          ? (timingRaw as 'top_dress' | 'side_dress')
          : 'pre_plant';
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field =
        fieldId.length > 0
          ? state.fields.find((candidate) => candidate.id === fieldId)
          : undefined;
      const supplied = numberArg(
        input,
        'soilNSupplyLbAc',
        numberArg(input, 'soil_n_supply_lb_ac', Number.NaN),
      );
      const soilNSupplyLbAc = Number.isFinite(supplied)
        ? supplied
        : field === undefined
          ? 20
          : Math.round(kgHaToLbAc(field.soil.nitrogenKgHa) * 10) / 10;
      const proteinAt = (rate: number) =>
        barleyProteinPctFromNitrogen({
          nitrogenRateLbAc: rate,
          nitrogenTiming: timing,
          soilNSupplyLbAc,
        });
      const responseSurface = Array.from({ length: 11 }, (_, index) => {
        const rate = index * 20;
        return { nitrogenRateLbAc: rate, proteinPct: proteinAt(rate) };
      });
      const inBand: number[] = [];
      for (let rate = 0; rate <= 400; rate += 1) {
        const protein = proteinAt(rate);
        if (
          protein >= MALTING_PROTEIN_BAND_PCT.min &&
          protein <= MALTING_PROTEIN_BAND_PCT.max
        ) {
          inBand.push(rate);
        }
      }
      const seedLotId = stringArgAny(
        input,
        'seedLotId',
        'seed_lot_id',
        'lotId',
        'lot_id',
        'seedLotKey',
        'seed_lot_key',
      );
      const seedLot =
        (seedLotId.length > 0
          ? state.inventory.find(
              (lot) =>
                lot.id === seedLotId || lot.seedLot?.lotKey === seedLotId,
            )?.seedLot
          : state.inventory.find(
              (lot) => lot.seedLot?.germinationPct !== undefined,
            )?.seedLot) ?? undefined;
      const storageFactor =
        seedLot?.storageCondition === 'uncontrolled'
          ? 0.95
          : seedLot?.storageCondition === 'ambient_shed'
            ? 0.98
            : 1;
      const germinationPct =
        seedLot?.germinationPct === undefined
          ? null
          : Math.round(seedLot.germinationPct * storageFactor * 100) / 100;
      return {
        state,
        code: 'OK',
        data: {
          crop: 'barley',
          targetProteinPct: [
            MALTING_PROTEIN_BAND_PCT.min,
            MALTING_PROTEIN_BAND_PCT.max,
          ],
          nitrogenTiming: timing,
          soilNSupplyLbAc,
          responseSurface,
          rateBandLbAc:
            inBand.length > 0
              ? { min: inBand[0], max: inBand[inBand.length - 1] }
              : null,
          timingUplifts: {
            pre_plant: 1,
            side_dress: 1.2,
            top_dress: 1.6,
          },
          germinationPct,
          germinationTargetPct: 95,
          germinationMeetsMalting:
            germinationPct === null ? null : germinationPct >= 95,
          seedLotKey: seedLot?.lotKey ?? null,
          enablingTool: germinationPct === null ? 'order_input' : null,
          enablingTools:
            germinationPct === null
              ? ['order_input', 'fertilise_field']
              : germinationPct < 95
                ? ['order_input', 'fertilise_field']
                : ['fertilise_field'],
          nitrogenEnablingTools: [
            'buy_machine',
            'unlay_machine',
            'configure_machine',
            'fertilise_field',
          ],
          prerequisiteNote:
            'Apply the N rate with fertilise_field; a nitrogen-capable machine (lime_capable_spreader) must be owned and unlaid and configured before the pass can run. A recorded N pass sets the harvest protein spec; with no pass the harvest falls back to soil N alone.',
        },
      };
    },
  },
};

const getNitrogenGuidance: OrderedToolDefinition = {
  order: 7.65,
  tool: {
    name: 'get_nitrogen_guidance',
    domain: 'observe',
    action: 'get_nitrogen_guidance',
    phase: '*',
    readOnly: true,
    description:
      'Crop N guidance from the crop catalog reference rate: advisory rate band and split-N timing for oats, barley, winter wheat, sorghum, canola and sunflower. Read-only; no rate is applied.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const crop = stringArgAny(input, 'crop', 'cropId', 'crop_id') || 'oats';
      const definition =
        context?.catalog === undefined
          ? undefined
          : findCropDefinition(context.catalog.crops, crop);
      if (definition === undefined || !SMALL_GRAIN_N_CROPS.has(crop)) {
        return {
          state,
          code: 'UNKNOWN_CROP',
          data: {
            crop,
            supportedCrops: [...SMALL_GRAIN_N_CROPS],
            catalogAvailable: context?.catalog !== undefined,
          },
        };
      }
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field =
        fieldId.length > 0
          ? state.fields.find((candidate) => candidate.id === fieldId)
          : undefined;
      const supplied = numberArg(input, 'soilNSupplyLbAc', Number.NaN);
      const soilNSupplyLbAc = Number.isFinite(supplied)
        ? supplied
        : field === undefined
          ? undefined
          : Math.round(kgHaToLbAc(field.soil.nitrogenKgHa) * 10) / 10;
      const recommendation = smallGrainNitrogenRecommendation({
        cropId: crop,
        nitrogenReferenceLbAc: definition.nitrogen_reference_lb_ac,
        ...(soilNSupplyLbAc === undefined ? {} : { soilNSupplyLbAc }),
      });
      return {
        state,
        code: 'OK',
        data: {
          crop,
          recommendation,
          soilNSupplyLbAc: soilNSupplyLbAc ?? null,
          note: 'Advisory only; use fertilise_field to apply a rate. Over-application incurs burn.',
        },
      };
    },
  },
};

const getBurnThresholds: OrderedToolDefinition = {
  order: 7.7,
  tool: {
    name: 'get_burn_thresholds',
    domain: 'observe',
    action: 'get_burn_thresholds',
    phase: '*',
    readOnly: true,
    description:
      'Per-cell nutrient burn and spray phytotoxicity thresholds: the locked threshold table, each crop full-season N/P/K demand and the kg/ha soil level where burn starts, plus which fields carry a grid so per-cell burn applies. Read-only; pair with fertilise_field and spray_field.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const cropArg = stringArgAny(input, 'crop', 'cropId', 'crop_id');
      const catalogCrops = context?.catalog?.crops.crops ?? [];
      const crops = catalogCrops.flatMap((crop) => {
        if (cropArg.length > 0 && crop.id !== cropArg) return [];
        const nitrogen = cropPotentialNutrientUptakeKgHa(
          crop.id,
          'nitrogen',
          1,
        );
        const phosphorus = cropPotentialNutrientUptakeKgHa(
          crop.id,
          'phosphorus',
          1,
        );
        const potassium = cropPotentialNutrientUptakeKgHa(
          crop.id,
          'potassium',
          1,
        );
        if (nitrogen === null && phosphorus === null && potassium === null) {
          return [];
        }
        return [
          {
            cropId: crop.id,
            demandKgHa: { nitrogen, phosphorus, potassium },
            nitrogenBurnTriggerKgHa:
              nitrogen === null
                ? null
                : Math.round(nitrogen * N_BURN_RATIO_TRIGGER * 10) / 10,
            phosphorusBurnTriggerKgHa:
              phosphorus === null
                ? null
                : Math.max(
                    PK_BURN_MIN_SOIL_KGHA,
                    phosphorus * PK_BURN_RATIO_TRIGGER,
                  ),
            potassiumBurnTriggerKgHa:
              potassium === null
                ? null
                : Math.max(
                    PK_BURN_MIN_SOIL_KGHA,
                    potassium * PK_BURN_RATIO_TRIGGER,
                  ),
          },
        ];
      });
      return {
        state,
        code: 'OK',
        data: {
          table: spatialNutrientSprayThresholdTable(),
          constants: {
            nitrogenBurnRatioTrigger: N_BURN_RATIO_TRIGGER,
            phosphorusPotassiumBurnRatioTrigger: PK_BURN_RATIO_TRIGGER,
            phosphorusPotassiumBurnMinSoilKgHa: PK_BURN_MIN_SOIL_KGHA,
            sprayOverRateTrigger: SPRAY_OVER_RATE_TRIGGER,
            sprayDamageCap: SPRAY_DAMAGE_CAP,
          },
          crops,
          fields: state.fields.map((field) => ({
            fieldId: field.id,
            zones: field.zones?.length ?? 0,
            gridRef: field.gridRef ?? null,
            gridEnabled:
              field.gridRef !== undefined && field.zones !== undefined,
            perCellBurn:
              field.gridRef !== undefined && field.zones !== undefined,
          })),
          caveat:
            cropArg.length > 0 && crops.length === 0
              ? 'unknown crop or no nutrient demand profile'
              : 'Thresholds apply per cell when the field carries both a grid ref and zones.',
        },
      };
    },
  },
};

const getSoilStatus: OrderedToolDefinition = {
  order: 1.8,
  tool: {
    name: 'get_soil_status',
    domain: 'observe',
    action: 'get_soil_report',
    phase: '*',
    description:
      'Alias of get_soil_report: soil-test history, completed results and a low-confidence texture prior. Accepts the same fieldId/field_id argument.',
    invoke: (state, args, context) =>
      soilReportTool === undefined
        ? {
            state,
            code: 'TOOL_NOT_AVAILABLE',
            data: { reason: 'get_soil_report is not registered' },
          }
        : soilReportTool.invoke(state, args, context),
  },
};

/** Current-day weather for a read, when the run seed is available. */
function weatherForRead(
  state: FarmState,
  context: ToolInvocationContext | undefined,
): ReturnType<typeof dailyWeather> | undefined {
  return weatherForStateRead({
    seed: context?.seed,
    climate: state.climate,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    events: state.events,
    tick: state.clock.ticks,
  });
}

type PublishedReadout =
  | VernalizationReadout
  | NectarWindowReadout
  | DrainageRetentionReadout
  | PopulationBonusSplitReadout
  | DriftGeometryReadout;

function validatedReadout<T extends PublishedReadout>(
  readout: T | undefined,
): T | undefined {
  if (readout === undefined) return undefined;
  return validateRegisteredToolReference(readout.enablingTool).ok
    ? readout
    : ({ ...readout, enablingTool: 'get_field_status' } as T);
}

function hiveSitingForField(
  state: FarmState,
  field: FarmState['fields'][number],
) {
  const nearest = nearestSensitiveNeighbour(state);
  const waterSetback = waterSetbackGate(state, field.id);
  const waterDistanceM = waterSetback.distanceM;
  const pastureAcres = field.pastureAcres ?? 0;
  const candidates = HIVE_SITE_KINDS.map((siteKind) => {
    const featureFactor =
      siteKind === 'stock_route'
        ? Math.max(0.2, Math.min(1, pastureAcres > 0 ? pastureAcres / 40 : 1))
        : siteKind === 'water_point'
          ? waterDistanceM === null
            ? 1
            : Math.max(0.2, 1 - waterDistanceM / 100)
          : 1;
    return {
      siteKind,
      ...assessHiveSiting(siteKind, {
        ...(nearest === undefined
          ? {}
          : { neighbourDistanceKm: nearest.distanceKm }),
        featureFactor,
      }),
      enablingTool: 'manage_bees',
    };
  });
  const recommended = candidates.reduce((best, candidate) =>
    candidate.hazardFactor < best.hazardFactor ? candidate : best,
  );
  return {
    fieldId: field.id,
    waterSetback,
    waterDistanceM,
    nearestSensitiveNeighbour: nearest ?? null,
    candidates,
    recommendedSiteKind: recommended.siteKind,
    enablingTool: 'manage_bees',
  };
}

/** Current-year soil-test verification for a field or one zone. */
function soilVerificationFor(
  state: FarmState,
  field: FarmState['fields'][number],
  zoneId?: string,
): { readonly verified: boolean; readonly testId?: string } {
  const currentYear = state.clock.yearIndex;
  const completed = (field.soilTests ?? [])
    .filter(
      (test) =>
        soilTestResultAvailable(test, state.clock) &&
        test.sampledAt.yearIndex === currentYear &&
        (zoneId === undefined
          ? test.zoneId === undefined
          : test.zoneId === undefined || test.zoneId === zoneId),
    )
    .sort(
      (left, right) =>
        right.availableAt.yearIndex * 365 +
        right.availableAt.day -
        (left.availableAt.yearIndex * 365 + left.availableAt.day),
    );
  const latest = completed[0];
  return latest === undefined
    ? { verified: false }
    : { verified: true, testId: latest.id };
}

/** Advisory pH band published instead of an unverified exact reading. */
function phAdvisoryBand(ph: number): string {
  return ph < 5.5
    ? 'strongly_acidic'
    : ph < 6
      ? 'moderately_acidic'
      : ph < 6.5
        ? 'slightly_acidic'
        : ph < 7.5
          ? 'neutral'
          : 'alkaline';
}

/** Advisory organic-matter band published instead of an unverified reading. */
function organicMatterAdvisoryBand(organicMatterPct: number): string {
  return organicMatterPct < 1.5
    ? 'low'
    : organicMatterPct < 3
      ? 'medium'
      : organicMatterPct < 5
        ? 'high'
        : 'very_high';
}

/** Advisory moisture band published instead of an unverified exact depth. */
function moistureAdvisoryBand(
  waterMm: number,
  fieldCapacityMm: number,
  wiltingPointMm: number,
): string {
  if (fieldCapacityMm <= wiltingPointMm) return 'unknown';
  const fraction =
    (waterMm - wiltingPointMm) / (fieldCapacityMm - wiltingPointMm);
  return fraction < 0.25
    ? 'dry'
    : fraction < 0.5
      ? 'recharging'
      : fraction < 0.8
        ? 'adequate'
        : 'near_capacity';
}

function derivedForField(
  state: FarmState,
  field: FarmState['fields'][number],
  weather: ReturnType<typeof weatherForRead>,
) {
  const derived = projectEnvironmentalDerived(
    { ...state, fields: [field] },
    {
      windMs: weather?.windMs ?? 0,
      windDirectionDeg: weather?.windDirectionDeg ?? 0,
      tMaxC: weather?.tMaxC ?? 20,
      tMinC: weather?.tMinC ?? 10,
      precipMm: weather?.precipMm ?? 0,
    },
  );
  const hasPasture = (field.pastureAcres ?? 0) > 0 || derived.graze.length > 0;
  return {
    nectarWindow: validatedReadout(derived.nectarWindow[0]),
    vernalization: validatedReadout(derived.vernalization[0]),
    drainageRetention: validatedReadout(derived.drainageRetention[0]),
    populationBonusSplit: validatedReadout(derived.populationBonusSplit[0]),
    driftGeometry: validatedReadout(derived.driftGeometry[0]),
    spikeProbabilityBand: derived.spikeProbabilityBand,
    // Paddock parasite/rest readout so get_field_status (the documented
    // readout entry) publishes the same graze slice as get_observation.
    graze: derived.graze,
    ...(hasPasture
      ? {
          pastureAcres: derived.pastureAcres,
          stocking: derived.stocking,
          acresPerAum: derived.acresPerAum,
          ...(derived.grazingReserve === undefined
            ? {}
            : { grazingReserve: derived.grazingReserve }),
        }
      : {}),
  };
}

/** Single field for a field-scoped read, or the first field as a default. */
function readField(
  state: FarmState,
  fieldId: string,
): FarmState['fields'][number] | undefined {
  return fieldId.length === 0
    ? state.fields[0]
    : state.fields.find((field) => field.id === fieldId);
}

/**
 * Annual erosion exposure for a field read. Uses the persisted Night rate when
 * the agronomy tick has written one, otherwise the same slope/cover/rain
 * estimate the tick would write, so an acquired-but-not-yet-ticked C quarter
 * discloses its erosion risk instead of reporting null.
 */
function fieldErosionExposureKgHa(field: FarmState['fields'][number]): number {
  if (field.erosionLossKgHa !== undefined) return field.erosionLossKgHa;
  const rate = erosionLossKgHaPerYear({
    slopePct: slopePctForField(field),
    annualRainMm: Math.max(
      LIVE_NORMAL_ANNUAL_PRECIP_MM,
      (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
    ),
    coverPct: coverFractionForField(field),
    residueKgHa: field.residueKgHa ?? 0,
  });
  return rate * tillagePolicyFor(field).erosionMultiplier;
}

const getFieldMicroclimate: OrderedToolDefinition = {
  order: 1.9,
  tool: {
    name: 'get_field_microclimate',
    domain: 'observe',
    action: 'get_field_microclimate',
    phase: '*',
    readOnly: true,
    description:
      'Return each field persisted microclimate profile, resolved location and local weather (rain/temperature/wind direction) versus the regional signal, plus current hail damage, the smoke/lightning work-window verdict, an advisory hailOutlook with the seeded swath band for upcoming days and the microclimate-to-grid coupling flag. Accepts fieldId/field_id.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const fields =
        fieldId.length === 0 ? state.fields : fieldList(state, input);
      if (fieldId.length > 0 && fields.length === 0) {
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      }
      const regional = weatherForRead(state, context);
      const rows = fields.map((field) => {
        const workWindow = assessWorkWindow(state, field.trafficable);
        const profile = fieldWeatherProfileForField(field);
        const local =
          context?.seed === undefined
            ? undefined
            : weatherForField({
                seed: context.seed,
                ...(state.climate === undefined
                  ? {}
                  : { climate: state.climate }),
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                fieldId: field.id,
                profile,
              });
        return {
          fieldId: field.id,
          profile,
          explicit: field.microclimate !== undefined,
          rainMmLast24h:
            (field as { rainMmLast24h?: number }).rainMmLast24h ?? 0,
          rainMmLast48h:
            (field as { rainMmLast48h?: number }).rainMmLast48h ?? 0,
          seasonPrecipMm:
            (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
          localWeather:
            local === undefined
              ? null
              : {
                  tMinC: local.tMinC,
                  tMaxC: local.tMaxC,
                  precipMm: local.precipMm,
                  windMs: local.windMs,
                  windDirectionDeg: local.windDirectionDeg,
                  et0Mm: local.et0Mm,
                  solarMj: local.solarMj,
                  relativeHumidityPct: local.relativeHumidityPct,
                  isWetDay: local.isWetDay ?? null,
                },
          regionalPrecipMm: regional?.precipMm ?? null,
          regionalTMinC: regional?.tMinC ?? null,
          regionalTMaxC: regional?.tMaxC ?? null,
          // Representative per-cell weather from the profile-aware standard
          // cell authority, so the agent can compare the field centroid cell
          // against the field average without waiting for a grid tick.
          ...(context?.seed === undefined || regional === undefined
            ? {}
            : {
                cellWeather: standardCellWeatherFor({
                  seed: context.seed,
                  fieldId: field.id,
                  weather: regional,
                  day: state.clock.day,
                  widthM: field.widthM,
                  lengthM: field.lengthM,
                  cols: 2,
                  rows: 2,
                  col: 0,
                  row: 0,
                  profile,
                  windDirectionDeg: regional.windDirectionDeg,
                }),
              }),
          workWindow: {
            spray: {
              status: workWindow.spray.status,
              code: workWindow.spray.code,
              enablingTool: workWindow.spray.enablingTool,
            },
            harvest: {
              status: workWindow.harvest.status,
              code: workWindow.harvest.code,
              enablingTool: workWindow.harvest.enablingTool,
            },
            outdoor: {
              status: workWindow.outdoor.status,
              code: workWindow.outdoor.code,
              enablingTool: workWindow.outdoor.enablingTool,
            },
          },
          hailDamagePct: field.cropStand?.hailDamagePct ?? null,
          hailReplantRecommended: hailReplantRecommendedForStand(
            field.cropStand,
          ),
          ...(context?.seed === undefined
            ? {}
            : {
                hailOutlook: hailOutlookForField(
                  state,
                  field,
                  context.seed,
                  context?.catalog,
                ),
              }),
          enablingTool: 'set_field_microclimate',
        };
      });
      return {
        state,
        code: 'OK',
        data: {
          microclimates: rows,
          microclimateGridCouplingEnabled: microclimateGridCouplingEnabledFor(
            state.runConfig,
          ),
        },
      };
    },
  },
};

const getDrainageRisk: OrderedToolDefinition = {
  order: 1.91,
  tool: {
    name: 'get_drainage_risk',
    domain: 'observe',
    action: 'get_drainage_risk',
    phase: '*',
    readOnly: true,
    description:
      'Return water-filled pore space, ponding, tile condition/blowout, effective drainage, waterway condition, blowout probability, calm-weather seasonal blowout risk and waterway sediment loss for a field. Accepts fieldId/field_id.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const wx = weatherForRead(state, context);
      const drainage = field.drainage;
      const wfps = waterFilledPoreSpace(field.soil);
      const rainMm = wx?.precipMm ?? 0;
      const slopePct = slopePctForField(field);
      const blowoutProbability = nightlyBlowoutRisk({
        state,
        field,
        seed: context?.seed ?? 'farmbench',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        drought: isEventActive(state.events, 'drought', state.clock.ticks),
      });
      const sedimentLossKgHa = (() => {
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
        return waterwayField.waterwayFraction > 0
          ? waterwaySedimentLossForField({
              field: waterwayField,
              runoffMm: runoffDepthForEvent({ precipMm: rainMm }),
              slopePct,
            })
          : 0;
      })();
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          waterFilledPoreSpace: Math.round(wfps * 1000) / 1000,
          pondDepthMm: Math.round(fieldPondDepthMm(field) * 10) / 10,
          slopePct,
          tileInstalled: drainage?.tileInstalled ?? false,
          tileBlowout: drainage?.tileBlowout ?? false,
          tileBlowoutDetail: drainage?.tileBlowoutDetail ?? null,
          tileConditionPct:
            drainage?.tileInstalled === true
              ? Math.round((drainage.tileCondition ?? 1) * 100)
              : null,
          outletBlocked: drainage?.outletBlocked ?? false,
          outletControl: drainage?.outletControl ?? 'free',
          outletSetDay: drainage?.outletSetDay ?? null,
          effectiveDrainageMmPerDay:
            drainage === undefined
              ? 0
              : Math.round(
                  effectiveDrainageCoefficientMmPerDay(
                    drainage,
                    state.clock.day,
                  ) * 10,
                ) / 10,
          waterwayConditionPct: Math.round(
            (drainage?.waterwayCondition ?? 1) * 100,
          ),
          blowoutProbability: Math.round(blowoutProbability * 1000) / 1000,
          seasonalBlowoutProbability:
            Math.round(
              blowoutProbabilityForField({
                field,
                rainMm: 0,
                windMs: 0,
                storm: false,
                yearIndex: state.clock.yearIndex,
              }) * 1000,
            ) / 1000,
          sedimentLossKgHa,
          yard: yardRunoffObservation(yardRunoffStateForFarm(state)),
          daysToTrafficable: estimatedDaysToTrafficable(field, state.clock.day),
          trafficabilityReason: fieldTrafficabilityReason(state, field),
          enablingTool:
            drainage?.tileInstalled !== true
              ? 'install_tile'
              : drainage.tileBlowout === true
                ? 'repair_tile'
                : 'manage_water_ops',
          enablingArgs: { fieldId: field.id },
        },
      };
    },
  },
};

const getErosionStatus: OrderedToolDefinition = {
  order: 1.92,
  tool: {
    name: 'get_erosion_status',
    domain: 'observe',
    action: 'get_erosion_status',
    phase: '*',
    readOnly: true,
    description:
      'Return season soil loss, phosphorus/potassium runoff and waterway sediment for a field, with the cover-management lever. Accepts fieldId/field_id.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const wx = weatherForRead(state, context);
      const runoffDepthMm = runoffDepthForEvent({
        precipMm: wx?.precipMm ?? 0,
      });
      const runoff = runoffForField({
        field,
        precipMm: runoffDepthMm,
      });
      const standSoilLostKgHa = field.cropStand?.soilLostKgHa ?? 0;
      const fieldErosionLossKgHa = fieldErosionExposureKgHa(field);
      // Project the same one-year pool loss the nightly debit produces: the
      // annual rate times the per-tick fraction over 365 nights.
      const projected = applyErosionSoilDebit(
        field.soil,
        fieldErosionLossKgHa,
        2,
        Math.min(0.2, fieldErosionLossKgHa / 100_000),
      );
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          erosionLossKgHa: fieldErosionLossKgHa,
          soilLostKgHa: standSoilLostKgHa + fieldErosionLossKgHa,
          standSoilLostKgHa,
          fieldErosionLossKgHa,
          erosionBasis:
            field.erosionLossKgHa === undefined
              ? ('estimated' as const)
              : ('persisted' as const),
          slopePct: slopePctForField(field),
          coverPct: Math.round(coverFractionForField(field) * 1000) / 1000,
          runoffPKgHa: Math.round(runoff.phosphorusKgHa * 100) / 100,
          runoffKKgHa: Math.round(runoff.potassiumKgHa * 100) / 100,
          projection: {
            basis: 'one-year-at-current-annual-rate',
            phosphorusLossKgHa:
              Math.round((projected.losses.phosphorusKgHa ?? 0) * 100) / 100,
            potassiumLossKgHa:
              Math.round((projected.losses.potassiumKgHa ?? 0) * 100) / 100,
            organicMatterLossPct:
              Math.round(projected.organicMatterLostPct * 100) / 100,
          },
          waterwayConditionPct: Math.round(
            (field.drainage?.waterwayCondition ?? 1) * 100,
          ),
          ...(field.lastNightlySoilLoss === undefined
            ? {}
            : { lastNightlySoilLoss: field.lastNightlySoilLoss }),
          enablingTool: 'get_soil_report',
        },
      };
    },
  },
};

const getNutrientStatus: OrderedToolDefinition = {
  order: 1.93,
  tool: {
    name: 'get_nutrient_status',
    domain: 'observe',
    action: 'get_nutrient_status',
    phase: '*',
    readOnly: true,
    description:
      "Return soil N/P/K pools, pH and lime status, and sufficiency rows for a field or one zone. Accepts fieldId/field_id, optional zoneId/zone_id (resolves that zone's own soil pools, falling back to the field soil), an optional cropId/crop/crop_id for the catalog N reference, and optional growthStageAtApplication.",
    inputSchema: schemaWithExtraArgs('get_nutrient_status', 'observe', {
      zoneId: {
        type: 'string',
        description:
          'Zone to read instead of the field aggregate; resolves zoneSoils[zoneId] and falls back to field.soil.',
      },
      zone_id: { type: 'string' },
      cropId: {
        type: 'string',
        description:
          'Optional crop override for the catalog N reference and guidance.',
      },
      crop_id: { type: 'string' },
      crop: { type: 'string' },
    }),
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const requestedZoneId = stringArgAny(input, 'zoneId', 'zone_id');
      const zone =
        requestedZoneId.length === 0
          ? undefined
          : (field.zones ?? []).find(
              (candidate) => candidate.id === requestedZoneId,
            );
      if (requestedZoneId.length > 0 && zone === undefined) {
        return {
          state,
          code: 'UNKNOWN_ID',
          data: { fieldId, zoneId: requestedZoneId },
        };
      }
      const soil =
        zone === undefined
          ? field.soil
          : (field.zoneSoils?.[zone.id] ?? field.soil);
      const cropId =
        stringArgAny(input, 'cropId', 'crop_id', 'crop') ||
        zone?.cropStand?.cropId ||
        field.cropStand?.cropId ||
        undefined;
      const cropDefinition =
        cropId === undefined || context?.catalog === undefined
          ? undefined
          : findCropDefinition(context.catalog.crops, cropId);
      const nitrogenRecommendationLbAc =
        cropDefinition?.nitrogen_reference_lb_ac ?? null;
      const growthStage =
        typeof input['growthStageAtApplication'] === 'string'
          ? input['growthStageAtApplication']
          : null;
      const stand = zone?.cropStand ?? field.cropStand;
      const uptake =
        stand !== undefined && cropId !== undefined
          ? nutrientUptakeProfile({
              cropId,
              actualUptakeKgHa: {
                nitrogen: stand.soilNutrientUptakeKgHa?.nitrogenKgHa ?? 0,
                phosphorus: stand.soilNutrientUptakeKgHa?.phosphorusKgHa ?? 0,
                potassium: stand.soilNutrientUptakeKgHa?.potassiumKgHa ?? 0,
              },
              gddAccrued: stand.gddAccrued,
              gddTarget: stand.gddTarget,
              soilPh: soil.ph,
            })
          : stand === undefined
            ? prePlantNutrientSufficiency({
                cropId: cropId ?? 'corn',
                soilNitrogenKgHa: soil.nitrogenKgHa,
                soilPhosphorusKgHa: soil.phosphorusKgHa,
                soilPotassiumKgHa: soil.potassiumKgHa,
                soilPh: soil.ph,
              })
            : null;
      const sufficiencyFor = (
        nutrient: 'nitrogen' | 'phosphorus' | 'potassium',
      ) =>
        nutrientSufficiencyBand(
          uptake?.rows.find((row) => row.nutrient === nutrient)
            ?.uptakeFraction ?? 1,
          uptake?.phQuality ?? phQualityFactor(soil.ph),
          soil.ph,
        );
      const splitPrePlant = splitNitrogenEfficacy(['pre_plant']).efficacyFactor;
      const splitTwoStage = splitNitrogenEfficacy([
        'pre_plant',
        'side_dress',
      ]).efficacyFactor;
      const fertiliseTool = validateRegisteredToolReference('fertilise_field');
      const enablingTool = fertiliseTool.ok
        ? fertiliseTool.tool
        : 'get_nutrient_status';
      const stockLb = (productId: string): number =>
        state.inventory
          .filter((lot) => lot.productId === productId && lot.unit === 'lb')
          .reduce((total, lot) => total + lot.quantity, 0);
      const p2o5StockLb = stockLb('fertilizer-p2o5');
      const k2oStockLb = stockLb('fertilizer-k2o');
      const maxP2o5RateLbPerAcre =
        fertilizerMaxRateLbPerAcre('fertilizer-p2o5', cropId) ?? null;
      const maxK2oRateLbPerAcre =
        fertilizerMaxRateLbPerAcre('fertilizer-k2o', cropId) ?? null;
      // An empty P/K shelf cannot be applied: the next useful tool is the
      // order desk, not the spreader.
      const nextEnablingTool =
        p2o5StockLb <= 0 && k2oStockLb <= 0 ? 'order_input' : enablingTool;
      const latestSoilTest = latestAvailableSoilTest(
        field.soilTests,
        state.clock,
      );
      const soilTestAverage = (key: 'phosphorusPpm' | 'potassiumPpm') => {
        const composites = latestSoilTest?.composites ?? [];
        if (composites.length === 0) return undefined;
        return (
          composites.reduce(
            (total, composite) => total + composite.analytes[key],
            0,
          ) / composites.length
        );
      };
      const soilTestPpm = soilTestAverage('phosphorusPpm');
      const soilTestKppm = soilTestAverage('potassiumPpm');
      const pkGuidance = phosphorusPotassiumLimeGuidance({
        ...(soilTestPpm === undefined ? {} : { soilTestPpm }),
        ...(soilTestKppm === undefined ? {} : { soilTestKppm }),
        soilPh: soil.ph,
      });
      const cropDemandKgHa = (nutrient: 'phosphorus' | 'potassium'): number =>
        cropId === undefined
          ? 0
          : (cropPotentialNutrientUptakeKgHa(cropId, nutrient, 1) ?? 0);
      const round = (value: number, places: number): number => {
        const scale = 10 ** places;
        return Math.round(value * scale) / scale;
      };
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          ...(zone === undefined ? {} : { zoneId: zone.id }),
          cropId: cropId ?? null,
          nitrogenRecommendationLbAc,
          soil: {
            nitrogenKgHa: soil.nitrogenKgHa,
            phosphorusKgHa: soil.phosphorusKgHa,
            potassiumKgHa: soil.potassiumKgHa,
            ph: soil.ph,
          },
          limeStatus: field.lime?.status ?? 'none',
          stoneLoad: field.stoneLoad ?? 0,
          compaction: field.compaction ?? 0,
          growthStageAtApplication: growthStage,
          nutrientBasis:
            stand === undefined ? 'pre_plant_soil' : 'standing_crop',
          sufficiency: {
            nitrogen: sufficiencyFor('nitrogen'),
            phosphorus: sufficiencyFor('phosphorus'),
            potassium: sufficiencyFor('potassium'),
            limitingNutrient: uptake?.limitingNutrient ?? null,
            phQuality:
              Math.round(
                (uptake?.phQuality ?? phQualityFactor(soil.ph)) * 1000,
              ) / 1000,
            nitrogenGuidanceHint:
              'see get_corn_mrtn_n_rate_band for a calibrated band',
            ...(uptake === null ? {} : { profile: uptake }),
          },
          fertilizerRetention: {
            singlePrePlantPassFactor: splitPrePlant,
            twoStageSplitFactor: splitTwoStage,
            note: 'single pre-plant N passes retain ~0.67 of the labelled rate; split pre_plant + side_dress restores retention',
          },
          applicationWindows: nitrogenApplicationWindows({
            cropId,
            stage: stand?.stage,
          }),
          // Catalog rates are oxide lb/ac while soil pools are elemental
          // kg/ha: publish the live conversion so a status read can be turned
          // into a defensible rate without guessing factors.
          conversion: {
            soilBasis: 'elemental kg/ha',
            catalogBasis: 'oxide lb/ac (P2O5, K2O)',
            soilPhosphorusAsP2O5LbPerAcre: round(
              elementalPKgHaToP2O5LbPerAcre(soil.phosphorusKgHa),
              2,
            ),
            soilPotassiumAsK2OLbPerAcre: round(
              elementalKKgHaToK2OLbPerAcre(soil.potassiumKgHa),
              2,
            ),
            elementalPKgHaPerP2O5LbPerAcre: round(
              p2o5KgHaToElementalPKgHa(poundsPerAcreToKilogramsPerHectare(1)),
              4,
            ),
            elementalKKgHaPerK2OLbPerAcre: round(
              k2oKgHaToElementalKKgHa(poundsPerAcreToKilogramsPerHectare(1)),
              4,
            ),
          },
          applicationGuidance: pkGuidance,
          fertilizerStock: {
            'fertilizer-p2o5': {
              onHandLb: p2o5StockLb,
              maxRateLbPerAcre: maxP2o5RateLbPerAcre,
              enablingTool: p2o5StockLb > 0 ? enablingTool : 'order_input',
            },
            'fertilizer-k2o': {
              onHandLb: k2oStockLb,
              maxRateLbPerAcre: maxK2oRateLbPerAcre,
              enablingTool: k2oStockLb > 0 ? enablingTool : 'order_input',
            },
          },
          burnBand: {
            phosphorusTriggerKgHa: round(
              Math.max(
                PK_BURN_MIN_SOIL_KGHA,
                cropDemandKgHa('phosphorus') * PK_BURN_RATIO_TRIGGER,
              ),
              2,
            ),
            potassiumTriggerKgHa: round(
              Math.max(
                PK_BURN_MIN_SOIL_KGHA,
                cropDemandKgHa('potassium') * PK_BURN_RATIO_TRIGGER,
              ),
              2,
            ),
            note: 'soil P/K above this pool burns crop quality (phosphorusBurn/potassiumBurn < 1)',
          },
          enablingTool: nextEnablingTool,
        },
      };
    },
  },
};

const getNitrogenBalance: OrderedToolDefinition = {
  order: 1.94,
  tool: {
    name: 'get_nitrogen_balance',
    domain: 'observe',
    action: 'get_nitrogen_balance',
    phase: '*',
    readOnly: true,
    description:
      'Return a field current-day nitrogen balance: soil nitrate pool, mineralization and denitrification fluxes, and the water-filled pore space gate. Accepts fieldId/field_id.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const wfps = waterFilledPoreSpace(field.soil);
      const nitrate = field.soil.nitrateNitrogenKgHa ?? field.soil.nitrogenKgHa;
      const settled = field.soil.lastProcessFlux;
      const settledHours = settled?.hours ?? 24;
      const dailyScale =
        settled === undefined ? 1 : 24 / Math.max(0.25, settledHours);
      const preDrainWfps = settled?.preDrainWaterFilledPoreSpace ?? wfps;
      const denitrification =
        settled === undefined
          ? dailyDenitrificationLossKgHa({
              nitrateNitrogenKgHa: Math.max(0, nitrate),
              soilTemperatureC: field.soil.temperatureC,
              waterFilledPoreSpace: preDrainWfps,
            })
          : settled.denitrificationKgHa * dailyScale;
      const mineralization =
        settled === undefined
          ? dailyNitrogenMineralizationKgHa({
              activeOrganicNitrogenKgHa: field.soil.activeOrganicNitrogenKgHa,
              soilTemperatureC: field.soil.temperatureC,
              waterContent: field.soil.waterMm / 1000,
              wiltingPoint: field.soil.wiltingPointMm / 1000,
              fieldCapacity: field.soil.fieldCapacityMm / 1000,
              saturation: field.soil.saturation,
            })
          : settled.mineralizationKgHa * dailyScale;
      const leaching =
        settled === undefined
          ? nitrateLeachingKgHa({
              nitrateNitrogenKgHa: nitrate,
              drainageMm:
                field.drainage === undefined
                  ? Math.max(
                      0,
                      (field as { rainMmLast24h?: number }).rainMmLast24h ?? 0,
                    )
                  : effectiveDrainageCoefficientMmPerDay(
                      field.drainage,
                      state.clock.day,
                    ),
              denitrificationKgHa: denitrification,
            })
          : settled.leachingKgHa * dailyScale;
      const ledger = field.soil.nitrogenProcessLedger;
      const closingTotalNKgHa =
        field.soil.nitrogenKgHa + field.soil.activeOrganicNitrogenKgHa;
      const applications = completedFertilizerApplications(state).filter(
        (application) =>
          application.fieldId === field.id &&
          application.productId === 'fertilizer-n',
      );
      let appliedNGrossKgHa = 0;
      let appliedNCreditedKgHa = 0;
      for (const application of applications) {
        const grossKgHa =
          field.acres > 0
            ? (application.quantityLb * 1.12085) / field.acres
            : 0;
        const retention = application.nitrogenRetentionFactor ?? 1;
        appliedNGrossKgHa += grossKgHa;
        appliedNCreditedKgHa += grossKgHa * retention;
      }
      const cropUptakeNKgHa =
        field.cropStand?.soilNutrientUptakeKgHa?.nitrogenKgHa ?? 0;
      const denitrifiedKgHa = ledger?.denitrifiedKgHa ?? 0;
      const leachedKgHa = ledger?.leachedKgHa ?? 0;
      const openingTotalNKgHa = ledger?.openingNitrogenKgHa ?? null;
      const residualKgHa =
        openingTotalNKgHa === null
          ? null
          : Math.round(
              (openingTotalNKgHa +
                appliedNCreditedKgHa -
                cropUptakeNKgHa -
                denitrifiedKgHa -
                leachedKgHa -
                closingTotalNKgHa) *
                1000,
            ) / 1000;
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          soilNitrateKgHa: nitrate,
          waterFilledPoreSpace: Math.round(wfps * 1000) / 1000,
          preDrainWaterFilledPoreSpace: Math.round(preDrainWfps * 1000) / 1000,
          denitrificationKgHaToday: Math.round(denitrification * 1000) / 1000,
          mineralizationKgHaToday: Math.round(mineralization * 1000) / 1000,
          leachingKgHa: Math.round(leaching * 1000) / 1000,
          leachingBasis:
            settled === undefined ? 'projected' : 'last_settled_tick',
          ...(ledger === undefined
            ? {}
            : {
                seasonMineralizedKgHa:
                  Math.round(ledger.mineralizedKgHa * 1000) / 1000,
                seasonDenitrifiedKgHa:
                  Math.round(ledger.denitrifiedKgHa * 1000) / 1000,
                seasonLeachedKgHa: Math.round(ledger.leachedKgHa * 1000) / 1000,
                processEvents: ledger.events,
              }),
          anaerobicGateOpen: preDrainWfps > DENITRIFICATION_ONSET_WFPS,
          anaerobicOnsetWfps: DENITRIFICATION_ONSET_WFPS,
          seasonPrecipMm:
            (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
          nitrogenAccount: {
            openingTotalNKgHa: openingTotalNKgHa ?? closingTotalNKgHa,
            appliedNGrossKgHa: Math.round(appliedNGrossKgHa * 1000) / 1000,
            appliedNCreditedKgHa:
              Math.round(appliedNCreditedKgHa * 1000) / 1000,
            cropUptakeNKgHa: Math.round(cropUptakeNKgHa * 1000) / 1000,
            mineralizedKgHa:
              Math.round((ledger?.mineralizedKgHa ?? 0) * 1000) / 1000,
            denitrifiedKgHa: Math.round(denitrifiedKgHa * 1000) / 1000,
            leachedKgHa: Math.round(leachedKgHa * 1000) / 1000,
            closingTotalNKgHa: Math.round(closingTotalNKgHa * 1000) / 1000,
            residualKgHa,
            reconciled: residualKgHa !== null && Math.abs(residualKgHa) <= 0.05,
          },
          enablingTool: 'get_nutrient_status',
        },
      };
    },
  },
};

const getReplantAdvice: OrderedToolDefinition = {
  order: 1.95,
  tool: {
    name: 'get_replant_advice',
    domain: 'observe',
    action: 'get_replant_advice',
    phase: '*',
    readOnly: true,
    description:
      'Return crusting emergence loss, population versus replant trigger and season feasibility for a stand. Accepts fieldId/field_id and optional crop and zoneId/zone_id; planting day and recent rain come from persisted stand data (rainMmLast48h overrides the live read).',
    invoke: (state, args) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const ignoredArgKeys = [
        'crop',
        'cropId',
        'crop_id',
        'plantingDay',
        'planting_day',
      ].filter((key) => input[key] !== undefined);
      const ignoredArgsData =
        ignoredArgKeys.length === 0 ? {} : { ignoredArgs: ignoredArgKeys };
      const requestedZoneId = stringArgAny(input, 'zoneId', 'zone_id');
      const callerRain = numberArg(
        input,
        'rainMmLast48h',
        numberArg(input, 'rain_mm_last_48h', Number.NaN),
      );
      const liveRain48h =
        (field as { rainMmLast48h?: number }).rainMmLast48h ?? 0;
      const rain48hOverride = Number.isFinite(callerRain)
        ? callerRain
        : liveRain48h;
      type ReplantRow = {
        readonly zoneId?: string;
        readonly cropId: string | null;
        readonly plantingDay: number | null;
        readonly emergedPlantsPerAcre: number | null;
        readonly targetPlantsPerAcre: number | null;
        readonly targetSource: 'planted' | 'trigger_table' | null;
        readonly crustLossPct: number;
        readonly failedStand: boolean;
        readonly replantRecommended: boolean;
        readonly hailReplantRecommended: boolean;
        readonly replantFeasible: boolean;
        readonly reason?: 'no-stand';
      };
      const adviceRow = (
        zoneId: string | undefined,
        stand: CropStand | undefined,
        soilTexture: string,
      ): ReplantRow => {
        const cropArg = stand?.cropId ?? '';
        const cropId = cropArg as keyof typeof REPLANT_TRIGGERS;
        const supported = Object.hasOwn(REPLANT_TRIGGERS, cropId);
        const plantingDay = stand?.plantingDay ?? Number.NaN;
        const persistedTarget = stand?.targetPlantsPerAcre;
        const target =
          persistedTarget ??
          (supported
            ? REPLANT_TRIGGERS[cropId].targetPlantsPerAcre
            : undefined);
        const rain48h = Math.max(stand?.crustRain48hMm ?? 0, rain48hOverride);
        const liveLoss = crustingEmergenceLossFraction(rain48h, soilTexture);
        const crustLossPct =
          stand?.crustLossPct ?? Math.round(liveLoss * 1000) / 10;
        const baseEmerged =
          stand?.emergedPlantsPerAcre ??
          (stand === undefined || target === undefined
            ? undefined
            : target * stand.populationFactor);
        const liveEmerged =
          baseEmerged !== undefined &&
          stand?.crustRain48hMm === undefined &&
          liveLoss > 0
            ? Math.max(0, baseEmerged * (1 - liveLoss))
            : baseEmerged;
        const trigger =
          supported &&
          liveEmerged !== undefined &&
          Number.isSafeInteger(plantingDay) &&
          plantingDay >= 1
            ? replantTriggered(
                cropId,
                liveEmerged,
                janDayOfYearFromRunDay(plantingDay),
              )
            : false;
        const feasible =
          stand === undefined
            ? false
            : replantFeasibleForDay(state.clock.day, stand.gddTarget);
        const failedStand = stand?.stage === 'failed';
        return {
          ...(zoneId === undefined ? {} : { zoneId }),
          cropId: supported ? cropId : null,
          plantingDay: Number.isFinite(plantingDay) ? plantingDay : null,
          emergedPlantsPerAcre: liveEmerged ?? null,
          targetPlantsPerAcre: target ?? null,
          targetSource:
            stand === undefined
              ? null
              : persistedTarget !== undefined
                ? 'planted'
                : supported
                  ? 'trigger_table'
                  : null,
          crustLossPct,
          failedStand,
          replantRecommended:
            failedStand || (stand?.replantRecommended ?? (trigger && feasible)),
          hailReplantRecommended: hailReplantRecommendedForStand(stand),
          replantFeasible: feasible,
          ...(stand === undefined ? { reason: 'no-stand' as const } : {}),
        };
      };

      const zoneStands = fieldZoneStands(field);
      const zoneList = field.zones ?? [];
      const zoneId = requestedZoneId.length > 0 ? requestedZoneId : undefined;
      if (zoneId !== undefined) {
        const zone = zoneList.find((candidate) => candidate.id === zoneId);
        if (zone === undefined)
          return { state, code: 'UNKNOWN_ID', data: { fieldId, zoneId } };
        const soil = field.zoneSoils?.[zoneId] ?? field.soil;
        const row = adviceRow(zoneId, zone.cropStand, soil.texture);
        return {
          state,
          code: 'OK',
          data: {
            fieldId: field.id,
            ...row,
            ...ignoredArgsData,
            enablingTool: 'plant_field',
          },
        };
      }
      if (field.cropStand !== undefined) {
        const row = adviceRow(undefined, field.cropStand, field.soil.texture);
        return {
          state,
          code: 'OK',
          data: {
            fieldId: field.id,
            ...row,
            ...ignoredArgsData,
            enablingTool: 'plant_field',
          },
        };
      }
      if (zoneStands.length > 0) {
        const zoneRows = zoneStands.map((entry) => {
          const soil = field.zoneSoils?.[entry.zoneId] ?? field.soil;
          return adviceRow(entry.zoneId, entry.stand, soil.texture);
        });
        const acresFor = new Map(zoneList.map((zone) => [zone.id, zone.acres]));
        const weighted = (
          pick: (row: ReplantRow) => number | null,
        ): number | null => {
          let totalAcres = 0;
          let sum = 0;
          for (const row of zoneRows) {
            const value = pick(row);
            if (value === null) continue;
            const acres = acresFor.get(row.zoneId ?? '') ?? 1;
            sum += value * acres;
            totalAcres += acres;
          }
          return totalAcres > 0 ? sum / totalAcres : null;
        };
        const crops = new Set(zoneRows.map((row) => row.cropId));
        const commonCrop = crops.size === 1 ? ([...crops][0] ?? null) : null;
        const plantingDays = new Set(zoneRows.map((row) => row.plantingDay));
        const commonPlantingDay =
          plantingDays.size === 1 ? ([...plantingDays][0] ?? null) : null;
        const rollUp: ReplantRow = {
          cropId: commonCrop,
          plantingDay: commonPlantingDay,
          emergedPlantsPerAcre: weighted((row) => row.emergedPlantsPerAcre),
          targetPlantsPerAcre: weighted((row) => row.targetPlantsPerAcre),
          targetSource: zoneRows.every((row) => row.targetSource === 'planted')
            ? 'planted'
            : 'trigger_table',
          crustLossPct:
            Math.round(
              Math.max(...zoneRows.map((row) => row.crustLossPct)) * 10,
            ) / 10,
          failedStand: zoneRows.some((row) => row.failedStand),
          replantRecommended: zoneRows.some((row) => row.replantRecommended),
          hailReplantRecommended: zoneRows.some(
            (row) => row.hailReplantRecommended,
          ),
          replantFeasible: zoneRows.some((row) => row.replantFeasible),
        };
        return {
          state,
          code: 'OK',
          data: {
            fieldId: field.id,
            ...rollUp,
            zones: zoneRows,
            ...ignoredArgsData,
            enablingTool: 'plant_field',
          },
        };
      }
      const empty = adviceRow(undefined, undefined, field.soil.texture);
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          ...empty,
          ...ignoredArgsData,
          enablingTool: 'plant_field',
        },
      };
    },
  },
};

const getSprayStopStatus: OrderedToolDefinition = {
  order: 1.96,
  tool: {
    name: 'get_spray_stop_status',
    domain: 'observe',
    action: 'get_spray_stop_status',
    phase: '*',
    readOnly: true,
    description:
      'Return the work-window verdict and a spray stop-rule breach check for a field. Accepts fieldId/field_id, an optional completionDay/completion_day (defaults to the current day), an optional stopRule with windKphMax/rainRisk, and an optional workOrderId/orderId to read the booked order\u2019s own stop rule and field.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const requestedOrderId = stringArgAny(
        input,
        'workOrderId',
        'work_order_id',
        'orderId',
        'order_id',
      );
      const bookedOrder =
        requestedOrderId.length === 0
          ? undefined
          : state.workOrders.find((order) => order.id === requestedOrderId);
      if (requestedOrderId.length > 0 && bookedOrder === undefined) {
        return {
          state,
          code: 'UNKNOWN_ID',
          data: { workOrderId: requestedOrderId },
        };
      }
      const requestedFieldId = stringArgAny(input, 'fieldId', 'field_id');
      const fieldId =
        requestedFieldId.length > 0
          ? requestedFieldId
          : (bookedOrder?.fieldId ?? '');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const workWindow = assessWorkWindow(state, field.trafficable);
      const raw = input['stopRule'] ?? input['stop_rule'];
      const rule =
        raw !== null && typeof raw === 'object'
          ? (raw as Record<string, unknown>)
          : undefined;
      const ruleNumber = (camel: string, snake: string): number | undefined => {
        const value = rule?.[camel] ?? rule?.[snake];
        return typeof value === 'number' && Number.isFinite(value)
          ? value
          : undefined;
      };
      // The booked order's own ticket cutoff is the default authority: the
      // floating agent must not have to re-supply the cutoff it wrote.
      const bookedSprayOrder =
        bookedOrder !== undefined &&
        bookedOrder.effectData?.kind === 'spray_field'
          ? bookedOrder
          : bookedOrder === undefined
            ? state.workOrders.find(
                (order) =>
                  order.fieldId === field.id &&
                  order.effectData?.kind === 'spray_field' &&
                  order.effectData.stopRule !== undefined &&
                  (order.status === 'active' || order.status === 'queued'),
              )
            : undefined;
      const bookedRule =
        bookedSprayOrder?.effectData?.kind === 'spray_field'
          ? bookedSprayOrder.effectData.stopRule
          : undefined;
      const windKphMax =
        ruleNumber('windKphMax', 'wind_kph_max') ?? bookedRule?.windKphMax;
      const rainRisk =
        ruleNumber('rainRisk', 'rain_risk') ?? bookedRule?.rainRisk;
      const stopRule = {
        ...(windKphMax === undefined ? {} : { windKphMax }),
        ...(rainRisk === undefined ? {} : { rainRisk }),
      };
      const requestedDay = numberArg(
        input,
        'completionDay',
        numberArg(input, 'completion_day', state.clock.day),
      );
      const weatherDay =
        Number.isSafeInteger(requestedDay) && requestedDay >= 1
          ? requestedDay
          : state.clock.day;
      const observedWeather =
        context?.seed === undefined
          ? undefined
          : weatherForSprayStop({
              seed: context.seed,
              fieldId: field.id,
              day: weatherDay,
              profile: fieldWeatherProfileForField(field),
            });
      const breach =
        observedWeather === undefined
          ? { breached: false, reasons: [] as readonly string[] }
          : sprayStopBreach({
              effectData: { stopRule } as never,
              weather: observedWeather,
            });
      const bloomActive = field.cropStand?.stage === 'flowering';
      const exposedColonies = bloomActive
        ? foragingColoniesNearField(state, field.id)
        : [];
      const noticeDaysRemaining = pollinatorNoticeDaysRemaining(
        state,
        field.id,
        state.clock,
      );
      const nearestSensitive = nearestSensitiveNeighbour(state);
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          weatherDay,
          // The multi-season resistance projection is published here so the
          // trajectory helper has a live tool surface, not a dead export.
          resistanceTrajectory: projectResistanceTrajectory({
            initial: sprayResistanceDecision(state, field.id).resistance,
            seasons: 3,
            sameModeUsesPerSeason: 2,
          }),
          // Hypothetical same-mode calculator: advisory only, never a
          // settlement input.
          resistanceTrajectoryBasis: 'advisory-projection' as const,
          settlementInput: false as const,
          workWindow: {
            spray: {
              status: workWindow.spray.status,
              code: workWindow.spray.code,
              enablingTool: workWindow.spray.enablingTool,
            },
          },
          pollinator: {
            bloomActive,
            coloniesForaging: exposedColonies.length > 0,
            exposedColonyIds: exposedColonies.map((entry) => entry.colony.id),
            pollinatorNoticeActive: noticeDaysRemaining !== null,
            noticeDaysRemaining,
            bloomSprayHazard:
              bloomActive &&
              exposedColonies.length > 0 &&
              noticeDaysRemaining === null,
            nearestSensitiveNeighbour:
              nearestSensitive === undefined
                ? null
                : {
                    id: nearestSensitive.id,
                    kind: nearestSensitive.kind,
                    distanceKm: nearestSensitive.distanceKm,
                    bearing: nearestSensitive.bearing,
                  },
            enablingTool:
              bloomActive &&
              exposedColonies.length > 0 &&
              noticeDaysRemaining === null
                ? 'manage_sprayer action=notify'
                : 'spray_field',
          },
          stopRule: formatSprayStopRule(stopRule as never),
          stopRuleValues: stopRule,
          ...(bookedSprayOrder === undefined
            ? {}
            : { workOrderId: bookedSprayOrder.id }),
          ...(observedWeather === undefined
            ? {}
            : { weather: observedWeather }),
          breach,
          ...(sclerotiniaAffectsCrop(field.cropStand?.cropId)
            ? {
                sclerotiniaPressure:
                  Math.round(
                    sclerotiniaDiseasePressure({
                      infectionPressure:
                        field.cropStand?.infectionPressure ?? null,
                      leafWetnessHours:
                        field.cropStand?.leafWetnessHours ?? null,
                    }) * 1000,
                  ) / 1000,
              }
            : {}),
          enablingTool: breach.breached ? 'manage_work_windows' : 'spray_field',
        },
      };
    },
  },
};

// @lat: [[tool-catalog#Tool catalog#Observation and memory]]
// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Shared observability tool entries constant used across observability calculations. */
export const observabilityToolEntries: readonly OrderedToolDefinition[] = [
  getStorageStatus,
  getFieldStatus,
  getSoilStatus,
  getZoneDetail,
  variableRateApply,
  getNavBreakdown,
  getZoneAlerts,
  milkTest,
  getCropGuide,
  getMaltingNGuidance,
  getNitrogenGuidance,
  getBurnThresholds,
  getFieldMicroclimate,
  getDrainageRisk,
  getErosionStatus,
  getNutrientStatus,
  getNitrogenBalance,
  getReplantAdvice,
  getSprayStopStatus,
  ...w3ReadToolEntries,
];
