/** Reporting: paginated zone/grid/herd observability and NAV report tools.
 * Surface-only except `variable_rate_apply`, which persists approved per-zone
 * plans for per-zone `fertilise_field`. All lists cap at 25 items; new tools are
 * additive and existing tools keep legacy defaults for omitted params.
 */

import {
  cropCalendarWindow,
  findCropDefinition,
  isSpecialtyCrop,
} from '../../catalog/crops.ts';
import {
  cropEconomicIndicators,
  provenanceGaps,
} from '../../catalog/economics.ts';
import {
  janDayOfYearFromRunDay,
  runDayFromJanDayOfYear,
} from '../../core/calendar.ts';
import {
  WINTER_WHEAT_CHILLING_HOURS,
  waterStressKyDiagnostics,
} from '../../engine/agronomy.ts';
import { blowoutProbabilityForField } from '../../engine/agronomy-field-weather.ts';
import {
  DEFAULT_WEED_SEEDBANK,
  sprayLabelPolicy,
  weedStageFromSeedbank,
} from '../../engine/application-constraints.ts';
import {
  activePollinationContractColonyIds,
  bloomSprayHiveRisk,
  effectiveHives,
  pollinationSensitivity,
  pollinationSensitivityForEffect,
  rentedHivesForField,
  pollinationHiveDeficit,
} from '../../engine/bees.ts';
import { hasOpenContractForCrop } from '../../engine/crop-completion.ts';
import { barleyProteinPctFromNitrogen } from '../../engine/crop-nutrients.ts';
import {
  alfalfaStandAgeFactor,
  MALTING_PROTEIN_BAND_PCT,
  rootHoldingWindowStatus,
  rotationPathogenPressure,
  SUGAR_BEET_QUALITY_BANDS,
  soilWaterFraction,
  specialtyCropEconomicsBand,
  sugarBeetQuality,
} from '../../engine/crop-quality.ts';
import {
  DEFAULT_FROST_DAY,
  describeManagementZoneSeam,
  stripGuideText,
  ZONE_GDD_TARGETS,
  ZONE_SAFE_MOISTURE_PCT,
} from '../../engine/crop-zones.ts';
import {
  aerationEquilibriumMoisturePct,
  maxDryingAirTempCForCrop,
  preSaleStorageRiskView,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from '../../engine/drying.ts';
import { validateRegisteredToolReference } from '../../engine/enabling-tool-integrity.ts';
import { FLOWER_SALE_UNIT, isFlowerLot } from '../../engine/flower-contract.ts';
import { herdWithdrawalActive } from '../../engine/food-safety.ts';
import { sproutDamagePctForHarvest } from '../../engine/harvest.ts';
import { dairyPerCow } from '../../engine/livestock-cohorts.ts';
import {
  cropUptakeBaseline,
  nutrientSufficiencyBand,
  nutrientUptakeProfile,
} from '../../engine/nutrient-demand.ts';
import {
  SMALL_GRAIN_N_CROPS,
  smallGrainNitrogenRecommendation,
} from '../../engine/nutrient-recommendations.ts';
import {
  type DrainageRetentionReadout,
  type DriftGeometryReadout,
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
  coverMixBiomassKgHa,
  coverMixGddFraction,
  coverMixStageForStand,
  frostEscapeProjectionFor,
  STAGE_GDD_FRACTIONS,
  vernalizationProgress,
  vernalizationSatisfied,
} from '../../engine/phenology.ts';
import {
  computeDetailedNav,
  forcedLiquidationBreakdown,
  type NavBreakdown,
  reconcileNavBreakdown,
  withNpcCapacityAdjustmentForState,
} from '../../engine/scoring.ts';
import {
  coverFractionForField,
  dailyDenitrificationLossKgHa,
  dailyNitrogenMineralizationKgHa,
  nitrateLeachingKgHa,
  nitrogenStress,
  projectWeedSeedbank,
  runoffForField,
  slopePctForField,
  soilTrafficabilityReason,
  waterFilledPoreSpace,
  waterStress,
} from '../../engine/soil.ts';
import { FRUIT_STONE_SENSITIVE_CROPS } from '../../engine/soil-grading.ts';
import { soilTestResultAvailable } from '../../engine/soil-test.ts';
import { kgHaToLbAc } from '../../engine/soil-variable-rate.ts';
import { SPECIALTY_PROGRAMME_TERMS } from '../../engine/specialty-contracts.ts';
import {
  formatSprayStopRule,
  sprayStopBreach,
  weatherForSprayStop,
} from '../../engine/spray-ticket-terms.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { isRootWeightUnit } from '../../engine/storage-logistics.ts';
import {
  effectiveDrainageCoefficientMmPerDay,
  waterwaySedimentLossForField,
} from '../../engine/tile-drainage.ts';
import {
  CALIBRATED_PLANTING_WINDOWS,
  CONTRACT_DISCOUNTED_CROPS,
  CONTRACT_FALLBACK_FACTOR,
  contractSettlementMode,
  crustingEmergenceLossFraction,
  finalPlantingDayForCrop,
  PLANTING_SLOPES,
  REPLANT_TRIGGERS,
  replantFeasibleForDay,
  replantTargetForCrop,
  replantTriggered,
} from '../../engine/timing-curves.ts';
import { varietiesForCrop } from '../../engine/varieties.ts';
import { fieldWaterBudgetView } from '../../engine/water-rights.ts';
import {
  dailyWeather,
  fieldWeatherProfileForField,
  frostPocketOffsetForProfile,
  NEUTRAL_RELATIVE_HUMIDITY_PCT,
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
  zoneGrowingLines,
  ZONE_ALERT_TYPES,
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
 * grain temperature, falling back to the same 25 C assumption the Night pass
 * and `preSaleStorageRiskView` use, never on the day's air temperature.
 * Shared with the storage registry readout; never declare another copy.
 */
export const PROVISIONAL_WARM_GRAIN_TEMP_C = 25;

const getStorageStatus: OrderedToolDefinition = {
  order: 1.4,
  tool: {
    name: 'get_storage_status',
    domain: 'observe',
    action: 'get_storage_status',
    phase: '*',
    description:
      'Read-only per-lot grain storage risk: moisture, wet-holding clock, mycotoxin index, silo heating, next-day spoilage and sample-grade suspicion, plus aeration equilibrium moisture from today’s weather.',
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
      const weather = weatherForRead(state, context);
      const airTemperatureC =
        weather === undefined ? 20 : (weather.tMinC + weather.tMaxC) / 2;
      const relativeHumidityPct =
        weather?.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT;
      const airSource = weather === undefined ? 'default' : 'weather';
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
        return preSaleStorageRiskView(
          [lot],
          grainTemperatureC,
          storageSensitive,
        ).map((readout) => ({
          ...readout,
          grainTemperatureC,
          grainTemperatureSource,
          grainTemperatureIsEstimate:
            grainTemperatureSource === 'provisional_assumption',
          equilibriumMoisturePct:
            readout.moisturePct === null ? null : equilibriumMoisturePct,
        }));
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
            storedYearIndex: storedYear,
            storedDay,
            ...(window.exceeded
              ? {
                  alert: {
                    code: 'ROOT_HOLDING_WINDOW_EXCEEDED',
                    message:
                      `${lot.productId} lot ${lot.id} held ${window.elapsedDays}d ` +
                      `past its ${window.windowDays}d catalog window`,
                    enablingTool: 'sell_spot',
                  },
                }
              : {}),
          },
        ];
      });
      const flowerLots = lots.flatMap((lot) => {
        if (!isFlowerLot(lot)) return [];
        const flower = lot.storageQuality?.flowerQuality;
        return [
          {
            lotId: lot.id,
            cropId: lot.productId,
            unit: lot.unit === FLOWER_SALE_UNIT ? lot.unit : FLOWER_SALE_UNIT,
            quantity: lot.quantity,
            grade: flower?.grade ?? lot.grade ?? null,
            vaseLifeDaysRemaining: flower?.remainingVaseLifeDays ?? null,
            initialVaseLifeDays: flower?.initialVaseLifeDays ?? null,
            turgorPct: flower?.turgorPct ?? null,
            damagePct: flower?.damagePct ?? null,
            holdingTempC: lot.storageQuality?.holdingTempC ?? null,
            holdingRhPct: lot.storageQuality?.holdingRhPct ?? null,
            enablingTool:
              lot.storageQuality === undefined
                ? 'manage_storage action=hold_flowers'
                : 'get_storage_status',
            enablingTools: [
              'manage_storage action=hold_flowers',
              'process_value_added_batch',
              'sell_direct',
            ],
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
          ...(flowerLots.length > 0
            ? { flowerEnablingTools: ['manage_storage action=hold_flowers', 'manage_storage'] }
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
  let accruedGdd = 0;
  for (const record of stand.qualityHistory) {
    accruedGdd += record.growthGdd ?? 0;
    if (accruedGdd >= stand.gddTarget * 0.95) {
      return Math.max(
        0,
        (clock.yearIndex - record.yearIndex) * 365 + clock.day - record.day,
      );
    }
  }
  return 0;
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
      enablingTool: 'get_crop_guide',
    });
  }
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
    alerts,
    advisory: true,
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
      'Paginated field status with per-zone soil/stand/prescription summary plus establishment factors, water budget/irrigation window, seven-day predicted harvest moisture and pond view when present. weedRisk is advisory only: persisted seedbank/carryover, same-mode resistance and a three-season projection with actionable alerts, never a settlement. Accepts field_ids[]; include_zones adds zone rows. Cursor pages at 25 items; sensor-covered zones note tighter reads.',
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
      const includeZones = input['include_zones'] !== false;
      const fields = fieldList(state, input);
      const water = waterBudgetFor(state);
      const weather = weatherForRead(state, context);
      if (
        (input['field_ids'] !== undefined ||
          input['fieldIds'] !== undefined ||
          stringArgAny(input, 'fieldId', 'field_id').length > 0) &&
        fields.length === 0
      ) {
        return { state, code: 'UNKNOWN_ID', data: { fields: [] } };
      }
      const described = describeManagementZoneSeam(state);
      const rows = fields.map((field) => {
        const catalogParcel = context?.catalog?.parcels.parcels.find(
          (parcel) => parcel.id === field.parcelId,
        );
        const parcelFeatures = catalogParcel?.features ?? field.parcelFeatures;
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
        const zones = includeZones
          ? detail?.zones.map((zone) => ({
              zoneId: zone.id,
              acres: zone.acres,
              cropId:
                zone.cropStand?.cropId ??
                zone.cropId ??
                field.cropStand?.cropId ??
                null,
              stage: zone.cropStand?.stage ?? field.cropStand?.stage ?? null,
              yieldPotentialPct: zone.yieldPotentialPct,
              ...(zonePending(zone.id) ? { prescriptionsPending: true } : {}),
            }))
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
          ...(field.erosionLossKgHa === undefined ? ['erosionLossKgHa'] : []),
          ...(field.cropStand?.soilLostKgHa === undefined
            ? ['soilLostKgHa']
            : []),
          ...(field.cropStand?.crustLossPct === undefined
            ? ['crustLossPct']
            : []),
          ...(field.cropStand?.replantRecommended === undefined
            ? ['replantRecommended']
            : []),
        ];
        return {
          fieldId: field.id,
          acres: field.acres,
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
          soilWaterMm: Math.round(field.soil.waterMm * 10) / 10,
          soilTempC: Math.round(field.soil.temperatureC * 10) / 10,
          soil: {
            texture: field.soil.texture,
            organicMatterPct:
              Math.round(field.soil.organicMatterPct * 100) / 100,
            nitrogenKgHa: Math.round(field.soil.nitrogenKgHa * 10) / 10,
            phosphorusKgHa: Math.round(field.soil.phosphorusKgHa * 10) / 10,
            potassiumKgHa: Math.round(field.soil.potassiumKgHa * 10) / 10,
            ph: Math.round(field.soil.ph * 10) / 10,
          },
          soilClass: field.soilClass,
          ...(parcelFeatures === undefined || parcelFeatures.length === 0
            ? {}
            : {
                parcelFeatures: [...parcelFeatures],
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
              }),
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
            note: 'published provisional land-rights quotes; advisory only, no ledger posting',
            noLedgerPosting: true,
          },
          drainage: field.drainage === undefined ? null : { ...field.drainage },
          fieldWaterBudget: fieldWaterBudgetView(state, field),
          weedRisk: weedRiskView(state, field),
          waterFilledPoreSpace:
            Math.round(waterFilledPoreSpace(field.soil) * 1000) / 1000,
          trafficabilityReason: soilTrafficabilityReason(field.soil),
          stoneLoad: field.stoneLoad ?? 0,
          ...(field.cropStand !== undefined &&
          FRUIT_STONE_SENSITIVE_CROPS.has(field.cropStand.cropId)
            ? {
                stoneDockageNote:
                  'Hand-picked fruit: stony ground bruises fruit at a gentler 0.6x dock; clean ground carries no stone dock.',
              }
            : {}),
          compaction: field.compaction ?? 0,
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
          tileInstalled: field.drainage?.tileInstalled ?? false,
          tileBlowout: field.drainage?.tileBlowout ?? false,
          tileConditionPct: Math.round(
            (field.drainage?.tileCondition ?? 1) * 100,
          ),
          effectiveDrainageMmPerDay:
            field.drainage === undefined
              ? 0
              : Math.round(
                  effectiveDrainageCoefficientMmPerDay(field.drainage) * 10,
                ) / 10,
          waterwayConditionPct: Math.round(
            (field.drainage?.waterwayCondition ?? 1) * 100,
          ),
          erosionLossKgHa: field.erosionLossKgHa ?? null,
          soilLostKgHa: field.cropStand?.soilLostKgHa ?? null,
          crustLossPct: field.cropStand?.crustLossPct ?? null,
          ...(notPublishedFieldMetrics.length > 0
            ? {
                notPublished: [...notPublishedFieldMetrics],
                source: 'field_state:unpublished' as const,
              }
            : {}),
          emergedPlantsPerAcre: field.cropStand?.emergedPlantsPerAcre ?? null,
          targetPlantsPerAcre:
            field.cropStand?.targetPlantsPerAcre ??
            (field.cropStand === undefined
              ? null
              : (replantTargetForCrop(field.cropStand.cropId) ?? null)),
          replantRecommended: field.cropStand?.replantRecommended ?? null,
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
          sclerotiniaPressure:
            sclerotiniaAffectsCrop(field.cropStand?.cropId)
              ? Math.round(
                  sclerotiniaDiseasePressure({
                    infectionPressure:
                      field.cropStand?.infectionPressure ?? null,
                    leafWetnessHours: field.cropStand?.leafWetnessHours ?? null,
                  }) * 1000,
                ) / 1000
              : null,
          hailDamagePct: field.cropStand?.hailDamagePct ?? null,
          hailReplantRecommended:
            field.cropStand !== undefined &&
            (field.cropStand.deathCause === 'hail' ||
              Math.max(0, field.cropStand.hailDamagePct ?? 0) >= 0.35),
          frostDamagePct: field.cropStand?.frostDamagePct ?? null,
          floweringHotDays: field.cropStand?.floweringHotDays ?? null,
          predictedFloweringDay: field.cropStand?.predictedFloweringDay ?? null,
          floweringProjection:
            field.cropStand?.predictedFloweringDay === undefined
              ? null
              : {
                  day: field.cropStand.predictedFloweringDay,
                  assumedGddPerDay: CALIBRATED_DAILY_GDD,
                  basis: 'fixed mean GDD/day from planting',
                  advisory: true,
                },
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
                      (field.cropStand.gddTarget - field.cropStand.gddAccrued) *
                        10,
                    ) / 10,
                  ),
                  enablingTool: 'harvest_field',
                },
              }),
          // Projected grain protein is the decisive malting gate, so it rides
          // the primary field read. Persisted N-program protein wins; the
          // fallback derives it from soil N via the published response surface.
          projectedGrainProteinPct: (() => {
            if (field.cropStand?.cropId !== 'barley') return null;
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
            field.cropStand?.cropId === 'barley'
              ? {
                  maltingBandPct: [
                    MALTING_PROTEIN_BAND_PCT.min,
                    MALTING_PROTEIN_BAND_PCT.max,
                  ],
                  enablingTools: ['get_malting_n_guidance', 'fertilise_field'],
                }
              : null,
          ...(() => {
            const stand = field.cropStand;
            if (
              stand === undefined ||
              stand.stage !== 'flowering' ||
              pollinationSensitivity(stand.cropId) <= 0
            ) {
              return {};
            }
            const foragingIds = activePollinationContractColonyIds(
              state.apiaryContracts,
              state.clock.yearIndex,
              state.clock.day,
            );
            const hives =
              effectiveHives(state.apiary, foragingIds) +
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
            const mode = contractSettlementMode(
              cropId,
              hasOpenContractForCrop(state, cropId),
            );
            return {
              contractSettlement: {
                cropId,
                mode,
                fallbackFactor: CONTRACT_FALLBACK_FACTOR,
                note:
                  mode === 'contract'
                    ? 'signed buyer contract earns the full settlement band'
                    : `no open contract: harvest and sale still work at the ${CONTRACT_FALLBACK_FACTOR}x spot/feed fallback, not a hard gate`,
                enablingTool: 'sign_forward_contract',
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
          ...(field.cropStand?.cropId === 'sorghum'
            ? (() => {
                const stand = field.cropStand;
                const waterStressIndex =
                  stand.etDeficitFactor === undefined
                    ? waterStress(field.soil)
                    : 1 - stand.etDeficitFactor;
                const nitrogenStressIndex = nitrogenStress(
                  field.soil,
                  cropUptakeBaseline('sorghum')?.nitrogenKgHa ?? 0,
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
          weedSeedbank: field.weedSeedbank ?? null,
          herbicideCarryover: field.herbicideCarryover ?? null,
          sprayApplications: field.sprayApplications ?? 0,
          rei: field.rei === undefined ? null : { ...field.rei },
          tillageSystem: field.tillageSystem ?? null,
          gddAccrued: Math.round(field.gddAccrued),
          crop: field.cropStand
            ? {
                id: field.cropStand.cropId,
                stage: field.cropStand.stage,
                ...(field.cropStand.varietyId === undefined
                  ? {}
                  : { varietyId: field.cropStand.varietyId }),
              }
            : null,
          ...(() => {
            const stand = field.cropStand;
            if (stand?.cropId !== 'sugar_beet') return {};
            const quality = sugarBeetQuality({
              cumulativeQuality: stand.cumulativeQuality,
              soilNitrogenKgHa: field.soil.nitrogenKgHa,
              soilWaterFraction: soilWaterFraction(field),
              daysDelayed: standingHarvestDelayDays(stand, state.clock),
            });
            const projected = {
              sugarContentPct: Math.round(quality.sugarContentPct * 100) / 100,
              tarePct: Math.round(quality.tarePct * 100) / 100,
              grade: quality.grade,
              valueFactor: Math.round(quality.valueFactor * 1000) / 1000,
              rootBulkingStage: 'grain_fill',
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
                  forageStage: alfalfaForageStageForGdd(
                    stand.gddAccrued,
                    stand.gddTarget,
                    state.clock.day >= 330,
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
            const harvestWindow =
              catalogCrop.harvest.kind === 'date_range'
                ? cropCalendarWindow(
                    catalogCrop.harvest.window,
                    catalogCrop.harvest.year_offset ?? 0,
                  )
                : null;
            const yearOffsetValue =
              catalogCrop.harvest.kind === 'date_range'
                ? (catalogCrop.harvest.year_offset ?? 0)
                : 0;
            const requiresMultiYear = (harvestWindow?.endDay ?? 0) > 365;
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
            if (field.cropStand?.cropId !== 'winter_wheat') return {};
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
          cropQuality:
            field.cropQuality === undefined ? null : { ...field.cropQuality },
          fieldHistory: (field.fieldHistory ?? []).slice(-4).map((entry) => ({
            cropId: entry.cropId,
            yearIndex: entry.yearIndex,
            ...(entry.yieldPerAcre === undefined
              ? {}
              : { yieldPerAcre: entry.yieldPerAcre }),
          })),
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
            return {
              coverMix: {
                forageKgHa: Math.round(biomassKgHa),
                nitrogenCreditPotentialLbAc: Math.round(creditLbAc * 100) / 100,
                serviceCreditCents: Math.round(
                  (catalogCrop?.soil_service_credit_cents_ac ?? 0) *
                    field.acres,
                ),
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
          ...(prescriptions === undefined ? {} : { prescriptions }),
          ...(prescriptionsPending ? { prescriptionsPending: true } : {}),
          sensor: sensorScopeNote(sensors, field.id).note,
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
          sprayLabelPolicy: sprayLabelPolicy(),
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
          readonly cropStand?: {
            readonly cropId: string;
            readonly stage: string;
          };
          readonly yieldPotentialPct?: number;
          readonly pestLevel?: number;
          readonly diseaseLevel?: number;
          readonly lastScoutedYearIndex?: number;
          readonly lastScoutedDay?: number;
          readonly progress?: Readonly<Record<string, number>>;
        }[];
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
        const page = pageOf(cursor, limit);
        // A page-walk audit proves the cursor sequence covers the zone: it
        // walks to null and reports whether every cell appeared exactly once.
        const pageAudit = (() => {
          const seen = new Set<number>();
          let walkCursor = 0;
          let pages = 0;
          let duplicate = false;
          for (;;) {
            const walked = pageOf(walkCursor, limit);
            pages += 1;
            for (const row of walked.rows) {
              if (seen.has(row.cellIdx)) duplicate = true;
              seen.add(row.cellIdx);
            }
            if (walked.nextCursor === null || pages > 10_000) break;
            walkCursor = walked.nextCursor;
          }
          return {
            pages,
            cellsCovered: seen.size,
            cellsTotal: totalCells,
            complete: seen.size === totalCells && !duplicate,
            duplicate,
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
            cropId:
              zone.cropStand?.cropId ??
              zone.cropId ??
              field.cropStand?.cropId ??
              null,
            stage: zone.cropStand?.stage ?? field.cropStand?.stage ?? null,
            yieldPotentialPct: zone.yieldPotentialPct ?? 100,
            pestLevel: zone.pestLevel ?? null,
            diseaseLevel: zone.diseaseLevel ?? null,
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
    land: nav.land,
    receivables: nav.receivables,
    prepaidExpenses: nav.prepaidExpenses,
    coopEquity: nav.coopEquity,
    automationAssets: nav.automationAssets ?? 0,
    sensors: nav.sensors ?? 0,
    waterRights: nav.waterRights ?? 0,
    infrastructureAssets: nav.infrastructureAssetNavCents ?? 0,
    manureFacilities: nav.manureFacilityNavCents ?? 0,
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
      const section =
        typeof input['section'] === 'string' ? input['section'] : 'all';
      const detailed = computeDetailedNav(state);
      const nav = {
        ...detailed,
        ...withNpcCapacityAdjustmentForState(detailed, state),
      };
      const forcedNav = withNpcCapacityAdjustmentForState(
        forcedLiquidationBreakdown(state),
        state,
      );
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
      'Reference bulletin: stages, GDD targets, planting windows, intercrop strip options and zone harvest thresholds. Mechanics only, no agronomic judgment.',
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
                  ? cropCalendarWindow(catalogCrop.harvest.window)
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
          : (
              Object.keys(
                STAGE_GDD_FRACTIONS,
              ) as (keyof typeof STAGE_GDD_FRACTIONS)[]
            ).map((stage) => ({
              stage,
              gddTarget: Math.round(
                STAGE_GDD_FRACTIONS[stage] * catalogCrop.gdd.to_maturity_c_days,
              ),
            }));
      const handlingProfile =
        catalogCrop === undefined || context?.catalog === undefined
          ? undefined
          : context.catalog.grainHandling.profiles.find(
              (profile) => profile.crop_id === catalogCrop.id,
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
              varieties: varietiesForCrop(catalogCrop.id).map((variety) => ({
                id: variety.id,
                gddToMaturity: variety.gddToMaturity,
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
              harvestWindow:
                catalogCrop.harvest.kind === 'date_range'
                  ? catalogCrop.harvest.window
                  : null,
              basePrice: catalogCrop.base_price,
              basePriceCentsPerUnit:
                catalogCrop.base_price?.amount_cents ?? null,
              safeStorageMoisturePct:
                handlingProfile?.safe_storage_moisture_pct?.max ??
                ZONE_SAFE_MOISTURE_PCT,
              maxDryingAirTempC: maxDryingAirTempCForCrop(catalogCrop.id),
              testWeight: handlingProfile?.test_weight_lb_per_bu?.max ?? null,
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
                      note: 'Root lots store through store_root_crop and settle at the published coop basis only with an open contract; otherwise the spot/feed fallback factor applies.',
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
              const runDays = cropCalendarWindow(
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
          ...(catalogCrop === undefined && context?.catalog !== undefined
            ? { unknownId: true, reason: 'no catalog crop matches this id' }
            : {}),
          ...(catalogCrop === undefined
            ? {}
            : {
                catalogWindow: window,
                harvestWindowRunDays: harvestHorizon?.runDays ?? null,
                yearOffset: harvestHorizon?.yearOffset ?? 0,
                requiresMultiYear: harvestHorizon?.requiresMultiYear ?? false,
                harvestHorizon,
                vernalizationIncluded:
                  catalogCrop.gdd.vernalization_included === true,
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
                      contractSettlementNote: `A signed buyer contract earns the full settlement band; without one this crop remains harvestable and saleable at the ${CONTRACT_FALLBACK_FACTOR}x spot/feed fallback (no hard gate).`,
                      enablingTool: 'sign_forward_contract',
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
            stages:
              catalogCrop?.gdd.basis === 'per_cut'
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
    invoke: (state, args) => {
      const input = asRecord(args);
      const timing =
        input['nitrogenTiming'] === 'top_dress' ||
        input['nitrogenTiming'] === 'side_dress'
          ? (input['nitrogenTiming'] as 'top_dress' | 'side_dress')
          : 'pre_plant';
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field =
        fieldId.length > 0
          ? state.fields.find((candidate) => candidate.id === fieldId)
          : undefined;
      const supplied = numberArg(input, 'soilNSupplyLbAc', Number.NaN);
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
      const seedLotId = stringArgAny(input, 'seedLotId', 'lotId', 'seedLotKey');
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
          seedLotKey: seedLot?.lotKey ?? null,
          enablingTool: germinationPct === null ? 'order_input' : null,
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
      'Small-grain N guidance from the crop catalog reference rate: advisory rate band and split-N timing for oats, barley and winter wheat. Read-only; no rate is applied.',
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
  return {
    nectarWindow: validatedReadout(derived.nectarWindow[0]),
    vernalization: validatedReadout(derived.vernalization[0]),
    drainageRetention: validatedReadout(derived.drainageRetention[0]),
    populationBonusSplit: validatedReadout(derived.populationBonusSplit[0]),
    driftGeometry: validatedReadout(derived.driftGeometry[0]),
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

const getFieldMicroclimate: OrderedToolDefinition = {
  order: 1.9,
  tool: {
    name: 'get_field_microclimate',
    domain: 'observe',
    action: 'get_field_microclimate',
    phase: '*',
    readOnly: true,
    description:
      'Return each field persisted microclimate profile, resolved location and local weather (rain/temperature/wind) versus the regional signal, plus the smoke/lightning work-window verdict. Accepts fieldId/field_id.',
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
                },
          regionalPrecipMm: regional?.precipMm ?? null,
          workWindow: {
            spray: {
              status: workWindow.spray.status,
              code: workWindow.spray.code,
              enablingTool: workWindow.spray.enablingTool,
            },
            outdoor: {
              status: workWindow.outdoor.status,
              code: workWindow.outdoor.code,
              enablingTool: workWindow.outdoor.enablingTool,
            },
          },
          enablingTool: 'set_field_microclimate',
        };
      });
      return { state, code: 'OK', data: { microclimates: rows } };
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
      'Return water-filled pore space, ponding, tile condition/blowout, effective drainage, waterway condition, blowout probability and waterway sediment loss for a field. Accepts fieldId/field_id.',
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
      const blowoutProbability = blowoutProbabilityForField({
        field,
        rainMm,
        yearIndex: state.clock.yearIndex,
      });
      const sedimentLossKgHa =
        drainage === undefined
          ? 0
          : waterwaySedimentLossForField({
              field: drainage,
              runoffMm: rainMm,
              slopePct,
            });
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          waterFilledPoreSpace: Math.round(wfps * 1000) / 1000,
          pondDepthMm:
            Math.round(
              (drainage?.pondDepthMm ?? Math.max(0, wfps - 0.85) * 10) * 10,
            ) / 10,
          slopePct,
          tileInstalled: drainage?.tileInstalled ?? false,
          tileBlowout: drainage?.tileBlowout ?? false,
          tileConditionPct: Math.round((drainage?.tileCondition ?? 1) * 100),
          outletBlocked: drainage?.outletBlocked ?? false,
          outletControl: drainage?.outletControl ?? 'free',
          outletSetDay: drainage?.outletSetDay ?? null,
          effectiveDrainageMmPerDay:
            drainage === undefined
              ? 0
              : Math.round(
                  effectiveDrainageCoefficientMmPerDay(drainage) * 10,
                ) / 10,
          waterwayConditionPct: Math.round(
            (drainage?.waterwayCondition ?? 1) * 100,
          ),
          blowoutProbability: Math.round(blowoutProbability * 1000) / 1000,
          sedimentLossKgHa,
          trafficabilityReason: soilTrafficabilityReason(field.soil),
          enablingTool:
            drainage?.tileInstalled !== true
              ? 'install_tile'
              : drainage.tileBlowout === true
                ? 'repair_tile'
                : 'manage_water_ops',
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
      const runoff = runoffForField({
        field,
        precipMm: wx?.precipMm ?? 0,
      });
      const standSoilLostKgHa = field.cropStand?.soilLostKgHa ?? 0;
      const fieldErosionLossKgHa = field.erosionLossKgHa ?? 0;
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          erosionLossKgHa: fieldErosionLossKgHa,
          soilLostKgHa: standSoilLostKgHa + fieldErosionLossKgHa,
          standSoilLostKgHa,
          fieldErosionLossKgHa,
          slopePct: slopePctForField(field),
          coverPct: Math.round(coverFractionForField(field) * 1000) / 1000,
          runoffPKgHa: Math.round(runoff.phosphorusKgHa * 100) / 100,
          runoffKKgHa: Math.round(runoff.potassiumKgHa * 100) / 100,
          waterwayConditionPct: Math.round(
            (field.drainage?.waterwayCondition ?? 1) * 100,
          ),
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
      'Return soil N/P/K pools, pH and lime status, and sufficiency rows for a field. Accepts fieldId/field_id, an optional cropId/crop/crop_id for the catalog N reference, and optional growthStageAtApplication.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const cropId =
        stringArgAny(input, 'cropId', 'crop_id') ||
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
      const stand = field.cropStand;
      const uptake =
        stand === undefined || cropId === undefined
          ? null
          : nutrientUptakeProfile({
              cropId,
              actualUptakeKgHa: {
                nitrogen: stand.soilNutrientUptakeKgHa?.nitrogenKgHa ?? 0,
                phosphorus: stand.soilNutrientUptakeKgHa?.phosphorusKgHa ?? 0,
                potassium: stand.soilNutrientUptakeKgHa?.potassiumKgHa ?? 0,
              },
              gddAccrued: stand.gddAccrued,
              gddTarget: stand.gddTarget,
              soilPh: field.soil.ph,
            });
      const sufficiencyFor = (
        nutrient: 'nitrogen' | 'phosphorus' | 'potassium',
      ) =>
        nutrientSufficiencyBand(
          uptake?.rows.find((row) => row.nutrient === nutrient)
            ?.uptakeFraction ?? 1,
          uptake?.phQuality ?? 1,
        );
      const fertiliseTool = validateRegisteredToolReference('fertilise_field');
      const enablingTool = fertiliseTool.ok
        ? fertiliseTool.tool
        : 'get_nutrient_status';
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          cropId: cropId ?? null,
          nitrogenRecommendationLbAc,
          soil: {
            nitrogenKgHa: field.soil.nitrogenKgHa,
            phosphorusKgHa: field.soil.phosphorusKgHa,
            potassiumKgHa: field.soil.potassiumKgHa,
            ph: field.soil.ph,
          },
          limeStatus: field.lime?.status ?? 'none',
          stoneLoad: field.stoneLoad ?? 0,
          compaction: field.compaction ?? 0,
          growthStageAtApplication: growthStage,
          sufficiency: {
            nitrogen: sufficiencyFor('nitrogen'),
            phosphorus: sufficiencyFor('phosphorus'),
            potassium: sufficiencyFor('potassium'),
            limitingNutrient: uptake?.limitingNutrient ?? null,
            nitrogenGuidanceHint:
              'see get_corn_mrtn_n_rate_band for a calibrated band',
            ...(uptake === null ? {} : { profile: uptake }),
          },
          enablingTool,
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
      const denitrification = dailyDenitrificationLossKgHa({
        nitrateNitrogenKgHa: Math.max(0, nitrate),
        soilTemperatureC: field.soil.temperatureC,
        waterFilledPoreSpace: wfps,
      });
      const mineralization = dailyNitrogenMineralizationKgHa({
        activeOrganicNitrogenKgHa: field.soil.activeOrganicNitrogenKgHa,
        soilTemperatureC: field.soil.temperatureC,
        waterContent: field.soil.waterMm / 1000,
        wiltingPoint: field.soil.wiltingPointMm / 1000,
        fieldCapacity: field.soil.fieldCapacityMm / 1000,
        saturation: field.soil.saturation,
      });
      const ledger = field.soil.nitrogenProcessLedger;
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          soilNitrateKgHa: nitrate,
          waterFilledPoreSpace: Math.round(wfps * 1000) / 1000,
          denitrificationKgHaToday: Math.round(denitrification * 1000) / 1000,
          mineralizationKgHaToday: Math.round(mineralization * 1000) / 1000,
          leachingKgHa:
            Math.round(
              nitrateLeachingKgHa({
                nitrateNitrogenKgHa: nitrate,
                drainageMm:
                  field.drainage === undefined
                    ? Math.max(
                        0,
                        (field as { rainMmLast24h?: number }).rainMmLast24h ??
                          0,
                      )
                    : effectiveDrainageCoefficientMmPerDay(field.drainage),
                denitrificationKgHa: denitrification,
              }) * 1000,
            ) / 1000,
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
          anaerobicGateOpen: wfps > 0.6,
          seasonPrecipMm:
            (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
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
      'Return crusting emergence loss, population versus replant trigger and season feasibility for a stand. Accepts fieldId/field_id and optional crop; planting day and recent rain come from persisted stand data.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const stand = field.cropStand;
      const cropArg =
        stringArgAny(input, 'crop', 'cropId', 'crop_id') || stand?.cropId;
      const cropId = cropArg as keyof typeof REPLANT_TRIGGERS;
      const supported = Object.hasOwn(REPLANT_TRIGGERS, cropId);
      const plantingDay = stand?.plantingDay ?? NaN;
      const ignoredCallerFields = [
        ...(Object.hasOwn(input, 'plantingDay') ? ['plantingDay'] : []),
        ...(Object.hasOwn(input, 'rainMmLast48h') ? ['rainMmLast48h'] : []),
      ];
      const plants = stand?.emergedPlantsPerAcre;
      const trigger =
        supported &&
        Number.isFinite(plants ?? NaN) &&
        Number.isSafeInteger(plantingDay) &&
        plantingDay >= 1
          ? replantTriggered(
              cropId,
              plants as number,
              janDayOfYearFromRunDay(plantingDay),
            )
          : false;
      const crustLoss = crustingEmergenceLossFraction(
        stand?.crustRain48hMm ?? 0,
        field.soil.texture,
      );
      const hailReplantRecommended =
        stand !== undefined &&
        (stand.deathCause === 'hail' ||
          Math.max(0, stand.hailDamagePct ?? 0) >= 0.35);
      const feasible =
        stand === undefined
          ? false
          : replantFeasibleForDay(state.clock.day, stand.gddTarget);
      const persistedTarget = stand?.targetPlantsPerAcre;
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          cropId: supported ? cropId : null,
          plantingDay: Number.isFinite(plantingDay) ? plantingDay : null,
          emergedPlantsPerAcre: plants ?? null,
          targetPlantsPerAcre:
            persistedTarget ??
            (supported ? REPLANT_TRIGGERS[cropId].targetPlantsPerAcre : null),
          targetSource:
            persistedTarget !== undefined
              ? 'planted'
              : supported
                ? 'trigger_table'
                : null,
          crustLossPct:
            stand?.crustLossPct ?? Math.round(crustLoss * 1000) / 10,
          replantRecommended:
            stand?.replantRecommended ?? (trigger && feasible),
          hailReplantRecommended,
          replantFeasible: feasible,
          ...(ignoredCallerFields.length === 0
            ? {}
            : { ignoredArgs: ignoredCallerFields }),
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
      'Return the work-window verdict and a spray stop-rule breach check for a field. Accepts fieldId/field_id, an optional completionDay/completion_day (defaults to the current day), and an optional stopRule with windKphMax/rainRisk.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const workWindow = assessWorkWindow(state, field.trafficable);
      const raw = input['stopRule'] ?? input['stop_rule'];
      const rule =
        raw !== null && typeof raw === 'object'
          ? (raw as Record<string, unknown>)
          : undefined;
      const stopRule = {
        ...(typeof rule?.['windKphMax'] === 'number'
          ? { windKphMax: rule['windKphMax'] }
          : {}),
        ...(typeof rule?.['rainRisk'] === 'number'
          ? { rainRisk: rule['rainRisk'] }
          : {}),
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
      const breach =
        context?.seed === undefined
          ? { breached: false, reasons: [] as readonly string[] }
          : sprayStopBreach({
              effectData: { stopRule } as never,
              weather: weatherForSprayStop({
                seed: context.seed,
                fieldId: field.id,
                day: weatherDay,
              }),
            });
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
          workWindow: {
            spray: {
              status: workWindow.spray.status,
              code: workWindow.spray.code,
              enablingTool: workWindow.spray.enablingTool,
            },
          },
          stopRule: formatSprayStopRule(stopRule as never),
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
  getFieldMicroclimate,
  getDrainageRisk,
  getErosionStatus,
  getNutrientStatus,
  getNitrogenBalance,
  getReplantAdvice,
  getSprayStopStatus,
  ...w3ReadToolEntries,
];
