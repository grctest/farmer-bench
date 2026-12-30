/** Foundation tool entries for post-A-H seams; E2 owns the livestock/apiary/chains entries. */
import { readFileSync } from 'node:fs';
import {
  APIARY_CHORE_PHASE_CAP,
  splitGate,
} from '../../engine/apiary-gates.ts';
import {
  apiaryExtractionLabour,
  apiaryStorageQuality,
  assessHiveSiting,
  buyerStanding,
  driftExposureForPlacement,
  HONEY_STORAGE_DEFAULTS,
  hiveSitingLandscape,
  honeyGradeFromHiveState,
  SMOKE_TAINT_ONSET_INDEX,
  varroaSeasonFactor,
} from '../../engine/apiary-quality.ts';
import {
  colonyWaterObservation,
  deriveWinterRisk,
  predictMiteThresholdDay,
  WINTER_RISK_MITE_THRESHOLD,
} from '../../engine/bees.ts';
import {
  careDutyCoverage,
  careStatus,
  damSideDystociaRisk,
} from '../../engine/care.ts';
import {
  chainAuditReport,
  recordChainAudit,
} from '../../engine/chain-audit.ts';
import { nearestSensitiveNeighbour } from '../../engine/community.ts';
import {
  competitorArenaSummary,
  npcContractorSharePct,
  publicCompetitorRows,
} from '../../engine/competitor-arena.ts';
import {
  contractorAdjustedRemainingPct,
  contractorQuotedRateCents,
  contractorWeekQuote,
} from '../../engine/contractor-capacity.ts';
import {
  coolerForHerdWithTank,
  deriveMilkComponents,
  TANK_TEMP_TARGET_C,
  tankDumpShare,
} from '../../engine/dairy-operations.ts';
import { validateRegisteredToolReference } from '../../engine/enabling-tool-integrity.ts';
import { droughtActiveForState } from '../../engine/events.ts';
import {
  assessWorkWindow,
  effectiveWorkWindowSmokeIndex,
  SMOKE_RESTRICT_INDEX,
} from '../../engine/work-windows.ts';
import {
  dailyFeedNeedKgPerHead,
  droughtForageFactor,
  parasiteDaysToClean,
} from '../../engine/grazing.ts';
import { herdWorkFor } from '../../engine/herd-work.ts';
import { getHousingGuide, housingOccupancy } from '../../engine/housing.ts';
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
  dairyPerCow,
  ensureCohorts,
  ensureIndividuals,
  herdMeans,
  paginate,
} from '../../engine/livestock-cohorts.ts';
import { HERD_HOUSING_CAPS } from '../../engine/livestock-constants.ts';
import {
  bcsTrend,
  COLD_DANGER_WINDCHILL_C,
  coldStressIndex,
  heatStressDanger,
  heatStressIndex,
  heatStressThresholdForHumidity,
  stressIsDangerous,
} from '../../engine/livestock-depth.ts';
import {
  annualDiseaseRisk,
  neighbourIntroductionMultiplier,
} from '../../engine/livestock-disease.ts';
import { replacementTargetForHerd } from '../../engine/livestock-genetics.ts';
import {
  checkLivestockSaleAllowed,
  processorPickupRisk,
} from '../../engine/livestock-health.ts';
import {
  beddingDryFor,
  disposalCompoundingPreview,
  newbornAgeDaysFor,
  parasiteLoadForHerd,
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
} from '../../engine/livestock-ration.ts';
import { standstillStatus } from '../../engine/livestock-reportable.ts';
import {
  conditionScoreFromHealth,
  dailyWaterNeedLPerHead,
  feedQualityFromValue,
  LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER,
  reserveQualityReport,
  waterFreezeFraction,
} from '../../engine/livestock-reserves.ts';
import { herdWelfare } from '../../engine/livestock-welfare.ts';
import { noticeEnablingTool } from '../../engine/observe-alerts.ts';
import { poultryNextActions } from '../../engine/poultry.ts';
import {
  predationIntroductionMultiplier,
  predationLossWindowCents,
  predationRisk,
  predationRiskBand,
} from '../../engine/predation.ts';
import { getCounterpartyReputation } from '../../engine/reputation.ts';
import { pollinatorNoticeDaysRemaining } from '../../engine/sprayer-hygiene.ts';
import { HIVE_SITE_KINDS } from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { waterSystemStatus } from '../../engine/water-operations.ts';
import { droughtSeverityForState } from '../../engine/water-rights.ts';
import {
  forecastWeatherWithConfidence,
  weatherForStateRead,
} from '../../engine/weather.ts';
import { isRankable, MIN_RANKED_ATTEMPTS } from '../../runner/rankability.ts';
import { runProvenanceFromState } from '../../runner/run-provenance.ts';
import {
  isSeasonManifestBundle,
  seasonManifestPath,
} from '../../season/manifests.ts';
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
      'Return herd condition, feed/water reserves and cover days, frozen waterers, BCS trend, housing grade and bunk space, drench resistance, vaccine-fridge and dam-side calving risk, care-duty coverage, premises, colostrum, mineral, withdrawal/treatment and standstill status plus actionable alerts. The response also names the next processor pickup (processorPickupDue, processorPickupRisk). detail=herd|cohort|individual with cursor/limit (detail pages capped at 25; herd detail returns every matching herd, cursor/limit apply to cohort and individual pages). Thresholds: pen health warn <70 / critical <40; withdrawal blocks sale (WITHDRAWAL_ACTIVE / COHORT_MIXED_WITHDRAWAL); SCC discount tiers 200k/400k. Processor pickup risk is forced at 28 mm rain or 35 C, with the published miss probability in processorPickupMissProbability.',
    inputSchema: {
      type: 'object',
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
      'Report the shared competitor market, labour, contractor and elevator arena, including the contractor market source and per-service capacity (tiling included). Pass service=<contractorServiceId> to select the detailed eight-week contractor block (default plant).',
    inputSchema: {
      type: 'object',
      properties: {
        service: {
          type: 'string',
          enum: [...PUBLISHED_CONTRACTOR_SERVICES],
          description:
            'Contractor service for the detailed eight-week block (default plant).',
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
      'Report shared-elevator capacity bookings contested by the farm and NPCs.',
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
      'Return the persisted season attempt manifest bundle for a season id (default cli-season), or NOT_FOUND when none has been committed.',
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
      const nextProcessorPickup = state.scheduled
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
        })[0];
      const pickupRisk = (() => {
        if (nextProcessorPickup === undefined) {
          return {
            weatherSeverity: 0,
            missProbability: 0,
            forced: false,
            riskBand: 'low' as const,
          };
        }
        try {
          // The band is a forecast, not a peek at exact future truth: read the
          // same horizon-clamped forecast the forecast tool publishes.
          const dueYearIndex =
            nextProcessorPickup.dueYearIndex ?? state.clock.yearIndex;
          const horizonDays =
            (dueYearIndex - state.clock.yearIndex) * 365 +
            nextProcessorPickup.dueDay -
            state.clock.day;
          const forecast = forecastWeatherWithConfidence(
            context?.seed ?? state.configId,
            nextProcessorPickup.dueDay,
            Math.max(0, horizonDays),
            state.clock.day,
          ).point;
          if (forecast === undefined) {
            return {
              weatherSeverity: 0,
              missProbability: 0,
              forced: false,
              riskBand: 'low' as const,
            };
          }
          return processorPickupRisk({
            welfareScore: herdWelfare(state, herd, state.clock).score,
            precipMm: forecast.precipMm,
            tMaxC: forecast.tMaxC,
          });
        } catch {
          return {
            weatherSeverity: 0,
            missProbability: 0,
            forced: false,
            riskBand: 'low' as const,
          };
        }
      })();
      const processorPickupRiskBand = pickupRisk.riskBand;
      const tMinC = herdWeather?.tMinC ?? 10;
      const waterStatus = waterSystemStatus(
        state,
        herd,
        context?.seed ?? state.configId,
        state.clock.day,
      );
      const waterHeated = waterStatus.heaterEffective;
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
        feedReserveKg,
        feedReserveValueCents,
        waterReserveL,
        tMinC,
        heatedWater: waterHeated,
        dailyFeedKg: dailyFeedNeedKg,
        dailyWaterL: dailyWaterNeedLPerHead(
          animal?.daily_water_l_per_head ?? 0,
          droughtActive,
        ),
        head: herd.head,
      });
      const housingStruct = state.housings?.find(
        (item) => item.id === herd.housingId,
      );
      const housingGuideRow = getHousingGuide().rows.find(
        (row) => row.kind === housingStruct?.kind,
      );
      const bunk = assessBunkSpace(
        herd.speciesId,
        herd.head,
        herd.feedLot?.bunkCmPerHead ?? 0,
      );
      const drench = {
        resistance: work.drenchResistance[herd.id] ?? 0,
        lastProduct: work.lastDrenchProduct?.[herd.id] ?? null,
      };
      const dystociaRisk = damSideDystociaRisk(herd);
      const fridge = {
        tempC: work.fridgeTempC,
        excursions: work.fridgeExcursions,
      };
      const colostrum = colostrumStatus(herd, state.clock);
      const saleEligibility = checkLivestockSaleAllowed(
        herd.id,
        herd.treatments ?? [],
        state.clock.ticks,
      );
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
      const disposalPreview = disposalCompoundingPreview(herd, clockOrdinal);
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
          (HERD_HOUSING_CAPS[herd.speciesId] ?? 100) > 0
            ? herd.head / (HERD_HOUSING_CAPS[herd.speciesId] ?? 100)
            : 0,
        waterAvailable: waterReserveL > 0,
      });
      const base = {
        herdId: herd.id,
        speciesId: herd.speciesId,
        head: herd.head,
        healthPct: herd.healthPct ?? 100,
        conditionScore:
          herd.conditionScore ??
          conditionScoreFromHealth(herd.healthPct ?? 100),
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
        standstill: standstillStatus(herd),
        neighbourIntroductionMultiplier: neighbourPressure,
        disposalCompoundingPreview: disposalPreview,
        herdRationStatus: rationStatus,
        withdrawal: {
          active: !saleEligibility.allowed,
          ticksRemaining: saleEligibility.withdrawalTicksRemaining,
          blockingTreatmentId: saleEligibility.blockingTreatmentId,
          treatments: (herd.treatments ?? []).map((treatment) => ({
            id: treatment.id,
            product: treatment.product,
            withdrawalTicks: treatment.withdrawalTicks,
          })),
        },
        care: careStatus(herd, state.clock),
        waterReserveL,
        reserves,
        bcsTrend: bcsTrend(herd.conditionScoreHistory ?? []),
        housing: {
          mode: herd.housing ?? 'confined',
          housingId: herd.housingId ?? null,
          paddockId: herd.paddockId ?? null,
          kind: housingStruct?.kind ?? null,
          occupancyHead:
            herd.housingId === undefined
              ? null
              : (occupancy.get(herd.housingId) ?? 0),
          capacityHead: housingStruct?.capacityHead ?? null,
          welfareHousingPoints: housingGuideRow?.welfareHousingPoints ?? null,
          gradeLabel: housingGuideRow?.gradeLabel ?? null,
          bunkCode: bunk.code,
          bunkAdequate: bunk.adequate,
          bunkIntakeDiscount: bunk.intakeDiscount,
        },
        drench,
        avgWeightKg:
          herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ?? null,
        weightEstimated: herd.avgWeightKg === undefined,
        fridge,
        dystociaRisk,
        careDutyCoverage: careDutyCoverage(),
        alerts: [
          ...(!saleEligibility.allowed
            ? [
                foundationAlert({
                  code: 'WITHDRAWAL_ACTIVE',
                  id: `herd:withdrawal:${herd.id}`,
                  message: `withdrawal active: ${saleEligibility.withdrawalTicksRemaining} ticks remaining`,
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
                  message: `${colostrum.newborns - colostrum.calvesFed} newborns un-fed with ${colostrum.reserveL} L reserve`,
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
          ...reserves.alerts.map((message, index) =>
            foundationAlert({
              code: 'RESERVE_ALERT',
              id: `herd:reserve:${herd.id}:${index}`,
              message,
              enablingTool: 'manage_livestock',
            }),
          ),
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
        ],
        feedReserveKg,
        lactationDay: herd.lactationDay ?? null,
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
                Math.max(1, HERD_HOUSING_CAPS[herd.speciesId] ?? 100),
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
                pickupMissCount: nextProcessorPickup.pickupMissCount ?? 0,
                missedPickupCents: nextProcessorPickup.missedPickupCents ?? 0,
              },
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
              item.id.startsWith(`BREED-${herd.id}-`),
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
  },
) {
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
    const prior = entry.buyerStanding;
    const standing =
      prior === undefined
        ? buyerStanding({
            deliveredContracts: 0,
            missedContracts: 0,
            residueViolations:
              entry.colony.chemicalResidueViolation === true ? 1 : 0,
            yearsTrading: 1,
          })
        : { score: prior.score, band: prior.band };
    const gate = splitGate(entry, clock.ticks);
    const water = colonyWaterObservation(entry.colony, {
      ...(weather === undefined ? {} : { tMaxC: weather.tMaxC }),
      droughtSeverity: droughtActive ? droughtSeverity : 0,
    });
    // One shared, state-derived readout so the published index uses the same
    // resolved weather, seam-field bloom, smoke and drought as settlement
    // instead of a calendar bloom and a fabricated 10 C / 0 C day (BEE-01).
    const projection = forageReadoutFor(state, entry, seed, apiaryRules);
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
      buyerStanding: standing,
      extraction: apiaryExtractionLabour({
        honeyKg: entry.colony.honeyKg,
        workers: state.labour?.workers,
        requiredHours: BEE_CHORE_HOURS.harvest,
      }),
      chainAudit: entry.chainAudit ?? [],
      healthPct: entry.colony.healthPct,
      population: entry.colony.population,
      honeyKg: entry.colony.honeyKg,
      miteLevel: entry.colony.miteLevel,
      queenStatus: entry.queenStatus ?? null,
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
          apiaryRules.daily_nectar_flow_kg *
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
          dailyMiteGrowth: apiaryRules?.daily_mite_growth ?? 0.001,
          yearIndex: clock.yearIndex,
          seed,
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          ...(state.events === undefined ? {} : { events: state.events }),
          tick: clock.ticks,
        }),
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
    };
  });
}

/** Run config report. */
function runConfigReport(state: FarmState) {
  const provenance = runProvenanceFromState(state);
  return {
    configId: state.configId,
    difficulty: provenance.difficulty,
    observabilityLevel: provenance.observabilityLevel,
    perturbationProfile: provenance.perturbationProfile,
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
  const npcBookedSharePct = npcContractorSharePct(
    arena,
    state.contractorCapacityPct ?? 100,
  );
  const serviceWeeks = Array.from({ length: 8 }, (_unused, offset) => {
    const weekIndex = contractorWeekIndex + offset;
    const quote = contractorWeekQuote(
      seed,
      requestedService,
      weekIndex,
      state.clock.yearIndex,
    );
    const bookedCrewDays = state.scheduled
      .filter(
        (item) =>
          item.kind === 'contractor_booking' &&
          item.productId === requestedService &&
          (item.dueYearIndex ?? state.clock.yearIndex) ===
            state.clock.yearIndex &&
          item.weekIndex === weekIndex,
      )
      .reduce((total, item) => total + (item.quantity ?? 0), 0);
    const remainingCapacityPct = contractorAdjustedRemainingPct(quote, {
      bookedCrewDays,
      contractorScore,
      npcBookedSharePct,
    });
    return {
      ...quote,
      remainingCapacityPct,
      quotedRateCents:
        remainingCapacityPct > 0
          ? contractorQuotedRateCents(quote.baseRateCents, remainingCapacityPct)
          : 0,
    };
  });
  return {
    ...summary,
    day: arena?.lastUpdateDay ?? state.clock.day,
    yearIndex: arena?.lastUpdateYearIndex ?? state.clock.yearIndex,
    competitors: publicCompetitorRows(arena),
    contractorWeekIndex,
    contractorCapacity: PUBLISHED_CONTRACTOR_SERVICES.map((service) => {
      const quote = contractorWeekQuote(
        seed,
        service,
        contractorWeekIndex,
        state.clock.yearIndex,
      );
      const bookedCrewDays = state.scheduled
        .filter(
          (item) =>
            item.kind === 'contractor_booking' &&
            item.productId === service &&
            (item.dueYearIndex ?? state.clock.yearIndex) ===
              state.clock.yearIndex &&
            Math.floor(((item.dueDay ?? 1) - 1) / 7) === contractorWeekIndex,
        )
        .reduce((total, item) => total + (item.quantity ?? 0), 0);
      const remainingCapacityPct = contractorAdjustedRemainingPct(quote, {
        bookedCrewDays,
        contractorScore,
      });
      return {
        ...quote,
        remainingCapacityPct,
        quotedRateCents:
          remainingCapacityPct > 0
            ? contractorQuotedRateCents(
                quote.baseRateCents,
                remainingCapacityPct,
              )
            : 0,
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
    const path = seasonManifestPath(loadSettings().dataDir, seasonId);
    let manifest: unknown;
    try {
      manifest = JSON.parse(readFileSync(path, 'utf8'));
    } catch {
      return { state, code: 'NOT_FOUND', data: { seasonId } };
    }
    if (!isSeasonManifestBundle(manifest)) {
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
        // only, so an agent can judge the season without seed material.
        rankability: {
          rankable: rankableAttempts,
          excluded: manifest.attempts.length - rankableAttempts,
          minRankedAttempts: MIN_RANKED_ATTEMPTS,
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
    // Detail reads are capped at 25 by this guard, so the omitted-limit
    // default must respect that cap (the generic animal page limit is larger).
    const limit =
      typeof input['limit'] === 'number'
        ? (input['limit'] as number)
        : Math.min(ANIMAL_PAGE_LIMIT, 25);
    // REALISM: I — round-budget guard on paginated detail (herd unchanged).
    if (
      detail !== 'herd' &&
      (typeof limit !== 'number' ||
        !Number.isSafeInteger(limit) ||
        limit <= 0 ||
        limit > 25)
    ) {
      return {
        state,
        code:
          typeof limit === 'number' && limit > 25
            ? 'BATCH_TOO_LARGE'
            : 'VALIDATION_ERROR',
        data: {
          reason:
            typeof limit === 'number' && limit > 25
              ? 'paginated herd detail capped at 25 items per call; use cursor'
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
    const herdId = stringArg(input, 'herdId');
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
            const report = movementReport(herd);
            const page = movementPage(herd, cursor, limit);
            return {
              herdId: report.herdId,
              premisesId: report.premisesId,
              standstill: report.standstill,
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
    return {
      state,
      code: 'OK',
      data: {
        colonies: apiaryQuality(
          state,
          colonyId,
          context?.seed ?? state.configId,
          context?.catalog?.apiary.colony,
        ),
        candidateSites: hiveSiteCandidates(state),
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
    const recorded = recordChainAudit(state, {
      chainId,
      dutyId,
      status,
      ...(evidenceTool.length > 0 ? { evidenceTool } : {}),
      ...(note.length > 0 ? { note } : {}),
    });
    return {
      state: recorded,
      code: 'OK',
      data: {
        chainId,
        dutyId,
        title: duty.title,
        status,
        record: recorded.chainAudit?.records?.at(-1) ?? null,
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
