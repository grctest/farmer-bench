import { compareCodeUnits } from '../core/canonical.ts';

export const MAX_OBSERVED_NOTICES = 100;

/** Payable wall horizon: obligations and scheduled items stay payables-only. */
export const NEAR_TERM_DEADLINE_DAYS = 3;

export const TERMINAL_WORK_ORDER_STATUSES = new Set([
  'complete',
  'cancelled',
  'failed',
]);

import { advancedReproductionAlerts } from './advanced-reproduction.ts';
import { fishPondStatus } from './animal-enterprises.ts';
import { varroaSeasonFactor } from './apiary-quality.ts';
import { apiaryAlerts, apiaryBloomActive } from './bees.ts';
import { binDustFireRisk } from './bin-entry.ts';
import {
  amesPrecipitationAnchorGapForSeason,
  amesSolarAnchorGapMm,
} from './calibrated-weather.ts';
import { careStatus } from './care.ts';
import { clockAtTick } from './clock.ts';
import { communityAlerts, communityConductScore } from './community.ts';
import { competitorArenaSummary } from './competitor-arena.ts';
import { consultationAlerts } from './consultation.ts';
import { ORG_OWNER_ID, orgChart } from './delegation.ts';
import { INCIDENT_PLAYBOOKS, incidentAlerts } from './emergency-response.ts';
import {
  HEAT_DOME_REQUIRED_HOT_DAYS,
  HEAT_DOME_TRIGGER_TEMP_C,
  heatDomeArmedForYear,
  hotDayStreak,
} from './events.ts';
import { securityAlerts } from './farm-security.ts';
import { upcomingObligationItems } from './finance/obligations-night.ts';
import { forageAlerts } from './forage.ts';
import { droughtForageFactor } from './grazing.ts';
import { greenhouseAlerts } from './greenhouse-climate.ts';
import { harvestLogisticsAlerts } from './harvest-logistics.ts';
import { herdHealthAlerts } from './herd-health-programme.ts';
import { herdWorkAlerts } from './herd-work.ts';
import { imageryAlerts } from './imagery.ts';
import { RMA_INSURANCE_DEADLINES } from './insurance-engine.ts';
import { intercropAlerts } from './intercropping.ts';
import { landEnterpriseAlerts } from './land-enterprises.ts';
import { lettersAlerts } from './letters.ts';
import {
  coldStressIndex,
  HEAT_DANGER_THI,
  heatStressIndex,
  stressIsDangerous,
} from './livestock-depth.ts';
import { withdrawalTicksRemaining } from './livestock-health.ts';
import { assessColdWetNewborn } from './livestock-ration.ts';
import { manureAlerts } from './manure-storage.ts';
import { marketRhythmAlerts } from './market-rhythm.ts';
import type {
  AlertObservation,
  ApiaryObservation,
  CrewReadinessObservation,
  DayEventObservation,
  DayPostingObservation,
  HerdCareObservation,
  NoticeObservation,
  ObservationOptions,
  WorkOrderObservation,
} from './observe.ts';
import {
  alertPriority,
  byId,
  daysUntilYearDay,
  enterpriseAlerts,
  environmentalReadinessAlerts,
  NAMED_DEADLINE_HORIZON_DAYS,
  namedDeadlines,
  noticeEnablingTool,
  obligationDeadline,
  perennialPaybackAlerts,
  previousDayResult,
  resolveDate,
  scheduledDeadline,
  valueAddedAlerts,
} from './observe-alerts.ts';
import { operationsLogAlerts } from './operations-log.ts';
import { perennialBlockAlerts } from './perennial-blocks.ts';
import { poultryAlerts } from './poultry.ts';
import { predationAlerts } from './predation.ts';
import { visibleProfitOpportunities } from './profit-opportunities.ts';
import {
  zoneBriefingAlerts,
  zoneWorkOrderSlice,
} from './realism/zone-observation.ts';
import { reputationBand } from './reputation.ts';
import { capacityResourcesForState } from './scheduler/capacity.ts';
import { operatorQualifiedForOperation } from './scheduler/index.ts';
import { WORK_ORDER_OPERATIONS } from './scheduler/work-orders.ts';
import { environmentalQualityBreakdown } from './scoring.ts';
import { shopAlerts } from './shop.ts';
import {
  phosphorusPotassiumRunoffKgHa,
  saturationWaterMm,
  soilTrafficabilityReason,
  waterFilledPoreSpace,
} from './soil.ts';
import { speciesChoreAlerts } from './species-husbandry.ts';
import { sprayerHygieneAlerts } from './sprayer-hygiene.ts';
import type { FarmState } from './state/types.ts';
import { TASK_KIND_SPECS } from './task-assignments.ts';
import { stateDerivedTaxPosition } from './tax.ts';
import { effectiveDrainageCoefficientMmPerDay } from './tile-drainage.ts';
import { waterOpsAlerts } from './water-operations.ts';
import {
  BURST_PIPE_REPAIR_COST_CENTS,
  WINTERISATION_DEADLINE_DAY,
  winterisationStatus,
} from './water-rights.ts';
import {
  dailyWeather,
  fieldWeatherProfileForField,
  NEUTRAL_RELATIVE_HUMIDITY_PCT,
} from './weather.ts';
import { wildlifeAlerts } from './wildlife.ts';
import { assessWorkWindow, workWindowAlerts } from './work-windows.ts';
import { workerPerformanceReport } from './worker-performance.ts';
import { standingDutyAlerts } from './workforce.ts';

export function buildObservationContext(
  state: FarmState,
  options: ObservationOptions,
) {
  const { clock } = state;
  const incidents = state.extendedSystems?.incidents ?? [];
  const currentActiveEvents = state.events.filter(
    (event) =>
      event.startTick <= clock.ticks && event.expiresAtTick >= clock.ticks,
  );
  const environmentalQuality = environmentalQualityBreakdown(state);
  const verifiedCredits = (state.ecosystemMarkets?.records ?? []).filter(
    (record) => record.status === 'verified',
  ).length;
  const campaign =
    currentActiveEvents.find((event) => event.campaignId !== undefined)
      ?.campaignId ?? state.runConfig?.activeDisasterCampaign?.campaignId;
  const compoundFactor = currentActiveEvents.find(
    (event) => event.compoundFactor !== undefined,
  )?.compoundFactor;
  const externalities = {
    environmentalQuality,
    communityConduct: communityConductScore(state),
    ecosystemCredits: verifiedCredits,
    ...(compoundFactor === undefined ? {} : { compoundFactor }),
    activeHazardCount:
      currentActiveEvents.length +
      incidents.filter((incident) => incident.status !== 'contained').length,
    ...(campaign === undefined ? {} : { campaignId: campaign }),
    neighbours: (state.neighbours ?? []).map((neighbour) => ({
      id: neighbour.id,
      distanceKm: neighbour.distanceKm,
      bearing: neighbour.bearing,
      sensitiveCrop: neighbour.sensitiveCrop,
      standing: neighbour.standing,
    })),
    incidents: incidents.map((incident) => {
      const profile = INCIDENT_PLAYBOOKS[incident.kind];
      const total = profile.actions.length;
      const done = incident.actions.length;
      return {
        id: incident.id,
        kind: incident.kind,
        status: incident.status,
        remainingActions: profile.actions
          .filter(
            (action) =>
              !incident.actions.some((entry) => entry.action === action.id),
          )
          .map((action) => action.id),
        deadlineDay: incident.openedDay + profile.deadlineDays,
        lossPerDayCents: profile.lossPerDayCents,
        ...(total > 0
          ? { responseScore: Math.round((done / total) * 100) }
          : {}),
      };
    }),
    floodProtected: {
      machines: state.machinery.machines.filter(
        (machine) => machine.floodSafe === true,
      ).length,
      structures: (state.structures ?? []).filter(
        (structure) =>
          (structure as { floodProtected?: boolean }).floodProtected === true,
      ).length,
    },
  };
  const seedForWeather = options.seed;
  let todayWeather: ReturnType<typeof dailyWeather> | undefined;
  if (seedForWeather !== undefined) {
    try {
      todayWeather = dailyWeather(seedForWeather, clock.day);
    } catch {
      todayWeather = undefined;
    }
  }
  const workWindow = assessWorkWindow(
    state,
    state.fields.some((field) => field.trafficable),
  );
  const heatStreak =
    seedForWeather === undefined
      ? 0
      : hotDayStreak(seedForWeather, state.climate, clock.yearIndex, clock.day);
  const heatDomeArmed =
    seedForWeather !== undefined &&
    heatDomeArmedForYear(
      seedForWeather,
      clock.yearIndex,
      state.climate?.enabledExtremePack ?? [],
    );
  const weatherView = {
    tMinC: todayWeather?.tMinC ?? 10,
    tMaxC: todayWeather?.tMaxC ?? 20,
    precipMm: todayWeather?.precipMm ?? 0,
    et0Mm: todayWeather?.et0Mm ?? 0,
    solarMj: todayWeather?.solarMj ?? 0,
    windMs: todayWeather?.windMs ?? 0,
    relativeHumidityPct:
      todayWeather?.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT,
    ...(todayWeather?.isWetDay === undefined
      ? {}
      : { isWetDay: todayWeather.isWetDay }),
    ...(todayWeather?.pWetTomorrow === undefined
      ? {}
      : { pWetTomorrow: todayWeather.pWetTomorrow }),
    ...(todayWeather?.meteorologicalSeason === undefined
      ? {}
      : { meteorologicalSeason: todayWeather.meteorologicalSeason }),
    ...(todayWeather === undefined
      ? {}
      : {
          amesAnchorGapMm: amesPrecipitationAnchorGapForSeason(
            todayWeather.precipMm,
            clock.day,
          ),
          solarAnchorGapMj: amesSolarAnchorGapMm(todayWeather.solarMj),
        }),
    ...(state.extendedSystems?.workWindow === undefined
      ? {}
      : {
          smokeIndex: state.extendedSystems.workWindow.today.smokeIndex,
          lightningWindow:
            state.extendedSystems.workWindow.today.lightningWindow,
        }),
    workWindow: {
      spray: { status: workWindow.spray.status, code: workWindow.spray.code },
      harvest: {
        status: workWindow.harvest.status,
        code: workWindow.harvest.code,
      },
      outdoor: {
        status: workWindow.outdoor.status,
        code: workWindow.outdoor.code,
      },
    },
    heatDome: {
      armed: heatDomeArmed,
      hotDayStreak: heatStreak,
      triggerTempC: HEAT_DOME_TRIGGER_TEMP_C,
      requiredHotDays: HEAT_DOME_REQUIRED_HOT_DAYS,
    },
  };
  const climateRegime = state.climate?.regime;
  const climateView = {
    ...(climateRegime === undefined
      ? {}
      : {
          regime: {
            regimeId: climateRegime.regimeId,
            kind: climateRegime.kind,
            severity: climateRegime.severity,
            endsYearIndex: climateRegime.endsYearIndex,
            endsDay: climateRegime.endsDay,
          },
        }),
    enabledExtremePack: state.climate?.enabledExtremePack ?? [],
  };
  const powerSeam = state.extendedSystems?.power;
  const infrastructureView = {
    machines: state.machinery.machines.map((machine) => ({
      machineId: machine.machineId,
      coldStartRiskPct: machine.coldStartRiskPct ?? 0,
      laidUp: machine.laidUp === true,
      freezing:
        (machine as { freezing?: boolean }).freezing === true ||
        (todayWeather !== undefined && todayWeather.tMinC < 0),
      mudWorkHours: machine.mudWorkHours ?? 0,
    })),
    structures: (state.structures ?? []).map((structure) => ({
      id: structure.id,
      condition: structure.condition,
      resaleValueCents: structure.resaleValueCents,
    })),
    power:
      powerSeam === undefined
        ? null
        : {
            gridUp: powerSeam.gridUp,
            ...(powerSeam.cause === undefined
              ? {}
              : { cause: powerSeam.cause }),
            outageDaysRemaining: powerSeam.outageDaysRemaining,
            generatorFuelL: powerSeam.generatorFuelL,
          },
    binDustRisk: state.inventory
      .filter(
        (lot) => lot.moisturePct !== undefined && lot.moisturePct !== null,
      )
      .map((lot) => {
        const riskIndex = binDustFireRisk(
          lot,
          weatherView.tMaxC,
          weatherView.relativeHumidityPct,
        );
        return {
          lotId: lot.id,
          riskIndex,
          advisory: riskIndex > 40,
        };
      }),
    winterisation: {
      deadlineDay: WINTERISATION_DEADLINE_DAY,
      dueCount: state.fields.filter(
        (field) =>
          winterisationStatus({
            ...(field.winterisedYearIndex === undefined
              ? {}
              : { winterisedYearIndex: field.winterisedYearIndex }),
            ...(field.winterisedDay === undefined
              ? {}
              : { winterisedDay: field.winterisedDay }),
            yearIndex: clock.yearIndex,
            day: clock.day,
          }).overdue,
      ).length,
      burstCostEstimateCents: BURST_PIPE_REPAIR_COST_CENTS,
    },
  };
  const fields = state.fields
    .map((field) => ({
      id: field.id,
      acres: field.acres,
      trafficable: field.trafficable,
      soilWaterMm: field.soil.waterMm,
      soilTemperatureC: field.soil.temperatureC,
      gddAccrued: field.gddAccrued,
      ...(field.cropStand === undefined
        ? {}
        : {
            crop: {
              id: field.cropStand.cropId,
              stage: field.cropStand.stage,
            },
          }),
      ...(field.tillageSystem === undefined
        ? {}
        : { tillageSystem: field.tillageSystem }),
      ...(field.compaction === undefined
        ? {}
        : { compaction: field.compaction }),
      ...(field.soil.nitrateNitrogenKgHa === undefined
        ? {}
        : { soilNitrateKgHa: field.soil.nitrateNitrogenKgHa }),
      ...(field.residueKgHa === undefined
        ? {}
        : { residueKgHa: field.residueKgHa }),
      ...(field.amendments === undefined
        ? {}
        : { amendmentCount: field.amendments.length }),
      ...(field.intercrop === undefined
        ? {}
        : { intercropCompanion: field.intercrop.companionId }),
      soilClass: field.soilClass,
      ...(field.stoneLoad === undefined ? {} : { stoneLoad: field.stoneLoad }),
      waterFilledPoreSpace:
        Math.round(waterFilledPoreSpace(field.soil) * 1000) / 1000,
      pondDepthMm:
        Math.round(
          Math.max(0, waterFilledPoreSpace(field.soil) - 0.85) *
            saturationWaterMm(field.soil) *
            10,
        ) / 10,
      trafficabilityReason: soilTrafficabilityReason(field.soil),
      ...(() => {
        const soilLost = field.cropStand?.soilLostKgHa ?? field.erosionLossKgHa;
        return soilLost === undefined ? {} : { soilLostKgHa: soilLost };
      })(),
      ...(() => {
        const runoff = phosphorusPotassiumRunoffKgHa({
          phosphorusKgHa: field.soil.phosphorusKgHa,
          potassiumKgHa: field.soil.potassiumKgHa,
          precipMm: weatherView.precipMm,
          slopePct: 0,
          coverPct: (field.residueKgHa ?? 0) > 0 ? 60 : 0,
        });
        return {
          runoffPKgHa: Math.round(runoff.phosphorusKgHa * 100) / 100,
          runoffKKgHa: Math.round(runoff.potassiumKgHa * 100) / 100,
        };
      })(),
      tileInstalled: field.drainage?.tileInstalled ?? false,
      ...(field.drainage?.tileBlowout === undefined
        ? {}
        : { tileBlowout: field.drainage.tileBlowout }),
      tileConditionPct: Math.round((field.drainage?.tileCondition ?? 1) * 100),
      effectiveDrainageMmPerDay:
        field.drainage === undefined
          ? 0
          : Math.round(
              effectiveDrainageCoefficientMmPerDay(field.drainage) * 10,
            ) / 10,
      waterwayConditionPct: Math.round(
        (field.drainage?.waterwayCondition ?? 1) * 100,
      ),
      ...(field.lime?.status === undefined
        ? {}
        : { limeStatus: field.lime.status }),
      rainMmLast24h: (field as { rainMmLast24h?: number }).rainMmLast24h ?? 0,
      rainMmLast48h: (field as { rainMmLast48h?: number }).rainMmLast48h ?? 0,
      seasonPrecipMm:
        (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
      amesAnchorGapMm:
        Math.round(
          amesPrecipitationAnchorGapForSeason(
            (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
            clock.day,
          ) * 10,
        ) / 10,
      solarMjToday: weatherView.solarMj,
      ...(() => {
        const profile = fieldWeatherProfileForField(field);
        const location = profile.locationM;
        const explicit = (
          field as {
            microclimate?: {
              readonly relativeElevationM?: number;
              readonly frostPocketOffsetC?: number;
              readonly drydownRatePctPerDay?: number;
              readonly hailRiskMultiplier?: number;
            };
          }
        ).microclimate;
        return {
          ...(location === undefined
            ? {}
            : { locationM: { xM: location.xM, yM: location.yM } }),
          ...(explicit === undefined
            ? {}
            : {
                microclimate: {
                  ...(explicit.relativeElevationM === undefined
                    ? {}
                    : { relativeElevationM: explicit.relativeElevationM }),
                  ...(explicit.frostPocketOffsetC === undefined
                    ? {}
                    : { frostPocketOffsetC: explicit.frostPocketOffsetC }),
                  ...(explicit.drydownRatePctPerDay === undefined
                    ? {}
                    : { drydownRatePctPerDay: explicit.drydownRatePctPerDay }),
                  ...(explicit.hailRiskMultiplier === undefined
                    ? {}
                    : { hailRiskMultiplier: explicit.hailRiskMultiplier }),
                },
              }),
        };
      })(),
      ...(() => {
        const stand = field.cropStand;
        if (stand === undefined) return {};
        return {
          ...(stand.crustLossPct === undefined
            ? {}
            : { crustLossPct: stand.crustLossPct }),
          ...(stand.emergedPlantsPerAcre === undefined
            ? {}
            : { emergedPlantsPerAcre: stand.emergedPlantsPerAcre }),
          ...(stand.replantRecommended === undefined
            ? {}
            : { replantRecommended: stand.replantRecommended }),
          ...(stand.leafWetnessHours === undefined
            ? {}
            : { leafWetnessHours: stand.leafWetnessHours }),
          ...(stand.infectionPressure === undefined
            ? {}
            : { infectionPressure: stand.infectionPressure }),
          ...(stand.hailDamagePct === undefined
            ? {}
            : { hailDamagePct: stand.hailDamagePct }),
          ...(stand.frostDamagePct === undefined
            ? {}
            : { frostDamagePct: stand.frostDamagePct }),
          ...(stand.floweringHotDays === undefined
            ? {}
            : { floweringHotDays: stand.floweringHotDays }),
          ...(stand.waterStressKyStage === undefined
            ? {}
            : { waterStressKyStage: stand.waterStressKyStage }),
          ...(stand.etDeficitFactor === undefined
            ? {}
            : { etDeficitFactor: stand.etDeficitFactor }),
        };
      })(),
    }))
    .sort(byId);
  const herds = state.livestock
    .map((herd) => ({
      id: herd.id,
      speciesId: herd.speciesId,
      head: herd.head,
      ...(herd.feedReserveKg === undefined
        ? {}
        : { feedReserveKg: herd.feedReserveKg }),
      ...(herd.healthPct === undefined ? {} : { healthPct: herd.healthPct }),
      ...(herd.waterReserveL === undefined
        ? {}
        : { waterReserveL: herd.waterReserveL }),
      ...(herd.productUnits === undefined
        ? {}
        : { productUnits: herd.productUnits }),
      ...(herd.avgWeightKg === undefined
        ? {}
        : { avgWeightKg: herd.avgWeightKg }),
      ...(herd.lactationDay === undefined
        ? {}
        : { lactationDay: herd.lactationDay }),
      ...(herd.breeding === undefined ? {} : { breeding: herd.breeding }),
      ...(() => {
        const parturition = state.scheduled.find(
          (item) =>
            item.kind === 'parturition' &&
            item.id.startsWith(`BREED-${herd.id}-`),
        );
        return parturition === undefined
          ? {}
          : {
              calvingDue: {
                dueDay: parturition.dueDay,
                ...(parturition.dueYearIndex === undefined
                  ? {}
                  : { dueYearIndex: parturition.dueYearIndex }),
              },
            };
      })(),
      ...(todayWeather === undefined
        ? {}
        : (() => {
            const thi = heatStressIndex(
              weatherView.tMaxC,
              weatherView.relativeHumidityPct,
            );
            const windChillC = coldStressIndex(
              weatherView.tMinC,
              weatherView.windMs,
            );
            return {
              thi,
              windChillC,
              heatDanger: stressIsDangerous(thi, 'heat'),
              coldDanger: stressIsDangerous(windChillC, 'cold'),
              thermalThreshold: HEAT_DANGER_THI,
            };
          })()),
      ...(() => {
        const frozen = herd.waterQuality?.frozenFraction;
        const quality = herd.waterQuality?.qualityScore ?? 1;
        const drinkable =
          frozen === undefined
            ? undefined
            : Math.max(0, (herd.waterReserveL ?? 0) * (1 - frozen) * quality);
        return {
          ...(frozen === undefined ? {} : { frozenFraction: frozen }),
          ...(drinkable === undefined
            ? {}
            : {
                drinkableWaterL: Math.round(drinkable * 10) / 10,
                drinkableSharePct:
                  (herd.waterReserveL ?? 0) > 0
                    ? Math.round((drinkable / (herd.waterReserveL ?? 1)) * 100)
                    : 0,
              }),
          ...(herd.waterQuality?.heated === undefined
            ? {}
            : { heaterEffective: herd.waterQuality.heated }),
        };
      })(),
      ...(() => {
        const newborns = herd.colostrum?.newborns;
        const beddingDay = herd.care?.lastBeddingDay;
        const beddingDry =
          beddingDay === undefined ? undefined : clock.day - beddingDay <= 2;
        const coldWet =
          todayWeather === undefined
            ? undefined
            : assessColdWetNewborn({
                ...(herd.shelterKind === undefined
                  ? {}
                  : { shelterKind: herd.shelterKind }),
                ...(beddingDry === undefined ? {} : { beddingDry }),
                tMinC: weatherView.tMinC,
                precipMm: weatherView.precipMm,
                newborn: newborns !== undefined && newborns > 0,
              });
        return {
          ...(newborns === undefined ? {} : { newbornHead: newborns }),
          ...(beddingDry === undefined ? {} : { beddingDry }),
          ...(coldWet === undefined
            ? {}
            : { coldWetRisk: coldWet.code === 'COLD_WET_RISK' }),
        };
      })(),
      ...(herd.speciesId === 'dairy_cow'
        ? (() => {
            const cooler = (
              herd as {
                readonly cooler?: {
                  capacityCPerTick: number;
                  working: boolean;
                };
              }
            ).cooler;
            return {
              coolerWorking: cooler?.working ?? true,
              coolerCapacityCPerTick: cooler?.capacityCPerTick ?? 0,
              dumpShare:
                (herd.tankTempC ?? 3) > 3 || cooler?.working === false ? 1 : 0,
            };
          })()
        : {}),
      ...(() => {
        const events = herd.predation?.events ?? [];
        return events.length === 0
          ? {}
          : {
              predationRiskBand:
                events.length >= 3
                  ? 'high'
                  : events.length >= 1
                    ? 'medium'
                    : 'low',
            };
      })(),
      droughtForageFactor: droughtForageFactor(
        climateRegime?.kind === 'drought',
      ),
    }))
    .sort(byId);
  const apiary: readonly ApiaryObservation[] = state.apiary.map((entry) => ({
    colonyId: entry.colony.id,
    healthPct: entry.colony.healthPct,
    population: entry.colony.population,
    honeyKg: entry.colony.honeyKg,
    miteLevel: entry.colony.miteLevel,
    queenStatus: entry.queenStatus ?? null,
    feedEtaTicks: entry.beeFeedTicksRemaining ?? null,
    withdrawalActive:
      entry.honeyWithdrawalUntilTick !== undefined &&
      entry.honeyWithdrawalUntilTick > clock.ticks,
    buyerStanding: entry.buyerStanding?.band ?? null,
    placement: entry.placement ?? null,
    inBloom: apiaryBloomActive(clock.day),
    ...(entry.smokeTaintPct === undefined
      ? {}
      : { smokeTaintPct: entry.smokeTaintPct }),
    ...(entry.sitingHazardFactor === undefined
      ? {}
      : { sitingHazardFactor: entry.sitingHazardFactor }),
    ...(entry.driftExposureFactor === undefined
      ? {}
      : { driftExposureFactor: entry.driftExposureFactor }),
    ...(entry.storedGrade === undefined
      ? {}
      : { storedGrade: entry.storedGrade }),
    ...(entry.storageLossPct === undefined
      ? {}
      : { storageLossPct: entry.storageLossPct }),
    ...(entry.storageTempC === undefined
      ? {}
      : { storageTempC: entry.storageTempC }),
    ...(entry.storageHumidityPct === undefined
      ? {}
      : { storageHumidityPct: entry.storageHumidityPct }),
    ...(entry.winterLossAppliedYearIndex === undefined
      ? {}
      : { winterLossAppliedYearIndex: entry.winterLossAppliedYearIndex }),
    ...(entry.springSurvivors === undefined
      ? {}
      : { springSurvivors: entry.springSurvivors }),
    ...(entry.starvationTicks === undefined
      ? {}
      : { starvationTicks: entry.starvationTicks }),
    ...(entry.syrupReserveKg === undefined
      ? {}
      : { syrupReserveKg: entry.syrupReserveKg }),
    ...(entry.winterFeedDeficitKg === undefined
      ? {}
      : { winterFeedDeficitKg: entry.winterFeedDeficitKg }),
    varroaSeasonFactor: Math.round(varroaSeasonFactor(clock.day) * 1000) / 1000,
    ...(() => {
      const contract = (state.apiaryContracts ?? []).find((candidate) =>
        candidate.colonyIds.includes(entry.colony.id),
      );
      return contract === undefined
        ? {}
        : {
            ...(contract.bloomOverlapDays === undefined
              ? {}
              : { bloomOverlapDays: contract.bloomOverlapDays }),
            ...(contract.deliveryBasis === undefined
              ? {}
              : { deliveryBasis: contract.deliveryBasis }),
          };
    })(),
  }));
  const pendingInputs = state.scheduled
    .filter(
      (item) =>
        item.kind === 'input_delivery' &&
        typeof item.productId === 'string' &&
        (item.quantity ?? 0) > 0,
    )
    .map((item) => ({
      productId: item.productId ?? '',
      quantity: item.quantity ?? 0,
      dueDay: item.dueDay,
      dueYearIndex: item.dueYearIndex ?? clock.yearIndex,
    }))
    .sort(
      (left, right) =>
        left.dueYearIndex - right.dueYearIndex ||
        left.dueDay - right.dueDay ||
        compareCodeUnits(left.productId, right.productId),
    );
  const managerById = new Map(
    orgChart(state).map((node) => [node.workerId, node.managerId]),
  );
  const criticalUnreviewed = (state.taskAssignments ?? []).filter(
    (task) =>
      task.status === 'accepted' &&
      task.reviewState === undefined &&
      TASK_KIND_SPECS[task.kind]?.critical === true,
  );
  const crewReadiness = (state.labour?.workers ?? [])
    .filter((worker) => worker.employed)
    .map(
      (worker): CrewReadinessObservation => ({
        workerId: worker.id,
        role: worker.role,
        skill: worker.skill,
        fatigue: worker.fatigue,
        managerId: managerById.get(worker.id) ?? ORG_OWNER_ID,
        morale: worker.morale ?? 75,
        performance: workerPerformanceReport(state, worker.id),
        certifications: [...(worker.certifications ?? [])],
        spendLimitCents:
          state.workerSeams?.find((seam) => seam.workerId === worker.id)
            ?.spendLimitCents ?? null,
        qualifiedOperations: WORK_ORDER_OPERATIONS.filter((operation) =>
          operatorQualifiedForOperation(state, worker.id, operation),
        ),
      }),
    )
    .sort((left, right) => compareCodeUnits(left.workerId, right.workerId));
  const herdCare = state.livestock
    .filter(
      (herd) =>
        careStatus(herd, clock).reasons.length > 0 ||
        (herd.healthPct ?? 100) < 70 ||
        (herd.feedReserveKg ?? 0) <= 0 ||
        (herd.waterReserveL ?? 0) <= 0 ||
        herd.disease !== undefined ||
        (herd.treatments?.length ?? 0) > 0,
    )
    .map((herd): HerdCareObservation => {
      const status = careStatus(herd, clock);
      const housing =
        herd.housingId === undefined
          ? undefined
          : (state.housings ?? []).find(
              (candidate) => candidate.id === herd.housingId,
            );
      const assignedHead = state.livestock
        .filter((candidate) => candidate.housingId === herd.housingId)
        .reduce((total, candidate) => total + candidate.head, 0);
      return {
        herdId: herd.id,
        due: [...status.reasons],
        neglected: status.neglected,
        withdrawalTicks: Math.max(
          0,
          ...(herd.treatments ?? []).map((treatment) =>
            withdrawalTicksRemaining(treatment, clock.ticks),
          ),
        ),
        ...(herd.disease === undefined
          ? {}
          : {
              disease: {
                pathogen: herd.disease.pathogen,
                severity: herd.disease.severity,
                quarantined: herd.disease.quarantined,
              },
            }),
        housingHeadroom:
          housing === undefined ? null : housing.capacityHead - assignedHead,
      };
    })
    .sort((left, right) => compareCodeUnits(left.herdId, right.herdId));
  const workOrders = state.workOrders
    .filter((order) => !TERMINAL_WORK_ORDER_STATUSES.has(order.status))
    .map(
      (order): WorkOrderObservation => ({
        id: order.id,
        operation: order.operation,
        fieldId: order.fieldId,
        status: order.status,
        progressPct: order.progressPct,
        pausedReason: order.pausedReason,
        priority: order.priority,
        dueDay: order.dueDay,
        machineId: order.machineId,
        operatorId: order.operatorId,
        acres: order.acres,
        ...(order.domain === undefined ? {} : { domain: order.domain }),
        ...(order.enterpriseId === undefined
          ? {}
          : { enterpriseId: order.enterpriseId }),
        ...zoneWorkOrderSlice(order),
      }),
    )
    .sort(byId);
  const activeEvents = state.events.filter(
    (event) =>
      event.startTick <= clock.ticks && event.expiresAtTick >= clock.ticks,
  );
  return {
    externalities,
    weatherView,
    climateView,
    infrastructureView,
    fields,
    herds,
    apiary,
    pendingInputs,
    criticalUnreviewed,
    crewReadiness,
    herdCare,
    workOrders,
    activeEvents,
    todayWeather,
  };
}
/** Builds the alert, deadline and remaining observation sections. */
export function buildObservationTail(
  state: FarmState,
  options: ObservationOptions,
  context: ReturnType<typeof buildObservationContext>,
) {
  const { clock } = state;
  const { todayWeather, activeEvents, criticalUnreviewed, workOrders } =
    context;
  const alerts: AlertObservation[] = [
    ...activeEvents.map((event) => ({
      id: `event:${event.id}`,
      kind: 'event' as const,
      message: event.name,
      severity: event.severity,
      expiresAtTick: event.expiresAtTick,
    })),
    ...workOrders
      .filter(
        (order) =>
          order.status === 'paused_weather' ||
          order.status === 'paused_operator' ||
          order.status === 'paused_zone_blocked' ||
          order.status === 'queued' ||
          order.status === 'proposed',
      )
      .map((order) => ({
        id: `work_order:${order.id}`,
        kind: 'work_order' as const,
        message:
          order.status === 'proposed'
            ? `${order.operation} order ${order.id} is proposed, not scheduled — call activate_work_order with machine_id and operator to run it`
            : order.status === 'paused_operator' &&
                order.pausedReason === 'machine breakdown'
              ? `${order.operation} order ${order.id} is paused by a machine breakdown — call repair_machine, then activate_work_order with machine_id and operator to resume`
              : order.status === 'paused_zone_blocked'
                ? `${order.operation} order ${order.id} is paused by a zone block — call get_zone_status and resume_work_order to continue`
                : order.status === 'queued'
                  ? `${order.operation} order ${order.id} is queued (priority ${order.priority}, due ${order.dueDay ?? 'unscheduled'}) — free a machine/operator slot or call get_action_capacity`
                  : order.status === 'paused_weather'
                    ? `${order.operation} order ${order.id} is paused by weather — check conditions and call activate_work_order to resume`
                    : (order.pausedReason ?? order.status),
        status: order.status,
        ...(() => {
          const enablingTool =
            order.status === 'proposed'
              ? 'activate_work_order'
              : order.status === 'paused_operator' &&
                  order.pausedReason === 'machine breakdown'
                ? 'repair_machine'
                : order.status === 'paused_zone_blocked'
                  ? 'get_zone_status'
                  : order.status === 'queued'
                    ? 'get_action_capacity'
                    : order.status === 'paused_weather'
                      ? 'activate_work_order'
                      : undefined;
          return enablingTool === undefined ? {} : { enablingTool };
        })(),
      })),
  ].sort(
    (left, right) =>
      alertPriority(left) - alertPriority(right) || byId(left, right),
  );
  const reviewBacklogAlert: AlertObservation[] =
    criticalUnreviewed.length > 0
      ? [
          {
            id: 'crew:review_backlog',
            kind: 'work_order',
            severity: 'medium',
            message: `${criticalUnreviewed.length} critical delegated task(s) unreviewed; call get_task_queue and verify_task before Night`,
            enablingTool: 'get_task_queue',
          },
        ]
      : [];
  const zoneAlerts = zoneBriefingAlerts(state);
  const allAlerts: AlertObservation[] = [
    ...alerts,
    ...reviewBacklogAlert,
    ...zoneAlerts,
    ...wildlifeAlerts(state),
    ...operationsLogAlerts(state),
    ...herdHealthAlerts(state),
    ...incidentAlerts(state),
    ...perennialBlockAlerts(state),
    ...perennialPaybackAlerts(state),
    ...securityAlerts(state),
    ...intercropAlerts(state),
    ...speciesChoreAlerts(state),
    ...imageryAlerts(state),
    ...advancedReproductionAlerts(state),
    ...landEnterpriseAlerts(state),
    ...lettersAlerts(state),
    ...sprayerHygieneAlerts(state),
    ...standingDutyAlerts(state),
    ...forageAlerts(state),
    ...consultationAlerts(state),
    ...manureAlerts(state),
    ...poultryAlerts(state),
    ...apiaryAlerts(state),
    ...predationAlerts(state),
    ...workWindowAlerts(state),
    ...greenhouseAlerts(state),
    ...waterOpsAlerts(state),
    ...shopAlerts(state),
    ...marketRhythmAlerts(state),
    ...harvestLogisticsAlerts(state),
    ...herdWorkAlerts(state),
    ...valueAddedAlerts(state),
    ...enterpriseAlerts(state),
    ...communityAlerts(state),
    ...environmentalReadinessAlerts(state, todayWeather),
  ]
    .map((alert) => {
      const typed = alert as AlertObservation;
      const inferred =
        typed.enablingTool ??
        typed.requires ??
        /call ([a-z][a-z0-9_]*)/.exec(typed.message)?.[1];
      return {
        ...typed,
        ...(inferred === undefined ? {} : { enablingTool: inferred }),
      };
    })
    .sort(
      (left, right) =>
        alertPriority(left) - alertPriority(right) || byId(left, right),
    );
  const dec10CutoffDay = RMA_INSURANCE_DEADLINES.dec10CutoffDay;
  const deadlines = [
    ...[
      ...state.obligations.map((obligation) =>
        obligationDeadline(obligation, clock.yearIndex, clock.day),
      ),
      ...state.scheduled.map((item) =>
        scheduledDeadline(item, clock.yearIndex, clock.day),
      ),
    ].filter((deadline) => deadline.daysUntil <= NEAR_TERM_DEADLINE_DAYS),
    ...namedDeadlines(state, clock.yearIndex, clock.day).filter(
      (deadline) =>
        deadline.daysUntil >= -7 &&
        deadline.daysUntil <= NAMED_DEADLINE_HORIZON_DAYS,
    ),
    {
      id: 'insurance:rma:dec10_cutoff',
      kind: 'insurance_claim_cutoff',
      dueYearIndex: clock.yearIndex,
      dueDay: dec10CutoffDay,
      daysUntil: daysUntilYearDay(
        clock.yearIndex,
        dec10CutoffDay,
        clock.yearIndex,
        clock.day,
      ),
      amountCents: null,
      enablingTool: 'report_crop_loss',
    },
  ].sort(
    (left, right) => left.daysUntil - right.daysUntil || byId(left, right),
  );
  const notices = state.notices
    .slice(-MAX_OBSERVED_NOTICES)
    .map((notice): NoticeObservation => {
      const enablingTool = noticeEnablingTool(notice.code);
      return {
        id: notice.id,
        code: notice.code,
        message: notice.message,
        day: notice.day,
        yearIndex: notice.yearIndex ?? state.clock.yearIndex,
        phase: notice.phase,
        date: resolveDate(state.clock.yearIndex, notice.day, notice.phase),
        ...(enablingTool === undefined ? {} : { enablingTool }),
      };
    })
    .sort(byId);

  const dayEvents = state.events
    .filter(
      (event) =>
        event.startTick <= clock.ticks &&
        event.yearIndex === clock.yearIndex &&
        event.day === clock.day,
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
  const postings = state.ledger.postings
    .filter((posting) => {
      const postingClock = clockAtTick(posting.tick);
      return (
        posting.tick <= clock.ticks &&
        postingClock.yearIndex === clock.yearIndex &&
        postingClock.day === clock.day
      );
    })
    .map(
      (posting): DayPostingObservation => ({
        id: posting.id,
        memo: posting.memo,
        phase: posting.phase,
        tick: posting.tick,
        entries: posting.entries,
      }),
    );
  const yesterday =
    options.includeYesterday === false ? undefined : previousDayResult(state);
  const transcript =
    options.transcript === undefined
      ? undefined
      : options.transcript
          .filter(
            (entry) =>
              entry.tick <= clock.ticks &&
              clockAtTick(entry.tick).yearIndex === clock.yearIndex &&
              clockAtTick(entry.tick).day === clock.day,
          )
          .map((entry) => ({ ...entry, toolCalls: [...entry.toolCalls] }));

  const obligations = upcomingObligationItems(state, 14);
  let cumulativePayables = 0;
  let runwayDays: number | null = null;
  const orderedItems = [...obligations.items].sort(
    (left, right) =>
      left.dueYearIndex * 365 +
      left.dueDay -
      (right.dueYearIndex * 365 + right.dueDay),
  );
  for (const item of orderedItems) {
    cumulativePayables += item.amountCents;
    if (cumulativePayables > state.finance.cashCents) {
      runwayDays = Math.max(
        0,
        (item.dueYearIndex - clock.yearIndex) * 365 + item.dueDay - clock.day,
      );
      break;
    }
  }
  const cashFlow = {
    horizonDays: 14,
    payableCents: obligations.totalCents,
    overdueCents: obligations.overdueCents,
    runwayDays: state.finance.cashCents < 0 ? 0 : runwayDays,
    critical: obligations.totalCents > state.finance.cashCents,
  };
  const cashFlowAlerts: AlertObservation[] = cashFlow.critical
    ? [
        {
          id: 'cash_flow:payable_wall',
          kind: 'finance' as const,
          severity: 'high' as const,
          message: `Projected cash shortfall: ${obligations.totalCents - state.finance.cashCents} cents of payables due within 14 days exceed cash on hand; call project_cash_flow to plan cover`,
          enablingTool: 'project_cash_flow',
        },
      ]
    : [];

  const crewHired =
    state.labour?.workers.filter((worker) => worker.employed).length ?? 0;
  const capacityResources = capacityResourcesForState(state);
  const capacity = {
    active: workOrders.filter((order) => order.status === 'active').length,
    queued: workOrders.filter((order) => order.status === 'queued').length,
    paused: workOrders.filter((order) => order.status.startsWith('paused_'))
      .length,
    machineSlots: capacityResources.machines,
    crewSlots: capacityResources.crew,
  };
  const visibleOpportunities = visibleProfitOpportunities(state);
  const ponds =
    state.extendedSystems?.aquaculture === undefined
      ? undefined
      : state.extendedSystems.aquaculture.ponds.map((pond) => {
          const status = fishPondStatus(pond, clock);
          return {
            id: status.id,
            fieldId: status.fieldId,
            acres: status.acres,
            fingerlings: status.fingerlings,
            daysGrowing: status.daysGrowing,
            daysRemaining: status.daysRemaining,
            harvestReady: status.harvestReady,
            healthPct: status.healthPct,
          };
        });
  const coop = state.extendedSystems?.coop;
  const reputation =
    state.reputation === undefined
      ? undefined
      : Object.entries(state.reputation.counterparties)
          .sort(([left], [right]) => compareCodeUnits(left, right))
          .map(([counterpartyId, record]) => ({
            counterpartyId,
            score: record.score,
            band: reputationBand(record.score),
          }));
  const marketRhythm = state.extendedSystems?.marketRhythm;
  const diversified = state.extendedSystems?.diversified;
  const contractor = {
    bookings: state.scheduled
      .filter((item) => item.kind === 'contractor_booking')
      .map((item) => ({
        id: item.id,
        kind: item.kind,
        dueDay: item.dueDay,
        dueYearIndex: item.dueYearIndex ?? clock.yearIndex,
        amountCents: item.amountCents,
      })),
    npcContractorCapacityPct: competitorArenaSummary(state.competitors)
      .npcContractorCapacityPct,
  };
  const taxForm = stateDerivedTaxPosition(state);
  const tax = {
    incomeCents: taxForm.incomeCents,
    taxDueCents: taxForm.taxDueCents,
    prepaidCents: taxForm.prepaidCents,
    balanceDueCents: taxForm.balanceDueCents,
    filedThisYear: state.finance.taxLastFiled?.yearIndex === clock.yearIndex,
    extensionThisYear: (state.programsState?.applications ?? []).includes(
      `tax_extension:${clock.yearIndex}`,
    ),
  };
  const installedStructures = state.extendedSystems?.protectedStructures;
  const protectedView =
    installedStructures === undefined
      ? undefined
      : {
          structureCount: installedStructures.length,
          coveredFieldIds: [
            ...new Set(installedStructures.map((item) => item.fieldId)),
          ].sort(compareCodeUnits),
        };
  const postharvestSeam = state.extendedSystems?.postharvest;
  const postharvestView =
    postharvestSeam === undefined
      ? undefined
      : {
          lineCount: postharvestSeam.lines.length,
          processedKgToday: Object.values(
            postharvestSeam.processedKg?.[`${clock.yearIndex}:${clock.day}`] ??
              {},
          ).reduce((total, value) => total + (value || 0), 0),
        };
  const transplantSeam = state.extendedSystems?.transplants;
  const transplantView =
    transplantSeam === undefined
      ? undefined
      : {
          batchCount: transplantSeam.batches.length,
          readyBatches: transplantSeam.batches.filter(
            (batch) =>
              batch.readyYearIndex < clock.yearIndex ||
              (batch.readyYearIndex === clock.yearIndex &&
                batch.readyDay <= clock.day),
          ).length,
        };
  return {
    cashFlow,
    cashFlowAlerts,
    allAlerts,
    deadlines,
    notices,
    dayEvents,
    postings,
    yesterday,
    transcript,
    capacity,
    crewHired,
    visibleOpportunities,
    ponds,
    coop,
    reputation,
    marketRhythm,
    diversified,
    contractor,
    tax,
    protectedView,
    postharvestView,
    transplantView,
  };
}
