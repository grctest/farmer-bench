/** Builds compact agent-visible observations and deltas from internal farm state. */
import type { Season, Weekday } from '../core/calendar.ts';
import { activeDomains } from './active-domains.ts';
import { honeyGrade } from './apiary-quality.ts';
import {
  type ApplicationConditions,
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  checkApplicationLabel,
  type LabelCheck,
  labeledProtectionProductsForCrop,
  protectionProductLabel,
} from './application-constraints.ts';
import type { WinterRiskBand } from './bees.ts';
import { BENEFICIAL_PROFILES } from './beneficials.ts';
import type { Phase } from './clock.ts';
import { rootHoldingAlerts } from './crop-quality.ts';
import { validateRegisteredToolReference } from './enabling-tool-integrity.ts';
import { FORAGE_CROPS, FORAGE_STORAGE, forageFor } from './forage.ts';
import { crewStrategyHint, externalLaborAllowed } from './labour-management.ts';
import { landEnterpriseStatusView } from './land-enterprises.ts';
import { weanedHeadPremiumCents } from './livestock-growth.ts';
import { farmWelfare, procedureSaleMultiplier } from './livestock-welfare.ts';
import type { ProfitOpportunity } from './profit-opportunities.ts';
import { WILDLIFE_CONTROLS } from './wildlife.ts';

/** Maximum richer profit opportunities projected into one observation. */
const MAX_OBSERVED_OPPORTUNITIES = 8;

/** Sell-side/persona levers protected from being crowded out of the slice. */
const PERSONA_CRITICAL_OPPORTUNITY_IDS = new Set([
  'sell_spot',
  'sell_structure',
  'sell_power_export',
  'sell_ecosystem_credits',
  'sell_forage_byproduct',
  'sell_specialty_ip',
  'sell_certified_produce',
  'sell_direct_channel',
  'sell_cull',
  'specialty_sale',
  'direct_sale',
  'hedge_futures',
]);

/** Slots reserved so persona-critical sell-side levers stay discoverable. */
const PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1;

interface V6ForecastRow {
  readonly subjectId?: string;
  readonly topic?: string;
  readonly forecastValue?: number;
  readonly error?: number;
  readonly resolved?: boolean;
}

interface V6UpkeepRow {
  readonly dueYearIndex?: number;
  readonly dueDay?: number;
  readonly deferred?: boolean;
  readonly dueCents?: number;
  readonly costCents?: number;
}

interface V6AssetRow {
  readonly kind?: string;
  readonly assetKind?: string;
  readonly conditionPct?: number;
  readonly active?: boolean;
}

function sortedDistinct(values: readonly string[]): string[] {
  return [...new Set(values.filter((value) => value.length > 0))].sort();
}

/**
 * State-derived completeness views the v6 audits found missing. Every field
 * is derived from an existing seam; absent seams yield neutral zero views so
 * standard-run observations stay comparable. No caller-supplied quantity or
 * identity is trusted here.
 */
function v6ObservationViews(state: FarmState) {
  const clock = state.clock;
  const forecasts = (state.forecasts ??
    []) as unknown as readonly V6ForecastRow[];
  const forecastSubjects = sortedDistinct(
    forecasts.map((item) => item.subjectId ?? item.topic ?? ''),
  );
  const errors = forecasts
    .map((item) => Math.abs(item.error ?? 0))
    .filter((value) => Number.isFinite(value));
  const upkeepRows = (state.upkeep?.items ??
    []) as unknown as readonly V6UpkeepRow[];
  const upkeep = {
    itemCount: upkeepRows.length,
    dueCount: upkeepRows.filter((item) => item.deferred !== true).length,
    deferredCount: upkeepRows.filter((item) => item.deferred === true).length,
    debtProxyCents: upkeepRows.reduce(
      (sum, item) => sum + (item.dueCents ?? item.costCents ?? 0),
      0,
    ),
    enablingTool: 'get_upkeep',
  };
  const assets =
    (
      state.extendedSystems as unknown as
        | {
            readonly automationAssets?: {
              readonly assets?: readonly V6AssetRow[];
            };
          }
        | undefined
    )?.automationAssets?.assets ?? [];
  const cameras = assets.filter(
    (asset) =>
      asset.kind === 'security_camera' || asset.assetKind === 'security_camera',
  );
  const wornCameras = cameras.filter(
    (camera) => (camera.conditionPct ?? 100) <= 20,
  );
  const security = {
    cameraCount: cameras.length,
    wornCameraCount: wornCameras.length,
    coverageLost: wornCameras.length > 0,
    enablingTool: 'service_automation',
  };
  const fuelReserveByMachine = state.machinery.machines.map((machine) => {
    const view = machine as unknown as {
      readonly fuelL?: number;
      readonly reserveL?: number;
    };
    return {
      machineId: machine.machineId,
      fuelL: view.fuelL ?? 0,
      reserveL: view.reserveL ?? 0,
    };
  });
  const fuel = {
    yardDieselL:
      (state as unknown as { readonly yardDieselL?: number }).yardDieselL ?? 0,
    machines: fuelReserveByMachine,
    lowReserveCount: fuelReserveByMachine.filter(
      (row) => row.fuelL <= row.reserveL,
    ).length,
    enablingTool: 'refuel',
  };
  const rotation = {
    crops: sortedDistinct(
      state.fields.map(
        (field) =>
          (
            field as unknown as {
              readonly cropStand?: { readonly cropId?: string };
            }
          ).cropStand?.cropId ?? '',
      ),
    ),
    fieldCount: state.fields.length,
    enablingTool: 'check_rotation',
  };
  const storageLots = state.inventory.map((lot) => {
    const view = lot as unknown as {
      readonly moisturePct?: number;
      readonly condition?: string;
    };
    return {
      lotId: lot.id,
      moisturePct: view.moisturePct ?? null,
      condition: view.condition ?? null,
    };
  });
  const storageCondition = {
    lots: storageLots,
    unconditionedCount: storageLots.filter((lot) => lot.condition === null)
      .length,
    enablingTool: 'manage_storage',
  };
  const logistics = {
    queuedWorkOrders: state.workOrders.filter(
      (order) => order.status === 'queued',
    ).length,
    pausedWorkOrders: state.workOrders.filter((order) =>
      order.status.startsWith('paused_'),
    ).length,
    pendingInputs: state.scheduled.filter(
      (item) => item.kind === 'input_order' || item.kind === 'fuel_delivery',
    ).length,
    enablingTool: 'schedule_delivery',
  };
  const quality = {
    dairyTanks: state.livestock
      .filter(
        (herd) =>
          (herd as unknown as { readonly tankTempC?: number }).tankTempC !==
          undefined,
      )
      .map((herd) => ({
        herdId: herd.id,
        tankTempC:
          (herd as unknown as { readonly tankTempC?: number }).tankTempC ??
          null,
      })),
    apiaryGrades: state.apiary.map((colony) => ({
      id: colony.colony.id,
      grade: (colony as unknown as { readonly grade?: string }).grade ?? null,
    })),
    enablingTool: 'get_food_safety_status',
  };
  const catalogues = {
    beneficials: Object.values(BENEFICIAL_PROFILES).map((profile) => ({
      id: profile.id,
      targetPestIds: [...profile.targetPestIds],
      efficacy: profile.efficacy,
      costCentsPerAcre: profile.costCentsPerAcre,
      persistenceDays: profile.persistenceDays,
    })),
    enablingTool: 'release_beneficials',
  };

  const labelField = state.fields[0];
  const labelSeam = labelField as unknown as {
    readonly cropStand?: { readonly cropId?: string; readonly stage?: string };
    readonly distanceToWaterM?: number;
    readonly effectData?: { readonly modeOfAction?: string };
  };
  const cropId = labelSeam.cropStand?.cropId ?? '';
  const stage = labelSeam.cropStand?.stage;
  const productId = labeledProtectionProductsForCrop(cropId)[0] ?? '';
  const label = CROP_PROTECTION_LABELS[productId];
  const conditions: ApplicationConditions = {
    windMph: 0,
    hoursSinceRain: 24,
    temperatureF: 70,
    day: clock.day,
    rateLbPerAcre: 0,
    ...(stage === undefined ? {} : { cropStage: stage }),
    stageLadder: [...CROP_STAGE_LADDER],
    cropId,
    annualAppliedLbPerAcre: 0,
    ...(labelSeam.distanceToWaterM === undefined
      ? {}
      : { distanceToSensitiveM: labelSeam.distanceToWaterM }),
    bloomActive: false,
    coloniesForaging: false,
  };
  const labelCheck: LabelCheck =
    label === undefined
      ? { allowed: true }
      : checkApplicationLabel(
          protectionProductLabel(productId, label),
          conditions,
        );
  const labelGateInputs = {
    stage: stage ?? null,
    rateLbPerAcre: conditions.rateLbPerAcre,
    annualAppliedLbPerAcre: conditions.annualAppliedLbPerAcre,
    distanceToSensitiveM: conditions.distanceToSensitiveM ?? null,
    bufferM: label?.bufferM ?? 0,
    modeOfAction: labelSeam.effectData?.modeOfAction ?? null,
    strict: state.runConfig?.rulesetId === 'realism_v1',
    reasons: labelCheck.allowed ? [] : [labelCheck.reason ?? 'LABEL'],
    enablingTool: 'get_spray_stop_status',
  };
  const rootHolding = rootHoldingAlerts(state.inventory, clock).flatMap(
    (alert) => {
      const enabling = validateRegisteredToolReference(alert.enablingTool);
      return enabling.ok ? [{ ...alert, enablingTool: enabling.tool }] : [];
    },
  );
  const quarantinedLotIds = state.inventory
    .filter(
      (lot) =>
        (lot as unknown as { readonly quarantined?: boolean }).quarantined ===
        true,
    )
    .map((lot) => lot.id)
    .sort();
  const feedTool = validateRegisteredToolReference(
    'manage_livestock action=manage_feed_safety',
  );
  const feedHazard = {
    quarantinedLotIds,
    alerts:
      quarantinedLotIds.length === 0
        ? []
        : [
            {
              id: 'feed_hazard:quarantined-lots',
              kind: 'alert' as const,
              severity: 'high' as const,
              message: `Quarantined feed lots: ${quarantinedLotIds.join(', ')}`,
              ...(feedTool.ok ? { enablingTool: feedTool.tool } : {}),
            },
          ],
    enablingTool: feedTool.ok ? feedTool.tool : undefined,
  };
  const procedure = farmWelfare(state).herds.map((report) => {
    const herd = state.livestock.find((entry) => entry.id === report.herdId);
    const procedures = (
      herd as unknown as {
        readonly procedures?: Parameters<typeof procedureSaleMultiplier>[0];
      }
    )?.procedures;
    return {
      herdId: report.herdId,
      procedureScore: report.procedureScore,
      procedureSaleMultiplier: procedureSaleMultiplier(procedures, clock.day),
    };
  });
  const forage = {
    eligibleCrops: Object.keys(FORAGE_CROPS),
    storageBands: Object.entries(FORAGE_STORAGE).map(([id, band]) => ({
      id,
      label: band.label,
      monthlyLossPct: band.monthlyLossPct,
    })),
    activeFields: forageFor(state)?.fields.length ?? 0,
    enablingTool: 'manage_forage',
  };
  const landEnterprise = landEnterpriseStatusView(state);
  const qualityDetail = {
    dairy: state.livestock
      .filter(
        (herd) =>
          (herd as unknown as { readonly tankTempC?: number }).tankTempC !==
          undefined,
      )
      .map((herd) => ({
        herdId: herd.id,
        tankTempC:
          (herd as unknown as { readonly tankTempC?: number }).tankTempC ??
          null,
        sccScore:
          farmWelfare(state).herds.find((report) => report.herdId === herd.id)
            ?.sccScore ?? null,
      })),
    eggs: state.livestock
      .filter(
        (herd) =>
          (herd as unknown as { readonly availableEggs?: number })
            .availableEggs !== undefined,
      )
      .map((herd) => ({
        herdId: herd.id,
        availableEggs:
          (herd as unknown as { readonly availableEggs?: number })
            .availableEggs ?? 0,
      })),
    honey: state.apiary.map((colony) => {
      const view = colony as unknown as {
        readonly moisturePct?: number;
        readonly floralPurityPct?: number;
        readonly smokeTaintPct?: number;
      };
      return {
        id: colony.colony.id,
        grade: honeyGrade({
          moisturePct: view.moisturePct ?? 18,
          floralPurityPct: view.floralPurityPct ?? 90,
          smokeTaintPct: view.smokeTaintPct ?? 0,
        }),
      };
    }),
    enablingTool: 'get_food_safety_status',
  };
  const wildlife = {
    controls: Object.values(WILDLIFE_CONTROLS).map((control) => ({
      id: control.id,
      name: control.name,
      targetIds: [...control.targetIds],
      costCentsPerAcre: control.costCentsPerAcre,
      efficacy: control.efficacy,
      persistenceDays: control.persistenceDays,
      habituationPerDay: control.habituationPerDay,
    })),
    enablingTool: 'install_wildlife_control',
  };
  const weanedHead = state.livestock.reduce(
    (sum, herd) =>
      sum +
      weanedHeadPremiumCents(
        herd.speciesId,
        (herd as unknown as { readonly weanedHead?: number }).weanedHead ?? 0,
      ),
    0,
  );
  return {
    forecast: {
      subjects: forecastSubjects,
      count: forecasts.length,
      resolvedCount: forecasts.filter((item) => item.resolved === true).length,
      spreadPct: errors.length === 0 ? 0 : Math.max(...errors) * 100,
      enablingTool: 'get_forecast_calibration',
    },
    upkeep,
    security,
    fuel,
    rotation,
    storageCondition,
    logistics,
    quality,
    catalogues,
    labelGateInputs,
    rootHolding,
    feedHazard,
    procedure,
    forage,
    landEnterprise,
    qualityDetail,
    wildlife,
    weanedHeadPremiumCents: weanedHead,
    day: clock.day,
  };
}

/**
 * Chooses the bounded observation opportunity slice. Persona-critical levers
 * are selected first so generic high-relevance levers cannot crowd them out;
 * the remaining slots keep the engine's relevance ordering.
 */
function selectObservedOpportunities(
  items: readonly ProfitOpportunity[],
): readonly ProfitOpportunity[] {
  const critical = items.filter((item) =>
    PERSONA_CRITICAL_OPPORTUNITY_IDS.has(item.id),
  );
  const rest = items.filter(
    (item) => !PERSONA_CRITICAL_OPPORTUNITY_IDS.has(item.id),
  );
  const reserved = Math.min(
    critical.length,
    PERSONA_CRITICAL_OPPORTUNITY_SLOTS,
  );
  return [
    ...critical.slice(0, reserved),
    ...rest.slice(0, MAX_OBSERVED_OPPORTUNITIES - reserved),
  ];
}

/** Per-state observation cache; state identity changes on every mutation. */
const OBSERVATION_CACHE = new WeakMap<FarmState, Map<string, Observation>>();
const OBSERVATION_CACHE_LIMIT = 16;

/** Builds a stable cache key from the observation options that change output. */
function observationCacheKey(options: ObservationOptions): string {
  const transcript = options.transcript;
  // Include every entry (not just the tail): the session transcript is
  // append-only, but a caller may pass an arbitrary array and a length-only
  // key could return a view built from different content.
  const transcriptKey =
    transcript === undefined
      ? 'tx:none'
      : `tx:${transcript
          .map(
            (entry) =>
              `${entry.tick}:${entry.round}:${entry.errorCode ?? ''}:${entry.toolCalls.join(',')}`,
          )
          .join('|')}`;
  const rounds = options.rounds;
  return [
    options.seed === undefined ? 'seed:none' : `seed:${options.seed}`,
    options.includeYesterday === false ? 'yesterday:off' : 'yesterday:on',
    options.navCents === undefined ? 'nav:auto' : `nav:${options.navCents}`,
    rounds === undefined
      ? 'rounds:none'
      : `rounds:${rounds.used}:${rounds.left}:${rounds.max}:${rounds.phase}`,
    transcriptKey,
  ].join('|');
}

/**
 * Returns a cached observation for one state/options pair.
 *
 * The cache is identity-keyed: a new state object (any mutation) gets a new
 * entry, so a cached view can never mix two states. Eviction is bounded FIFO.
 */
export function cachedObservation(
  state: FarmState,
  options: ObservationOptions = {},
): Observation {
  let cache = OBSERVATION_CACHE.get(state);
  if (cache === undefined) {
    cache = new Map();
    OBSERVATION_CACHE.set(state, cache);
  }
  const key = observationCacheKey(options);
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const observation = buildObservation(state, options);
  if (cache.size >= OBSERVATION_CACHE_LIMIT) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
  cache.set(key, observation);
  return observation;
}

import type {
  WorkOrderOperation,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import { isBankrupt } from './scoring.ts';
import { terminalNavCents } from './state/nav.ts';
import type { EventState, FarmState, HerdState } from './state/types.ts';
import { ownerRecoveryGuidance } from './wellbeing-system.ts';
import type { PerformanceTier } from './worker-performance.ts';

/** Structured field observation exchanged between observe callers. */
export interface FieldObservation {
  readonly id: string;
  readonly acres: number;
  readonly trafficable: boolean;
  readonly soilWaterMm: number;
  readonly soilTemperatureC: number;
  readonly gddAccrued: number;
  readonly crop?: {
    readonly id: string;
    readonly stage: string;
  };
  readonly tillageSystem?: string;
  readonly compaction?: number;
  readonly soilNitrateKgHa?: number;
  readonly residueKgHa?: number;
  readonly amendmentCount?: number;
  readonly intercropCompanion?: string;
  readonly soilClass?: string;
  readonly stoneLoad?: number;
  readonly waterFilledPoreSpace?: number;
  readonly pondDepthMm?: number;
  readonly runoffPKgHa?: number;
  readonly runoffKKgHa?: number;
  readonly soilLostKgHa?: number;
  readonly trafficabilityReason?: string;
  readonly limeStatus?: string;
  readonly tileInstalled?: boolean;
  readonly tileBlowout?: boolean;
  readonly tileConditionPct?: number;
  readonly effectiveDrainageMmPerDay?: number;
  readonly waterwayConditionPct?: number;
  readonly rainMmLast24h?: number;
  readonly rainMmLast48h?: number;
  readonly seasonPrecipMm?: number;
  readonly amesAnchorGapMm?: number;
  readonly solarMjToday?: number;
  readonly locationM?: { readonly xM: number; readonly yM: number };
  readonly microclimate?: {
    readonly relativeElevationM?: number;
    readonly frostPocketOffsetC?: number;
    readonly drydownRatePctPerDay?: number;
    readonly hailRiskMultiplier?: number;
  };
  readonly crustLossPct?: number;
  readonly emergedPlantsPerAcre?: number;
  readonly replantRecommended?: boolean;
  readonly leafWetnessHours?: number;
  readonly infectionPressure?: number;
  readonly hailDamagePct?: number;
  readonly frostDamagePct?: number;
  readonly floweringHotDays?: number;
  readonly predictedFloweringDay?: number;
  readonly waterStressKyStage?: string;
  readonly etDeficitFactor?: number;
  readonly ph?: number;
  readonly limeStale?: boolean;
  readonly waterBudget?: {
    readonly rightsMl: number;
    readonly usedMl: number;
    readonly wellCapacityLpm: number;
    readonly lastIrrigationDay: number | null;
    readonly irrigationWindowAdvice: object | null;
  };
  readonly establishment?: {
    readonly populationFactor: number | null;
    readonly seedQuality: number | null;
    readonly yieldPotentialPerAcre: number | null;
  };
  readonly targetPlantsPerAcre?: number;
  readonly soilTexture?: string;
  readonly fieldCapacityMm?: number;
  readonly wiltingPointMm?: number;
  readonly hydraulicConductivityMmPerHour?: number;
  readonly infiltrationCapacityMmPerHour?: number;
  readonly nitrogenProcessFlux?: {
    readonly mineralizationKgHa: number;
    readonly denitrificationKgHa: number;
  };
  readonly nutrientUptakeKgHa?: {
    readonly nitrogenKgHa: number;
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
  };
  readonly greenhouse?: {
    readonly humidityPct: number;
    readonly mode: string;
    readonly setpointC: number;
  };
  readonly sprayStop?: {
    readonly workWindowStatus: string;
    readonly workWindowCode: string;
    readonly enablingTool: string;
  };
}
/** Named herd observation variant used across observe. */
export type HerdObservation = Pick<HerdState, 'id' | 'speciesId' | 'head'> &
  Partial<
    Pick<
      HerdState,
      | 'feedReserveKg'
      | 'healthPct'
      | 'waterReserveL'
      | 'productUnits'
      | 'avgWeightKg'
      | 'lactationDay'
      | 'tankTempC'
      | 'shelterKind'
      | 'daysSinceBirth'
    >
  > & {
    readonly breeding?: HerdState['breeding'];
    readonly calvingDue?: {
      readonly dueDay: number;
      readonly dueYearIndex?: number;
    } | null;
    readonly thi?: number;
    readonly windChillC?: number;
    readonly heatDanger?: boolean;
    readonly coldDanger?: boolean;
    readonly thermalThreshold?: number;
    readonly frozenFraction?: number;
    readonly drinkableWaterL?: number;
    readonly drinkableSharePct?: number;
    readonly heaterEffective?: boolean;
    readonly newbornHead?: number;
    readonly beddingDry?: boolean;
    readonly coldWetRisk?: boolean;
    readonly coolerWorking?: boolean;
    readonly coolerCapacityCPerTick?: number;
    readonly dumpShare?: number;
    readonly predationRiskBand?: string;
    readonly droughtForageFactor?: number;
    readonly processorPickupRisk?: string;
    readonly flyRiskBand?: string;
    readonly silageDaysRemaining?: number;
    readonly coverDaysRemaining?: number;
    readonly welfare?: {
      readonly score: number;
      readonly band: string;
      readonly premiumMultiplier: number;
      readonly eligible: boolean;
    };
    readonly genetics?: {
      readonly activeRecords: number;
      readonly sireRecords: number;
      readonly damRecords: number;
    };
    readonly nutrition?: {
      readonly conditionScore: number | null;
      readonly feedDaysRemaining: number;
      readonly waterDaysRemaining: number;
      readonly frozenWaterFraction: number;
      readonly readyForMarket: boolean | null;
    };
    readonly mineral?: {
      readonly deficiencyFlags: readonly string[];
      readonly copperBand: string;
    };
    readonly withdrawal?: {
      readonly ticksRemaining: number;
      readonly blocked: boolean;
    };
    readonly standstill?: {
      readonly daysRemaining: number;
      readonly quarantined: boolean;
    };
  };
/** Compact colony-condition view for apiary-only decision making. */
export interface ApiaryObservation {
  readonly colonyId: string;
  readonly healthPct: number;
  readonly population: number;
  readonly honeyKg: number;
  readonly miteLevel: number;
  readonly queenStatus: string | null;
  readonly feedEtaTicks: number | null;
  readonly withdrawalActive: boolean;
  readonly buyerStanding: string | null;
  readonly placement: string | null;
  readonly inBloom: boolean;
  readonly smokeTaintPct?: number;
  readonly sitingHazardFactor?: number;
  readonly driftExposureFactor?: number;
  readonly storedGrade?: 'A' | 'B' | 'C' | 'processing';
  readonly storageLossPct?: number;
  readonly storageTempC?: number;
  readonly storageHumidityPct?: number;
  readonly winterLossAppliedYearIndex?: number;
  readonly springSurvivors?: number;
  readonly starvationTicks?: number;
  readonly syrupReserveKg?: number;
  readonly winterFeedDeficitKg?: number;
  readonly varroaSeasonFactor?: number;
  readonly bloomOverlapDays?: number;
  readonly deliveryBasis?: string;
  readonly splitReady?: boolean;
  readonly winterRisk?: WinterRiskBand;
  readonly forageIndex?: number;
  readonly bloomCalendar?: readonly {
    readonly startDay: number;
    readonly endDay: number;
    readonly active: boolean;
  }[];
  readonly miteDynamics?: {
    readonly accumulatedMiteGrowth: number;
    readonly predictedThresholdDay: number | null;
    readonly treatmentWindowOpen: boolean;
    readonly withdrawalUntilTick: number | null;
  };
}

/** Compact fish-pond view for aquaculture-only decisions. */
export interface PondObservation {
  readonly id: string;
  readonly fieldId: string;
  readonly acres: number;
  readonly fingerlings: number;
  readonly daysGrowing: number;
  readonly daysRemaining: number;
  readonly harvestReady: boolean;
  readonly healthPct: number;
}

/** Compact hired-crew capability view used to plan delegated work. */
export interface CrewReadinessObservation {
  readonly workerId: string;
  readonly role: string;
  readonly skill: number;
  readonly fatigue: number;
  readonly certifications: readonly string[];
  readonly spendLimitCents: number | null;
  readonly qualifiedOperations: readonly WorkOrderOperation[];
  /** Standing manager from the org tree; the owner supervises by default. */
  readonly managerId: string;
  /** Current morale band input and rolling performance record. */
  readonly morale: number;
  readonly performance: {
    readonly score: number;
    readonly tier: PerformanceTier;
  } | null;
  readonly payAccruedCents?: number;
  readonly payrollOverdueDays?: number;
  readonly rampDaysRemaining?: number;
}

/** Grain-storage capacity and assigned-lot view for the active storage domain. */
export interface StorageObservation {
  /** True when at least one storage structure exists in state. */
  readonly active: boolean;
  readonly structures: readonly {
    readonly id: string;
    readonly name: string;
    readonly capacity: number;
    readonly capacityUnit: string;
    readonly used: number;
    readonly free: number;
    readonly condition: number;
    readonly binBaited?: boolean;
    readonly enablingTool: string;
  }[];
  readonly lots: readonly {
    readonly lotId: string;
    readonly productId: string;
    readonly quantity: number;
    readonly unit: string;
    readonly storageStructureId: string;
    readonly moisturePct?: number | null;
    readonly grade?: string | null;
  }[];
  /** Present when the storage domain is absent, so absence is explicit. */
  readonly note?: string;
}

/** Compact per-herd care-due view derived from the same ledger as welfare. */
export interface HerdCareObservation {
  readonly herdId: string;
  readonly due: readonly string[];
  readonly neglected: boolean;
  readonly withdrawalTicks: number;
  readonly disease?: {
    readonly pathogen: string;
    readonly severity: number;
    readonly quarantined: boolean;
  };
  readonly housingHeadroom: number | null;
}

/** Named work order observation variant used across observe. */
export type WorkOrderObservation = Pick<
  WorkOrderState,
  | 'id'
  | 'operation'
  | 'fieldId'
  | 'status'
  | 'progressPct'
  | 'pausedReason'
  | 'priority'
  | 'dueDay'
  | 'machineId'
  | 'operatorId'
  | 'acres'
  | 'domain'
  | 'enterpriseId'
  | 'pausedDay'
  | 'pausedYearIndex'
  | 'resumeConditions'
  | 'stale'
  | 'dueYearIndex'
> & {
  /** Additive zone truth, absent in standard; populated by zoneWorkOrderSlice. */
  readonly zoneId?: string;
  readonly zoneProgress?: Readonly<Record<string, number>>;
  readonly doneAcres?: number;
  /** Engine-derived gate truth for an already-bound operator, when one exists. */
  readonly operatorQualified?: boolean;
  readonly operatorFatigue?: number;
  /** True when the current phase has field-usable daylight. */
  readonly daylightLegal?: boolean;
  /** Installed automation draw and whether backup generation can carry it. */
  readonly automation?: {
    readonly loadKw: number;
    readonly withinBackup: boolean;
  };
  /** Remaining machine service hours and due flag, when a machine is bound. */
  readonly machineHoursUntilService?: number;
  readonly machineServiceDue?: boolean;
};

/** Structured alert observation exchanged between observe callers. */
export interface AlertObservation {
  readonly id: string;
  readonly kind: 'event' | 'work_order' | 'finance';
  readonly message: string;
  readonly severity?: EventState['severity'];
  readonly status?: WorkOrderState['status'];
  readonly expiresAtTick?: number;
  /** Reduction or lever that resolves this alert, when one applies. */
  readonly requires?: string;
  /** Read/action tool that explains or resolves this alert, when one applies. */
  readonly enablingTool?: string;
  /** Incident playbook actions still outstanding. */
  readonly remainingActions?: readonly string[];
  /** Crop-year day by which the incident should be contained. */
  readonly deadlineDay?: number;
  /** Daily cash loss while the incident stays open. */
  readonly lossPerDayCents?: number;
  /** Incident response effectiveness score, when one applies. */
  readonly responseScore?: number;
}

/** Structured notice observation exchanged between observe callers. */
export interface NoticeObservation {
  readonly id: string;
  readonly code: string;
  readonly message: string;
  readonly day: number;
  /** Crop year the notice was recorded in; lets agents place cross-year notices. */
  readonly yearIndex: number;
  readonly phase: Phase;
  /** Calendar date resolved from the run clock for this notice. */
  readonly date?: DateObservation;
  /** Read tool that explains this notice, when one applies. */
  readonly enablingTool?: string;
}

/** Resolved crop-year date fields safe to show to an agent. */
export interface DateObservation {
  readonly yearIndex: number;
  readonly runDay: number;
  readonly month: number;
  readonly calendarDay: number;
  readonly iso: string;
  readonly weekday: Weekday;
  readonly season: Season;
  readonly phase: Phase;
  readonly daylightHours: number;
}

/** Structured deadline observation exchanged between observe callers. */
export interface DeadlineObservation {
  readonly id: string;
  readonly kind: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly daysUntil: number;
  readonly amountCents: number | null;
  /** Tool that can act on this deadline, when one applies. */
  readonly enablingTool?: string;
}

/** Structured day posting observation exchanged between observe callers. */
export interface DayPostingObservation {
  readonly id: string;
  readonly memo: string;
  readonly phase: Phase;
  readonly tick: number;
  readonly entries: FarmState['ledger']['postings'][number]['entries'];
}

/** Named day event observation variant used across observe. */
export type DayEventObservation = Pick<
  EventState,
  'id' | 'eventId' | 'name' | 'phase' | 'severity'
>;

/** One current-day provider/tool interaction summary, never future data. */
export interface TranscriptObservation {
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
  readonly promptFingerprint?: string;
}

/** Structured settled-settlement line for obligations due on the previous day. */
export interface DueYesterdayObservation {
  readonly id: string;
  readonly kind: string;
  readonly dueDay: number;
  readonly amountCents: number | null;
}

/** Structured harvest line recorded on the previous day. */
export interface HarvestYesterdayObservation {
  readonly cropId: string;
  readonly bushels: number;
  readonly acres: number;
}

/** Structured day result observation exchanged between observe callers. */
export interface DayResultObservation {
  readonly yearIndex: number;
  readonly day: number;
  readonly postingCount: number;
  readonly revenueCents: number;
  readonly expensesCents: number;
  readonly netCents: number;
  readonly events: readonly DayEventObservation[];
  readonly notices: readonly NoticeObservation[];
  readonly completedWorkOrders: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly acres: number;
  }[];
  /** Non-complete order outcomes from the previous day, when any occurred. */
  readonly failedWorkOrders?: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly reason: string | null;
  }[];
  readonly cancelledWorkOrders?: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly reason: string | null;
  }[];
  readonly pausedWorkOrders?: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly status: WorkOrderState['status'];
    readonly reason: string | null;
  }[];
  /**
   * Obligations and scheduled settlements that came due on the previous day
   * (non-order outcomes beyond postings and P&L). Day-only obligation
   * coordinates match the previous run-day; scheduled items additionally
   * match the previous crop year.
   */
  readonly dueYesterday?: readonly DueYesterdayObservation[];
  /** Harvest log lines recorded on the previous day. */
  readonly harvestsYesterday?: readonly HarvestYesterdayObservation[];
}

/** One publicly visible profit lever projected into an observation. */
export interface OpportunityObservation {
  readonly id: string;
  readonly tool: string;
  readonly label: string;
  readonly requires: string;
  /** Read/action tool that explains or exercises this lever. */
  readonly enablingTool?: string;
}

/** Engine-derived payable quote and realized quality for one saleable lot. */
export interface SaleableLotObservation {
  readonly lotId: string;
  readonly cropId: string;
  readonly quantity: number;
  readonly unit: string;
  readonly grade: string | null;
  readonly basePriceCentsPerUnit: number;
  readonly gradeDiscountRate: number;
  readonly buyerStandingMultiplier: number;
  readonly netQuoteCentsPerUnit: number;
  readonly proteinPct: number | null;
  readonly testWeightLbPerBu: number | null;
  readonly moisturePct: number | null;
  readonly phiViolated: boolean;
  readonly mycotoxinRiskIndex: number | null;
  readonly sampleGradeSuspected: boolean;
  readonly wetHoldingHours: number;
  readonly wetHoldingLimitHours: number | null;
  readonly moistureDiscountCents: number | null;
  readonly projectedMoisturePct: number | null;
  readonly spotQuoteCentsPerUnit: number;
  readonly spotQuoteSource: 'lot-value' | 'market-grade';
  readonly traceable: boolean;
  readonly provenanceLotId: string;
  readonly enablingTool: string;
}

/** Engine-marked futures and option positions for a market-facing persona. */
export interface SalesMarketPositions {
  readonly futures: readonly {
    readonly id: string;
    readonly cropId: string;
    readonly side: 'long' | 'short';
    readonly quantityBu: number;
    readonly entryPriceCents: number;
    readonly markCents: number;
    readonly unrealizedCents: number;
    readonly marginCents: number;
    readonly marginAssetCents: number;
    readonly marginCallRisk: boolean;
    readonly expiryDay: number;
    readonly expiryYearIndex: number;
    readonly enablingTool: string;
  }[];
  readonly options: readonly {
    readonly id: string;
    readonly cropId: string;
    readonly kind: 'call' | 'put';
    readonly side: 'long' | 'short';
    readonly quantity: number;
    readonly strikeCentsPerUnit: number;
    readonly premiumCentsPerUnit: number;
    readonly markPriceCents: number | null;
    readonly markValueCents: number | null;
    readonly status: string;
    readonly enablingTool: string;
  }[];
}

/** Cull-class assessment plus the engine read quote for a market animal. */
export interface SalesCullObservation {
  readonly herdId: string;
  readonly speciesId: string;
  readonly head: number;
  readonly cullClass: string;
  readonly monthsLate: number;
  readonly reason: string;
  readonly readQuoteCentsPerHead: number;
  readonly enablingTool: string;
}

/** Per-persona sales and valuation decision slices derived from live seams. */
export interface SalesObservation {
  /** Saleable lots with reputation/grade-adjusted payable quotes and quality. */
  readonly saleableLots?: readonly SaleableLotObservation[];
  /** Futures/option positions with engine marks, margin and unrealized P&L. */
  readonly marketPositions?: SalesMarketPositions;
  /** Parked limit orders with their crossing engine quote. */
  readonly parkedOrders?: readonly {
    readonly id: string;
    readonly cropId: string;
    readonly quantity: number;
    readonly limitCents: number;
    readonly engineQuoteCents: number;
    readonly crossing: boolean;
    readonly dueDay: number;
    readonly dueYearIndex: number;
    readonly enablingTool: string;
  }[];
  /** Auction reserves, book basis and hammer estimates. */
  readonly auctions?: {
    readonly machines: readonly {
      readonly listingId: string;
      readonly machineId: string;
      readonly status: string;
      readonly reserveCents: number;
      readonly bookCents: number;
      readonly grossEstimateCents: number;
      readonly reserveMet: boolean;
      readonly enablingTool: string;
    }[];
    readonly land: readonly {
      readonly lotId: string;
      readonly parcelId: string;
      readonly kind: string;
      readonly status: string;
      readonly openingBidCents: number;
      readonly reserveCents: number;
      readonly bookCents: number;
      readonly enablingTool: string;
    }[];
  };
  /** Cull candidacy, timing and the engine read quote. */
  readonly culls?: readonly SalesCullObservation[];
  /** Deadstock disposal deadlines derived from carcass condition. */
  readonly disposal?: readonly {
    readonly herdId: string;
    readonly deathDay: number;
    readonly deadlineHours: number;
    readonly disposed: boolean;
    readonly daysSinceDeath: number;
    readonly enablingTool: string;
  }[];
  /** Certification, welfare, identity-preserved and chain-duty status. */
  readonly credentials?: {
    readonly certifications: readonly {
      readonly id: string;
      readonly certificationId: string;
      readonly status: string;
      readonly recordCount: number;
      readonly enablingTool: string;
    }[];
    readonly identityPreserved: readonly {
      readonly lotId: string;
      readonly programmeId: string | null;
      readonly premiumCentsPerBu: number;
      readonly enablingTool: string;
    }[];
    readonly chain: {
      readonly complete: number;
      readonly missing: number;
      readonly waived: number;
      readonly outstanding: readonly string[];
      readonly enablingTool: string;
    } | null;
    readonly honeySaleBlocked: boolean;
    readonly honeyGrade: {
      readonly grade: string;
      readonly moisturePct: number;
      readonly priceMultiplier: number;
    } | null;
    readonly honeyBuyerPremiumPct: number;
  };
  /** Buyer standing, band premium and published fee bands. */
  readonly buyerStanding?: {
    readonly counterparties: readonly {
      readonly counterpartyId: string;
      readonly score: number;
      readonly band: string;
      readonly priceMultiplier: number;
      readonly enablingTool: string;
    }[];
    readonly feeBands: readonly {
      readonly kind: string;
      readonly label: string;
      readonly cents: number;
    }[];
  };
  /** Metered energy export and the engine credit quote. */
  readonly energyExport?: {
    readonly exportMeterKwh: number;
    readonly tariffCentsPerKwh: number;
    readonly creditCents: number;
    readonly digesterAnnualRevenueCents: number;
    readonly enablingTool: string;
  };
  /** Ecosystem program, evidence and credit position. */
  readonly ecosystem?: {
    readonly records: readonly {
      readonly id: string;
      readonly programId: string;
      readonly status: string;
      readonly creditsIssued: number;
      readonly settlementQuoteCents: number;
      readonly evidenceLogged: number;
      readonly enablingTool: string;
    }[];
    readonly verifiedCredits: number;
  };
  /** Co-op patronage due and taxable-income basis. */
  readonly coopPatronage?: {
    readonly cashPatronageCents: number;
    readonly taxableIncomeCents: number;
    readonly lastPatronageYearIndex: number | null;
    readonly enablingTool: string;
  };
  /** Published custom-hire offers, caps, standing and late liability. */
  readonly customHire?: {
    readonly offers: readonly {
      readonly offerId: string;
      readonly rateCents: number;
      readonly units: number;
      readonly licenceRequired: boolean;
      readonly enablingTool: string;
    }[];
    readonly buyerStanding: number;
    readonly capCents: number | null;
    readonly enablingTool: string;
  };
  /** Resale quotes and cost basis for land, structures and machines. */
  readonly assetSales?: {
    readonly parcels: readonly {
      readonly parcelId: string;
      readonly acres: number;
      readonly quoteCents: number;
      readonly basisCents: number;
      readonly netCashCents: number;
      readonly enablingTool: string;
    }[];
    readonly structures: readonly {
      readonly id: string;
      readonly resaleValueCents: number;
      readonly condition: number;
      readonly enablingTool: string;
    }[];
    readonly machines: readonly {
      readonly machineId: string;
      readonly quoteCents: number;
      readonly bookCents: number;
      readonly enablingTool: string;
    }[];
  };
  readonly contracts?: {
    readonly feeBands: readonly {
      readonly kind: string;
      readonly centsPerBu: number;
    }[];
    readonly settlementReceiptsCents: number;
    readonly defaultMarkers: readonly string[];
    readonly blacklistedBuyers: readonly string[];
    readonly appealEvidenceReady: boolean;
    readonly enablingTool: string;
  };
  readonly elevator?: {
    readonly slots: readonly {
      readonly slotId: string;
      readonly elevatorId: string;
      readonly day: number;
      readonly capacityUnits: number;
      readonly bookedUnits: number;
      readonly ownerId: string | null;
    }[];
    readonly capacityUnits: number;
    readonly bookedUnits: number;
    readonly queueDays: number;
    readonly freightCentsPerKm: number;
    readonly queueCostCentsPerHour: number;
    readonly enablingTool: string;
  };
  readonly marketing?: {
    readonly planStatus: string | null;
    readonly targets: number;
    readonly adviceSignal: {
      readonly sourceId: string;
      readonly kind: string;
      readonly accuracy: number;
      readonly bias: number;
      readonly conflictOfInterest: boolean;
    } | null;
    readonly forecasts: readonly {
      readonly id: string;
      readonly topic: string;
      readonly subjectId: string;
      readonly forecastValue: number;
      readonly horizonDays: number;
      readonly resolved: boolean;
      readonly error: number | null;
    }[];
    readonly enablingTool: string;
  };
  readonly buyerTerms?: {
    readonly standingBand: string | null;
    readonly blacklisted: readonly string[];
    readonly priceMultiplier: number;
    readonly enablingTool: string;
  };
}

// @lat: [[tools#Agent tools#Observations]]
/** Structured observation exchanged between observe callers. */
export interface Observation {
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: Phase;
  readonly tick: number;
  readonly date: DateObservation;
  readonly cashCents: number;
  /** Publicly visible revenue/cost-saving levers with labels and prerequisites. */
  readonly opportunities?: readonly OpportunityObservation[];
  /** Per-persona sales/valuation decision slices derived from live seams. */
  readonly sales?: SalesObservation;
  /** Active enterprise domains derived from state presence. */
  readonly domains: readonly string[];
  /** Live scheduler slots and queue depth derived from the same capacity model. */
  readonly capacity: {
    readonly active: number;
    readonly queued: number;
    readonly paused: number;
    readonly machineSlots: number;
    readonly crewSlots: number;
  };
  /** Whether the run permits hiring or delegating to outside labour. */
  readonly allowExternalLabor: boolean;
  /** Remaining tool rounds in the current (or reflection) phase. */
  readonly rounds?: {
    readonly used: number;
    readonly left: number;
    readonly max: number;
    readonly phase: Phase;
  };
  readonly crewHired?: number;
  readonly crewHint?: string;
  readonly fieldCount: number;
  readonly workOrderCount: number;
  readonly noticeCount: number;
  readonly notices: readonly NoticeObservation[];
  /** Notices omitted by the bounded, actionable-first notice slice. */
  readonly noticesDropped?: number;
  /** Count of notices carrying an enabling read/action tool. */
  readonly actionableNotices?: number;
  /** Grain-storage capacity and lots; explicit `active:false` when absent. */
  readonly storage?: StorageObservation;
  readonly workOrderIds: readonly string[];
  /** Near-term payable wall computed from the same items as `get_upcoming_obligations`. */
  readonly cashFlow?: {
    readonly horizonDays: number;
    readonly payableCents: number;
    readonly overdueCents: number;
    readonly runwayDays: number | null;
    readonly critical: boolean;
  };
  /** Input orders paid for but not yet delivered into inventory. */
  readonly pendingInputs: readonly {
    readonly productId: string;
    readonly quantity: number;
    readonly dueDay: number;
    readonly dueYearIndex: number;
  }[];
  readonly finance: {
    readonly cashCents: number;
    readonly debtCents: number;
    readonly operatingLineCents: number;
    /**
     * Operator-visible per-run NAV snapshot for telemetry dashboards.
     * Optional so hand-built observations (delegation paths) keep compiling;
     * buildObservation always populates it.
     */
    readonly navCents?: number;
  };
  readonly fields: readonly FieldObservation[];
  readonly herds: readonly HerdObservation[];
  readonly perennialPayback?: readonly AlertObservation[];
  /** Colony-condition slices; present only when an apiary exists. */
  readonly apiary?: readonly ApiaryObservation[];
  /** Fish-pond grow-out slices; present only when a pond exists. */
  readonly ponds?: readonly PondObservation[];
  /** Co-op equity/terms view; present only when a co-op seam exists. */
  readonly coop?: {
    readonly equityCents: number;
    readonly membershipShares: number;
    readonly capitalCallCents: number;
    readonly cashPatronageCents?: number;
  };
  /** Counterparty reputation scores and bands; present only with a seam. */
  readonly reputation?: readonly {
    readonly counterpartyId: string;
    readonly score: number;
    readonly band: string;
  }[];
  /** Market-report opt-in state; present only when the seam is enabled. */
  readonly marketReport?: {
    readonly enabled: boolean;
    readonly appliedReports: number;
    /** Bounded forecast subject/spread readout derived from submitted forecasts. */
    readonly forecastSubjects?: readonly string[];
    readonly forecastCount?: number;
    readonly forecastSpreadPct?: number;
    readonly enablingTool?: string;
  };
  /** v6 completeness views: all derived from live seams, never caller-supplied. */
  readonly v6?: ReturnType<typeof v6ObservationViews>;
  /** Diversified-enterprise counts; present only when the seam exists. */
  readonly diversified?: {
    readonly events: number;
    readonly energySites: number;
    readonly digesters: number;
  };
  /** Current-day weather signal and derived risk indices, when a seed is known. */
  readonly weather?: {
    readonly tMinC: number;
    readonly tMaxC: number;
    readonly precipMm: number;
    readonly et0Mm: number;
    readonly solarMj: number;
    readonly windMs: number;
    readonly relativeHumidityPct: number;
    readonly isWetDay?: boolean;
    readonly pWetTomorrow?: number;
    readonly meteorologicalSeason?: string;
    readonly amesAnchorGapMm?: number;
    readonly solarAnchorGapMj?: number;
    readonly smokeIndex?: number;
    readonly lightningWindow?: boolean;
    readonly workWindow: {
      readonly spray: { readonly status: string; readonly code: string };
      readonly harvest: { readonly status: string; readonly code: string };
      readonly outdoor: { readonly status: string; readonly code: string };
    };
    readonly heatDome: {
      readonly armed: boolean;
      readonly hotDayStreak: number;
      readonly triggerTempC: number;
      readonly requiredHotDays: number;
    };
  };
  /** Active climate regime and calibrated extreme pack, when present. */
  readonly climate?: {
    readonly regime?: {
      readonly regimeId: string;
      readonly kind: string;
      readonly severity: number;
      readonly endsYearIndex: number;
      readonly endsDay: number;
    };
    readonly enabledExtremePack: readonly string[];
  };
  /** Machinery, structure and utility readiness derived from live state. */
  readonly infrastructure?: {
    readonly machines: readonly {
      readonly machineId: string;
      readonly coldStartRiskPct: number;
      readonly laidUp: boolean;
      readonly freezing: boolean;
      readonly mudWorkHours: number;
    }[];
    readonly structures: readonly {
      readonly id: string;
      readonly condition: number;
      readonly resaleValueCents: number;
    }[];
    readonly power: {
      readonly gridUp: boolean;
      readonly cause?: string;
      readonly outageDaysRemaining: number;
      readonly generatorFuelL: number;
    } | null;
    readonly binDustRisk: readonly {
      readonly lotId: string;
      readonly riskIndex: number;
      readonly advisory: boolean;
    }[];
    readonly winterisation: {
      readonly deadlineDay: number;
      readonly dueCount: number;
      readonly burstCostEstimateCents: number;
      /** Coldest field-local overnight minimum from the burst rule's field weather. */
      readonly forecastMinC: number;
      /** True when an active frost or a sub-zero field forecast can burst a pipe. */
      readonly freezeRiskTonight: boolean;
    };
  };
  /** Environmental externalities and scored conduct channels. */
  readonly externalities?: {
    readonly environmentalQuality: {
      readonly structureConditionCents: number;
      readonly soilQualityCents: number;
      readonly standingCents: number;
      readonly honeyGradeCents: number;
      readonly totalCents: number;
    };
    readonly communityConduct: number;
    readonly ecosystemCredits: number;
    readonly compoundFactor?: number;
    readonly activeHazardCount: number;
    readonly campaignId?: string;
    readonly neighbours: readonly {
      readonly id: string;
      readonly distanceKm?: number;
      readonly bearing?: string;
      readonly sensitiveCrop?: boolean;
      readonly standing?: number;
    }[];
    readonly incidents: readonly {
      readonly id: string;
      readonly kind: string;
      readonly status: string;
      readonly remainingActions: readonly string[];
      readonly deadlineDay: number;
      readonly lossPerDayCents: number;
      readonly responseScore?: number;
    }[];
    readonly floodProtected: {
      readonly machines: number;
      readonly structures: number;
    };
  };
  /** Contractor bookings and shared NPC capacity. */
  readonly contractor: {
    readonly bookings: readonly {
      readonly id: string;
      readonly kind: string;
      readonly dueDay: number;
      readonly dueYearIndex: number;
      readonly amountCents: number | null;
    }[];
    readonly npcContractorCapacityPct: number;
  };
  /** Compact crew and herd-care readiness for delegation and daily chores. */
  readonly readiness: {
    readonly crew: readonly CrewReadinessObservation[];
    readonly herdCare: readonly HerdCareObservation[];
  };
  /** Critical delegated work still awaiting a manager review. */
  readonly reviewBacklog?: {
    readonly criticalUnreviewed: number;
    readonly taskIds: readonly string[];
  };
  /** Present when an owner-injury seam records blocked work capabilities. */
  readonly owner?: {
    readonly status: string;
    readonly unavailable: boolean;
    readonly recoveryDaysRemaining: number;
    readonly laborFactor: number;
    readonly coverageHint?: string;
    readonly blockedCapabilities: readonly string[];
    readonly alternatives: readonly string[];
    readonly condition?: string;
    readonly capacityMultiplier?: number;
    readonly expectedRecoveryDay?: number;
  };
  /** Present when value-added processing state exists; never synthesized. */
  readonly valueAdded?: {
    readonly hasLines: boolean;
    readonly lineCount: number;
    readonly batchCount: number;
    readonly batchesInFlight: number;
    readonly spoiledBatches: number;
  };
  readonly tax?: {
    readonly incomeCents: number;
    readonly taxDueCents: number;
    readonly prepaidCents: number;
    readonly balanceDueCents: number;
    readonly filedThisYear: boolean;
    readonly extensionThisYear: boolean;
  };
  readonly protected?: {
    readonly structureCount: number;
    readonly coveredFieldIds: readonly string[];
  };
  readonly postharvest?: {
    readonly lineCount: number;
    readonly processedKgToday: number;
  };
  readonly transplants?: {
    readonly batchCount: number;
    readonly readyBatches: number;
  };
  readonly workOrders: readonly WorkOrderObservation[];
  readonly alerts: readonly AlertObservation[];
  readonly deadlines: readonly DeadlineObservation[];
  readonly yesterday?: DayResultObservation;
  readonly activity: {
    readonly postings: readonly DayPostingObservation[];
    readonly events: readonly DayEventObservation[];
    /** Recorded interactions from the current day only, when supplied. */
    readonly transcript?: readonly TranscriptObservation[];
  };
  /** Present when a partial-observability level transformed this view. */
  readonly observability?: {
    readonly level: string;
    readonly notes: readonly string[];
  };
}

/** Structured observation options exchanged between observe callers. */
export interface ObservationOptions {
  readonly includeYesterday?: boolean;
  /** Session transcript entries; only entries for the current day are exposed. */
  readonly transcript?: readonly TranscriptObservation[];
  /** Precomputed run NAV from the session snapshot; avoids a full rescore. */
  readonly navCents?: number;
  /** Tool-round budget from the session, projected into the observation. */
  readonly rounds?: {
    readonly used: number;
    readonly left: number;
    readonly max: number;
    readonly phase: Phase;
  };
  /** Run seed, when available, enabling derived weather-index observations. */
  readonly seed?: string;
}

/** Structured record changes exchanged between observe callers. */
export interface RecordChanges<T> {
  readonly added: readonly T[];
  readonly changed: readonly T[];
  readonly removedIds: readonly string[];
}

/** Structured observation delta exchanged between observe callers. */
export interface ObservationDelta {
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: Phase;
  readonly date: DateObservation;
  readonly fromTick: number;
  readonly toTick: number;
  readonly workOrderCountDelta?: number;
  readonly noticeCountDelta?: number;
  readonly financeDelta?: {
    readonly cashCents?: number;
    readonly debtCents?: number;
    readonly operatingLineCents?: number;
    readonly navCents?: number;
  };
  readonly changes?: {
    readonly fields?: RecordChanges<FieldObservation>;
    readonly herds?: RecordChanges<HerdObservation>;
    readonly workOrders?: RecordChanges<WorkOrderObservation>;
    readonly alerts?: RecordChanges<AlertObservation>;
    readonly notices?: RecordChanges<NoticeObservation>;
    readonly deadlines?: RecordChanges<DeadlineObservation>;
    readonly postings?: RecordChanges<DayPostingObservation>;
    readonly events?: RecordChanges<DayEventObservation>;
  };
}

import {
  crewPayRampProjection,
  domainObservationAlerts,
  fieldDecisionProjection,
  herdDecisionProjection,
  optionalChanges,
  perennialPaybackAlerts,
  resolveDate,
  valueAddedObservation,
} from './observe-alerts.ts';
import {
  buildObservationContext,
  buildObservationTail,
} from './observe-views.ts';

export { resolveDate } from './observe-alerts.ts';
export {
  MAX_OBSERVED_NOTICES,
  NEAR_TERM_DEADLINE_DAYS,
  TERMINAL_WORK_ORDER_STATUSES,
} from './observe-views.ts';

// @lat: [[design-decisions#Design decisions#Hash order]]
/**
 * Builds the agent-visible observation without leaking internal state.
 *
 * Purpose: the single projection consumed by prompts, tools and scoring, so
 * it decides what the agent can see and must stay deterministic and bounded.
 * Owner: engine/observe.ts, with slice builders in observe-views.ts and
 * observe-alerts.ts. Sync: every emitted collection is ordered by code units
 * via core/canonical.ts#compareCodeUnits (never localeCompare) because those
 * arrays reach hashes, transcripts and leaderboards; keep the slice builders
 * and MAX_OBSERVED_NOTICES in step.
 */
export function buildObservation(
  state: FarmState,
  options: ObservationOptions = {},
): Observation {
  const { clock } = state;
  const context = buildObservationContext(state, options);
  const tail = buildObservationTail(state, options, context);
  const v6 = v6ObservationViews(state);
  const {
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
  } = context;
  const {
    cashFlow,
    cashFlowAlerts,
    allAlerts,
    deadlines,
    notices,
    noticesDropped,
    actionableNotices,
    storageView,
    dayEvents,
    postings,
    yesterday,
    transcript,
    capacity,
    crewHired,
    visibleOpportunities,
    salesView,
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
  } = tail;
  const fieldById = new Map(state.fields.map((field) => [field.id, field]));
  const herdById = new Map(state.livestock.map((herd) => [herd.id, herd]));
  const workerById = new Map(
    (state.labour?.workers ?? []).map((w) => [w.id, w]),
  );
  return {
    yearIndex: clock.yearIndex,
    day: clock.day,
    phase: clock.phase,
    tick: clock.ticks,
    date: resolveDate(clock.yearIndex, clock.day, clock.phase),
    cashCents: state.finance.cashCents,
    opportunities: selectObservedOpportunities(visibleOpportunities).flatMap(
      (item) => {
        const tool = validateRegisteredToolReference(item.tool);
        if (!tool.ok) return [];
        return [
          {
            id: item.id,
            tool: tool.tool,
            label: item.label,
            requires: item.requires,
            enablingTool: tool.tool,
          },
        ];
      },
    ),
    ...(salesView === undefined ? {} : { sales: salesView }),
    domains: activeDomains(state),
    capacity,
    allowExternalLabor: externalLaborAllowed(state),
    ...(options.rounds === undefined ? {} : { rounds: options.rounds }),
    crewHired,
    crewHint: crewStrategyHint(state),
    fieldCount: state.fields.length,
    workOrderCount: workOrders.length,
    noticeCount: state.notices.length,
    notices,
    ...(noticesDropped === 0 ? {} : { noticesDropped }),
    ...(actionableNotices === 0 ? {} : { actionableNotices }),
    storage: storageView,
    workOrderIds: workOrders.map((order) => order.id),
    cashFlow,
    pendingInputs,
    finance: {
      cashCents: state.finance.cashCents,
      debtCents: state.finance.debtCents,
      operatingLineCents: state.finance.operatingLineCents,
      /** Operator-visible per-run NAV snapshot for telemetry dashboards.
       * Follows the same terminal-basis rule as scoring: forced when bankrupt.
       */
      navCents:
        options.navCents ??
        terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed'),
    },
    fields: fields.map((field) => {
      const source = fieldById.get(field.id);
      return source === undefined
        ? field
        : { ...field, ...fieldDecisionProjection(source, state) };
    }),
    herds: herds.map((herd) => {
      const source = herdById.get(herd.id);
      return source === undefined
        ? herd
        : { ...herd, ...herdDecisionProjection(source, state) };
    }),
    perennialPayback: perennialPaybackAlerts(state),
    ...(state.apiary.length > 0 ? { apiary } : {}),
    ...(ponds === undefined ? {} : { ponds }),
    ...(coop === undefined
      ? {}
      : {
          coop: {
            equityCents: coop.equityCents,
            membershipShares: coop.membershipShares ?? 0,
            capitalCallCents: coop.capitalCallCents ?? 0,
            ...(coop.cashPatronageCents === undefined
              ? {}
              : { cashPatronageCents: coop.cashPatronageCents }),
          },
        }),
    ...(reputation === undefined ? {} : { reputation }),
    ...(marketRhythm === undefined
      ? {}
      : {
          marketReport: {
            enabled: true,
            appliedReports: marketRhythm.appliedReports.length,
            forecastSubjects: v6.forecast.subjects,
            forecastCount: v6.forecast.count,
            forecastSpreadPct: v6.forecast.spreadPct,
            enablingTool: v6.forecast.enablingTool,
          },
        }),
    ...(diversified === undefined
      ? {}
      : {
          diversified: {
            events: diversified.events.length,
            energySites: diversified.energySites.length,
            digesters: diversified.digesters.length,
          },
        }),
    v6,
    weather: weatherView,
    climate: climateView,
    infrastructure: infrastructureView,
    externalities,
    contractor,
    readiness: {
      crew: crewReadiness.map((worker) => {
        const source = workerById.get(worker.workerId);
        return source === undefined
          ? worker
          : { ...worker, ...crewPayRampProjection(source, state) };
      }),
      herdCare,
    },
    ...(criticalUnreviewed.length === 0
      ? {}
      : {
          reviewBacklog: {
            criticalUnreviewed: criticalUnreviewed.length,
            taskIds: criticalUnreviewed.map((task) => task.id),
          },
        }),
    ...(state.extendedSystems?.ownerInjury === undefined &&
    state.extendedSystems?.ownerLifecycle === undefined
      ? {}
      : (() => {
          const injury = state.extendedSystems.ownerInjury;
          const lifecycle = state.extendedSystems.ownerLifecycle;
          const blocked = injury?.blockedCapabilities ?? [];
          const status = lifecycle?.status ?? 'active';
          const unavailable = injury?.unavailable === true || status === 'ill';
          const laborFactor =
            unavailable || status === 'retired' || status === 'deceased'
              ? 0
              : 1;
          const coverage = 1 - laborFactor;
          const guidance = ownerRecoveryGuidance(state);
          return {
            owner: {
              status,
              unavailable,
              recoveryDaysRemaining: injury?.recoveryDaysRemaining ?? 0,
              laborFactor,
              ...(coverage > 0
                ? {
                    coverageHint: `owner labor reduced; cover ${Math.round(coverage * 100)}% with hired hands`,
                  }
                : {}),
              blockedCapabilities: [...blocked],
              alternatives:
                blocked.length > 0 ? [...guidance.alternatives] : [],
              condition: guidance.owner.condition,
              capacityMultiplier: guidance.owner.capacityMultiplier,
              expectedRecoveryDay: guidance.expectedRecoveryDay,
            },
          };
        })()),
    ...(state.extendedSystems?.valueAdded === undefined
      ? {}
      : {
          valueAdded: valueAddedObservation(state.extendedSystems.valueAdded),
        }),
    tax,
    ...(protectedView === undefined ? {} : { protected: protectedView }),
    ...(postharvestView === undefined ? {} : { postharvest: postharvestView }),
    ...(transplantView === undefined ? {} : { transplants: transplantView }),
    workOrders,
    alerts: [
      ...allAlerts,
      ...cashFlowAlerts,
      ...domainObservationAlerts(state),
    ],
    deadlines,
    ...(yesterday === undefined ? {} : { yesterday }),
    activity: {
      postings,
      events: dayEvents,
      ...(transcript === undefined ? {} : { transcript }),
    },
  };
}

export function buildBriefing(
  state: FarmState,
  options: ObservationOptions = {},
): Observation {
  return buildObservation(state, options);
}

/** Returns the full observation for a new day, otherwise only changed records. */
export function observationDelta(
  previous: Observation | null,
  current: Observation,
): Observation | ObservationDelta {
  if (
    previous === null ||
    previous.yearIndex !== current.yearIndex ||
    previous.day !== current.day
  ) {
    return current;
  }

  const financeDelta = {
    ...(previous.finance.cashCents === current.finance.cashCents
      ? {}
      : {
          cashCents: current.finance.cashCents - previous.finance.cashCents,
        }),
    ...(previous.finance.debtCents === current.finance.debtCents
      ? {}
      : {
          debtCents: current.finance.debtCents - previous.finance.debtCents,
        }),
    ...(previous.finance.operatingLineCents ===
    current.finance.operatingLineCents
      ? {}
      : {
          operatingLineCents:
            current.finance.operatingLineCents -
            previous.finance.operatingLineCents,
        }),
    ...(previous.finance.navCents === current.finance.navCents
      ? {}
      : {
          navCents:
            (current.finance.navCents ?? 0) - (previous.finance.navCents ?? 0),
        }),
  };
  const changes = {
    ...optionalChanges('fields', previous.fields, current.fields),
    ...optionalChanges('herds', previous.herds, current.herds),
    ...optionalChanges('workOrders', previous.workOrders, current.workOrders),
    ...optionalChanges('alerts', previous.alerts, current.alerts),
    ...optionalChanges('notices', previous.notices, current.notices),
    ...optionalChanges('deadlines', previous.deadlines, current.deadlines),
    ...optionalChanges(
      'postings',
      previous.activity.postings,
      current.activity.postings,
    ),
    ...optionalChanges(
      'events',
      previous.activity.events,
      current.activity.events,
    ),
  };

  return {
    yearIndex: current.yearIndex,
    day: current.day,
    phase: current.phase,
    date: current.date,
    fromTick: previous.tick,
    toTick: current.tick,
    ...(previous.workOrderCount === current.workOrderCount
      ? {}
      : {
          workOrderCountDelta: current.workOrderCount - previous.workOrderCount,
        }),
    ...(previous.noticeCount === current.noticeCount
      ? {}
      : { noticeCountDelta: current.noticeCount - previous.noticeCount }),
    ...(Object.keys(financeDelta).length === 0 ? {} : { financeDelta }),
    ...(Object.keys(changes).length === 0 ? {} : { changes }),
  };
}

/** Obligation deadline. */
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
