/** Foundation tool entries for post-A-H seams; E2 owns the livestock/apiary/chains entries. */
import shippedApiaryCatalog from '../../catalog/data/apiary/apiary.json' with {
  type: 'json',
};
import {
  APIARY_CHORE_PHASE_CAP,
  splitGate,
} from '../../engine/apiary-gates.ts';
import {
  apiaryExtractionLabour,
  apiaryStorageQuality,
  assessHiveSiting,
  buyerChannelCapacityLb,
  driftExposureForPlacement,
  HONEY_STORAGE_DEFAULTS,
  hiveSitingLandscape,
  honeyGradeFromHiveState,
  SMOKE_TAINT_ONSET_INDEX,
  varroaSeasonFactor,
} from '../../engine/apiary-quality.ts';
import {
  colonyWaterObservation,
  derivedApiaryBuyerStanding,
  deriveWinterRisk,
  MITE_SEASONAL_GAIN,
  nextQueenCheckpoint,
  predictMiteThresholdDay,
  WINTER_RISK_MITE_THRESHOLD,
} from '../../engine/bees.ts';
import {
  apiaryWinterSurvivors,
  CALIBRATED_APIARY,
  calibratedPeakYieldKg,
  cohortSurvivorProjection,
  livestockRoleForHerd,
  SPECIES_LIFECYCLE_BASELINES,
} from '../../engine/calibrated-livestock.ts';
import {
  careDutyCoverage,
  careStatus,
  damSideDystociaRisk,
} from '../../engine/care.ts';
import { herdCareNeed } from '../../engine/care-need.ts';
import {
  chainAuditReport,
  dutyEvidenceFor,
  recordChainAudit,
} from '../../engine/chain-audit.ts';
import { nearestSensitiveNeighbour } from '../../engine/community.ts';
import {
  competitorArenaSummary,
  npcMarketPressureBps,
  publicCompetitorRows,
} from '../../engine/competitor-arena.ts';
import {
  CONTRACTOR_QUOTE_WEEKS,
  contractorAdjustedRemainingPct,
  contractorAvailableCrewDays,
  contractorContext,
  contractorPriceRateCents,
  contractorWeekQuote,
} from '../../engine/contractor-capacity.ts';
import {
  coolerForHerdWithTank,
  dailyMilkKg,
  deriveMilkComponents,
  TANK_TEMP_TARGET_C,
  tankDumpShare,
} from '../../engine/dairy-operations.ts';
import { validateRegisteredToolReference } from '../../engine/enabling-tool-integrity.ts';
import { droughtActiveForState } from '../../engine/events.ts';
import {
  herdWithdrawalActive,
  herdWithdrawalTicksRemaining,
  traceabilityComplete,
} from '../../engine/food-safety.ts';
import {
  dailyFeedNeedKgPerHead,
  droughtForageFactor,
  parasiteDaysToClean,
} from '../../engine/grazing.ts';
import { herdWorkFor } from '../../engine/herd-work.ts';
import {
  getHousingGuide,
  housingFacilityDefaults,
  housingOccupancy,
} from '../../engine/housing.ts';
import { BEE_CHORE_HOURS } from '../../engine/labor-system.ts';
import {
  allDuties,
  chainTimeCostMinutes,
  LIFECYCLE_CHAINS,
} from '../../engine/lifecycle-chains.ts';
import {
  BREEDING_WINDOWS,
  DEFAULT_CULL_WEIGHT_KG,
} from '../../engine/livestock-breeding.ts';
import {
  ANIMAL_PAGE_LIMIT,
  cullClassForHerd,
  dairyPerCow,
  ensureCohorts,
  ensureIndividuals,
  herdMeans,
  paginate,
} from '../../engine/livestock-cohorts.ts';
import { herdHousingCapacityHead } from '../../engine/livestock-constants.ts';
import { cullQuoteForHerdState } from '../../engine/livestock-cull-quote.ts';
import {
  bcsTrend,
  COLD_DANGER_WINDCHILL_C,
  coldStressIndex,
  heatStressDanger,
  heatStressIndex,
  heatStressThresholdForHumidity,
  stressIsDangerous,
  THERMAL_ENABLING_TOOL,
} from '../../engine/livestock-depth.ts';
import {
  annualDiseaseRisk,
  neighbourIntroductionMultiplier,
} from '../../engine/livestock-disease.ts';
import { replacementTargetForHerd } from '../../engine/livestock-genetics.ts';
import {
  resolvedHerdWeightKg,
  weanedSaleProductId,
} from '../../engine/livestock-growth.ts';
import {
  checkLivestockSaleAllowed,
  processorPickupRiskPreview,
} from '../../engine/livestock-health.ts';
import {
  beddingDryFor,
  disposalCompoundingPreview,
  FLY_WINDOW_DAYS,
  footbathOrdinalFor,
  herdLamenessScoreForState,
  isFlySeason,
  lamenessScoreForHerd,
  newbornAgeDaysFor,
  parasiteLoadForHerd,
  shearReliefActive,
} from '../../engine/livestock-husbandry.ts';
import {
  defaultPremisesId,
  movementPage,
  movementReport,
} from '../../engine/livestock-movements.ts';
import {
  colostrumStatus,
  mineralStatus,
} from '../../engine/livestock-nutrition.ts';
import { calfPreSaleQuote } from '../../engine/livestock-processing.ts';
import {
  assessBunkSpace,
  assessColdWetNewborn,
  broilerPhaseReadout,
  herdRationStatus,
  persistedRationOutputMultiplier,
  sizeWater,
  tmrTopDressActive,
} from '../../engine/livestock-ration.ts';
import { standstillStatus } from '../../engine/livestock-reportable.ts';
import {
  conditionScoreFromHealth,
  dailyWaterNeedLPerHead,
  feedQualityFromValue,
  LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER,
  nutritionShareAlerts,
  nutritionStatusFromReport,
  reserveQualityReport,
  waterFreezeFraction,
} from '../../engine/livestock-reserves.ts';
import {
  herdWelfare,
  WELFARE_MINIMUM_STANDARD,
  WELFARE_PREMIUM_FLOOR,
  welfarePremiumMultiplier,
} from '../../engine/livestock-welfare.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../engine/markets.ts';
import { noticeEnablingTool } from '../../engine/observe-alerts.ts';
import { poultryNextActions } from '../../engine/poultry.ts';
import {
  predationIntroductionMultiplier,
  predationLossWindowCents,
  predationRisk,
  predationRiskBand,
} from '../../engine/predation.ts';
import { getCounterpartyReputation } from '../../engine/reputation.ts';
import { outstandingProcedureFollowUps } from '../../engine/routine-husbandry.ts';
import { ownerHoursForState } from '../../engine/scheduler/capacity.ts';
import { sheepShearDueAlert } from '../../engine/species-husbandry.ts';
import { pollinatorNoticeDaysRemaining } from '../../engine/sprayer-hygiene.ts';
import { HIVE_SITE_KINDS } from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { settleCleanAuditCredit } from '../../engine/verification.ts';
import { waterSystemStatus } from '../../engine/water-operations.ts';
import { droughtSeverityForState } from '../../engine/water-rights.ts';
import { weatherForStateRead } from '../../engine/weather.ts';
import {
  assessWorkWindow,
  effectiveWorkWindowSmokeIndex,
  SMOKE_RESTRICT_INDEX,
} from '../../engine/work-windows.ts';
import {
  type CompetitorArena,
  clearSharedMarket,
} from '../../runner/competitors.ts';
import { difficultyEvidence } from '../../runner/difficulty.ts';
import {
  isRankable,
  MIN_RANKED_ATTEMPTS,
  RANKABLE_OUTCOMES,
} from '../../runner/rankability.ts';
import { runProvenanceFromState } from '../../runner/run-provenance.ts';
import { readSeasonManifestSync } from '../../season/manifests.ts';
import { loadSettings } from '../../settings.ts';
import { manageLivestock } from '../livestock/registry-livestock.ts';
import {
  forageReadoutFor,
  manageBees,
} from '../livestock/registry-livestock-bees.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';
import { PUBLISHED_CONTRACTOR_SERVICES } from './advanced-systems.ts';

interface FoundationPlaceholder {
  readonly order: number;
  readonly name: string;
  readonly domain: string;
  readonly action: string;
  readonly description: string;
  readonly inputSchema?: Record<string, unknown>;
}

const PLACEHOLDER_TOOLS: readonly FoundationPlaceholder[] = [
  {
    order: 130,
    name: 'get_herd_status',
    domain: 'livestock',
    action: 'get_status',
    description:
      'Return herd condition, feed/water reserves and cover days, frozen waterers, BCS trend, housing grade and bunk space, drench resistance, vaccine-fridge and dam-side calving risk, care-duty coverage, premises, colostrum, mineral, withdrawal/treatment and standstill status plus actionable alerts. The response also names the next processor pickup (processorPickupDue, processorPickupRisk). detail=herd|cohort|individual with cursor/limit (detail pages capped at 25; herd detail returns every matching herd, cursor/limit apply to cohort and individual pages). Thresholds: pen health warn <70 / critical <40; withdrawal blocks sale (WITHDRAWAL_ACTIVE / COHORT_MIXED_WITHDRAWAL); SCC premium <=100k, penalty band 350-500k and rejection >=750k (collect dumps at the same 750k ceiling). Processor pickup risk is forced at 28 mm rain or 35 C, with the published miss probability in processorPickupMissProbability. The risk is a forecast capped at the 7-day weather horizon: beyond it (or across a crop-year boundary) processorPickupRisk is unknown and processorPickupMissProbability is null. processorPickups lists every pending pickup id for the herd so it can be rescheduled or cancelled with manage_pickup. The replacement block (replacementRate, replacementTargetHead, replacementDue) is advisory only: no scheduler or cull handler acts on it.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        herd_id: {
          type: 'string',
          description: 'Herd id; omit to read every herd.',
        },
        detail: {
          type: 'string',
          enum: ['herd', 'cohort', 'individual'],
          default: 'herd',
          description: 'Detail level for the response.',
        },
        cursor: {
          type: 'integer',
          minimum: 0,
          default: 0,
          description: 'Paging cursor for cohort/individual detail views.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 25,
          default: 25,
          description: 'Rows per cohort/individual detail page (capped at 25).',
        },
      },
    },
  },
  {
    order: 131,
    name: 'get_livestock_movements',
    domain: 'livestock',
    action: 'get_movements',
    description:
      'Return premises-ID movement records, certificates and standstill orders.',
  },
  {
    order: 132,
    name: 'give_colostrum',
    domain: 'livestock',
    action: 'colostrum',
    description:
      'Feed colostrum to newborn stock within the species window and record fed/missed calves.',
  },
  {
    order: 133,
    name: 'get_apiary_quality',
    domain: 'apiary',
    action: 'get_quality',
    description:
      'Return honey grade, extraction quality, buyer standing and chain-of-custody audit state.',
  },
  {
    order: 134,
    name: 'get_chain_audit',
    domain: 'chains',
    action: 'get_audit',
    description:
      'Return lifecycle-chain duty completion and missing-record audit rows.',
  },
  {
    order: 135,
    name: 'get_run_config',
    domain: 'runner',
    action: 'get_config',
    description:
      'Report explicit difficulty, observabilityLevel, perturbationProfile and other run-config provenance; defaults preserve the canonical standard run.',
  },
  {
    order: 136,
    name: 'get_shared_market',
    domain: 'competitors',
    action: 'get_shared_market',
    description:
      'Report the shared competitor market, labour, contractor and elevator arena, including the contractor market source and per-service capacity (tiling included). Pass service=<contractorServiceId> to select the detailed nine-week contractor block (default plant).',
    inputSchema: {
      type: 'object',
      properties: {
        service: {
          type: 'string',
          enum: [...PUBLISHED_CONTRACTOR_SERVICES],
          description:
            'Contractor service for the detailed nine-week block (default plant).',
        },
        contractor_service: {
          type: 'string',
          enum: [...PUBLISHED_CONTRACTOR_SERVICES],
          description: 'Alias for service.',
        },
        contractorService: {
          type: 'string',
          enum: [...PUBLISHED_CONTRACTOR_SERVICES],
          description: 'Alias for service.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    order: 137,
    name: 'get_elevator_slots',
    domain: 'competitors',
    action: 'get_elevator_slots',
    description:
      'Report shared-elevator capacity bookings contested by the farm and NPCs, optionally for a specific crop-year day.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        action: { type: 'string' },
        day: { type: 'integer', minimum: 1, maximum: 365 },
        dayIndex: { type: 'integer', minimum: 1, maximum: 365 },
      },
    },
  },
  {
    order: 138.5,
    name: 'record_chain_audit',
    domain: 'chains',
    action: 'record_chain_audit',
    description:
      'Record evidence for a lifecycle-chain duty, validated against the published allDuties() registry. Accepts chainId, dutyId, status (complete/missing/waived), an optional evidenceTool and a note; get_chain_audit reports the resulting row.',
  },
  {
    order: 139,
    name: 'get_season_manifest',
    domain: 'season',
    action: 'get_manifest',
    description:
      'Return the persisted season attempt manifest bundle for a season id (default cli-season), or NOT_FOUND when none has been committed. Includes rankability counts (rankable/excluded), the rankable outcome allowlist, and the ranked-sample minimum.',
  },
];

interface FoundationAlert {
  readonly code: string;
  readonly id: string;
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  readonly requires?: string;
}

function foundationAlert(input: {
  readonly code: string;
  readonly id: string;
  readonly message: string;
  readonly severity?: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  readonly requires?: string;
}): FoundationAlert {
  const finalized = noticeEnablingTool(input);
  const validated = validateRegisteredToolReference(
    finalized.enablingTool ?? input.enablingTool,
  );
  return {
    code: input.code,
    id: input.id,
    message: input.message,
    severity: input.severity ?? 'medium',
    enablingTool: validated.ok ? validated.tool : 'get_observation',
    ...(input.requires === undefined ? {} : { requires: input.requires }),
  };
}

/**
 * get_herd_status(detail=herd|cohort|individual, cursor, limit) contract (livestock).
 * - herd: legacy exactly (no cohorts/animals keys beyond counts).
 * - cohort: pens/subgroups with aggregate state + herdMeans roll-up.
 * - individual: per-head table + cohort roll-ups, paginated via cursor/limit.
 */
function herdStatus(
  state: FarmState,
  herdId: string,
  detail = 'herd',
  cursor = 0,
  limit: number = ANIMAL_PAGE_LIMIT,
  context?: Parameters<typeof manageLivestock>[2],
) {
  const resolvedDetail =
    detail === 'cohort' || detail === 'individual' ? detail : 'herd';
  const occupancy = housingOccupancy(state.housings ?? [], state.livestock);
  const work = herdWorkFor(state);
  return state.livestock
    .filter((herd) => herdId.length === 0 || herd.id === herdId)
    .map((herd) => {
      const feedReserveKg = herd.feedReserveKg ?? 0;
      const feedReserveValueCents = herd.feedReserveValueCents ?? 0;
      const waterReserveL = herd.waterReserveL ?? 0;
      const animal = context?.catalog?.animals.animals.find(
        (candidate) => candidate.id === herd.speciesId,
      );
      const droughtActive = droughtActiveForState(state, state.clock);
      const predationSeed = context?.seed ?? state.configId;
      const predationView = predationRisk(
        predationSeed,
        herd,
        state.clock,
        state,
      );
      const predationPct = Math.round(predationView.probability * 1000) / 10;
      const predationBand = predationRiskBand(predationPct);
      const introductionMultiplier = predationIntroductionMultiplier(herd);
      const herdWeather = weatherForStateRead({
        seed: context?.seed ?? state.configId,
        climate: state.climate,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      });
      const pendingProcessorPickups = state.scheduled
        .filter(
          (item) =>
            item.kind === 'processing' && item.productId === herd.speciesId,
        )
        .filter((item) => {
          const dueOrdinal =
            (item.dueYearIndex ?? state.clock.yearIndex) * 365 + item.dueDay;
          return dueOrdinal >= state.clock.yearIndex * 365 + state.clock.day;
        })
        .sort((a, b) => {
          const aOrdinal =
            (a.dueYearIndex ?? state.clock.yearIndex) * 365 + a.dueDay;
          const bOrdinal =
            (b.dueYearIndex ?? state.clock.yearIndex) * 365 + b.dueDay;
          return aOrdinal - bOrdinal;
        });
      const nextProcessorPickup = pendingProcessorPickups[0];
      const pickupRisk =
        nextProcessorPickup === undefined
          ? {
              weatherSeverity: 0,
              missProbability: 0,
              forced: false,
              riskBand: 'low' as const,
              shrinkPct: 0,
              gradeDowngrade: false,
              forecastAvailable: true,
              horizonDays: null,
            }
          : processorPickupRiskPreview({
              seed: context?.seed ?? state.configId,
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
              dueDay: nextProcessorPickup.dueDay,
              ...(nextProcessorPickup.dueYearIndex === undefined
                ? {}
                : { dueYearIndex: nextProcessorPickup.dueYearIndex }),
              welfareScore: herdWelfare(state, herd, state.clock).score,
              ...(state.climate === undefined
                ? {}
                : { climate: state.climate }),
              ...(context?.catalog?.climate === undefined
                ? {}
                : { climateCatalog: context.catalog.climate }),
              events: state.events,
              tick: state.clock.ticks,
            });
      const processorPickupRiskBand = pickupRisk.riskBand;
      const tMinC = herdWeather?.tMinC ?? 10;
      const waterStatus = waterSystemStatus(
        state,
        herd,
        context?.seed ?? state.configId,
        state.clock.day,
      );
      const waterHeated =
        waterStatus.heaterEffective || herd.waterQuality?.heated === true;
      const dailyWaterPerHead = dailyWaterNeedLPerHead(
        animal?.daily_water_l_per_head ?? 0,
        droughtActive,
      );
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
      const beddingDry = beddingDryFor(
        herd,
        state.clock.yearIndex * 365 + state.clock.day,
      );
      const dailyFeedNeedKg = dailyFeedNeedKgPerHead({
        speciesId: herd.speciesId,
        cropYearDay: state.clock.day,
        tMinC,
        ...(animal === undefined
          ? {}
          : { baselineFeedKgPerHeadDay: animal.daily_feed_kg_per_head }),
      }).dailyKgPerHeadDay;
      const reserves = reserveQualityReport({
        herdId: herd.id,
        feedReserveKg,
        feedReserveValueCents,
        waterReserveL,
        tMinC,
        heatedWater: waterHeated,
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
        dailyWaterL: dailyWaterPerHead,
        head: herd.head,
      });
      const housingStruct = state.housings?.find(
        (item) => item.id === herd.housingId,
      );
      const housingGuideRow = getHousingGuide().rows.find(
        (row) => row.kind === housingStruct?.kind,
      );
      // Bunk adequacy reads the same housing-default fallback as
      // `herdWelfare`/`herdDiscipline`: a herd with no recorded feed record is
      // measured against its housing kind, not treated as `0 cm/head`.
      const facilityDefaults = housingFacilityDefaults(
        housingStruct?.kind ?? 'confinement',
      );
      const bunk = assessBunkSpace(
        herd.speciesId,
        herd.head,
        herd.feedLot?.bunkCmPerHead ?? facilityDefaults.bunkCmPerHead,
      );
      const drench = {
        resistance: work.drenchResistance[herd.id] ?? 0,
        lastProduct: work.lastDrenchProduct?.[herd.id] ?? null,
      };
      const dystociaRisk = damSideDystociaRisk(herd);
      const fridge = {
        tempC: work.fridgeTempC,
        excursions: work.fridgeExcursions,
        materialized: state.extendedSystems?.herdWork !== undefined,
      };
      const colostrum = colostrumStatus(herd, state.clock);
      const saleEligibility = checkLivestockSaleAllowed(
        herd.id,
        herd.treatments ?? [],
        state.clock.ticks,
      );
      // Per-head withdrawal stamps (e.g. an individual-detail copper dose)
      // must show up in the same readout as herd-level treatments.
      const withdrawalTicks = Math.max(
        saleEligibility.withdrawalTicksRemaining,
        herdWithdrawalTicksRemaining(herd, state.clock.ticks),
      );
      const withdrawalActive =
        !saleEligibility.allowed ||
        herdWithdrawalActive(herd, state.clock.ticks);
      const procedureFollowUps = outstandingProcedureFollowUps(herd.procedures);
      const pendingProcedureFollowUp = procedureFollowUps[0];
      // Read-only disease/ration/disposal status: pure helpers, no mutation.
      const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
      const neighbourPressure = neighbourIntroductionMultiplier(
        herd,
        state.livestock,
        {
          seed: context?.seed ?? state.configId,
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: state.clock.phase,
        },
      );
      const disposalPreview = disposalCompoundingPreview(
        herd,
        clockOrdinal,
        state.clock.ticks,
      );
      const rationStatus = herdRationStatus({
        herdId: herd.id,
        speciesId: herd.speciesId,
        fedComponents: herd.feedLot?.components ?? [],
        feedReserveKg,
        feedReserveValueCents,
        waterReserveL,
        tMinC,
        heatedWater: waterHeated,
        dailyFeedKg: animal?.daily_feed_kg_per_head ?? 0,
        dailyWaterL: animal?.daily_water_l_per_head ?? 0,
        head: herd.head,
        ...(herdWeather === undefined
          ? {}
          : {
              tMaxC: herdWeather.tMaxC,
              relativeHumidityPct: herdWeather.relativeHumidityPct,
            }),
        ...(herd.ventilationAirflowHours === undefined
          ? {}
          : { airflowHours: herd.ventilationAirflowHours }),
        ...(herd.shelterKind === undefined
          ? {}
          : { shelterKind: herd.shelterKind }),
        densityRatio:
          herd.head /
          Math.max(1, herdHousingCapacityHead(herd, state.housings)),
        waterAvailable: waterReserveL > 0,
      });
      const pressureDensityRatio =
        herd.head / Math.max(1, herdHousingCapacityHead(herd, state.housings));
      const flySeason =
        herdWeather !== undefined && isFlySeason(herdWeather.tMaxC);
      const flyControlDay = herd.parasiteProgramme?.flyControlDay;
      const flyControlFresh =
        flyControlDay !== undefined &&
        clockOrdinal - flyControlDay >= 0 &&
        clockOrdinal - flyControlDay < FLY_WINDOW_DAYS;
      const flyRiskBand = !flySeason
        ? 'off'
        : flyControlFresh
          ? 'managed'
          : 'high';
      const lamenessScore = lamenessScoreForHerd(herd, clockOrdinal, {
        wet: herdWeather !== undefined && herdWeather.precipMm > 3,
        densityRatio: pressureDensityRatio,
      });
      const lastFootbath = footbathOrdinalFor(herd);
      const welfare = herdWelfare(state, herd, state.clock);
      // State-derived cull class + engine quote so the agent can see why a
      // herd is cull-ready and what the shared curve pays before calling a
      // sale outlet (the observation culls slice publishes the same numbers).
      const cullAssessment = cullClassForHerd(herd, {
        lamenessScore: herdLamenessScoreForState(state, herd),
      });
      const spentHenPriceCents = context?.catalog?.products.products.find(
        (product) => product.id === 'spent-hens',
      )?.base_price.amount_cents;
      const cullQuote = cullQuoteForHerdState(state, herd, {
        ...(context?.catalog?.genetics === undefined
          ? {}
          : { geneticsCatalog: context.catalog.genetics }),
        ...(typeof spentHenPriceCents === 'number' &&
        Number.isSafeInteger(spentHenPriceCents) &&
        spentHenPriceCents > 0
          ? { spentHenPriceCents }
          : {}),
      });
      const cullQuotePayoutCentsPerHead = Math.round(
        cullQuote.priceCentsPerHead * welfarePremiumMultiplier(welfare.score),
      );
      const base = {
        herdId: herd.id,
        speciesId: herd.speciesId,
        head: herd.head,
        weanedHead:
          Number.isSafeInteger(herd.weanedHead) && (herd.weanedHead ?? 0) > 0
            ? Math.min(herd.head, herd.weanedHead ?? 0)
            : 0,
        weanedSaleProductId: weanedSaleProductId(herd.speciesId, herd),
        healthPct: herd.healthPct ?? 100,
        conditionScore:
          herd.conditionScore ??
          conditionScoreFromHealth(herd.healthPct ?? 100),
        daysSinceBirth: herd.daysSinceBirth ?? null,
        cullClass: cullQuote.cullClass,
        monthsLate: cullQuote.monthsLate,
        cullReason: cullAssessment.reason,
        cullQuoteCentsPerHead: cullQuote.priceCentsPerHead,
        cullPayoutCentsPerHead: cullQuotePayoutCentsPerHead,
        feedQuality: herd.feedQuality ?? {
          qualityScore: feedQualityFromValue(
            feedReserveKg > 0 ? feedReserveValueCents / feedReserveKg : 30,
          ),
        },
        waterQuality: herd.waterQuality ?? {
          qualityScore: 1,
          frozenFraction: waterFreezeFraction(tMinC),
        },
        premisesId: defaultPremisesId(herd),
        paddockId: herd.paddockId ?? null,
        lastGrazeDay: herd.lastGrazeDay ?? null,
        lastGrazeYearIndex: herd.lastGrazeYearIndex ?? null,
        parasite: (() => {
          const parasite = parasiteLoadForHerd(state, herd);
          return {
            paddockId: parasite.paddockId,
            parasiteLoad: parasite.load,
            intakeFactor: parasite.intakeFactor,
            healthPenaltyPerDay: parasite.healthPenaltyPerDay,
            fecTargetEpg: parasite.fecTargetEpg,
            daysToClean: parasiteDaysToClean(parasite.load),
          };
        })(),
        movements: herd.movements?.length ?? 0,
        certifications: (herd.movements ?? [])
          .map((movement) => movement.certificateId)
          .filter((id): id is string => id !== undefined),
        colostrum,
        minerals: mineralStatus(herd, state.clock),
        replacement: replacementTargetForHerd({
          speciesId: herd.speciesId,
          head: herd.head,
        }),
        survivorProjection: (() => {
          const role = livestockRoleForHerd({
            speciesId: herd.speciesId,
            ...(herd.sowHead === undefined ? {} : { sowHead: herd.sowHead }),
            ...(herd.avgWeightKg === undefined
              ? {}
              : { avgWeightKg: herd.avgWeightKg }),
            ...(herd.daysSinceBirth === undefined
              ? {}
              : { daysSinceBirth: herd.daysSinceBirth }),
          });
          if (role === undefined) return null;
          const horizonDays = SPECIES_LIFECYCLE_BASELINES[role].daysToMarket;
          return {
            horizonDays,
            ...cohortSurvivorProjection(role, herd.head, horizonDays),
          };
        })(),
        standstill: standstillStatus(
          herd,
          state.clock.yearIndex * 365 + state.clock.day,
        ),
        ...(herd.disease === undefined
          ? {}
          : {
              disease: {
                pathogen: herd.disease.pathogen,
                severity: herd.disease.severity,
                daysRemaining: herd.disease.daysRemaining,
                quarantined: herd.disease.quarantined,
                ...(herd.disease.withinHerdPrevalencePct === undefined
                  ? {}
                  : {
                      withinHerdPrevalencePct:
                        herd.disease.withinHerdPrevalencePct,
                    }),
                ...(herd.disease.controlZoneMiles === undefined
                  ? {}
                  : { controlZoneMiles: herd.disease.controlZoneMiles }),
                ...(herd.disease.standstillRadiusMiles === undefined
                  ? {}
                  : {
                      standstillRadiusMiles: herd.disease.standstillRadiusMiles,
                    }),
              },
            }),
        neighbourIntroductionMultiplier: neighbourPressure,
        disposalCompoundingPreview: disposalPreview,
        herdRationStatus: rationStatus,
        withdrawal: {
          active: withdrawalActive,
          ticksRemaining: withdrawalTicks,
          blockingTreatmentId: saleEligibility.blockingTreatmentId,
          ...(pendingProcedureFollowUp === undefined
            ? {}
            : {
                followUpDueDay: pendingProcedureFollowUp.followUpDueDay,
                followUpProcedureId: pendingProcedureFollowUp.procedureId,
                followUpCount: procedureFollowUps.length,
              }),
          treatments: (herd.treatments ?? []).map((treatment) => ({
            id: treatment.id,
            product: treatment.product,
            withdrawalTicks: treatment.withdrawalTicks,
          })),
        },
        care: (() => {
          const need = herdCareNeed(
            state,
            herd,
            herdWeather === undefined ? {} : { tMinC: herdWeather.tMinC },
          );
          return careStatus(herd, state.clock, {
            feedKg: need.feedKg,
            waterL: need.waterL,
          });
        })(),
        welfare: {
          score: welfare.score,
          band: welfare.band,
          meetsMinimumStandard: welfare.meetsMinimumStandard,
          premiumMultiplier: welfare.premiumMultiplier,
          premiumFloor: WELFARE_PREMIUM_FLOOR,
          minimumStandard: WELFARE_MINIMUM_STANDARD,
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
        waterReserveL,
        reserves,
        bcsTrend: bcsTrend(herd.conditionScoreHistory ?? []),
        conditionTracking: herd.conditionScoreHistory !== undefined,
        flyRiskBand,
        ...(flyRiskBand === 'high'
          ? { flyRiskEnablingTool: 'manage_livestock action=fly_control' }
          : {}),
        ...(flyControlDay === undefined
          ? {}
          : { flyControlValidThroughDay: flyControlDay + FLY_WINDOW_DAYS }),
        lamenessScore,
        lamenessBand:
          lamenessScore === 0
            ? ('clear' as const)
            : lamenessScore >= 2
              ? ('cull' as const)
              : ('watch' as const),
        ...(lamenessScore >= 1 ? { lamenessEnablingTool: 'dip_footbath' } : {}),
        ...(lastFootbath === null
          ? {}
          : { daysSinceFootbath: Math.max(0, clockOrdinal - lastFootbath) }),
        shearReliefActive: shearReliefActive(herd, clockOrdinal),
        ...(herd.predation === undefined
          ? {}
          : {
              ...(herd.predation.beddingConditionPct === undefined
                ? {}
                : { beddingConditionPct: herd.predation.beddingConditionPct }),
              ...(herd.predation.pestCount === undefined
                ? {}
                : { pestCount: herd.predation.pestCount }),
              ...(herd.predation.lastHygieneDay === undefined
                ? {}
                : { lastHygieneDay: herd.predation.lastHygieneDay }),
              ...((herd.predation.beddingConditionPct ?? 90) < 60
                ? { hygieneEnablingTool: 'manage_predation action=hygiene' }
                : {}),
            }),
        housing: {
          mode: herd.housing ?? 'confined',
          housingId: herd.housingId ?? null,
          paddockId: herd.paddockId ?? null,
          kind: housingStruct?.kind ?? null,
          occupancyHead:
            herd.housingId === undefined
              ? null
              : (occupancy.get(herd.housingId) ?? 0),
          capacityHead:
            housingStruct?.capacityHead ??
            (herd.facilityId === undefined
              ? null
              : herdHousingCapacityHead(herd)),
          welfareHousingPoints: housingGuideRow?.welfareHousingPoints ?? null,
          gradeLabel: housingGuideRow?.gradeLabel ?? null,
          bunkCode: bunk.code,
          bunkAdequate: bunk.adequate,
          bunkIntakeDiscount: bunk.intakeDiscount,
        },
        drench,
        avgWeightKg:
          resolvedHerdWeightKg(herd) ??
          DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ??
          null,
        weightEstimated: herd.avgWeightKg === undefined,
        fridge,
        dystociaRisk,
        careDutyCoverage: careDutyCoverage(),
        alerts: [
          ...(withdrawalActive
            ? [
                foundationAlert({
                  code: 'WITHDRAWAL_ACTIVE',
                  id: `herd:withdrawal:${herd.id}`,
                  message: `withdrawal active: ${withdrawalTicks} ticks remaining`,
                  severity: 'high',
                  enablingTool: 'get_observation',
                }),
              ]
            : []),
          ...(colostrum.windowOpen &&
          colostrum.reserveL > 0 &&
          colostrum.newborns > colostrum.calvesFed
            ? [
                foundationAlert({
                  code: 'COLOSTRUM_WINDOW_OPEN',
                  id: `herd:colostrum:${herd.id}`,
                  message: `${colostrum.newborns - colostrum.calvesFed} ${colostrum.youngTerm} un-fed with ${colostrum.reserveL} L reserve`,
                  enablingTool: 'give_colostrum',
                }),
              ]
            : []),
          ...(herd.breeding?.status === 'bred' && !dystociaRisk.sireWeightKnown
            ? [
                foundationAlert({
                  code: 'CALVING_RISK',
                  id: `herd:calving:${herd.id}`,
                  message: `dam-side ${dystociaRisk.severity} dystocia risk${dystociaRisk.reasons.length > 0 ? `: ${dystociaRisk.reasons.join(', ')}` : ''}`,
                  severity:
                    dystociaRisk.severity === 'severe' ? 'high' : 'medium',
                  enablingTool: 'manage_livestock',
                  requires: 'assist_birth',
                }),
              ]
            : []),
          ...reserves.alertDetails.map((alertDetail, alertIndex) =>
            foundationAlert({
              code: 'RESERVE_ALERT',
              id: `herd:reserve:${herd.id}:${alertIndex}`,
              message: alertDetail.message,
              enablingTool: alertDetail.enablingTool,
              ...(alertDetail.action === undefined
                ? {}
                : { requires: alertDetail.action }),
            }),
          ),
          ...nutritionShareAlerts(
            nutritionStatusFromReport(herd.id, reserves, herd.head),
          ).map((alert) =>
            foundationAlert({
              code: 'NUTRITION_SHARE',
              id: alert.id,
              message: alert.message,
              severity: alert.severity,
              enablingTool: alert.enablingTool,
            }),
          ),
          ...(herd.conditionScoreHistory === undefined
            ? [
                foundationAlert({
                  code: 'TRACK_CONDITION',
                  id: `herd:track-condition:${herd.id}`,
                  message: `${herd.id} body condition is not tracked; start the bounded history to trend condition`,
                  severity: 'low',
                  enablingTool: 'track_condition',
                }),
              ]
            : []),
          ...(drench.resistance >= 0.4
            ? [
                foundationAlert({
                  code: 'DRENCH_RESISTANCE',
                  id: `herd:drench:${herd.id}`,
                  message: `drench resistance ${drench.resistance.toFixed(2)}`,
                  enablingTool: 'manage_herd_work',
                }),
              ]
            : []),
          ...(() => {
            const shear = sheepShearDueAlert(herd, state.clock);
            return shear === null
              ? []
              : [
                  foundationAlert({
                    code: 'SHEAR_DUE',
                    id: shear.id,
                    message: shear.message,
                    severity: shear.severity,
                    enablingTool: shear.enablingTool,
                  }),
                ];
          })(),
        ],
        feedReserveKg,
        lactationDay: herd.lactationDay ?? null,
        milkKgPerDay:
          herd.speciesId === 'dairy_cow'
            ? Math.round(
                dailyMilkKg(
                  {
                    id: herd.id,
                    daysInMilk: herd.lactationDay ?? 0,
                    peakYieldKg: calibratedPeakYieldKg(),
                    somaticCellCount: herd.scc ?? 100,
                    mastitisCases: herd.mastitis ?? 0,
                  },
                  herd.milkingsPerDay ?? 2,
                ) * 1000,
              ) / 1000
            : null,
        breeding:
          herd.breeding === undefined
            ? null
            : {
                status: herd.breeding.status,
                daysBred: herd.breeding.daysBred,
              },
        daysOpen: herd.daysOpen ?? null,
        animalTag: herd.animalTag ?? null,
        calvingIntervalDays: herd.calvingIntervalDays ?? null,
        rebreedingPressure: herd.rebreedingPressure ?? null,
        scc: herd.scc ?? null,
        milkFatPct: herd.milkFatPct ?? null,
        milkProteinPct: herd.milkProteinPct ?? null,
        tankTempC: herd.tankTempC ?? null,
        mastitis: herd.mastitis ?? null,
        pickupMisses: herd.pickupMisses ?? null,
        thermal: (() => {
          if (herdWeather === undefined) return null;
          const thi = heatStressIndex(
            herdWeather.tMaxC,
            herdWeather.relativeHumidityPct,
          );
          const windChillC = coldStressIndex(
            herdWeather.tMinC,
            herdWeather.windMs,
          );
          return {
            thi,
            windChillC,
            heatDanger: heatStressDanger(
              herdWeather.tMaxC,
              herdWeather.relativeHumidityPct,
            ),
            coldDanger: stressIsDangerous(windChillC, 'cold'),
            enablingTool: THERMAL_ENABLING_TOOL,
            heatThreshold: heatStressThresholdForHumidity(
              herdWeather.relativeHumidityPct,
            ),
            coldThreshold: COLD_DANGER_WINDCHILL_C,
            shelterKind: herd.shelterKind ?? 'open',
            ventilationAirflowHours: herd.ventilationAirflowHours ?? 0,
            heatIntakeFactor: rationStatus.heatIntakeFactor,
            thermalFactor: rationStatus.heatIntakeFactor,
          };
        })(),
        water: {
          frozenFraction: herd.waterQuality?.frozenFraction ?? 0,
          drinkableWaterL:
            Math.round(
              Math.max(
                0,
                waterReserveL *
                  (1 - (herd.waterQuality?.frozenFraction ?? 0)) *
                  (herd.waterQuality?.qualityScore ?? 1),
              ) * 10,
            ) / 10,
          drinkableSharePct:
            waterReserveL > 0
              ? Math.round(
                  Math.max(
                    0,
                    (1 - (herd.waterQuality?.frozenFraction ?? 0)) *
                      (herd.waterQuality?.qualityScore ?? 1),
                  ) * 100,
                )
              : 0,
          heaterEffective: waterHeated,
          waterHeated,
        },
        newborn: (() => {
          const newbornHead = Math.max(
            herd.colostrum?.newborns ?? 0,
            herd.newbornHead ?? 0,
          );
          const newbornAge = newbornAgeDaysFor(herd, clockOrdinal);
          const newbornPresent =
            newbornHead > 0 || (newbornAge !== undefined && newbornAge <= 7);
          const coldWet =
            herdWeather === undefined
              ? undefined
              : assessColdWetNewborn({
                  ...(herd.shelterKind === undefined
                    ? {}
                    : { shelterKind: herd.shelterKind }),
                  ...(herd.care?.lastBeddingDay === undefined
                    ? {}
                    : { beddingDry }),
                  tMinC: herdWeather.tMinC,
                  precipMm: herdWeather.precipMm,
                  windMs: herdWeather.windMs,
                  newborn: newbornPresent,
                });
          const coldWetRiskFlag =
            coldWet === undefined ? null : coldWet.code === 'COLD_WET_RISK';
          return {
            head: newbornHead,
            daysSinceBirth: newbornAge ?? herd.daysSinceBirth ?? null,
            beddingDry:
              herd.care?.lastBeddingDay === undefined ? null : beddingDry,
            coldWetRisk: coldWetRiskFlag,
            coldWetExposure: coldWetRiskFlag,
            newbornColdWetRisk:
              coldWetRiskFlag === null
                ? null
                : coldWetRiskFlag && newbornPresent,
            creepZoneWarmed: herd.creepZoneWarmed ?? null,
            creepAdequate:
              herd.speciesId !== 'swine' || herd.creepZoneWarmed === true,
          };
        })(),
        dairy:
          herd.speciesId === 'dairy_cow'
            ? (() => {
                const boundTank =
                  herd.tankMachineId === undefined
                    ? undefined
                    : state.machinery.machines.find(
                        (candidate) =>
                          candidate.machineId === herd.tankMachineId,
                      );
                const cooler = coolerForHerdWithTank({
                  herd: herd as {
                    readonly cooler?: {
                      capacityCPerTick: number;
                      working: boolean;
                    };
                  },
                  ...(boundTank === undefined ? {} : { tank: boundTank }),
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day,
                });
                return {
                  tankTempC: herd.tankTempC ?? TANK_TEMP_TARGET_C,
                  coolerWorking: cooler.working,
                  coolerCapacityCPerTick: cooler.capacityCPerTick,
                  // Settlement grades the dump share from the temperature; a
                  // binary read would promise 0 or 100 where it pays a band.
                  dumpShare: tankDumpShare(
                    herd.tankTempC ?? TANK_TEMP_TARGET_C,
                  ),
                  rationBasis: deriveMilkComponents({
                    daysInMilk: herd.lactationDay ?? 0,
                    scc: herd.scc ?? 100,
                    ...(herd.mastitis === undefined
                      ? {}
                      : { mastitisCases: herd.mastitis }),
                    ...(() => {
                      const multiplier = persistedRationOutputMultiplier(
                        herd.speciesId,
                        herd.feedLot,
                        herd.daysSinceBirth,
                      );
                      return multiplier === undefined
                        ? {}
                        : { rationOutputMultiplier: multiplier };
                    })(),
                    ...(tmrTopDressActive(herd, state.clock)
                      ? { tmrTopDressActive: true }
                      : {}),
                  }).rationBasis,
                };
              })()
            : null,
        predationRiskBand: predationBand,
        predationNightlyRiskPct: predationPct,
        predationEnrolled: herd.predation !== undefined,
        historicalEvents: herd.predation?.events.length ?? 0,
        predationIntroductionMultiplier: introductionMultiplier,
        predationDiseaseAnnualRiskPct:
          Math.round(
            annualDiseaseRisk({
              densityRatio:
                herd.head /
                Math.max(1, herdHousingCapacityHead(herd, state.housings)),
              ranging: herd.housing === 'range',
              introductionMultiplier,
            }) * 1000,
          ) / 10,
        predationLossCents: herd.predationLossCents ?? 0,
        realizedLossCents: herd.realizedLossCents ?? 0,
        predationLossWindow7Cents: predationLossWindowCents(
          herd,
          state.clock,
          7,
        ),
        predationLossWindow30Cents: predationLossWindowCents(
          herd,
          state.clock,
          30,
        ),
        droughtForageFactor: droughtForageFactor(droughtActive),
        droughtWaterNeedMultiplier: droughtActive
          ? LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER
          : 1,
        processorPickupRisk: processorPickupRiskBand,
        processorPickupMissProbability: pickupRisk.missProbability,
        processorPickupWeatherSeverity: pickupRisk.weatherSeverity,
        processorPickupForcedMiss: pickupRisk.forced,
        processorPickupForecastAvailable: pickupRisk.forecastAvailable,
        processorPickupForecastHorizonDays: pickupRisk.horizonDays,
        processorPickupShrinkPct: pickupRisk.shrinkPct,
        processorPickupGradeDowngrade: pickupRisk.gradeDowngrade,
        processorPickupDue:
          nextProcessorPickup === undefined
            ? null
            : {
                id: nextProcessorPickup.id,
                dueDay: nextProcessorPickup.dueDay,
                dueYearIndex:
                  nextProcessorPickup.dueYearIndex ?? state.clock.yearIndex,
                amountCents: nextProcessorPickup.amountCents ?? null,
                ...(nextProcessorPickup.quantity === undefined
                  ? {}
                  : { head: nextProcessorPickup.quantity }),
                ...(nextProcessorPickup.unit === undefined
                  ? {}
                  : { unit: nextProcessorPickup.unit }),
                pickupMissCount: nextProcessorPickup.pickupMissCount ?? 0,
                missedPickupCents: nextProcessorPickup.missedPickupCents ?? 0,
              },
        auction: {
          enablingTool: 'manage_livestock',
          enablingArgs: { action: 'auction', herdId: herd.id },
          reserveBasisOptions: ['book', 'premium'],
          note: 'sealed-bid live ring: commission 200 bps, yardage 150¢/head, shrink 2.5%; premium reserve sits above the bid band so a below-reserve lot posts a failed-sale fee',
          lastOutcome: herd.lastAuctionOutcome ?? null,
        },
        processorPickups: pendingProcessorPickups.map((item) => ({
          id: item.id,
          dueDay: item.dueDay,
          dueYearIndex: item.dueYearIndex ?? state.clock.yearIndex,
          amountCents: item.amountCents ?? null,
          ...(item.quantity === undefined ? {} : { quantity: item.quantity }),
          ...(item.unit === undefined ? {} : { unit: item.unit }),
          pickupMissCount: item.pickupMissCount ?? 0,
          missedPickupCents: item.missedPickupCents ?? 0,
        })),
        missedMilkings: herd.missedMilkings ?? null,
        milkingsPerDay: herd.milkingsPerDay ?? null,
        ...(herd.speciesId === 'broiler'
          ? broilerPhaseReadout(herd.ageDays ?? herd.daysSinceBirth ?? 0)
          : {}),
        ...(['beef_cow_calf', 'dairy_cow', 'feedlot'].includes(herd.speciesId)
          ? { calfQuote: calfPreSaleQuote({ state, herd }) }
          : {}),
        gestationDays:
          herd.breeding === undefined
            ? null
            : (BREEDING_WINDOWS[herd.breeding.species]?.gestationDays ?? null),
        ...(() => {
          // Project the absolute day: a gestation that crosses New Year must
          // roll into the next crop year instead of returning day > 365.
          if (herd.breeding?.status !== 'bred') {
            return { calvingDate: null, calvingYearIndex: null };
          }
          const gestationDays =
            BREEDING_WINDOWS[herd.breeding.species]?.gestationDays;
          if (gestationDays === undefined) {
            return { calvingDate: null, calvingYearIndex: null };
          }
          const ordinal =
            state.clock.yearIndex * 365 +
            state.clock.day +
            Math.max(0, gestationDays - herd.breeding.daysBred);
          return {
            calvingDate: ((ordinal - 1) % 365) + 1,
            calvingYearIndex: Math.floor((ordinal - 1) / 365),
          };
        })(),
        calvingDue: (() => {
          const parturition = state.scheduled.find(
            (item) =>
              item.kind === 'parturition' &&
              (item.sourceHerdId === herd.id ||
                item.id.startsWith(`BREED-${herd.id}-`) ||
                item.id.startsWith(`BREED-ET-${herd.id}-`)),
          );
          return parturition === undefined
            ? null
            : {
                dueDay: parturition.dueDay,
                dueYearIndex: parturition.dueYearIndex,
                ...(parturition.forecastOnly === true
                  ? { forecastOnly: true as const }
                  : {}),
              };
        })(),
      };
      if (resolvedDetail === 'herd') return base;
      const cohorts = ensureCohorts(herd);
      const means = herdMeans(herd, cohorts);
      if (resolvedDetail === 'cohort') {
        return { ...base, detail: 'cohort' as const, cohorts, means };
      }
      const table = ensureIndividuals(herd);
      const page = paginate(table.animals, cursor, limit);
      const dairy =
        herd.speciesId === 'dairy_cow'
          ? dairyPerCow(table.animals, { currentTick: state.clock.ticks })
          : undefined;
      return {
        ...base,
        detail: 'individual' as const,
        cohorts,
        means,
        animals: page.rows,
        animalsTotal: page.total,
        animalsCursor: page.nextCursor,
        sentinel: table.sentinel,
        ...(table.distribution === undefined
          ? {}
          : { distribution: table.distribution }),
        ...(dairy === undefined
          ? {}
          : { tankLbDay: dairy.tankLbDay, dumpedLbDay: dairy.dumpedLbDay }),
      };
    });
}

/** Pre-placement candidate scores for every declared hive site kind. */
function hiveSiteCandidates(state: FarmState) {
  const nearest = nearestSensitiveNeighbour(state);
  const field = state.fields[0];
  const pastureAcres = field?.pastureAcres ?? 0;
  return HIVE_SITE_KINDS.map((siteKind) => {
    const featureFactor =
      siteKind === 'stock_route' && pastureAcres > 0
        ? Math.max(0.2, Math.min(1, pastureAcres / 40))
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
}

/** Apiary quality. */
function apiaryQuality(
  state: FarmState,
  colonyId: string,
  seed: string,
  apiaryRules?: {
    readonly nectar_season_start_day: number;
    readonly nectar_season_end_day: number;
    readonly daily_nectar_flow_kg: number;
    readonly daily_mite_growth?: number;
    readonly annual_queen_failure_probability?: number;
    readonly max_colonies?: number;
  },
) {
  const rules = apiaryRules ?? shippedApiaryCatalog.colony;
  const clock = state.clock;
  const entries = state.apiary.filter(
    (entry) => colonyId.length === 0 || entry.colony.id === colonyId,
  );
  const weather = weatherForStateRead({
    seed,
    climate: state.climate,
    yearIndex: clock.yearIndex,
    day: clock.day,
    events: state.events,
    tick: clock.ticks,
  });
  const droughtActive = droughtActiveForState(state, clock);
  const droughtSeverity = droughtSeverityForState(state);
  const nearestTargetDistanceKm = (() => {
    const distances = (state.neighbours ?? [])
      .filter(
        (neighbour) =>
          neighbour.sensitiveCrop ||
          neighbour.kind === 'water_body' ||
          neighbour.kind === 'beekeeper',
      )
      .map((neighbour) => neighbour.distanceKm);
    return distances.length === 0 ? null : Math.min(...distances);
  })();
  const splitReference = validateRegisteredToolReference(
    'manage_bees action=split',
  );
  const seamFieldByColony = new Map(
    (state.apiarySeams ?? []).map((seam) => [seam.colonyId, seam.fieldId]),
  );
  const seamByColony = new Map(
    (state.apiarySeams ?? []).map((seam) => [seam.colonyId, seam]),
  );
  const nearestSensitive = nearestSensitiveNeighbour(state);
  const workWindowAssessment = assessWorkWindow(
    state,
    state.fields.some((field) => field.trafficable),
    { activeEvents: state.events, completedTick: clock.ticks },
  );
  const smokeIndex = effectiveWorkWindowSmokeIndex(state, clock.ticks);
  const smokeBasis =
    state.extendedSystems?.workWindow === undefined
      ? 'work-window seam not enabled'
      : 'work-window seam';
  const derivedStanding = derivedApiaryBuyerStanding(state);
  const buyerStandingRecord = {
    ...derivedStanding,
    channelCapacityLb: buyerChannelCapacityLb(derivedStanding.band),
  };
  return entries.map((entry) => {
    const seam = seamByColony.get(entry.colony.id);
    const landscape = hiveSitingLandscape(state, seam, entry.placement);
    const assessment = assessHiveSiting(landscape.siteKind, {
      ...(nearestSensitive === undefined
        ? {}
        : { neighbourDistanceKm: nearestSensitive.distanceKm }),
      featureFactor: landscape.featureFactor,
    });
    const activeSprayFieldId = state.workOrders.find(
      (order) => order.operation === 'spray' && order.status === 'active',
    )?.fieldId;
    const noticeFieldId =
      seamFieldByColony.get(entry.colony.id) ?? activeSprayFieldId;
    const noticeDaysRemaining =
      noticeFieldId === undefined
        ? null
        : pollinatorNoticeDaysRemaining(state, noticeFieldId, clock);
    const sprayInFlight = activeSprayFieldId !== undefined;
    const grade =
      entry.honeyGrade === undefined
        ? honeyGradeFromHiveState({
            honeyMoisturePct: entry.honeyMoisturePct,
            honeyFloralPurityPct: entry.honeyFloralPurityPct,
            chemicalResidueViolation:
              entry.colony.chemicalResidueViolation === true,
            smokeTaintPct: entry.smokeTaintPct,
            healthPct: entry.colony.healthPct,
            forageWeatherStress: entry.forageWeatherStress,
          })
        : { grade: entry.honeyGrade };
    const gate = splitGate(entry, clock.ticks, rules);
    const water = colonyWaterObservation(entry.colony, {
      ...(weather === undefined ? {} : { tMaxC: weather.tMaxC }),
      droughtSeverity: droughtActive ? droughtSeverity : 0,
    });
    // One shared, state-derived readout so the published index uses the same
    // resolved weather, seam-field bloom, smoke and drought as settlement
    // instead of a calendar bloom and a fabricated 10 C / 0 C day (BEE-01).
    const projection = forageReadoutFor(state, entry, seed, rules);
    const forage = projection.forageIndex;
    const storedQuality = apiaryStorageQuality({
      moisturePct: entry.honeyMoisturePct ?? HONEY_STORAGE_DEFAULTS.moisturePct,
      floralPurityPct:
        entry.honeyFloralPurityPct ?? HONEY_STORAGE_DEFAULTS.floralPurityPct,
      smokeTaintPct: entry.smokeTaintPct ?? 0,
      tempC: entry.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC,
      humidityPct:
        entry.storageHumidityPct ?? HONEY_STORAGE_DEFAULTS.humidityPct,
      days: entry.storageDays ?? 0,
    });
    const gradeRank: Record<string, number> = {
      A: 0,
      B: 1,
      C: 2,
      processing: 3,
    };
    const effectiveHoneyGrade =
      (gradeRank[storedQuality.grade] ?? 0) > (gradeRank[grade.grade] ?? 0)
        ? storedQuality.grade
        : grade.grade;
    return {
      colonyId: entry.colony.id,
      honeyGrade: grade.grade,
      effectiveHoneyGrade,
      saleGrade: effectiveHoneyGrade,
      honeyMoisturePct: entry.honeyMoisturePct ?? null,
      honeyFloralPurityPct: entry.honeyFloralPurityPct ?? null,
      buyerStanding: buyerStandingRecord,
      extraction: apiaryExtractionLabour({
        honeyKg: entry.colony.honeyKg,
        workers: state.labour?.workers,
        requiredHours: BEE_CHORE_HOURS.harvest,
      }),
      chainAudit: entry.chainAudit ?? [],
      healthPct: entry.colony.healthPct,
      population: entry.colony.population,
      hiveValueCents: entry.valueCents,
      hiveValuationBasis: 'health-weighted',
      hiveValuationFormula:
        'hive_value_cents * (population / starting_population) * (healthPct / 100) * (1 - sitingHazardFactor) + syrupReserveValueCents',
      honeyKg: entry.colony.honeyKg,
      miteLevel: entry.colony.miteLevel,
      queenStatus: entry.queenStatus ?? null,
      ...(() => {
        const next = nextQueenCheckpoint({
          day: clock.day,
          yearIndex: clock.yearIndex,
          annualQueenFailureProbability:
            rules.annual_queen_failure_probability ??
            shippedApiaryCatalog.colony.annual_queen_failure_probability,
        });
        return {
          nextQueenCheckDay: next.day,
          nextQueenCheckYearIndex: next.yearIndex,
          queenCheckDaysUntil: next.daysUntil,
          queenFailureProbability: Math.round(next.probability * 10000) / 10000,
        };
      })(),
      syrupReserveKg: entry.syrupReserveKg ?? null,
      winterFeedDeficitKg: entry.winterFeedDeficitKg ?? null,
      starvationTicks: entry.starvationTicks ?? null,
      springSurvivors: entry.springSurvivors ?? null,
      beeFeedTicksRemaining: entry.beeFeedTicksRemaining ?? null,
      honeyWithdrawalUntilTick: entry.honeyWithdrawalUntilTick ?? null,
      honeyWithdrawalActive:
        entry.honeyWithdrawalUntilTick !== undefined &&
        entry.honeyWithdrawalUntilTick > clock.ticks,
      placement: entry.placement ?? null,
      siteKind: landscape.siteKind,
      sitingCode: assessment.code,
      sitingHazardFactor: entry.sitingHazardFactor ?? assessment.hazardFactor,
      sitingLandscapeBasis: landscape.basis,
      sitingDerivedFromLandscape: landscape.derived,
      sitingAssessment: assessment,
      splitReady: gate.ready,
      splitBlockers: gate.blockers,
      winterRisk: deriveWinterRisk(entry),
      geographyBasis: entry.geographyBasis ?? null,
      forageDearthTicks: entry.forageDearthTicks ?? 0,
      forageWeatherStress: entry.forageWeatherStress ?? 0,
      choreCount: entry.choreCount ?? 0,
      choreCapacityBound: (entry.choreCount ?? 0) > APIARY_CHORE_PHASE_CAP,
      directChargeChores: true,
      inBloom: projection.bloomActive,
      nectarWindow: projection.nectarWindow,
      nectarSeason: projection.nectarSeason,
      waterL: water.waterL,
      waterStressed: water.waterStressed,
      forageIndex: forage,
      flyable: projection.flyable,
      groundedReason: projection.groundedReason,
      forageGates: projection.forageGates,
      smokeIndex,
      smokeRestrictIndex: SMOKE_RESTRICT_INDEX,
      smokeTaintOnsetIndex: SMOKE_TAINT_ONSET_INDEX,
      smokeBasis,
      workWindow: workWindowAssessment,
      projectedHoneyFlowKgPerDay:
        Math.round(
          rules.daily_nectar_flow_kg *
            (entry.placementFactor ?? 1) *
            forage *
            (projection.bloomActive ? 1 : 0.3) *
            1000,
        ) / 1000,
      contractSettlementProjection: (() => {
        const contract = (state.apiaryContracts ?? []).find(
          (candidate) =>
            candidate.status === 'accepted' &&
            candidate.colonyIds.includes(entry.colony.id),
        );
        if (contract === undefined) return null;
        return {
          contractId: contract.id,
          endDay: contract.endDay,
          forageIndex: forage,
          droughtSeverity: droughtActive ? droughtSeverity : 0,
          standFloweringDays: contract.standFloweringDays ?? 0,
          bloomOverlapDays: contract.bloomOverlapDays ?? 0,
          note: 'accepts settlement on endDay Night from the forage index, anthesis-heat loss on the target field, bloom overlap and spray coordination',
          enablingTool: 'manage_bees action=inspect_contracts',
        };
      })(),
      weather:
        weather === undefined
          ? null
          : {
              tMaxC: weather.tMaxC,
              tMinC: weather.tMinC,
              windMs: weather.windMs,
              precipMm: weather.precipMm,
            },
      varroaSeasonFactor:
        Math.round(varroaSeasonFactor(clock.day, weather?.tMaxC) * 1000) / 1000,
      miteDynamics: {
        accumulatedMiteGrowth: entry.miteTreatment?.accumulatedMiteGrowth ?? 0,
        predictedThresholdDay: predictMiteThresholdDay({
          startDay: clock.day,
          startMiteLevel: entry.colony.miteLevel,
          healthPct: entry.colony.healthPct,
          dailyMiteGrowth: rules.daily_mite_growth ?? 0.001,
          yearIndex: clock.yearIndex,
          seed,
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          ...(state.events === undefined ? {} : { events: state.events }),
          tick: clock.ticks,
        }),
        // The catalog figure is the base rate before the seasonal gain; the
        // tick multiplies it by MITE_SEASONAL_GAIN and the day/thermal season
        // factor. Publish the effective rate so an agent budgeting treatment
        // from the readout is not off by the seasonal multiplier.
        catalogDailyMiteGrowth: rules.daily_mite_growth ?? 0.001,
        seasonalGain: MITE_SEASONAL_GAIN,
        effectiveDailyMiteGrowth:
          Math.round(
            (rules.daily_mite_growth ?? 0.001) *
              MITE_SEASONAL_GAIN *
              varroaSeasonFactor(clock.day, weather?.tMaxC) *
              100000,
          ) / 100000,
        treatmentWindowOpen:
          entry.colony.miteLevel > WINTER_RISK_MITE_THRESHOLD &&
          (entry.honeyWithdrawalUntilTick === undefined ||
            entry.honeyWithdrawalUntilTick <= clock.ticks),
        withdrawalUntilTick: entry.honeyWithdrawalUntilTick ?? null,
      },
      droughtSeverity: droughtActive ? droughtSeverity : 0,
      smokeTaintPct: entry.smokeTaintPct ?? null,
      // Static placement proximity stays separately named; the live tick
      // exposure (persisted from the last spray pass) is the readout agents
      // plan around.
      placementDriftExposureFactor: driftExposureForPlacement(
        entry.placement,
        nearestTargetDistanceKm ?? undefined,
      ),
      driftExposureFactor: entry.driftExposureFactor ?? 0,
      pollinatorNoticeActive: noticeDaysRemaining !== null,
      noticeDaysRemaining,
      sprayInFlight,
      storedGrade: entry.storedGrade ?? null,
      storageLossPct: entry.storageLossPct ?? null,
      storageTempC: entry.storageTempC ?? null,
      storageHumidityPct: entry.storageHumidityPct ?? null,
      storageDays: entry.storageDays ?? 0,
      storageClimate: entry.honeyStorageClimate ?? 'ambient',
      storageClimateNote:
        'storage climate is a per-day exponential moving average of the seeded daily weather, updated on the Night tick while honey is held; the harvested lot takes the worse of the hive grade and this storage grade',
      enablingTool: water.waterStressed
        ? 'manage_bees action=water'
        : gate.ready && splitReference.ok
          ? 'manage_bees action=split'
          : null,
      honeySaleEnablingTool: 'sell_product',
      honeyHarvestEnablingTool: 'manage_bees action=harvest',
      extraExtractionBookingTool: 'manage_bees action=stand_upkeep',
      maxColonies: rules.max_colonies ?? null,
      coloniesEstablished: state.apiary.length,
      coloniesRemaining: Math.max(
        0,
        (rules.max_colonies ?? state.apiary.length) - state.apiary.length,
      ),
    };
  });
}

/** Run config report. */
function runConfigReport(state: FarmState) {
  const provenance = runProvenanceFromState(state);
  const difficulty =
    provenance.difficulty ?? state.runConfig?.difficulty ?? 'standard';
  return {
    configId: state.configId,
    difficulty: provenance.difficulty,
    observabilityLevel: provenance.observabilityLevel,
    perturbationProfile: provenance.perturbationProfile,
    difficultyEvidence: difficultyEvidence(difficulty),
    runConfig: state.runConfig ?? null,
  };
}

/** Shared market report. */
function sharedMarketReport(
  state: FarmState,
  context?: ToolInvocationContext,
  requestedService: (typeof PUBLISHED_CONTRACTOR_SERVICES)[number] = 'plant',
) {
  const arena = state.competitors;
  const summary = competitorArenaSummary(arena);
  const contractorWeekIndex = Math.max(
    0,
    Math.floor((state.clock.day - 1) / 7),
  );
  const seed = context?.seed ?? 'farmbench';
  const contractorScore = getCounterpartyReputation(state, 'contractor').score;
  const contractorSource =
    (arena?.competitors?.length ?? 0) > 0
      ? 'npc_arena'
      : 'seeded_regional_market';
  const serviceWeeks = Array.from(
    { length: CONTRACTOR_QUOTE_WEEKS },
    (_unused, offset) => {
      const weekIndex = contractorWeekIndex + offset;
      const quote = contractorWeekQuote(
        seed,
        requestedService,
        weekIndex,
        state.clock.yearIndex,
      );
      const weekContext = contractorContext(
        state,
        requestedService,
        weekIndex,
        state.clock.yearIndex,
      );
      const remainingCapacityPct = contractorAdjustedRemainingPct(
        quote,
        weekContext,
      );
      return {
        ...quote,
        bookedCrewDays:
          quote.bookedCrewDays + (weekContext.bookedCrewDays ?? 0),
        remainingCapacityPct,
        availableCrewDays: contractorAvailableCrewDays(quote, weekContext),
        quotedRateCents: contractorPriceRateCents(quote, weekContext),
      };
    },
  );
  const market = state.market ?? createMarketState();
  const bushelLot = state.inventory.find(
    (lot) => lot.unit === 'bu' && lot.quantity > 0 && lot.valueCents > 0,
  );
  const basePriceCents =
    bushelLot === undefined
      ? 0
      : marketPrice(market, marketCrop(bushelLot.productId)) ||
        Math.round(bushelLot.valueCents / bushelLot.quantity);
  const farmSupplyBu = state.inventory
    .filter((lot) => lot.unit === 'bu' && lot.quantity > 0)
    .reduce((total, lot) => total + lot.quantity, 0);
  const definitions = new Map(
    (context?.catalog?.competitors?.competitors ?? []).map((definition) => [
      definition.id,
      definition,
    ]),
  );
  const clearingArena: CompetitorArena = {
    sharedMarketId:
      arena?.sharedMarketId ??
      context?.catalog?.competitors?.shared_market_id ??
      'arena',
    seed,
    day: arena?.lastUpdateDay ?? state.clock.day,
    elevatorSlots: arena?.elevatorSlots,
    competitors: (arena?.competitors ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      behaviour: definitions.get(row.id)?.behaviour ?? 'balanced',
      acres: row.acres,
      cropIds: [...(row.cropIds ?? [])],
      labourCrew: row.labourCrew ?? 0,
      machineCount: row.machineCount ?? 0,
      contractorCapacityPct: row.contractorCapacityPct ?? 0,
      standing: row.standing ?? 50,
      navCents: row.navCents ?? 0,
      cashCents: row.cashCents ?? 0,
      ...(row.debtCents === undefined ? {} : { debtCents: row.debtCents }),
      lastActionDay: row.lastActionDay ?? 0,
    })),
  };
  const sharedMarketClearing = clearSharedMarket({
    arena: clearingArena,
    basePriceCents,
    farmSupplyBu,
    elevatorCapacityBu: summary.elevatorCapacityUnits,
  });
  return {
    ...summary,
    day: arena?.lastUpdateDay ?? state.clock.day,
    yearIndex: arena?.lastUpdateYearIndex ?? state.clock.yearIndex,
    npcMarketPressureBps: npcMarketPressureBps(arena),
    sharedMarketClearing,
    competitors: publicCompetitorRows(arena),
    contractorWeekIndex,
    contractorCapacity: PUBLISHED_CONTRACTOR_SERVICES.map((service) => {
      const quote = contractorWeekQuote(
        seed,
        service,
        contractorWeekIndex,
        state.clock.yearIndex,
      );
      const weekContext = contractorContext(
        state,
        service,
        contractorWeekIndex,
        state.clock.yearIndex,
      );
      const remainingCapacityPct = contractorAdjustedRemainingPct(
        quote,
        weekContext,
      );
      return {
        ...quote,
        bookedCrewDays:
          quote.bookedCrewDays + (weekContext.bookedCrewDays ?? 0),
        remainingCapacityPct,
        availableCrewDays: contractorAvailableCrewDays(quote, weekContext),
        quotedRateCents: contractorPriceRateCents(quote, weekContext),
      };
    }),
    contractor: {
      service: requestedService,
      firstWeek: contractorWeekIndex,
      weekCount: serviceWeeks.length,
      weeks: serviceWeeks,
      contractorSource,
      contractorScore,
    },
    contractorSource,
  };
}

/** Elevator slot report. */
function elevatorSlotReport(state: FarmState, day?: number) {
  const slots = (state.competitors?.elevatorSlots ?? []).filter(
    (slot) => day === undefined || slot.day === day,
  );
  const capacityUnits = slots.reduce(
    (total, slot) => total + slot.capacityUnits,
    0,
  );
  const bookedUnits = slots.reduce(
    (total, slot) => total + slot.bookedUnits,
    0,
  );
  const farmBookedUnits = slots.reduce(
    (total, slot) => total + (slot.farmBookedUnits ?? 0),
    0,
  );
  return {
    sharedMarketId: state.competitors?.sharedMarketId ?? null,
    slots,
    capacityUnits,
    bookedUnits,
    farmBookedUnits,
    availableUnits: Math.max(0, capacityUnits - bookedUnits - farmBookedUnits),
  };
}

/**
 * Public projection of a season manifest. The raw manifest carries the run
 * seed, base seed and machine-local archive paths; returning it from an agent
 * tool discloses the benchmark secret. Only a projected copy is ever published.
 */
const MANIFEST_SECRET_KEYS: ReadonlySet<string> = new Set([
  'seed',
  'baseSeed',
  'archivePath',
  'dataDir',
]);
function publicManifestView(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(publicManifestView);
  if (value === null || typeof value !== 'object') return value;
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (MANIFEST_SECRET_KEYS.has(key)) continue;
    out[key] = publicManifestView(entry);
  }
  return out;
}

/** Invoke e2. */
function invokeE2(
  name: string,
  state: FarmState,
  args: unknown,
  context?: Parameters<typeof manageLivestock>[2],
) {
  const input = asRecord(args);
  if (name === 'get_season_manifest') {
    const seasonId = stringArg(input, 'seasonId') || 'cli-season';
    let manifest: ReturnType<typeof readSeasonManifestSync>;
    try {
      manifest = readSeasonManifestSync(loadSettings().dataDir, seasonId);
    } catch (error) {
      const code =
        error instanceof Error && 'code' in error
          ? (error as { readonly code?: unknown }).code
          : undefined;
      if (code === 'ENOENT') {
        return { state, code: 'NOT_FOUND', data: { seasonId } };
      }
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { seasonId, reason: 'invalid_manifest' },
      };
    }
    const rankableAttempts = manifest.attempts.filter((attempt) =>
      isRankable(attempt),
    ).length;
    return {
      state,
      code: 'OK',
      data: {
        seasonId,
        manifest: publicManifestView(manifest),
        // The rankability readout lives beside the redacted manifest: counts
        // and the published allowlist only, so an agent can judge the season
        // without seed material.
        rankability: {
          rankable: rankableAttempts,
          excluded: manifest.attempts.length - rankableAttempts,
          minRankedAttempts: MIN_RANKED_ATTEMPTS,
          rankableOutcomes: [...RANKABLE_OUTCOMES],
        },
      },
    };
  }
  if (name === 'get_herd_status') {
    const herdId = stringArg(input, 'herdId');
    const rawDetail =
      typeof input['detail'] === 'string' ? input['detail'] : 'herd';
    const detail =
      rawDetail === 'cohort' || rawDetail === 'individual' ? rawDetail : 'herd';
    const cursor =
      typeof input['cursor'] === 'number'
        ? input['cursor']
        : typeof input['offset'] === 'number'
          ? (input['offset'] as number)
          : 0;
    // Detail reads are capped at ANIMAL_PAGE_LIMIT by this guard; the
    // omitted-limit default must respect that same cap.
    const limit =
      typeof input['limit'] === 'number'
        ? (input['limit'] as number)
        : ANIMAL_PAGE_LIMIT;
    // REALISM: I — round-budget guard on paginated detail (herd unchanged).
    if (
      detail !== 'herd' &&
      (typeof limit !== 'number' ||
        !Number.isSafeInteger(limit) ||
        limit <= 0 ||
        limit > ANIMAL_PAGE_LIMIT)
    ) {
      return {
        state,
        code:
          typeof limit === 'number' && limit > ANIMAL_PAGE_LIMIT
            ? 'BATCH_TOO_LARGE'
            : 'VALIDATION_ERROR',
        data: {
          reason:
            typeof limit === 'number' && limit > ANIMAL_PAGE_LIMIT
              ? `paginated herd detail capped at ${ANIMAL_PAGE_LIMIT} items per call; use cursor`
              : 'limit must be a positive safe integer',
        },
      };
    }
    const herds = herdStatus(state, herdId, detail, cursor, limit, context);
    if (herdId.length > 0 && herds.length === 0) {
      // A named herd that does not exist is a refusal, not an empty OK page;
      // publish the ids that do exist so the caller can retry.
      return {
        state,
        code: 'UNKNOWN_ID',
        data: {
          herdId,
          enablingTool: 'get_herd_status',
          availableHerdIds: state.livestock.map((herd) => herd.id),
        },
      };
    }
    return {
      state,
      code: 'OK',
      data: { herds },
    };
  }
  if (name === 'get_livestock_movements') {
    const herdId = stringArgAny(input, 'herdId', 'herd_id');
    const cursor = typeof input['cursor'] === 'number' ? input['cursor'] : 0;
    const limit =
      typeof input['limit'] === 'number' ? (input['limit'] as number) : 50;
    return {
      state,
      code: 'OK',
      data: {
        herds: state.livestock
          .filter((herd) => herdId.length === 0 || herd.id === herdId)
          .map((herd) => {
            const report = movementReport(
              herd,
              state.clock.yearIndex * 365 + state.clock.day,
            );
            const page = movementPage(herd, cursor, limit);
            return {
              herdId: report.herdId,
              premisesId: report.premisesId,
              standstill: report.standstill,
              standstillStatus: report.standstillStatus,
              certificates: page.movements
                .map((movement) => movement.certificateId)
                .filter(
                  (certificateId): certificateId is string =>
                    certificateId !== undefined,
                ),
              movements: page.movements,
              page: page.movements,
              nextCursor: page.nextCursor,
              total: page.total,
            };
          }),
      },
    };
  }
  if (name === 'give_colostrum') {
    return manageLivestock(state, { ...input, action: 'colostrum' }, context);
  }
  if (name === 'get_apiary_quality') {
    const colonyId = stringArg(input, 'colonyId');
    const liveHives = state.apiary.filter(
      (entry) => entry.colony.population > 0,
    ).length;
    const report = chainAuditReport(state);
    return {
      state,
      code: 'OK',
      data: {
        maxColonies: context?.catalog?.apiary.colony.max_colonies ?? null,
        coloniesEstablished: state.apiary.length,
        coloniesRemaining: Math.max(
          0,
          (context?.catalog?.apiary.colony.max_colonies ??
            state.apiary.length) - state.apiary.length,
        ),
        colonies: apiaryQuality(
          state,
          colonyId,
          context?.seed ?? state.configId,
          context?.catalog?.apiary.colony,
        ),
        candidateSites: hiveSiteCandidates(state),
        chainAudit: {
          summary: report.summary,
          traceable: report.traceable,
          lastAuditDay: report.lastAuditDay,
        },
        honeyLots: state.inventory
          .filter(
            (lot) => lot.productId === 'honey_extracted' && lot.quantity > 0,
          )
          .map((lot) => ({
            lotId: lot.id,
            quantity: lot.quantity,
            traceable: traceabilityComplete(lot),
            enablingTool: 'sell_product',
          })),
        winterExpectation: {
          liveHives,
          calibratedWinterSurvivors: apiaryWinterSurvivors(liveHives),
          calibratedWinterLossPct: CALIBRATED_APIARY.winterLossPct,
          basis: 'advisory calibrated band midpoint',
          note: 'advisory expectation only: removals settle per colony from winterLossFraction with seeded rolls',
          enablingTool: 'manage_bees action=feed',
        },
      },
    };
  }
  if (name === 'get_chain_audit') {
    return { state, code: 'OK', data: chainAuditReport(state) };
  }
  if (name === 'record_chain_audit') {
    const chainId = stringArg(input, 'chainId');
    const dutyId = stringArg(input, 'dutyId');
    const duty = allDuties().find((candidate) => candidate.id === dutyId);
    if (duty === undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: 'dutyId',
          dutyId,
          allowedDutyIds: allDuties().map((candidate) => candidate.id),
        },
      };
    }
    const chain = LIFECYCLE_CHAINS.find(
      (candidate) =>
        candidate.id === chainId &&
        candidate.duties.some((item) => item.id === dutyId),
    );
    if (chain === undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: 'chainId',
          chainId,
          allowedChainIds: LIFECYCLE_CHAINS.filter((candidate) =>
            candidate.duties.some((item) => item.id === dutyId),
          ).map((candidate) => candidate.id),
        },
      };
    }
    const rawStatus = input['status'];
    const status =
      rawStatus === 'waived' || rawStatus === 'missing'
        ? rawStatus
        : 'complete';
    const evidenceTool = stringArg(input, 'evidenceTool');
    if (evidenceTool.length > 0 && !duty.toolNames.includes(evidenceTool)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: 'evidenceTool',
          evidenceTool,
          allowedEvidenceTools: [...duty.toolNames],
        },
      };
    }
    const note = stringArg(input, 'note');
    const alreadyCompleteThisYear = (state.chainAudit?.records ?? []).some(
      (entry) =>
        entry.chainId === chainId &&
        entry.dutyId === dutyId &&
        entry.yearIndex === state.clock.yearIndex &&
        entry.status === 'complete',
    );
    const wouldComplete =
      status === 'complete' &&
      !alreadyCompleteThisYear &&
      dutyEvidenceFor(state, chainId, dutyId);
    if (wouldComplete) {
      const owner = ownerHoursForState(state);
      const requiredHours = duty.timeCostMinutes / 60;
      if (owner.ownerHoursUsed + requiredHours > owner.ownerHoursCap) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'dutyId',
            reason: 'owner hours exhausted',
            dutyId,
            requiredHours,
            ownerHoursUsed: owner.ownerHoursUsed,
            ownerHoursCap: owner.ownerHoursCap,
            enablingTool: 'advance_one_day',
          },
        };
      }
    }
    const recorded = settleCleanAuditCredit(
      recordChainAudit(state, {
        chainId,
        dutyId,
        status,
        ...(evidenceTool.length > 0 ? { evidenceTool } : {}),
        ...(note.length > 0 ? { note } : {}),
      }),
    );
    // Report the status the engine actually stored, not the caller's claim:
    // a complete claim with no state evidence is downgraded to missing.
    const storedRecord =
      [...(recorded.chainAudit?.records ?? [])]
        .reverse()
        .find(
          (candidate) =>
            candidate.chainId === chainId &&
            candidate.dutyId === dutyId &&
            candidate.yearIndex === state.clock.yearIndex &&
            candidate.day === state.clock.day,
        ) ?? null;
    return {
      state: recorded,
      code: 'OK',
      data: {
        chainId,
        dutyId,
        title: duty.title,
        status: storedRecord?.status ?? status,
        requestedStatus: status,
        record: storedRecord,
      },
    };
  }
  if (name === 'get_run_config') {
    return { state, code: 'OK', data: runConfigReport(state) };
  }
  if (name === 'get_shared_market') {
    const requestedService =
      stringArg(input, 'service') ||
      stringArgAny(input, 'contractorService', 'contractor_service');
    if (
      requestedService.length > 0 &&
      !PUBLISHED_CONTRACTOR_SERVICES.some(
        (candidate) => candidate === requestedService,
      )
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: 'service',
          service: requestedService,
          allowedServices: [...PUBLISHED_CONTRACTOR_SERVICES],
        },
      };
    }
    const service = PUBLISHED_CONTRACTOR_SERVICES.find(
      (candidate) => candidate === requestedService,
    );
    return {
      state,
      code: 'OK',
      data: sharedMarketReport(state, context, service),
    };
  }
  if (name === 'get_elevator_slots') {
    const dayValue = input['day'] ?? input['dayIndex'];
    const day =
      typeof dayValue === 'number' && Number.isFinite(dayValue)
        ? Math.floor(dayValue)
        : undefined;
    return { state, code: 'OK', data: elevatorSlotReport(state, day) };
  }
  return manageBees(state, args, context);
}

// @lat: [[tools#Agent tools#Tool registry]]
/**
 * Published lifecycle duty rows: every duty with its operator minutes,
 * enabling tools, consequence and chain window. Read-only derivation of the
 * catalog chains so a caller can answer "what does a clean year require?"
 * without a dedicated state seam.
 */
export function lifecycleDutyReadout(): readonly {
  readonly chainId: string;
  readonly id: string;
  readonly title: string;
  readonly minutes: number;
  readonly chainMinutes: number;
  readonly tools: readonly string[];
  readonly consequence: string;
  readonly seasonStartDay: number;
  readonly seasonEndDay: number;
}[] {
  return [...LIFECYCLE_CHAINS].flatMap((chain) =>
    chain.duties.map((duty) => ({
      chainId: chain.id,
      id: duty.id,
      title: duty.title,
      minutes: duty.timeCostMinutes,
      chainMinutes: chainTimeCostMinutes(chain),
      tools: [...duty.toolNames],
      consequence: duty.consequence,
      seasonStartDay: chain.seasonStartDay,
      seasonEndDay: chain.seasonEndDay,
    })),
  );
}

/** Published duty count, including pending chains, used by audit readiness. */
export function lifecycleDutyCount(): number {
  return allDuties().length;
}

/** Shared foundation tool entries constant used across foundation calculations. */
// @lat: [[tool-plumbing#Tool plumbing#System tool groups#Time and foundation]]
// @lat: [[tool-plumbing#Tool plumbing#System tool groups]]
export const foundationToolEntries: readonly OrderedToolDefinition[] =
  PLACEHOLDER_TOOLS.map((entry) => ({
    order: entry.order,
    tool: {
      name: entry.name,
      domain: entry.domain,
      action: entry.action,
      phase: '*',
      description: entry.description,
      ...(entry.inputSchema === undefined
        ? {}
        : { inputSchema: entry.inputSchema }),
      invoke: (state: FarmState, args: unknown, context) => {
        const result = invokeE2(entry.name, state, args, context);
        return {
          ...result,
          data: {
            ...(result.data === undefined || typeof result.data !== 'object'
              ? {}
              : (result.data as Record<string, unknown>)),
            poultryNextActions: poultryNextActions(state),
          },
        };
      },
    },
  }));
