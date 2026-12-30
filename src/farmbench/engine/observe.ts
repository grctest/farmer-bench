/** Builds compact agent-visible observations and deltas from internal farm state. */
import type { Merge, Simplify } from 'type-fest';
import marketsCatalog from '../catalog/data/markets/markets.json' with {
  type: 'json',
};
import optionsContractsCatalog from '../catalog/data/options/contracts.json' with {
  type: 'json',
};
import parcelsCatalog from '../catalog/data/parcels.json' with { type: 'json' };
import {
  type EvidenceStatus,
  evidenceStatusFor,
} from '../catalog/evidence-status.ts';
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import type { Season, Weekday } from '../core/calendar.ts';
import { absoluteRunDay, DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import { nextFieldId } from '../core/ids.ts';
import {
  activeDomains,
  type DomainCapability,
  domainCapabilityMap,
} from './active-domains.ts';
import {
  DAYLIGHT_LATITUDE_DEG,
  dayLengthHours,
  waterStressKyDiagnostics,
} from './agronomy.ts';
import {
  apiaryStorageQuality,
  HONEY_STORAGE_DEFAULTS,
} from './apiary-quality.ts';
import {
  type ApplicationConditions,
  applicationViolationReasons,
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  labeledProtectionProductsForCrop,
  protectionProductLabel,
} from './application-constraints.ts';
import type { WinterRiskBand } from './bees.ts';
import { coloniesForagingField } from './bees.ts';
import {
  BENEFICIAL_PROFILES,
  beneficialProvenanceId,
  beneficialTargetKind,
  MAX_BENEFICIAL_RELEASES_PER_FIELD,
} from './beneficials.ts';
import { getBuyerStanding } from './buyer-standing.ts';
import type { Phase } from './clock.ts';
import {
  COOP_DELIVERY_BUYER_ID,
  COOP_PATRONAGE_CENTS_PER_BU,
  COOP_REJOIN_COOLDOWN_DAYS,
  coopDaysSinceDeparture,
  coopEquityValueCents,
  retainedMarginCents,
} from './coop.ts';
import { coopDefaultExposure } from './coop-system.ts';
import {
  produceHoldingAlerts,
  ROOT_FROST_THRESHOLD_C,
  rootFrostExposurePreview,
  rootHoldingAlerts,
} from './crop-quality.ts';
import { bulkTankObservation } from './dairy-operations.ts';
import {
  AGRITOURISM_OFFERINGS,
  ENERGY_FINANCING_MODES,
  ENERGY_METER_PROFILES,
  ENERGY_TECHNOLOGIES,
  energyConversionQuote,
} from './diversified-enterprises.ts';
import { validateRegisteredToolReference } from './enabling-tool-integrity.ts';
import { droughtActiveForState } from './events.ts';
import { type FarmPlan, latestFarmPlan } from './farm-plan.ts';
import { SECURITY_CONTROLS } from './farm-security.ts';
import { patronageDueCents } from './finance/transfers-night.ts';
import {
  UPKEEP_DEFERRED_ACCRUAL_DAYS_PER_WEEK,
  UPKEEP_DEFERRED_ACCRUAL_WEEKLY_CENTS_PER_POINT,
  upkeepDeferredAccrualAnnualCapCents,
  upkeepDeferredAccrualCapKey,
  upkeepDeferredAccrualTotalKey,
} from './finance-upkeep.ts';
import {
  FORAGE_CROPS,
  FORAGE_STORAGE,
  forageCoverDays,
  forageCutWindow,
  forageFor,
  forageForecastDays,
  projectForageWindrows,
} from './forage.ts';
import { droughtForageFactor } from './grazing.ts';
import { FORAGE_EARLY_PREMIUM, foragePriceFactor } from './harvest.ts';
import { herdWorkFor, vaccineEfficacy } from './herd-work.ts';
import {
  adviceBiasScore,
  adviceQualityMultiplier,
  adviceQuestionFit,
  eventOfferReadouts,
  knowledgeFlagReadouts,
  PUBLISHED_ADVICE_SOURCES,
} from './info-network.ts';
import {
  marketSensorMultiplier,
  SENSOR_CATALOG,
  weatherSensorMultiplier,
} from './info-sensors.ts';
import {
  ADVICE_FRESHNESS_WARNING_DAYS,
  activeAdviceReads,
} from './info-state.ts';
import {
  activeSubscriptions,
  advisedLagDays,
  advisedVisitCostCents,
  SUBSCRIPTION_CATALOG,
  subscriptionNoiseMultiplier,
} from './info-subscriptions.ts';
import {
  flowerCoolerLoadBunches,
  flowerCoolerSpoilageFactor,
  flowerCoolerStructures,
} from './infrastructure-assets.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from './infrastructure-service.ts';
import { INTERCROP_PROFILES } from './intercropping.ts';
import type { WorkerInjuryState } from './labor.ts';
import { crewStrategyHint, externalLaborAllowed } from './labour-management.ts';
import { landEnterpriseStatusView } from './land-enterprises.ts';
import { LEASE_RENT_PER_ACRE_BAND_CENTS } from './lease-engine.ts';
import {
  borrowingBaseFromState,
  COLLATERAL_PLEDGE_PREFIX,
  COVENANT_CHECK_DAY,
  eligibleCollateralFromState,
  hasLienPayoff,
  hasLienRelease,
  hasWarehouseReceipt,
  isCollateralPledged,
  OPERATING_LINE_DUE_DAY,
  openCovenantBreaches,
  resolveCollateralValueCents,
} from './lender.ts';
import { HERD_HOUSING_CAPS } from './livestock-constants.ts';
import { assessCopperRisk } from './livestock-nutrition.ts';
import { totalWeanedHeadPremiumCents } from './livestock-value.ts';
import { farmWelfare, procedureSaleMultiplier } from './livestock-welfare.ts';
import {
  dieselQuoteCentsPerL,
  ELEVATOR_PUMP_PREMIUM_CENTS_PER_L,
  FUEL_BULK_DISCOUNT_TIERS,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
  lowFuelReserveObservation,
  YARD_TANK_CAPACITY_L,
} from './machinery.ts';
import { MMP_ANIMAL_UNIT_THRESHOLD } from './manure-management.ts';
import {
  COMPOST_CURE_DAYS,
  COMPOST_TURNS_REQUIRED,
  daysToFull,
  MANURE_STORAGE_KINDS,
  manureStorageFor,
  mmpCadenceView,
} from './manure-storage.ts';
import { adviceTopicUnit } from './market-advice.ts';
import {
  PERENNIAL_PROFILES,
  TRAINING_SYSTEM_FACTORS,
} from './perennial-blocks.ts';
import { pestIncidentAdvisory } from './pests.ts';
import { poultryNextActions } from './poultry.ts';
import {
  opportunityAvailabilityReport,
  PROFIT_OPPORTUNITIES,
  type ProfitOpportunity,
} from './profit-opportunities.ts';
import {
  ASSET_DEBT_HAIRCUT_PER_DEBT_POINT,
  assetDebtHaircutPct,
  upkeepDebtByCategory,
} from './upkeep.ts';
import {
  GRADED_LOT_ID_SUFFIX,
  isGradedLotId,
} from './value-added-processing.ts';
import {
  pollutionRiderFor,
  pollutionRiderPremiumCents,
} from './waste-system.ts';
import {
  assertForecastNotSettlementInput,
  dailyWeather,
  FORECAST_ADVISORY_BASIS,
  fieldLocationFromId,
  type SpikeProbabilityBand,
  weatherForStateRead,
} from './weather.ts';
import {
  economicThresholdForSpecies,
  MAX_WILDLIFE_CONTROLS_PER_FIELD,
  MAX_WILDLIFE_DAMAGE_SHARE,
  WILDLIFE_CONTROLS,
  WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
  WILDLIFE_PROFILES,
  wildlifeFlockPhase,
} from './wildlife.ts';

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
 * Published cost, lag and precision for an advice source.
 * Purpose: the compact info view discloses the terms an agent pays for instead
 * of leaving them in the catalog. Owner: engine/observe.ts. Sync: values come
 * from `PUBLISHED_ADVICE_SOURCES`; an unknown persisted id gets neutral terms.
 */
function publishedAdviceTerms(sourceId: string): {
  readonly costCents: number;
  readonly ownerHours: number;
  readonly lagDays: number;
  readonly accuracy: number;
  readonly bias: number;
} {
  const source = PUBLISHED_ADVICE_SOURCES.find(
    (entry) => entry.id === sourceId,
  );
  return source === undefined
    ? { costCents: 0, ownerHours: 0, lagDays: 0, accuracy: 0.5, bias: 0 }
    : {
        costCents: source.costCents,
        ownerHours: source.ownerHours,
        lagDays: source.lagDays,
        accuracy: source.accuracy,
        bias: source.bias,
      };
}

/** Seam-only fields read from extended or legacy herd state. */
type HerdSeams = Merge<HerdState, { readonly availableEggs?: number }>;

/** Seam-only fields read from extended or legacy apiary state. */
type ApiarySeams = Merge<
  FarmState['apiary'][number],
  { readonly grade?: string }
>;

/**
 * State-derived completeness views the v6 audits found missing. Every field
 * is derived from an existing seam; absent seams yield neutral zero views so
 * standard-run observations stay comparable. No caller-supplied quantity or
 * identity is trusted here.
 */
function v6ObservationViews(
  state: FarmState,
  seed?: string,
  climateCatalog?: Parameters<typeof weatherForStateRead>[0]['climateCatalog'],
) {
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
  const upkeepLedgerItems = state.upkeep?.items ?? [];
  const deferredUpkeep = upkeepLedgerItems.filter(
    (item) => item.status === 'deferred',
  );
  const upkeepDebtByCategoryMap = upkeepDebtByCategory(upkeepLedgerItems);
  const upkeepDebtPoints = Object.values(upkeepDebtByCategoryMap).reduce(
    (total, points) => total + points,
    0,
  );
  const upkeepAccrualYtdCents =
    state.programsState?.funds?.[
      upkeepDeferredAccrualTotalKey(clock.yearIndex)
    ] ?? 0;
  const upkeepAccrualCapCents = Math.max(
    state.programsState?.funds?.[
      upkeepDeferredAccrualCapKey(clock.yearIndex)
    ] ?? 0,
    upkeepDeferredAccrualAnnualCapCents(upkeepDebtPoints),
  );
  const upkeep = {
    itemCount: upkeepRows.length,
    dueCount: upkeepRows.filter((item) => item.deferred !== true).length,
    deferredCount: upkeepRows.filter((item) => item.deferred === true).length,
    debtProxyCents: upkeepRows.reduce(
      (sum, item) => sum + (item.dueCents ?? item.costCents ?? 0),
      0,
    ),
    deferredItems: deferredUpkeep.map((item) => ({
      id: item.id,
      kind: item.kind,
      category: item.category,
      dueStartDay: item.dueStartDay,
      dueEndDay: item.dueEndDay,
      ...(item.deferredFromDay === undefined
        ? {}
        : { deferredFromDay: item.deferredFromDay }),
      debtPoints: item.debtPoints,
      consequenceIfDeferred: item.consequenceIfDeferred,
    })),
    debtPoints: upkeepDebtPoints,
    debtPointsByCategory: upkeepDebtByCategoryMap,
    assetHaircutPct: assetDebtHaircutPct(upkeepDebtPoints),
    haircutPerDebtPoint: ASSET_DEBT_HAIRCUT_PER_DEBT_POINT,
    accrualCentsYtd: upkeepAccrualYtdCents,
    accrualCapCents: upkeepAccrualCapCents,
    nextAccrualCents: Math.round(
      (upkeepDebtPoints * UPKEEP_DEFERRED_ACCRUAL_WEEKLY_CENTS_PER_POINT) /
        UPKEEP_DEFERRED_ACCRUAL_DAYS_PER_WEEK,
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
  const fuelReserveByMachine = state.machinery.machines
    .filter((machine) => machine.fuelTankL !== undefined)
    .map((machine) => {
      const reserve = lowFuelReserveObservation(machine);
      return {
        machineId: machine.machineId,
        fuelL: reserve.fuelTankL,
        reserveL: reserve.reserveL,
        usableFuelL: reserve.usableL,
        lowReserve: reserve.lowReserve,
        alertCode: reserve.alertCode,
      };
    });
  const fuel = {
    yardDieselL: state.inventory
      .filter((lot) => lot.productId === 'diesel')
      .reduce((sum, lot) => sum + lot.quantity, 0),
    yardCapacityL: YARD_TANK_CAPACITY_L,
    machines: fuelReserveByMachine,
    lowReserveCount: fuelReserveByMachine.filter((row) => row.lowReserve)
      .length,
    pendingDeliveries: state.scheduled
      .filter((item) => item.kind === 'fuel_delivery')
      .slice(0, 8)
      .map((item) => ({
        id: item.id,
        dueYearIndex: item.dueYearIndex,
        dueDay: item.dueDay,
        ...(item.quantity === undefined ? {} : { quantity: item.quantity }),
        ...(item.unit === undefined ? {} : { unit: item.unit }),
        ...(item.amountCents === undefined || item.amountCents === null
          ? {}
          : { amountCents: item.amountCents }),
        ...(item.supplierId === undefined
          ? {}
          : { supplierId: item.supplierId }),
        ...(item.inventoryLotId === undefined
          ? {}
          : { inventoryLotId: item.inventoryLotId }),
      })),
    quoteCentsPerL: dieselQuoteCentsPerL({
      yearIndex: clock.yearIndex,
      day: clock.day,
      supplyShocks: state.supplyShocks,
      market: state.market,
    }),
    // Delivery pricing is a published ladder, not a hidden formula: the
    // depot can show the tier a fill would reach before the engine settles it.
    deliveryFeeCentsPerL: FUEL_DELIVERY_FEE_CENTS_PER_L,
    elevatorPumpPremiumCentsPerL: ELEVATOR_PUMP_PREMIUM_CENTS_PER_L,
    bulkTiers: FUEL_BULK_DISCOUNT_TIERS.map((tier) => ({
      minLitres: tier.minLitres,
      discountRate: tier.discountRate,
    })),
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
  const dairyHerds = state.livestock.filter(
    (herd) => herd.speciesId === 'dairy_cow',
  );
  const bulkTank = bulkTankObservation(dairyHerds);
  const quality = {
    dairyTanks: dairyHerds
      .filter((herd) => herd.tankTempC !== undefined)
      .map((herd) => ({
        herdId: herd.id,
        tankTempC: bulkTank.tankTempC,
        enablingTool: 'manage_dairy',
      })),
    apiaryGrades: state.apiary.map((colony) => ({
      id: colony.colony.id,
      grade: (colony as ApiarySeams).grade ?? null,
    })),
    enablingTool: 'get_food_safety_status',
  };
  const catalogues = {
    beneficials: Object.values(BENEFICIAL_PROFILES).map((profile) => ({
      id: profile.id,
      name: profile.name,
      targetPestIds: [...profile.targetPestIds],
      targetKind: beneficialTargetKind(profile.id),
      efficacy: profile.efficacy,
      costCentsPerAcre: profile.costCentsPerAcre,
      persistenceDays: profile.persistenceDays,
      provenanceId: beneficialProvenanceId(profile.id),
      provisional: true,
    })),
    maxActivePerField: MAX_BENEFICIAL_RELEASES_PER_FIELD,
    enablingTool: 'release_beneficials',
    intercropProfiles: Object.entries(INTERCROP_PROFILES).map(
      ([id, profile]) => ({
        id,
        label: profile.label,
        seedCostCentsPerAcre: profile.seedCostCentsPerAcre,
        competitionFactor: profile.competitionFactor,
        nitrogenCreditKgHa: profile.nitrogenCreditKgHa,
        forageKgHa: profile.forageKgHa,
      }),
    ),
    sensors: SENSOR_CATALOG.map((sensor) => ({
      id: sensor.id,
      name: sensor.name,
      kind: sensor.kind,
      costCents: sensor.costCents,
      installOwnerHours: sensor.installOwnerHours,
      coverageAcres: sensor.coverageAcres,
      lifetimeDays: sensor.lifetimeDays,
      noiseMultiplier: sensor.noiseMultiplier,
      description: sensor.description,
    })),
    agritourismOfferings: Object.values(AGRITOURISM_OFFERINGS).map(
      (offering) => ({
        id: offering.id,
        label: offering.label,
        pricePerHeadCents: offering.pricePerHeadCents,
        labourMinutesPerHead: offering.labourMinutesPerHead,
        maxHeadsPerDay: offering.maxHeadsPerDay,
        seasonStartDay: offering.seasonStartDay,
        seasonEndDay: offering.seasonEndDay,
        standingDelta: offering.standingDelta,
      }),
    ),
    trainingSystems: Object.entries(TRAINING_SYSTEM_FACTORS).map(
      ([id, factor]) => ({
        id,
        yieldFactor: factor.yieldFactor,
        costFactor: factor.costFactor,
      }),
    ),
    perennialCrops: Object.entries(PERENNIAL_PROFILES).map(([id, profile]) => ({
      id,
      label: profile.label,
      bearingAgeYears: profile.bearingAgeYears,
    })),
    securityControls: Object.entries(SECURITY_CONTROLS).map(
      ([id, control]) => ({
        id,
        label: control.label,
        costCents: control.costCents,
        coverage: control.coverage,
        powerRequired: control.powerRequired,
        persistenceDays: control.persistenceDays,
      }),
    ),
    ecosystemPrograms: ecosystemProgramCatalogue(),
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
  const bloomActive = stage === 'flowering';
  const coloniesForaging =
    bloomActive &&
    labelField !== undefined &&
    coloniesForagingField(state, labelField.id);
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
    bloomActive,
    coloniesForaging,
  };
  const labelReasons =
    label === undefined
      ? []
      : applicationViolationReasons(
          protectionProductLabel(productId, label),
          conditions,
        );
  // Per-field, per-product pre-booking legality preview: derived from the
  // field's live stand and live foraging colonies, never from fields[0] alone.
  const fieldLabelGates = state.fields.map((field) => {
    const stand = field.cropStand as
      | { readonly cropId?: string; readonly stage?: string }
      | undefined;
    const fieldCropId = stand?.cropId ?? '';
    const fieldStage = stand?.stage;
    const fieldBloomActive = fieldStage === 'flowering';
    const fieldColoniesForaging =
      fieldBloomActive && coloniesForagingField(state, field.id);
    const products = labeledProtectionProductsForCrop(fieldCropId).map(
      (candidateId) => {
        const candidateLabel = CROP_PROTECTION_LABELS[candidateId];
        const reasons =
          candidateLabel === undefined
            ? []
            : applicationViolationReasons(
                protectionProductLabel(candidateId, candidateLabel),
                {
                  windMph: 0,
                  hoursSinceRain: 24,
                  temperatureF: 70,
                  day: clock.day,
                  rateLbPerAcre: 0,
                  ...(fieldStage === undefined
                    ? {}
                    : { cropStage: fieldStage }),
                  stageLadder: [...CROP_STAGE_LADDER],
                  cropId: fieldCropId,
                  annualAppliedLbPerAcre: 0,
                  ...(field.distanceToWaterM === undefined
                    ? {}
                    : { distanceToSensitiveM: field.distanceToWaterM }),
                  bloomActive: fieldBloomActive,
                  coloniesForaging: fieldColoniesForaging,
                },
              );
        return {
          productId: candidateId,
          bloomRestricted: candidateLabel?.bloomRestricted === true,
          allowed: reasons.length === 0,
          reasons,
        };
      },
    );
    return {
      fieldId: field.id,
      cropId: fieldCropId.length === 0 ? null : fieldCropId,
      stage: fieldStage ?? null,
      bloomActive: fieldBloomActive,
      coloniesForaging: fieldColoniesForaging,
      products,
    };
  });
  // The same four hard-gate inputs the spray checker derives from state are
  // published here so an agent can compute legality before booking. No value
  // is fabricated: absent stamps stay null instead of inventing a ceiling.
  const pendingHarvest = state.workOrders.find(
    (order) =>
      labelField !== undefined &&
      order.fieldId === labelField.id &&
      order.operation === 'harvest' &&
      order.status !== 'complete' &&
      order.dueDay !== null &&
      (order.dueYearIndex === undefined ||
        order.dueYearIndex === state.clock.yearIndex),
  );
  const remainingReiTicks =
    labelField?.rei?.untilTick === undefined
      ? undefined
      : Math.max(0, labelField.rei.untilTick - clock.ticks);
  // The settlement path stamps REI from the same published 12-hour interval,
  // so a field-level stamp stays interpretable even before a crop stand exists.
  const reiHours =
    label === undefined
      ? 12
      : protectionProductLabel(productId, label).reiHours;
  const labelGateInputs = {
    stage: stage ?? null,
    productId: productId.length === 0 ? null : productId,
    bloomActive,
    coloniesForaging,
    rateLbPerAcre: conditions.rateLbPerAcre,
    annualAppliedLbPerAcre: conditions.annualAppliedLbPerAcre,
    distanceToSensitiveM: conditions.distanceToSensitiveM ?? null,
    bufferM: label?.bufferM ?? 0,
    harvestDay: pendingHarvest?.dueDay ?? null,
    hoursSinceApplication:
      remainingReiTicks === undefined || reiHours === undefined
        ? null
        : Math.max(0, reiHours - remainingReiTicks * 6),
    plantBackElapsedDays:
      labelField?.plantBackAppliedDay === undefined ||
      labelField.plantBackAppliedYear === undefined
        ? null
        : (state.clock.yearIndex - labelField.plantBackAppliedYear) * 365 +
          (clock.day - labelField.plantBackAppliedDay),
    plantBackRequiredDays: labelField?.plantBackRequiredDays ?? null,
    modeOfAction: labelSeam.effectData?.modeOfAction ?? null,
    strict: true,
    reasons: labelReasons,
    enablingTool: 'get_spray_stop_status',
  };
  const rootHolding = rootHoldingAlerts(state.inventory, clock).flatMap(
    (alert) => {
      const enabling = validateRegisteredToolReference(alert.enablingTool);
      return enabling.ok ? [{ ...alert, enablingTool: enabling.tool }] : [];
    },
  );
  const produceHolding = produceHoldingAlerts(state.inventory, clock).flatMap(
    (alert) => {
      const enabling = validateRegisteredToolReference(alert.enablingTool);
      return enabling.ok ? [{ ...alert, enablingTool: enabling.tool }] : [];
    },
  );
  // BDL-007: publish the persisted root-lot quality a clamp was booked with,
  // plus its live clamp age, so sugar/tare/grade/frost protection stay visible
  // after `store_root_crop` returns. Grain and quality-less lots add no fields.
  const rootStorageTool = validateRegisteredToolReference('manage_storage');
  const rootWeatherSeed = seed ?? state.runConfig?.weatherSeed ?? 'farmbench';
  const rootNightWeather =
    weatherForStateRead({
      seed: rootWeatherSeed,
      climate: state.climate,
      yearIndex: clock.yearIndex,
      day: clock.day,
      ...(climateCatalog === undefined ? {} : { climateCatalog }),
    }) ?? dailyWeather(rootWeatherSeed, clock.day);
  const rootLotQuality = state.inventory.flatMap((lot) => {
    const storageQuality = lot.storageQuality;
    if (
      storageQuality === undefined ||
      (storageQuality.handlingClass !== 'root' &&
        storageQuality.cropId !== 'sugar_beet' &&
        storageQuality.cropId !== 'potato')
    ) {
      return [];
    }
    const storedYear = storageQuality.storedYearIndex ?? clock.yearIndex;
    const storedDay = storageQuality.storedDay ?? clock.day;
    const clampDays = Math.max(
      0,
      (clock.yearIndex - storedYear) * 365 + clock.day - storedDay,
    );
    return [
      {
        id: lot.id,
        cropId: lot.productId,
        ...(storageQuality.sugarContentPct === undefined
          ? {}
          : { sugarPct: storageQuality.sugarContentPct * 100 }),
        ...(storageQuality.tarePct === undefined
          ? {}
          : { tarePct: storageQuality.tarePct * 100 }),
        ...(lot.grade === undefined ? {} : { grade: lot.grade }),
        clampDays,
        ...(storageQuality.clampHoldDays === undefined
          ? {}
          : { clampHoldDays: storageQuality.clampHoldDays }),
        clampCondition: storageQuality.clampCondition ?? null,
        holdingTempC: storageQuality.holdingTempC ?? null,
        holdingRhPct: storageQuality.holdingRhPct ?? null,
        ventilationOn: storageQuality.ventilationOn ?? null,
        frostProtected: storageQuality.clampCondition === 'protected',
        storageLossPct: (storageQuality.storageLossPct ?? 0) * 100,
        ...(rootStorageTool.ok ? { enablingTool: rootStorageTool.tool } : {}),
      },
    ];
  });
  const rootFrostRisk = state.inventory.flatMap((lot) => {
    const storageQuality = lot.storageQuality;
    if (
      storageQuality === undefined ||
      (storageQuality.handlingClass !== 'root' &&
        storageQuality.cropId !== 'sugar_beet' &&
        storageQuality.cropId !== 'potato')
    ) {
      return [];
    }
    const preview = rootFrostExposurePreview(
      rootNightWeather.tMinC,
      storageQuality.clampCondition,
    );
    const atRisk =
      rootNightWeather.tMinC < ROOT_FROST_THRESHOLD_C &&
      !preview.frostProtected;
    return [
      {
        lotId: lot.id,
        cropId: lot.productId,
        tMinC: rootNightWeather.tMinC,
        thresholdC: preview.thresholdC,
        exposurePct: preview.exposurePct,
        frostProtected: preview.frostProtected,
        ...(atRisk
          ? {
              alert: {
                code: 'ROOT_FROST_EXPOSURE',
                severity: 'medium' as const,
                message:
                  `${lot.productId} lot ${lot.id} faces ${preview.exposurePct.toFixed(1)}% ` +
                  `frost exposure tonight at ${rootNightWeather.tMinC}C; ` +
                  'protect the clamp with manage_storage action=protect_clamp',
                ...(rootStorageTool.ok
                  ? { enablingTool: rootStorageTool.tool }
                  : {}),
              },
            }
          : {}),
      },
    ];
  });
  const clampOverrun = rootLotQuality
    // The planned hold persisted with the lot is the threshold; a lot with no
    // plan keeps the published 30-day default.
    .filter((row) => row.clampDays > (row.clampHoldDays ?? 30))
    .map((row) => ({
      id: `clamp-overrun:${row.id}`,
      kind: 'alert' as const,
      severity: 'medium' as const,
      message:
        `${row.cropId} lot ${row.id} has been in the clamp ${row.clampDays}d ` +
        `past its ${row.clampHoldDays ?? 30}d planned hold; sell the lot before quality decays further`,
      code: 'CLAMP_HOLD_EXCEEDED',
      clampDays: row.clampDays,
      ...(rootStorageTool.ok ? { enablingTool: rootStorageTool.tool } : {}),
    }));
  const contractTool = validateRegisteredToolReference(
    'sign_marketing_contract',
  );
  const contractFallback = state.inventory.flatMap((lot) => {
    const report = lot.harvestReport;
    if (report?.contractSettlementMode !== 'spot_fallback') return [];
    return [
      {
        id: `contract-fallback:${lot.id}`,
        kind: 'alert' as const,
        severity: 'medium' as const,
        message:
          `${lot.productId} lot ${lot.id} was harvested without an open contract and booked at ` +
          `${report.contractFactor ?? 0.8}x; a signed coop contract restores full value`,
        code: 'CONTRACT_FALLBACK_APPLIED',
        contractFactor: report.contractFactor ?? 0.8,
        ...(contractTool.ok ? { enablingTool: contractTool.tool } : {}),
      },
    ];
  });
  const quarantinedLotIds = state.inventory
    .filter((lot) => lot.quarantined === true)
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
    const procedures = herd?.procedures;
    const recent = (procedures ?? []).filter(
      (record) => clock.day - record.day <= 365,
    );
    const complicatedProcedures = recent.filter(
      (record) => record.complication,
    ).length;
    const cleanProcedures = recent.length - complicatedProcedures;
    const missedTasks = (herd?.healthProgramme?.tasks ?? []).filter(
      (task) => task.status === 'missed',
    ).length;
    return {
      herdId: report.herdId,
      procedureScore: report.procedureScore,
      procedureSaleMultiplier: procedureSaleMultiplier(procedures, clock.day),
      cleanProcedures,
      complicatedProcedures,
      missedTasks,
    };
  });
  // The run seed is published on `runConfig.weatherSeed` by the facade; prefer
  // an explicit observation seed, then the persisted run seed. Forecast days
  // wrap across the crop-year boundary instead of feeding an out-of-range
  // ordinal to dailyWeather (which throws for day > 365).
  const forecastSeed = seed ?? state.runConfig?.weatherSeed ?? 'farmbench';
  const forageForecast = forageForecastDays(forecastSeed, clock.day);
  const forage = {
    eligibleCrops: Object.keys(FORAGE_CROPS),
    storageBands: Object.entries(FORAGE_STORAGE).map(([id, band]) => ({
      id,
      label: band.label,
      monthlyLossPct: band.monthlyLossPct,
    })),
    activeFields: forageFor(state)?.fields.length ?? 0,
    earlyCutPremium: FORAGE_EARLY_PREMIUM,
    priceFactorNow: foragePriceFactor({
      daysDelayed: 0,
      rainedOn: false,
    }),
    rainPriceFactor: foragePriceFactor({
      daysDelayed: 0,
      rainedOn: true,
    }),
    cutWindow: {
      ...forageCutWindow(forageForecast),
      ...ADVISORY_PROJECTION_BASIS,
    },
    windrows: projectForageWindrows(
      forageFor(state)?.fields ?? [],
      forageForecast,
      clock.yearIndex * 365 + clock.day,
    )
      .filter((windrow) => windrow.status !== 'baled')
      .map((windrow) => ({ ...windrow, ...ADVISORY_PROJECTION_BASIS })),
    // Persisted lots/tests/budget are bounded here so a manager can see what
    // the Night pass is working on without opening the specialist tool.
    lots: (forageFor(state)?.lots ?? [])
      .filter((lot) => !lot.depleted)
      .slice(0, 8)
      .map((lot) => ({
        id: lot.id,
        fieldId: lot.fieldId,
        cropId: lot.cropId,
        quantityKg: lot.quantityKg,
        moisturePct: lot.moisturePct,
        qualityPct: lot.qualityPct,
        valueCentsPerKg: lot.valueCentsPerKg,
        harvestedYearIndex: lot.harvestedYearIndex,
        harvestedDay: lot.harvestedDay,
        heatingRisk: lot.heatingRisk === true,
        enablingTool: 'manage_forage',
      })),
    tests: (forageFor(state)?.tests ?? []).slice(-8).map((test) => ({
      id: test.id,
      lotId: test.lotId,
      orderedYearIndex: test.orderedYearIndex,
      orderedDay: test.orderedDay,
      resultDay: test.resultDay,
      ...(test.rfv === undefined ? {} : { rfv: test.rfv }),
      enablingTool: 'manage_forage',
    })),
    budget: forageFor(state)?.budget ?? null,
    enablingTool: 'manage_forage',
  };
  const landEnterprise = landEnterpriseStatusView(state);
  const qualityDetail = {
    dairy: dairyHerds
      .filter((herd) => herd.tankTempC !== undefined)
      .map((herd) => ({
        herdId: herd.id,
        tankTempC: bulkTank.tankTempC,
        sccScore:
          farmWelfare(state).herds.find((report) => report.herdId === herd.id)
            ?.sccScore ?? null,
      })),
    eggs: state.livestock
      .filter((herd) => (herd as HerdSeams).availableEggs !== undefined)
      .map((herd) => ({
        herdId: herd.id,
        availableEggs: (herd as HerdSeams).availableEggs ?? 0,
      })),
    honey: state.apiary.map((colony) => {
      const stored = apiaryStorageQuality({
        moisturePct: colony.honeyMoisturePct ?? 17.5,
        floralPurityPct: colony.honeyFloralPurityPct ?? 92,
        smokeTaintPct: colony.smokeTaintPct ?? 0,
        tempC: colony.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC,
        humidityPct: colony.storageHumidityPct ?? 55,
        days: colony.storageDays ?? 0,
      });
      return {
        id: colony.colony.id,
        grade: stored.grade,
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
    // Species profiles, the engine cap and the break-even threshold per
    // species, so the desk never re-derives a nicer number client-side.
    species: Object.values(WILDLIFE_PROFILES).map((profile) => ({
      id: profile.id,
      name: profile.name,
      crops: [...profile.crops],
      peakDay: profile.peakDay,
      spreadDays: profile.spreadDays,
      vulnerableFromDay: profile.vulnerableFromDay,
      vulnerableToDay: profile.vulnerableToDay,
      damagePerAnimalDay: profile.damagePerAnimalDay,
      economicThreshold: economicThresholdForSpecies(profile.id),
      flockPhase: wildlifeFlockPhase(profile, state.clock.day),
    })),
    maxControlsPerField: MAX_WILDLIFE_CONTROLS_PER_FIELD,
    maxDamageShare: MAX_WILDLIFE_DAMAGE_SHARE,
    cropValueCentsPerAcre: WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
    enablingTool: 'install_wildlife_control',
  };
  const weanedHead = totalWeanedHeadPremiumCents(
    state.livestock,
    state.inventory,
  );
  // Herd-work sessions, the cold chain and drench resistance are saved in the
  // herd-work seam but were only reachable through `manage_herd_work`; publish
  // the bounded read so the Animals desk can show a due session and a warm
  // fridge without a tool round-trip.
  const herdWork = herdWorkFor(state);
  const herdWorkView = {
    sessions: herdWork.sessions.slice(0, 24).map((session) => ({
      id: session.id,
      herdId: session.herdId,
      kind: session.kind,
      scheduledYearIndex: session.scheduledYearIndex,
      scheduledDay: session.scheduledDay,
      costCents: session.costCents,
      complete: session.complete,
      ...(session.completedPhaseKey === undefined
        ? {}
        : { completedPhaseKey: session.completedPhaseKey }),
    })),
    fridgeTempC: herdWork.fridgeTempC,
    fridgeExcursions: herdWork.fridgeExcursions,
    vaccineEfficacy: vaccineEfficacy(state),
    drenchResistance: Object.entries(herdWork.drenchResistance)
      .slice(0, 64)
      .map(([herdId, resistance]) => ({ herdId, resistance })),
    enablingTool: 'manage_herd_work',
  };
  return {
    forecast: {
      ...FORECAST_BASIS,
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
    fieldLabelGates,
    rootHolding,
    produceHolding,
    rootLotQuality,
    rootFrostRisk,
    clampOverrun,
    contractFallback,
    feedHazard,
    procedure,
    forage,
    landEnterprise,
    qualityDetail,
    wildlife,
    herdWork: herdWorkView,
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
  options: { readonly reservedCriticalSlots?: number } = {},
): readonly ProfitOpportunity[] {
  const critical = items.filter((item) =>
    PERSONA_CRITICAL_OPPORTUNITY_IDS.has(item.id),
  );
  const rest = items.filter(
    (item) => !PERSONA_CRITICAL_OPPORTUNITY_IDS.has(item.id),
  );
  const requested =
    options.reservedCriticalSlots ?? PERSONA_CRITICAL_OPPORTUNITY_SLOTS;
  const reserved = Math.min(
    critical.length,
    Math.max(0, Math.min(requested, MAX_OBSERVED_OPPORTUNITIES)),
  );
  return [
    ...critical.slice(0, reserved),
    ...rest.slice(0, MAX_OBSERVED_OPPORTUNITIES - reserved),
  ];
}

export interface FullOpportunityRow {
  readonly id: string;
  readonly label: string;
  readonly tool: string;
  readonly requires: string;
  readonly enablingTool?: string;
  readonly available: boolean;
  readonly personaCritical: boolean;
}

// @lat: [[runner-scripts#Scripted runs and runners#Quality and disclosure helpers]]
export function fullOpportunityReport(
  state: FarmState,
  options: { readonly strictAvailability?: boolean } = {},
): readonly FullOpportunityRow[] {
  const availability = new Map(
    opportunityAvailabilityReport(state, options).map(
      (row) => [row.id, row.available] as const,
    ),
  );
  return PROFIT_OPPORTUNITIES.map((opportunity) => ({
    id: opportunity.id,
    label: opportunity.label,
    tool: opportunity.tool,
    requires: opportunity.requires,
    ...(opportunity.enablingTool === undefined
      ? {}
      : { enablingTool: opportunity.enablingTool }),
    available: availability.get(opportunity.id) ?? false,
    personaCritical: PERSONA_CRITICAL_OPPORTUNITY_IDS.has(opportunity.id),
  }));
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
    options.catalog === undefined
      ? 'catalog:none'
      : `catalog:${options.catalog.hash}`,
    options.includeYesterday === false ? 'yesterday:off' : 'yesterday:on',
    options.systemNames === undefined
      ? 'systems:auto'
      : `systems:${options.systemNames.join(',')}`,
    options.navCents === undefined ? 'nav:auto' : `nav:${options.navCents}`,
    rounds === undefined
      ? 'rounds:none'
      : `rounds:${rounds.used}:${rounds.left}:${rounds.max}:${rounds.phase}`,
    transcriptKey,
  ].join('|');
}

// @lat: [[livestock#Livestock and apiary#Poultry lifecycle and hatchery]]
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

import {
  type DelegationPolicyObservation,
  delegationPolicyObservations,
  OWNER_SPAN_OF_CONTROL,
  orgChart,
} from './delegation.ts';
import { ownerHoursForState } from './scheduler/capacity.ts';
import {
  AUTO_CANCEL_PAUSED_DAYS,
  isPaused,
  MACHINE_HOLD_DAYS,
  OVERDUE_BUMP_CAP,
  overdueDays,
  pausedDays,
  resumeWindowOpen,
} from './scheduler/carry-over.ts';
import type {
  WorkOrderCoverageNote,
  WorkOrderOperation,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import { forcedWindowDeadline, isBankrupt } from './scoring.ts';
import type { TaskKind } from './state/foundation-seams.ts';
import { terminalNavCents } from './state/nav.ts';
import type { EventState, FarmState, HerdState } from './state/types.ts';
import type { StandardSystemOptions } from './systems.ts';
import { standardSystemNames } from './systems.ts';
import type { TickSystemName } from './tick.ts';
import { ownerStatusPayload } from './wellbeing-system.ts';
import type { PerformanceTier } from './worker-performance.ts';

/** Structured field observation exchanged between observe callers. */
/**
 * Basis carried by every projected number the observation publishes (P-08-3).
 * This is the union of the literals already in use - `advisoryProjection`,
 * `settlementBasis`, forecast fields and persisted readouts - so a walker can
 * classify a value without inventing a second convention.
 */
export type ObservationBasis =
  | 'persisted-settlement-input'
  | 'persisted-state'
  | 'advisory-projection'
  | 'advisory-forecast';

// @lat: [[information-programs#Information, programs, and insurance#Sensors and subscriptions]]
/** Advisory projection tag: state-derived projection, never settlement input. */
export const ADVISORY_PROJECTION_BASIS = {
  basis: 'advisory-projection',
  settlementInput: false,
} as const;

/** Forecast tag: forecast-typed value, never settlement input. */
export const FORECAST_BASIS = {
  basis: FORECAST_ADVISORY_BASIS,
  settlementInput: false,
} as const;

/**
 * Distinct advisory label for projection-only fields spread into a field or
 * herd slice (F-01-01 High). `settlementInput: false` is asserted at the
 * observation boundary, so these fields cannot be mistaken for mutated state.
 */
export interface AdvisoryProjectionLabel {
  readonly basis: 'advisory-projection';
  readonly settlementInput: false;
  readonly projectedFields: readonly string[];
}

/**
 * One settlement-derived yield limiter in the field explain block: `magnitudePct`
 * is that factor's own loss share (factors multiply), `source` the producing helper.
 */
export interface FieldYieldLimiterObservation {
  readonly factor: string;
  readonly magnitudePct: number;
  readonly source: string;
  /** Degree-day bands are advisory only: they never settle a harvest. */
  readonly advisoryOnly?: true;
  /** The named pest profile is provisional (estimate/low) as well. */
  readonly provisional?: true;
}

/**
 * Bounded settlement-derived explain block on the field observation: harvest
 * inputs from the same helpers harvest completion calls. Observation-only.
 */
export interface FieldExplainObservation {
  readonly yieldLimiters: readonly FieldYieldLimiterObservation[];
  readonly qualitySplit: {
    /** Settled harvest moisture, same value the lot stores. */
    readonly moisturePct: number | null;
    /** Realized test weight, same value the lot stores. */
    readonly testWeight: number | null;
    /** Field-side harvest loss share (moisture + shatter); combine loss excluded. */
    readonly damagePct: number;
  };
  /**
   * Harvest quality haircut the engine applied: the value factor and the
   * weather/moisture inputs behind it, so the field card can show the haircut
   * rather than only a quality band.
   */
  readonly harvestHaircut?: {
    readonly valueFactor: number;
    readonly quantityFactor: number;
    readonly haircutPct: number;
    readonly grade?: string;
    readonly moisturePct?: number | null;
    readonly daysDelayed: number;
    readonly rainDamagePct?: number;
  };
  /** Harvest pollination factor as a percentage, when the crop is pollinated. */
  readonly pollinationPct?: number;
  /** Disease pressure behind the settlement yield factor, when it applies. */
  readonly disease?: {
    readonly pressurePct: number;
    readonly yieldFactor: number;
    readonly maxYieldLossPct?: number;
    readonly provisional?: true;
  };
  /** Field-side Fusarium/DON risk percent for barley, when the stand reports one. */
  readonly donRiskPct?: number;
  /** Per-field drydown series: today's moisture, equilibrium and safe band. */
  readonly drydown?: {
    readonly todayMoisturePct: number;
    readonly equilibriumPct: number;
    readonly drydownPctPerDay?: number;
    readonly safeStorageMinPct?: number;
    readonly safeStorageMaxPct?: number;
    readonly series: readonly {
      readonly dayOffset: number;
      readonly moisturePct: number;
    }[];
  };
}

/**
 * Advisory pest-profile readout on the field. A provisional profile is always
 * disclosed with `provisional: true` and `label`, so no surface can present an
 * estimate/low profile as calibrated settlement truth (P-02-5).
 */
export interface FieldPestPressureObservation {
  readonly profileId: string;
  readonly profileName: string;
  readonly kind: 'weed' | 'insect' | 'disease';
  readonly pressure: number;
  readonly actionThreshold: number;
  /** Break-even pressure where expected preventable loss covers treatment cost. */
  readonly economicThreshold?: number;
  readonly preventableLossCentsPerAcre?: number;
  readonly netBenefitCentsPerAcre?: number;
  readonly treatmentCostCentsPerAcre?: number;
  readonly cropValueCentsPerAcre?: number;
  readonly cropValueBasis?: 'catalog' | 'provisional_flat_proxy';
  readonly scoutingYearIndex?: number;
  readonly scoutingDay?: number;
  readonly scoutingAgeDays?: number;
  readonly degreeDayShare: number;
  readonly provisional: boolean;
  /** Present exactly when `provisional` is true. */
  readonly label?: 'provisional-advisory';
  readonly basis: 'advisory-projection';
  readonly settlementInput: false;
  readonly enablingTool: string;
}

/**
 * Persisted same-mode spray resistance and the last spray that moved it.
 * Purpose: a student who sprays can see the resistance record afterwards
 * instead of only meeting it as a hidden efficacy haircut (P-02-5).
 */
export interface FieldSprayResistanceObservation {
  readonly sameModeResistance: number;
  /** Distinct spray modes applied to the field, for the mode-rotation meter. */
  readonly distinctModes?: number;
  /** Consecutive completed passes of the last mode in this crop year. */
  readonly sameModeStreak?: number;
  /** Current factor for the last spray's mode. */
  readonly lastModeResistance?: number;
  /**
   * The engine's own next-pass preview: another full-rate pass of the same
   * mode with no tank-mix conflict (`resistanceFactorAfterSpray`).
   */
  readonly nextSameModeFactor?: number;
  readonly nextSameModeBasis?: string;
  /** Engine threshold at which the spray gate refuses another pass. */
  readonly resistanceGate?: number;
  /** True when the current persisted factor blocks a new same-mode spray. */
  readonly blocked?: boolean;
  /** True when the previewed next same-mode pass would hit the gate. */
  readonly nextSameModeBlocked?: boolean;
  readonly lastSpray: {
    readonly orderId: string;
    readonly productId: string;
    readonly modeOfAction: string;
    readonly yearIndex: number;
    readonly day: number;
  } | null;
  readonly basis: 'persisted-state';
  readonly settlementInput: true;
  readonly enablingTool: string;
}

// @lat: [[land-water#Land, leases, and water#Water rights]]
/**
 * Water service readout on one field: `flowPerHour` is an engine capacity, never a
 * UI sum, and `nextRejectionCode` is the gate's own first refusal.
 */
export interface FieldWaterServiceObservation {
  readonly sourceId: string;
  readonly kind: 'well' | 'surface' | 'reclaimed';
  /** Deliverable litres per hour from the engine capacity basis. */
  readonly flowPerHour: number;
  /** Annual right limit and remaining allocation, in megalitres. */
  readonly annualLimitMl?: number;
  readonly usedMl?: number;
  readonly remainingMl?: number;
  /** Daily deliverable depth at the drought-cut flow, in millimetres. */
  readonly dailyCapacityMm?: number;
  /** Engine tariff in cents per `tariffUnit`. */
  readonly tariffCentsPerUnit: number;
  readonly tariffUnit: 'ML';
  /** Drought pumping-energy uplift applied at full severity, in percent. */
  readonly droughtEnergyUpliftPct: number;
  /** Live multiplier for the active drought severity (1 when no drought). */
  readonly droughtEnergyUpliftFactor: number;
  readonly reliabilityPct: number;
  readonly curtailment: {
    /** Persisted right curtailment, when the right records one. */
    readonly rightPct: number | null;
    /** Priority-advisory curtailment risk in 0..1. */
    readonly advisoryRisk: number;
  };
  readonly status: 'ok' | 'curtailed' | 'blocked';
  readonly nextRejectionCode?: string;
  readonly nextRejectionReason?: string;
  /** Depth the rejection probe used, in millimetres. */
  readonly probeMm: number;
  readonly pivotUniformityPct: number | null;
  readonly pivotUniformityFactor: number;
  readonly pivotClogged: boolean;
  readonly droughtSeverity: number;
  readonly priorityYear: number | null;
  readonly expiresYearIndex: number | null;
  readonly basis: 'advisory-projection';
  readonly settlementInput: false;
  readonly enablingTool: string;
}

// @lat: [[crops#Crops and soil#Yield and harvest#Observation and advisory views]]
export interface FieldObservation {
  readonly id: string;
  /** Canonical player-facing field label projected server-side. */
  readonly displayName?: string;
  /**
   * Aggregated field-level risk & protection readout: same-mode spray
   * resistance and scouted pest pressure against the action threshold.
   */
  readonly fieldRisk?: {
    readonly resistanceRisk: {
      readonly sameModeResistance: number;
      readonly warn: boolean;
      readonly trip: boolean;
    };
    readonly thresholdStatus?: {
      readonly pressure: number;
      readonly threshold: number;
      readonly ratio: number;
      readonly status: 'above' | 'near' | 'below';
    };
  };
  /** Organic matter percent behind decay and hydraulic reads. */
  readonly organicMatterPct?: number;
  /** Identity of the crust-loss event: when, rain, count and cumulative loss. */
  readonly crustIncident?: {
    readonly lossPosted: boolean;
    readonly lastLossDay?: number;
    readonly lastLossYearIndex?: number;
    readonly lossCount: number;
    readonly lossPct: number;
    readonly rain48hMm: number;
  };
  /** Setback distances to water, wellhead and house the field persists. */
  readonly distanceToWaterM?: number;
  readonly distanceToWellM?: number;
  readonly distanceToHouseM?: number;
  /** Present only when fieldDecisionProjection contributed advisory fields. */
  readonly advisoryProjection?: AdvisoryProjectionLabel;
  readonly pestIncidentAdvisory?: {
    readonly lossPosted: boolean;
    readonly lastLossDay?: number;
    readonly lastLossAbsoluteDay?: number;
    readonly lossCount: number;
    readonly consecutiveDays: number;
  };
  /** Advisory pest profile with its provisional label; never settles. */
  readonly pestPressure?: FieldPestPressureObservation;
  /** Persisted herbicide carryover 0..1, its band word and decay horizon. */
  readonly herbicideCarryover?: number;
  readonly herbicideCarryoverBand?: 'clear' | 'low' | 'caution' | 'restricted';
  readonly herbicidePlantBackDays?: number;
  readonly herbicideDaysToSafe?: number;
  /** Day the last plant-back herbicide was applied, when the field records one. */
  readonly herbicideLastSprayDay?: number;
  readonly herbicideLastSprayYear?: number;
  readonly herbicideDaysSinceSpray?: number;
  /** Crop-bound protectant window with its opening, deadline and verdict. */
  readonly protectantWindow?: {
    readonly profileId: string;
    readonly windowStartDay: number;
    readonly deadlineDay: number;
    readonly status: 'upcoming' | 'open' | 'closed';
    readonly verdict: 'green' | 'amber' | 'red';
    readonly daysToOpen: number;
    readonly daysRemaining: number;
    readonly actionPressure: number;
    readonly enablingTool: string;
    readonly basis: 'advisory-projection';
    readonly settlementInput: false;
  };
  /** Persisted same-mode resistance feedback after a spray pass. */
  readonly sprayResistance?: FieldSprayResistanceObservation;
  /** Bounded settlement-derived explain block; observation-only. */
  readonly explain?: FieldExplainObservation;
  readonly acres: number;
  readonly trafficable: boolean;
  /** Tick of the agronomy pass that last wrote `trafficable`. */
  readonly trafficableSourceTick?: number;
  /** Published WFPS ceiling that closes trafficability. */
  readonly trafficabilityMaxWfps?: number;
  /** Published available-water fraction ceiling that closes trafficability. */
  readonly trafficabilityMaxWaterFraction?: number;
  /** Year/day/phase stamp of that same agronomy pass. */
  readonly trafficableAsOf?: string;
  /**
   * Field-local weather read: settled values beside the engine forecast.
   * Purpose: planting and other field decisions read the band, never a bare
   * point; the point fields above the band are its p50. Owner: engine/observe.ts.
   */
  readonly weatherOutlook?: {
    readonly fieldId: string;
    readonly day: number;
    readonly settled: {
      readonly tMinC: number;
      readonly tMaxC: number;
      readonly precipMm: number;
      readonly relativeHumidityPct: number;
    };
    readonly forecast: {
      readonly basis: 'advisory-forecast';
      readonly settlementInput: false;
      readonly tMinC: number;
      readonly tMaxC: number;
      readonly precipMm: number;
      readonly relativeHumidityPct: number;
      readonly band: PublishedForecastBandDay;
    };
    readonly enablingTool: string;
  };
  readonly soilWaterMm: number;
  readonly soilTemperatureC: number;
  readonly gddAccrued: number;
  readonly dayLengthHours?: number;
  readonly drainageRetention?: {
    readonly fraction: number;
    readonly basis: string;
    readonly enablingTool: string;
  };
  /** Next-season plow obligation persisted by crop operations. */
  readonly plowRequiredNext?: boolean;
  /** Advisory water-stress yield response (Ky) for the standing crop stage. */
  readonly waterStressKy?: number;
  readonly waterStressKyStageFallback?: boolean;
  readonly waterStressKyStage?: string;
  readonly effectiveDrainageMmPerDay?: number;
  readonly tileCapacityMmPerDay?: number;
  readonly latitudeDeg?: number;
  readonly baseTempC?: number;
  readonly upperTempC?: number;
  readonly vernalizationFraction?: number;
  readonly photoperiodFactor?: number;
  /** RMA final-planting day for the standing crop, when the profile names one. */
  readonly finalPlantingDay?: number;
  readonly standGddAccrued?: number;
  readonly gddFraction?: number;
  /** Wetness-shaped Sclerotinia pressure percent for host crops. */
  readonly sclerotiniaPressurePct?: number;
  /** Thermal-time demand curve: stage GDD thresholds and calibrated daily rate. */
  readonly gddCurve?: {
    readonly targetGdd: number;
    readonly accruedGdd: number;
    readonly dailyDemandGdd?: number;
    readonly currentStage?: string;
    readonly stages: readonly {
      readonly stage: string;
      readonly fraction: number;
      readonly gdd: number;
    }[];
  };
  readonly crop?: {
    readonly id: string;
    readonly stage: string;
    /** Catalog variety selected for the stand, when one was named. */
    readonly varietyId?: string;
  };
  readonly zones?: readonly {
    readonly id: string;
    readonly displayName?: string;
    readonly acres: number;
    /** Zone acres as a share of the whole field, in percent. */
    readonly weightSharePct?: number;
    readonly cropId?: string;
    readonly soilWaterMm?: number;
    readonly standStage?: string;
    readonly gddAccrued?: number;
    readonly gddTarget?: number;
    readonly status?: string;
    /** Persisted per-zone crop history, bounded to the most recent four seasons. */
    readonly history?: readonly {
      readonly cropId: string;
      readonly yearIndex: number;
      readonly yieldPerAcre?: number;
    }[];
  }[];
  readonly standAgeYears?: number;
  readonly standAgeFactor?: number;
  readonly expectedCutsPerYear?: number | null;
  readonly standLifeYears?: number | null;
  readonly cutIndex?: number;
  readonly forageStage?: string;
  /** Published catalogue harvest window for the standing crop. */
  readonly harvestWindow?: {
    readonly kind: string;
    readonly startMonth: number;
    readonly startDay: number;
    readonly endMonth: number;
    readonly endDay: number;
    /** Nested calendar window for consumers that read start/end month-day. */
    readonly window?: {
      readonly start: { readonly month: number; readonly day: number };
      readonly end: { readonly month: number; readonly day: number };
    };
    /** Catalogue year offset applied to the harvest window. */
    readonly yearOffset?: number;
    readonly enablingTool: string;
  };
  /** Catalogue year offset applied to the harvest window (root copy). */
  readonly yearOffset?: number;
  /** Cover-mix stand truth used for termination timing (biomass/N/deadline). */
  readonly coverMix?: {
    readonly forageKgHa: number;
    readonly stage: string;
    readonly gddAccrued: number;
    readonly gddTarget: number;
    readonly gddFraction: number;
    readonly seededYearIndex: number;
    readonly seededDay: number;
    readonly seedSet: boolean;
    readonly frostThresholdC: number;
    readonly frostRisk: boolean;
    readonly nextTool: string;
    readonly serviceCreditCents: number;
    readonly terminationWindow: {
      readonly season: string;
      readonly startDay: number;
      readonly endDay: number;
    };
  };
  readonly tillageSystem?: string;
  readonly compaction?: number;
  /** Engine compaction band, yield drag and last tillage pass. */
  readonly compactionProjection?: {
    readonly compaction: number;
    readonly band: 'low' | 'moderate' | 'high';
    readonly yieldFactor: number;
    readonly lastTillageYearIndex?: number;
    readonly lastTillageDay?: number;
    readonly basis: 'persisted-state';
    readonly settlementInput: true;
    readonly enablingTool: string;
  };
  readonly soilNitrateKgHa?: number;
  readonly soilAmmoniumKgHa?: number;
  readonly activeOrganicNKgHa?: number;
  readonly residueKgHa?: number;
  readonly amendmentCount?: number;
  /** Amendment drawer slice: dated applications, caps and the product catalog. */
  readonly amendmentProfile?: {
    readonly records: readonly {
      readonly id: string;
      readonly amendmentId: string;
      readonly name?: string;
      readonly uptakeFactor?: number;
      readonly waterHoldingUplift?: number;
      readonly nitrogenCreditKgHa?: number;
      readonly appliedYearIndex: number;
      readonly appliedDay: number;
      readonly durationDays: number;
      readonly elapsedDays: number;
      readonly remainingDays: number;
      readonly active: boolean;
      readonly overApplicationPenaltyCents?: number;
    }[];
    readonly slotsUsed: number;
    readonly slotsCap: number;
    readonly uptakeFactor: number;
    readonly uptakeCap: number;
    readonly waterFactor: number;
    readonly nitrogenCreditKgHa: number;
    readonly maxActivePerId: number;
    readonly penaltyCentsPerAcre: number;
    readonly profiles: readonly {
      readonly id: string;
      readonly name: string;
      readonly costCentsPerAcre: number;
      readonly uptakeFactor: number;
      readonly waterHoldingUplift: number;
      readonly nitrogenCreditKgHa: number;
      readonly persistenceDays: number;
    }[];
  };
  readonly intercropCompanion?: string;
  readonly soilClass?: string;
  readonly stoneLoad?: number;
  readonly stoneCeiling?: number;
  readonly stoneBruiseRiskPct?: number;
  readonly stoneAfterPick?: number;
  readonly stoneBruiseRiskAfterPickPct?: number;
  /**
   * Earliest safe replant window persisted by the last crop-protection pass.
   * Purpose: the pest plan can name the date instead of guessing it; absent
   * stamps stay undefined rather than becoming a zero-day window.
   */
  readonly plantBackUntilDay?: number;
  readonly plantBackUntilYear?: number;
  /** Whole days from today to the persisted replant window; null without one. */
  readonly plantBackDaysRemaining?: number | null;
  readonly waterFilledPoreSpace?: number;
  readonly pondDepthMm?: number;
  readonly runoffPKgHa?: number;
  readonly runoffKKgHa?: number;
  readonly soilLostKgHa?: number;
  readonly standSoilLostKgHa?: number;
  readonly fieldErosionLossKgHa?: number;
  readonly leachingKgHa?: number;
  readonly pondedMm?: number;
  readonly evidenceStatus?: EvidenceStatus;
  /** Per-property evidence for the texture-derived soil-water constants. */
  readonly soilEvidence?: {
    readonly fieldCapacityMm: EvidenceStatus;
    readonly wiltingPointMm: EvidenceStatus;
    readonly hydraulicConductivityMmPerHour: EvidenceStatus;
    readonly infiltrationCapacityMmPerHour: EvidenceStatus;
  };
  readonly soilClassMultiplier?: number;
  readonly trafficabilityReason?: string;
  /** Latest purchased imagery reading for the field, with its freshness and advice. */
  readonly imagery?: {
    readonly orderId: string;
    readonly productId: string;
    readonly orderedYearIndex: number;
    readonly orderedDay: number;
    readonly validUntilDay: number;
    readonly validUntilYearIndex?: number;
    readonly confidence: number;
    readonly fresh: boolean;
    readonly daysToExpiry: number;
    readonly nitrogenFactor: number;
    readonly irrigationFactor: number;
    readonly enablingTool: string;
  };
  /** Stage band and bounded pressure for the weed decision (no hidden seedbank). */
  readonly weedStage?: string;
  readonly weedPressure?: number;
  /** Latest persisted scouting record, so staleness can be judged. */
  readonly lastScouting?: {
    readonly yearIndex: number;
    readonly day: number;
    readonly focus?: string;
    readonly pressure: number;
    readonly uncertainty: number;
    readonly source: string;
    readonly ageDays: number;
  } | null;
  readonly rowCrop?: boolean;
  readonly rowSpacingM?: number;
  readonly hoeInjuryRisk?: number;
  readonly weedControl?: {
    readonly nextEnablingTool: string;
    readonly activationTool: string;
  };
  /**
   * Bounded orchard/vineyard block view, including the next care tool and the
   * bearing gate: `yearsToBearing` against `horizonYears`, so a student can
   * see whether the run reaches the first harvest (P-02-6).
   */
  readonly perennialBlock?: {
    readonly cropId: string;
    readonly ageYears: number;
    readonly yearsToBearing: number;
    /** Crop year the block first bears fruit. */
    readonly bearingYearIndex?: number;
    readonly nextHarvestYearIndex: number;
    readonly horizonYears: number;
    readonly bearsWithinHorizon: boolean;
    readonly cropLoadPct: number;
    /** Engine target the thin decision is scored against. */
    readonly targetCropLoadPct: number;
    readonly trainingSystem: string;
    /** Yield multiplier the engine applies for the elected training system. */
    readonly trainingSystemYieldFactor?: number;
    /** Published dormancy-breaking chill requirement for this crop profile. */
    readonly chillRequiredHours: number;
    /** Chilling hours accumulated in the current dormant season. */
    readonly chillAccumulatedHours?: number;
    /** True only once the engine's harvest bearing gate would admit a crop. */
    readonly bearing?: boolean;
    /** Undepreciated establishment cost carried as a NAV-bearing asset, cents. */
    readonly netBookValueCents?: number;
    /** Resale value of the block structure, cents. */
    readonly structureValueCents?: number;
    /** True when the bearing year, yield and price are plan estimates. */
    readonly provisional?: boolean;
    /** Constant id of the provisional estimate, for the disclosure text. */
    readonly provisionalConstantId?: string;
    /** Haircut the engine applies to the provisional value, percent. */
    readonly provisionalHaircutPct?: number;
    /** Plain-language limitation of the provisional profile. */
    readonly provisionalLimitation?: string;
    readonly standHealthPct: number;
    readonly diseasePressurePct: number;
    readonly frostInjuryPct: number;
    readonly lastPruneYearIndex: number | null;
    readonly lastThinYearIndex: number | null;
    /** Biennial over-crop penalty, percent of the following year's yield. */
    readonly biennialStrengthPct: number;
    /** Dormant prune window, inclusive crop-year days. */
    readonly pruneStartDay: number;
    readonly pruneEndDay: number;
    /** True while today falls inside the dormant prune window. */
    readonly pruneWindowOpen: boolean;
    /** First day the next prune window is open; null while it is open now. */
    readonly pruneNextOpenDay: number | null;
    /** Crop-year index the next prune window opens in. */
    readonly pruneNextOpenYearIndex: number;
    /** True until the block has been pruned for the current dormant season. */
    readonly pruneDue: boolean;
    /** Fruit-thinning window, inclusive crop-year days. */
    readonly thinStartDay: number;
    readonly thinEndDay: number;
    /** True while today falls inside the fruit-thinning window. */
    readonly thinWindowOpen: boolean;
    /** First day the next thin window is open; null while it is open now. */
    readonly thinNextOpenDay: number | null;
    /** Crop-year index the next thin window opens in. */
    readonly thinNextOpenYearIndex: number;
    /** True until the block has been thinned for the current crop year. */
    readonly thinDue: boolean;
    /** Per-acre establishment cost from the crop profile, cents. */
    readonly establishmentCostCentsPerAcre: number;
    /** Bearing-year gross revenue per acre at profile yield and price, cents. */
    readonly bearingGrossRevenueCentsPerAcre: number;
    /** Years of bearing-year gross revenue to repay establishment cost. */
    readonly paybackYears: number;
    /** Whether payback lands after the scored run horizon. */
    readonly paybackBeyondHorizon: boolean;
    /** Salvage, NAV basis and haircut a block removal would settle. */
    readonly removal?: {
      readonly structureId: string;
      readonly salvageValueCents: number;
      readonly salvageBasis: 'structure-resale';
      readonly navBasisCents: number;
      readonly removalHaircutCents: number;
      readonly sameYearRemovalChargeCents: number;
    };
    readonly enablingTool: string;
    readonly basis: 'advisory-projection';
    readonly settlementInput: false;
    readonly projectedFields: readonly string[];
  };
  /**
   * Noisy wildlife scouting estimate with its age (B779): advisory reading,
   * never a settlement input; stale records publish null pressure.
   */
  readonly wildlifeObservation?: {
    readonly pressure: number | null;
    readonly observationAgeDays: number | null;
    /** Freshness confidence derived from the observation age, percent. */
    readonly confidencePct: number | null;
    readonly stale: boolean;
    /** Bird-exposure share the harvest lot persists as `birdDamagePct`. */
    readonly birdDamagePct?: number;
    /** Sunflower bird-exposure band, start day and loss-to-date read. */
    readonly birdExposure?: {
      readonly damagePct: number;
      readonly maxPct: number;
      readonly ratePctPerDay: number;
      readonly daysPastMaturity: number;
      readonly exposureStartDay: number;
      readonly band: 'low' | 'moderate' | 'high';
      readonly enablingTool: string;
    };
    /** Per-species fresh pressure, vulnerability window and remaining control. */
    readonly species?: readonly {
      readonly id: string;
      readonly name: string;
      readonly pressure: number | null;
      readonly vulnerableToday: boolean;
      readonly vulnerableFromDay: number;
      readonly vulnerableToDay: number;
      readonly peakDay: number;
      readonly daysUntilWindow: number;
      readonly daysLeftInWindow: number;
      readonly daysUntilPeak: number;
      readonly exposureDays: number;
      readonly damageRemaining: number;
      /** The named control whose cost prices this species' economic threshold. */
      readonly threshold: {
        readonly pressure: number;
        readonly controlId: string | null;
        readonly controlName: string | null;
        readonly controlCostCentsPerAcre: number | null;
        readonly controlEfficacyPct: number | null;
        readonly controlTargetsOnlySpecies: boolean;
      };
    }[];
    /** Installed controls with decayed efficacy, expiry and habituation. */
    readonly controls?: readonly {
      readonly id: string;
      readonly controlId: string;
      readonly name: string;
      readonly targetIds: readonly string[];
      readonly efficacy: number;
      readonly elapsedDays: number;
      readonly persistenceDays: number;
      readonly daysRemaining: number;
      readonly habituationPerDay: number;
      readonly expired: boolean;
      /** Field the control was installed on, so per-field caps can be read. */
      readonly fieldId?: string;
    }[];
    /** Whole-field yield multiplier when the observation seed is known. */
    readonly fieldFactor?: number;
    readonly basis: 'advisory-projection';
    readonly settlementInput: false;
    readonly enablingTool: string;
  };
  readonly limeStatus?: string;
  readonly tileInstalled?: boolean;
  /** Cost and capacity preview for a field with no tile yet. */
  readonly tileInstallPreview?: {
    readonly costCents: number;
    readonly drainageCoefficientMmPerDay: number;
    readonly enablingTool: string;
  };
  readonly tileBlowout?: boolean;
  readonly tileConditionPct?: number;
  readonly effectiveDrainageMmPerDay?: number;
  readonly waterwayConditionPct?: number;
  readonly outletBlocked?: boolean;
  readonly outletControl?: 'free' | 'controlled';
  readonly rainMmLast24h?: number;
  readonly rainMmLast48h?: number;
  readonly seasonPrecipMm?: number;
  readonly seasonAnchorGapMm?: number;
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
  /** Hail damage band word derived from the persisted damage percentage. */
  readonly hailDamageBand?: 'none' | 'light' | 'moderate' | 'severe';
  readonly frostDamagePct?: number;
  readonly floweringHotDays?: number;
  readonly predictedFloweringDay?: number;
  /** Pivot nozzle uniformity and its irrigation factor when a pivot exists. */
  readonly pivotUniformityPct?: number;
  readonly pivotUniformityFactor?: number;
  readonly pivotClogged?: boolean;
  /** Day the irrigation pipe burst is repaired through, with the remaining clock. */
  readonly burstUntilDay?: number;
  readonly burstRepairDaysRemaining?: number;
  readonly burstRepairEnablingTool?: string;
  /** Projected maturity vs the published frost calendar (advisory). */
  readonly frostEscape?: {
    readonly predictedMaturityDay: number;
    readonly frostDay: number;
    readonly frostEscapeMarginDays: number;
    readonly frostRisk: boolean;
    readonly basis: string;
    readonly settlementInput: boolean;
  };
  /** Light pollination dependence at flowering (SB-04): realized factor and hive need. */
  readonly pollination?: {
    readonly factor: number;
    readonly shortfallPct: number;
    readonly requiredHivesPerAcre: number;
    readonly bloomSprayHiveRisk: boolean;
    readonly enablingTool: string;
  };
  /**
   * Pre-flowering pollination plan for a pollinated crop: hive need, the
   * predicted flowering day and the hives already available, so the hive
   * decision is not made only after flowering starts.
   */
  readonly pollinationPlan?: {
    readonly stage: string;
    readonly requiredHivesPerAcre: number;
    readonly effectiveHives: number;
    readonly hivesShort: number;
    readonly predictedFloweringDay: number | null;
    readonly predictedFloweringYearIndex: number | null;
    readonly bloomSprayHiveRisk: boolean;
    readonly enablingTool: string;
  };
  readonly waterStressKyStage?: string;
  readonly waterStressKy?: number;
  readonly kyStageFallback?: boolean;
  readonly etDeficitFactor?: number;
  readonly etDemandMm?: number;
  readonly etActualMm?: number | null;
  readonly etPotentialMm?: number;
  readonly etDeficitMm?: number | null;
  readonly hailReplantRecommended?: boolean;
  readonly flowerCutting?: {
    readonly cutsThisYear: number;
    readonly expectedCutsPerYear: number;
    readonly gddToNextCut: number;
    readonly enablingTool: string;
  };
  readonly ph?: number;
  readonly limeStale?: boolean;
  /**
   * Lime advisory from the engine's recommendation curve and lime response:
   * target band, verdict, tons per acre and the expected pH step at that rate.
   * Advisory only; `apply_lime` remains the booking and settlement authority.
   */
  readonly limeAdvice?: {
    readonly ph: number;
    readonly targetPh: number;
    readonly optimalBand: { readonly min: number; readonly max: number };
    readonly status: 'acidic' | 'in-band' | 'at-ceiling';
    readonly tonsPerAcre: number;
    readonly totalTons: number;
    readonly expectedPh: number;
    readonly expectedPhDelta: number;
    readonly basis: 'advisory-projection';
    readonly settlementInput: false;
    readonly enablingTool: string;
  };
  /** Active beneficial releases with the settlement suppression factor. */
  readonly beneficialReleases?: readonly {
    readonly id: string;
    readonly beneficialId: string;
    readonly targetPestIds: readonly string[];
    readonly targetKind: 'pest' | 'disease';
    readonly daysRemaining: number;
    readonly untilDay: number;
    readonly windowTruncated: boolean;
    readonly suppression: number;
    readonly provenanceId: string | null;
    readonly provisional: boolean;
    readonly consumedLotId: string | null;
    readonly enablingTool: string;
  }[];
  /** Per-field active-release cap accounting for the beneficial desk. */
  readonly beneficialCap?: {
    readonly active: number;
    readonly max: number;
    readonly remaining: number;
  };
  /** Per-field eligibility per beneficial id with the refusal reason. */
  readonly beneficialEligibility?: readonly {
    readonly beneficialId: string;
    readonly eligible: boolean;
    readonly reason?: string;
    readonly cropId?: string;
  }[];
  /** Strongest active release on the field, when any release is active. */
  readonly strongestBeneficialRelease?: {
    readonly id: string;
    readonly beneficialId: string;
    readonly efficacy: number;
    readonly targetPestIds: readonly string[];
  };
  readonly waterBudget?: {
    readonly rightsMl: number;
    readonly usedMl: number;
    readonly remainingLitres: number;
    readonly wellCapacityLpm: number;
    /** Well capacity after condition and the active drought cut, LPM. */
    readonly droughtAdjustedWellCapacityLpm: number;
    readonly lastIrrigationDay: number | null;
    readonly irrigationWindowAdvice: object | null;
    readonly droughtSeverity: number;
    readonly sources: readonly {
      readonly id: string;
      readonly sourceType: string;
      readonly reliabilityPct: number;
      readonly availabilityFactor: number;
      readonly reliableFlowLpm: number;
      readonly costCentsPerMl: number;
      /** Settled tariff including pump efficiency and the drought uplift. */
      readonly settledCostCentsPerMl: number;
      readonly recommended: boolean;
    }[];
    /** Settled irrigation this crop year on this field, from the engine events. */
    readonly irrigation?: {
      readonly events: number;
      readonly volumeMl: number;
      readonly energyKwh: number;
      readonly costCents: number;
      readonly last?: {
        readonly day: number;
        readonly volumeMl: number;
        readonly energyKwh: number;
        readonly costCents: number;
        readonly wastedWaterMm?: number;
      };
    };
    readonly enablingTool: string;
  };
  /** Water service status: one engine-derived block, read-only (P-05-3). */
  readonly waterService?: FieldWaterServiceObservation;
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
    readonly leachingKgHa: number;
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
    readonly targetHumidityPct?: number;
    readonly degreeHours?: number;
    readonly stickyCount?: number;
    readonly beneficialReleases?: number;
    readonly diseaseFactor?: number;
    readonly enablingTool?: string;
  };
  readonly sprayStop?: {
    readonly workWindowStatus: string;
    readonly workWindowCode: string;
    readonly enablingTool: string;
    /** Tomorrow's engine forecast published as bands (P-02-3). */
    readonly forecastBand?: PublishedForecastBandDay;
    /** Drift-exposure band with the label buffer the crop's products require. */
    readonly driftBand?: {
      readonly risk: number;
      readonly tolerance: number;
      readonly band: 'low' | 'moderate' | 'high';
      readonly requiredBufferM: number;
    };
    readonly driftDecision?: {
      readonly proceed: boolean;
      readonly code: string;
      readonly risk: number;
      readonly tolerance: number;
    };
  };
}
/** One poultry lifecycle batch as published in the herd detail projection. */
export interface PoultryBatchView {
  readonly id: string;
  readonly kind: 'layers' | 'broilers';
  readonly phase: 'incubating' | 'rearing' | 'laying' | 'finish';
  readonly eggsSet: number;
  readonly hatched: number;
  readonly birdCount: number;
  readonly setYearIndex?: number;
  readonly setDay?: number;
  readonly hatchYearIndex?: number;
  readonly hatchDay?: number;
  readonly placementYearIndex?: number;
  readonly placementDay?: number;
  readonly photoperiodHours?: number;
  readonly moltYearIndex?: number;
  readonly moltDay?: number;
  readonly shellQualityPct?: number;
}

// @lat: [[livestock#Livestock and apiary#Herds#Herd detail and withdrawal chain]]
/** Named herd observation variant used across observe. */
export type HerdObservation = Simplify<
  Pick<HerdState, 'id' | 'speciesId' | 'head'> &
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
      /** Temperature ceiling (C) where heat intake/fertility penalties max out. */
      readonly heatCeilingC?: number;
      readonly heatFertilityCeilingC?: number;
      readonly frozenFraction?: number;
      readonly drinkableWaterL?: number;
      readonly drinkableSharePct?: number;
      readonly heaterEffective?: boolean;
      /** Ventilation hours delivered, so heat mitigation is not just a threshold. */
      readonly ventilationAirflowHours?: number;
      readonly newbornHead?: number;
      readonly beddingDry?: boolean;
      readonly beddingStale?: boolean;
      readonly coldWetRisk?: boolean;
      readonly coldWetExposure?: boolean;
      readonly newbornColdWetRisk?: boolean;
      readonly creepZoneWarmed?: boolean;
      readonly creepAdequate?: boolean;
      readonly coolerWorking?: boolean;
      readonly coolerCapacityCPerTick?: number;
      /** Engine bulk-tank temperature bands: target, safe max and full dump. */
      readonly tankTargetC?: number;
      readonly tankSafeMaxC?: number;
      readonly tankFullDumpC?: number;
      readonly dumpShare?: number;
      /** Feedlot pen condition band from the same helper the nightly gain uses. */
      readonly penConditionBand?: 'clean' | 'wet' | 'muddy' | 'frozen';
      /** Barn ammonia in ppm for a feedlot, from ammoniaPpmForHerd. */
      readonly ammoniaPpm?: number;
      /** Dam-side calving risk for a bred herd, from the same helper get_herd_status uses. */
      readonly dystociaRisk?: {
        readonly sireWeightKnown: boolean;
        readonly severity: 'routine' | 'watch' | 'severe';
        readonly score: number;
        readonly reasons: readonly string[];
      };
      /** Newborn colostrum window and feeding counts, from colostrumStatus. */
      readonly colostrum?: {
        readonly windowOpen: boolean;
        readonly windowHoursLeft?: number | null;
        readonly reading?: 'adequate' | 'partial' | 'missed' | null;
        readonly reserveL: number;
        readonly calvesFed: number;
        readonly calvesMissed: number;
        readonly newborns: number;
        readonly ageDays: number | null;
      };
      readonly predationRiskBand?: string;
      /** Paddock the herd stands in and the parasite readout for it. */
      readonly paddockId?: string;
      readonly lastGrazeDay?: number;
      readonly lastGrazeYearIndex?: number;
      readonly daysSinceGraze?: number;
      readonly paddockParasiteLoad?: number;
      readonly paddockParasiteDaysToClean?: number;
      readonly paddockParasiteBand?: 'clean' | 'low' | 'moderate' | 'high';
      readonly predationProtectionPct?: number;
      readonly predationRecoverySteps?: readonly string[];
      readonly daysToPeak?: number;
      readonly historicalEvents?: number;
      readonly droughtForageFactor?: number;
      readonly processorPickupRisk?: string;
      readonly flyRiskBand?: string;
      /** Bounded 0..3 lameness score from the husbandry helper. */
      readonly lamenessScore?: number;
      readonly lamenessBand?: 'clear' | 'watch' | 'cull';
      readonly silageDaysRemaining?: number;
      readonly coverDaysRemaining?: number;
      readonly welfare?: {
        readonly score: number;
        readonly band: string;
        readonly premiumMultiplier: number;
        readonly eligible: boolean;
        readonly basis?: string;
        /** Component scores behind the band, from the one welfare report. */
        readonly components?: {
          readonly space?: number;
          readonly housing?: number;
          readonly health?: number;
          readonly bedding?: number;
          readonly scc?: number;
          readonly care?: number;
          readonly procedure?: number;
          readonly facility?: number;
        };
        readonly issues?: readonly string[];
      };
      readonly genetics?: {
        readonly activeRecords: number;
        readonly sireRecords: number;
        readonly damRecords: number;
      };
      readonly nutrition?: {
        readonly conditionScore: number | null;
        readonly conditionTrendFalling?: boolean;
        readonly basis?: string;
        readonly feedDaysRemaining: number;
        readonly waterDaysRemaining: number;
        readonly frozenWaterFraction: number;
        readonly feedShare?: number;
        readonly waterShare?: number;
        readonly hungerTier?: string;
        readonly thirstTier?: string;
        readonly readyForMarket: boolean | null;
      };
      /** Cold/wet newborn read: cohort head, bedding age and condition trend. */
      readonly newbornCare?: {
        readonly cohortHead: number;
        readonly beddingAgeDays: number | null;
        readonly beddingDry: boolean | null;
        readonly shelterKind: string | null;
        readonly creepZoneWarmed?: boolean | null;
        readonly conditionTrendFalling: boolean;
        readonly basis?: string;
        readonly enablingTool: string;
      };
      readonly mineral?: {
        readonly deficiencyFlags: readonly string[];
        readonly copperBand: string;
        /** Bounded copper safety projection; every value is engine-computed. */
        readonly copper?: {
          readonly speciesId: string;
          readonly sensitive: boolean;
          readonly toxicMgPerHead: number | null;
          readonly copperMgPerKg: number;
          readonly mineralInventoryKg: number;
          readonly dailyNeedKg: number;
          readonly doseMgPerHead: number;
          readonly severityPct: number;
          readonly marginMgPerHead: number | null;
          readonly recommendedProductId: string | null;
          readonly provisional: boolean;
          readonly note: string;
          readonly withdrawal: {
            readonly active: boolean;
            readonly copperCause: boolean;
            readonly ticksRemaining: number;
            readonly daysRemaining: number;
            readonly untilYearIndex: number;
            readonly untilDay: number;
          };
          readonly saleGate: {
            readonly allowed: boolean;
            readonly code: string;
            readonly attributionCapped: boolean;
            readonly attributionCapHead: number;
          };
        };
      };
      /**
       * Recorded ration readout: completeness against the species card, the
       * switch clock and feed cover. Present only once a ration is fed.
       */
      readonly ration?: {
        readonly rationId?: string;
        readonly phase?: string;
        readonly components: readonly string[];
        readonly missing: readonly string[];
        readonly complete: boolean;
        readonly completeness: number;
        readonly substituteOnly: boolean;
        readonly outputMultiplier: number;
        readonly code?: string;
        readonly forbidden?: readonly string[];
        readonly rationOutputDebitPct?: number;
        readonly bunkCmPerHead?: number;
        readonly feedDaysRemaining: number;
        readonly feedValueCentsPerKg: number;
        readonly switchPenalty?: {
          readonly active: boolean;
          readonly daysOnRation: number;
          readonly daysLeft: number;
          readonly endsYearIndex: number;
          readonly endsDay: number;
          readonly healthPenaltyPerDay: number;
        };
      };
      readonly withdrawal?: {
        readonly ticksRemaining: number;
        readonly blocked: boolean;
        /** Treatment owning the longest outstanding clock (sale-gate cause). */
        readonly treatmentId?: string | null;
        readonly product?: string | null;
        readonly startedTick?: number;
        readonly withdrawalUntilTick?: number;
        readonly daysRemaining?: number;
      };
      /** Every active treatment clock for this herd, longest remainder first. */
      readonly withdrawalClocks?: readonly {
        readonly treatmentId: string;
        readonly product: string;
        readonly startedTick: number;
        readonly withdrawalUntilTick: number;
        readonly ticksRemaining: number;
        readonly daysRemaining: number;
        readonly animalIds?: readonly string[];
      }[];
      /** Housing head capacity, or the published species cap when unassigned. */
      readonly capacityHead?: number;
      /** Poultry lifecycle batches; present only for a registered flock. */
      readonly poultryBatches?: readonly PoultryBatchView[];
      readonly standstill?: {
        readonly daysRemaining: number;
        readonly quarantined: boolean;
      };
      /** Persisted outbreak driver read beside the sale/cull surface. */
      readonly outbreak?: {
        readonly pathogen: string;
        readonly severity: number;
        readonly daysRemaining: number;
        readonly quarantined: boolean;
        readonly withinHerdPrevalencePct: number | null;
        readonly basis?: string;
        readonly enablingTool: string;
      };
      /** Recent predation records naming the predator and head lost. */
      readonly recentPredationEvents?: readonly {
        readonly id: string;
        readonly predatorId: string;
        readonly kind: string;
        readonly head: number;
        readonly day: number;
        readonly ageDays: number;
      }[];
      /** Poultry egg-lay readout; present only for a layer or broiler flock. */
      readonly eggLay?: {
        readonly uncollectedEggs: number;
        /** Count unit and the unit the eggs actually sell in. */
        readonly unit?: 'egg';
        readonly saleUnit?: 'dozen';
        readonly layingHead: number;
        readonly layMultiplier: number;
        readonly enablingTool: string;
        readonly enablingId: string;
        readonly data: {
          readonly choreId: string;
          readonly action: string;
        };
      };
      /** Brooder reading for a poultry flock, from assessBrooder. */
      readonly brooder?: {
        readonly tempC: number;
        readonly targetC: number;
        readonly code: 'BROODER_COLD' | 'BROODER_OK' | 'BROODER_HOT';
        readonly healthPenalty: number;
        readonly note: string;
      };
      /** Poultry floor litter condition; below the low band costs health. */
      readonly litterConditionPct?: number;
      /** Poultry flock program readout; present only for a layer or broiler flock. */
      readonly flock?: {
        readonly registered: boolean;
        readonly photoperiodHours: number;
        /** Photoperiod at which the lay curve flattens (engine stimulatory point). */
        readonly stimulatoryHours?: number;
        readonly daysToMolt: number | null;
        readonly moltRecoveryRemaining: number;
        readonly enablingTool: string;
      };
      /**
       * Milk components from the last dairy test; present only once tested.
       * Each member copies the persisted herd field, never a derived grade.
       */
      readonly milk?: {
        readonly fatPct?: number;
        readonly proteinPct?: number;
        readonly testedYearIndex?: number;
        readonly testedDay?: number;
      };
      /**
       * Dairy milk hold dated at the current tick, present for every dairy herd
       * so a clear hold is a published false rather than a missing field.
       */
      readonly milkHold?: {
        readonly active: boolean;
        readonly untilTick: number | null;
        readonly remainingTicks: number;
        readonly daysRemaining: number;
      };
      /**
       * Wool clip grade and fleece age, present only for sheep. The grade is the
       * clip grader's own band; the age is days since the recorded shearing.
       */
      readonly wool?: {
        readonly grade: 'A' | 'B' | 'C';
        readonly daysSinceShear: number | null;
        readonly clipTakenThisYear: boolean;
        /** Clip weight and its provisional per-lb price/value. */
        readonly clipLb?: number;
        readonly priceCentsPerLb?: number;
        readonly clipValueCents?: number;
      };
      /**
       * Most recent movement record and its certificate id, when the herd has
       * moved. Status is 'on_file' when a certificate id was minted.
       */
      readonly movementCertificate?: {
        readonly movementId: string;
        readonly kind: string;
        readonly head: number;
        readonly certificateId?: string;
        readonly hasCertificate: boolean;
        readonly premisesId?: string;
        readonly counterpartyId?: string;
        readonly yearIndex: number;
        readonly day: number;
        readonly daysSince: number;
      };
      /** Present only when herdDecisionProjection contributed advisory fields. */
      readonly advisoryProjection?: AdvisoryProjectionLabel;
      /**
       * Typed herd detail projection for the animals desk (P-04-1). Every field
       * is a subset of this same observation, so it never adds engine truth.
       */
      readonly detail?: HerdDetailView;
    }
>;

/**
 * Typed herd detail projection: every member is picked from {@link HerdObservation},
 * so it can only publish fields the observation already carries.
 */
export type HerdDetailView = Pick<
  HerdObservation,
  | 'id'
  | 'speciesId'
  | 'head'
  | 'healthPct'
  | 'feedReserveKg'
  | 'productUnits'
  | 'beddingDry'
  | 'heatDanger'
  | 'welfare'
  | 'breeding'
  | 'calvingDue'
  | 'withdrawal'
  | 'withdrawalClocks'
  | 'capacityHead'
  | 'poultryBatches'
  | 'standstill'
  | 'mineral'
  | 'ration'
  | 'nutrition'
  | 'eggLay'
  | 'flock'
  | 'milk'
  | 'milkHold'
  | 'processorPickupRisk'
  | 'wool'
>;
/** Compact colony-condition view for apiary-only decision making. */
export interface ApiaryObservation {
  readonly colonyId: string;
  readonly healthPct: number;
  readonly population: number;
  readonly honeyKg: number;
  /** Persisted hive asset value for hive-level economics. */
  readonly hiveValueCents?: number;
  readonly miteLevel: number;
  readonly queenStatus: string | null;
  readonly feedEtaTicks: number | null;
  readonly withdrawalActive: boolean;
  readonly buyerStanding: string | null;
  readonly placement: string | null;
  /** Landscape-resolved hive site kind and its siting hazard code. */
  readonly siteKind?: string;
  readonly sitingCode?: string;
  readonly sitingLandscapeBasis?: string;
  readonly inBloom: boolean;
  /** Field this colony is credited to by an apiary seam, when one exists. */
  readonly creditedBlockId?: string | null;
  /** True when an active pollination contract rents this colony onto its block. */
  readonly rentedForPollination?: boolean;
  /** Field the colony's active pollinator notice covers, when seamed. */
  readonly noticeFieldId?: string;
  /** True when a live beekeeper notice covers the colony's linked field. */
  readonly pollinatorNoticeActive?: boolean;
  /** Remaining notice validity in days; null when no notice is active. */
  readonly noticeDaysRemaining?: number | null;
  /** True while a spray order is active on the linked field (or anywhere). */
  readonly sprayInFlight?: boolean;
  /** Gate breakdown behind the published forage index. */
  readonly forageGates?: {
    readonly temperature: number;
    readonly wind: number;
    readonly rain: number;
    readonly frost: number;
    readonly bloom: number;
    readonly smoke: number;
    readonly drought: number;
    readonly grounded: boolean;
  };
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
  /** Colony water reserve, draw, capacity, cover and refill cost per hive. */
  readonly waterL?: number;
  readonly waterStressed?: boolean;
  readonly waterCapacityL?: number;
  readonly waterDrawLPerDay?: number;
  readonly waterCoverDays?: number;
  readonly waterHaulCostCents?: number;
  readonly bloomOverlapDays?: number;
  readonly deliveryBasis?: string;
  /** Pollination contract terms for this colony; the live accepted one wins. */
  readonly contractId?: string;
  readonly contractStatus?: 'accepted' | 'settled';
  readonly contractDirection?: 'rent-in' | 'rent-out' | 'internal' | null;
  readonly contractFieldId?: string;
  readonly contractCropId?: string;
  readonly contractedAcres?: number;
  readonly requiredHives?: number;
  readonly coverageShortfall?: number;
  readonly feeCentsPerHive?: number;
  readonly settlementCents?: number;
  readonly feeFactor?: number;
  readonly coverageFactor?: number;
  readonly settlementFloorApplied?: boolean;
  readonly pollinationDelivered?: boolean;
  readonly settlementRisk?: string;
  /** Days until an accepted contract's end day; absent once it is not accepted. */
  readonly contractDaysRemaining?: number;
  /** True when an accepted contract is past its end day and awaits Night. */
  readonly contractSettlementDue?: boolean;
  readonly contractSettlementNotice?: string;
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
    /** Tick the mite treatment that started this withdrawal began. */
    readonly treatmentStartedAtTick?: number;
  };
  /**
   * Persisted apiary taint readout, separate from the hold countdown (A20).
   * Distinct id `apiary_taint:{colony}:{grade}` with the
   * `get_food_safety_status` read tool; never shares an id with the hold.
   */
  readonly taintReadout?: {
    readonly id: string;
    readonly grade: string | null;
    readonly basis: 'persisted-state';
    readonly settlementInput: boolean;
    readonly enablingTool: string;
  };
  /**
   * Persisted honey-lot hold countdown in ticks, separate from taint (A20).
   * Distinct id `apiary_hold:{colony}:{tick}` with the `get_apiary_quality`
   * read tool; derived only from `honeyLotHoldUntilTick` state.
   */
  readonly holdCountdown?: {
    readonly id: string;
    readonly holdUntilTick: number | null;
    readonly ticksRemaining: number | null;
    readonly basis: 'persisted-state';
    readonly settlementInput: boolean;
    readonly enablingTool: string;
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
  /** Growth actually accrued from Night ticks, not wall-clock days. */
  readonly growthDays?: number;
  readonly daysPastMaturity?: number;
  readonly survivalPct?: number;
  readonly ration?: string;
  readonly oxygenPct?: number;
  readonly diseasePressurePct?: number;
  readonly conditionPct?: number;
  /** Water the pond needs today, per acre and for the whole pond. */
  readonly waterLPerAcreToday?: number;
  readonly waterLToday?: number;
  readonly seasonStartDay?: number;
  readonly seasonEndDay?: number;
  readonly growthTargetDays?: number;
  readonly inSeason?: boolean;
  readonly lateHarvestMortalityEstimatePct?: number;
  /**
   * Persisted outlet grade from `fishGrade` (A16 readout half). Distinct from
   * the advisory `pond_projection:{id}:grade` observation id; persisted grades
   * may feed settlement while projections never do.
   */
  readonly grade?: 'A' | 'B' | 'C';
  readonly gradeBasis?: 'persisted-state';
  readonly gradeSettlementInput?: boolean;
}

/** Compact hired-crew capability view used to plan delegated work. */
export interface CrewReadinessObservation {
  readonly workerId: string;
  /** PPE stock state the flower-cut gate reads. */
  readonly ppeEligible?: boolean;
  readonly ppeFactor?: number;
  readonly ppeStocked?: boolean;
  readonly role: string;
  readonly skill: number;
  readonly fatigue: number;
  /** Engine resignation probability from fatigue and late pay, 0..1. */
  readonly resignationRisk?: number;
  readonly certifications: readonly string[];
  /** Paid exam attempts and the earliest retry day after a failure. */
  readonly certAttempts: number;
  readonly nextAttemptDay: number | null;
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
  /** Pay escrowed on failed critical work, reported separately from accrued pay. */
  readonly withheldPayCents?: number;
  /** Published production specialty from the worker seam; null when unassigned. */
  readonly specialty?: string | null;
  /** Stock chores the worker's earned specialty qualifies them to bind. */
  readonly stockChoresQualified: readonly TaskKind[];
  /** Live authority for the stockperson specialty when no work-order mapping exists. */
  readonly specialtyNote?: string;
  /** Standing duties assigned to this hand and the overdue subset. */
  readonly dutyCount: number;
  readonly overdueDutyIds: readonly string[];
  /** Hours already booked to this hand's chores on the current crop-year day. */
  readonly lastHoursWorked: number;
  /** Night-work chores completed by this hired hand; owner exposure stays separate. */
  readonly nightExposureCount: number;
  /** Outstanding worker-side night-work exposure charged at assignment time. */
  readonly nightWorkExposure?: number;
  /** Today's duty-rotation outcome for this hand, or `none` when not rostered. */
  readonly dutyStatus?: 'present' | 'late' | 'no_show' | 'none';
  /** Detailed standing duties this hand is rostered to. */
  readonly standingDuties?: readonly {
    readonly id: string;
    readonly task: string;
    readonly intervalDays: number;
    readonly dueDay?: number;
    readonly enablingTool?: string;
  }[];
  /** Owner capabilities this hand can cover, with the concrete next reads. */
  readonly blockedCapabilities?: readonly string[];
  readonly alternatives?: readonly string[];
  /** True when the worker is qualified to bind a parlor milking operation. */
  readonly parlorQualified?: boolean;
  readonly hourlyWageCents?: number;
  readonly noShowProb?: number;
  /** Hours already booked to this operator on the current day's work orders. */
  readonly hoursUsedToday?: number;
  readonly shiftHours?: number;
  /** Multiple paid for hours above the hand's shift (chore overtime band). */
  readonly overtimeMultiplier?: number;
  /** Active injury that currently removes this hand from the schedule. */
  readonly injury?: WorkerInjuryState;
  /** Published road-exemption radius (catalog authority, in air miles). */
  readonly cdlExemptMiles?: number;
  /** This operator's active haul load, with state-derived weight and fuel. */
  readonly activeLoad?: {
    readonly orderId: string;
    readonly bushels: number;
    readonly weightLb: number;
    readonly dest: string;
    readonly usableFuelL?: number;
  } | null;
  /** Queued/proposed haul orders bound to this operator. */
  readonly queuedHauls?: readonly {
    readonly orderId: string;
    readonly bushels: number;
    readonly dest: string;
    readonly status: string;
  }[];
  /** Paused hauls bound to this operator with their gate reason and next tool. */
  readonly blockedHauls?: readonly {
    readonly orderId: string;
    readonly code: string;
    readonly reasons: readonly string[];
    readonly enablingTool: string;
  }[];
  readonly payrollOverdueDays?: number;
  readonly rampDaysRemaining?: number;
  /** Standing span usage and limit, so a full supervisor is visible before assignment. */
  readonly directReports: readonly string[];
  readonly spanUsed: number;
  readonly spanLimit: number;
  /** Autonomy policy governing this manager's reviews; neutral when unset. */
  readonly reviewThreshold: number | null;
  readonly autoVerify: boolean;
  /** Review score of this manager's earliest critical unreviewed task. */
  readonly taskReviewScore: number | null;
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
    /** Lots currently assigned to this bin, by engine lot id. */
    readonly lotIds?: readonly string[];
    readonly binBaited?: boolean;
    readonly usedCwt?: number;
    readonly freeCwt?: number;
    readonly capacityCwt?: number;
    readonly prepFreshDaysRemaining?: number;
    readonly stormDamagePct?: number;
    readonly floodProtected?: boolean;
    /** Annual inspection day from the linked infrastructure asset. */
    readonly inspectionDueDay?: number;
    /** True once the clock reaches the inspection due day this crop year. */
    readonly inspectionDue?: boolean;
    readonly riskSummary?: {
      readonly heating: boolean;
      readonly sampleGradeSuspected: boolean;
      readonly wetHolding: boolean;
    };
    /** Engine verdict assembled from the risk summary, condition and storm damage. */
    readonly status?: 'healthy' | 'watch' | 'heating' | 'failed';
    readonly enablingTool: string;
  }[];
  /** State-derived confined-space checklist inputs for a bin entry. */
  readonly binEntrySafety?: {
    readonly oxygenPct: number;
    readonly safeOxygenPct: number;
    readonly oxygenSource: string;
    readonly crustedGrain: boolean;
    readonly harnessUsed: boolean;
    readonly standbyObserver: boolean;
    readonly harnessSource: string;
    readonly observerSource: string;
  };
  readonly lots: readonly {
    readonly lotId: string;
    readonly productId: string;
    readonly quantity: number;
    readonly unit: string;
    /** Absent for a held produce lot, which lives in cool holding, not a bin. */
    readonly storageStructureId?: string;
    readonly moisturePct?: number | null;
    /** Crop-safe storage moisture band from the catalog handling profile. */
    readonly safeStorageMoistureMinPct?: number;
    readonly safeStorageMoistureMaxPct?: number;
    readonly grade?: string | null;
    readonly storability?: number;
    readonly curingDays?: number;
    readonly storageLossPct?: number;
    readonly holdingTempC?: number;
    readonly holdingRhPct?: number;
    readonly ventilationOn?: boolean;
    readonly elapsedHoldingDays?: number;
    readonly elapsedHoldingHours?: number;
    readonly holdingWindowDays?: number;
    readonly holdingWindowHours?: {
      readonly min: number;
      readonly max: number;
    } | null;
    readonly holdingWindowExceeded?: boolean;
    /** Projected produce decay from the persisted condition, read-only. */
    readonly projectedLossPct?: number;
    readonly projectedGrade?: string | null;
    readonly holdingConditionSource?: 'recorded' | 'ambient';
    readonly wetHoldingHours?: number;
    readonly wetHoldingLimitHours?: number | null;
    readonly wetHoursPricedLastNight?: number;
    readonly nextDaySpoilagePct?: number;
    readonly stagedOutdoor?: boolean;
    readonly coverState?: 'covered' | 'uncovered' | 'in_storage';
    readonly verminControlState?: 'controlled' | 'uncontrolled' | 'in_storage';
    readonly coverMultiplier?: number;
    readonly verminMultiplier?: number;
    readonly weatherLossMultiplier?: number;
    readonly openAirLossNextNightBu?: number;
    readonly nextNightExposureBu?: number;
    readonly nextNightExposurePct?: number;
    readonly inCart?: boolean;
    readonly nightsStaged?: number;
    readonly stagedSinceYearIndex?: number;
    readonly stagedSinceDay?: number;
    readonly mycotoxinRiskIndex?: number;
    readonly sampleGradeSuspected?: boolean;
    readonly siloHeatingRisk?: boolean;
    /** Stored-day clock that starts the wet-holding timer, from lot quality. */
    readonly storedYearIndex?: number;
    readonly storedDay?: number;
    /** Bin-entry grain humidity read, used by the aeration equilibrium gate. */
    readonly grainHumidityPct?: number;
    readonly aerationEquilibriumTargetPct?: number;
    readonly aerationAirTemperatureC?: number;
    /** Equilibrium grain moisture for the last aeration air (engine model). */
    readonly aerationAirEquilibriumPct?: number;
    readonly aerationRelativeHumidityPct?: number;
    readonly aerationFanHoursUsedToday?: number;
    /** State-derived Fusarium/DON risk carried from harvest grading. */
    readonly donRiskPct?: number;
    readonly fusariumRejected?: boolean;
    /** Persisted flower-quality readout and the next-night decay profile. */
    readonly flowerGrade?: string | null;
    readonly vaseLifeDaysRemaining?: number | null;
    readonly initialVaseLifeDays?: number | null;
    readonly turgorPct?: number | null;
    readonly damagePct?: number | null;
    readonly stemLengthCm?: number | null;
    readonly bloomCount?: number | null;
    readonly flowerUnit?: string;
    readonly flowerDecayPerDay?: number;
    readonly flowerTemperaturePenalty?: number;
    readonly flowerHumidityPenalty?: number;
    readonly flowerWarmHold?: boolean;
    readonly flowerNextGrade?: string;
    readonly flowerNextGradeReason?: string;
    readonly flowerVaseLifeCurve?: readonly {
      readonly inDays: number;
      readonly remainingVaseLifeDays: number;
      readonly grade: string;
    }[];
    readonly fieldId?: string;
    readonly zoneId?: string;
    readonly cutNumber?: number;
    /** True while the persisted lot carries a quarantine flag. */
    readonly quarantined?: boolean;
    /** Engine-published reason the lot is held, when one is known. */
    readonly holdReason?: string;
    readonly enablingTool?: string;
  }[];
  readonly alerts?: readonly {
    readonly id: string;
    readonly code: string;
    readonly message: string;
    readonly enablingTool: string;
  }[];
  /** Present when the storage domain is absent, so absence is explicit. */
  readonly note?: string;
}

/** Compact per-herd care-due view derived from the same ledger as welfare. */
export interface HerdCareObservation {
  readonly herdId: string;
  readonly due: readonly string[];
  readonly neglected: boolean;
  /** Daily health points careStatus charges while the herd is neglected. */
  readonly healthPenaltyPerDay?: number;
  readonly withdrawalTicks: number;
  readonly disease?: {
    readonly pathogen: string;
    readonly severity: number;
    readonly quarantined: boolean;
    /** Within-herd contact factor (density, ranging, shared water) feeding spread. */
    readonly contactFactor?: number;
    /** Seeded neighbour-pressure multiplier (floor 1, capped) feeding introduction. */
    readonly neighbourPressure?: number;
  };
  readonly housingHeadroom: number | null;
  /** Days since bedding was last replaced; null when never recorded. */
  readonly beddingAgeDays?: number | null;
  readonly dueDay?: number;
  readonly dueYearIndex?: number;
  /** Earliest care reason with the stamp that set its due day. */
  readonly lastDone?: {
    readonly reason: string;
    readonly yearIndex: number;
    readonly day: number;
  } | null;
  /** Whole days past the earliest due day; 0 while still due today or later. */
  readonly overdueDays?: number;
  /** Whole days until the earliest due day; negative once overdue. */
  readonly daysUntilDue?: number;
  readonly enablingTool?: string;
  /** Owner capabilities a blocked chore can be handed off around. */
  readonly blockedCapabilities?: readonly string[];
  readonly alternatives?: readonly string[];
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
  | 'createdTick'
  | 'startedTick'
  | 'committedZones'
> & {
  /**
   * Fairness read for a queued order, from the scheduler's own age function:
   * how long it has waited, the starvation threshold, and whether it is the
   * longest-waiting order right now.
   */
  readonly fairness?: {
    readonly waitTicks: number;
    readonly starvationWaitTicks: number;
    readonly longestWaiting: boolean;
    /** Same wait expressed in whole run days, from the published tick clock. */
    readonly waitDays?: number;
  };
  /** Calendar day of year the order was created, derived from createdTick. */
  readonly createdDay?: number;
  /** Crop year the order was created in, derived from createdTick. */
  readonly createdYearIndex?: number;
  /** Additive zone truth, absent in standard; populated by zoneWorkOrderSlice. */
  readonly zoneId?: string;
  readonly zoneProgress?: Readonly<Record<string, number>>;
  readonly doneAcres?: number;
  /** Bounded coverage map note; never a per-cell mask. */
  readonly coverageNote?: WorkOrderCoverageNote;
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
  /** Rated field capacity from the order's physics plan, in acres per hour. */
  readonly areaRateAcH?: number;
  /** Field hours charged on the last progress tick and the tick itself. */
  readonly lastProgressHours?: number;
  readonly lastProgressTick?: number | null;
  /** Planned and remaining travel distance for the pass. */
  readonly totalDistanceKm?: number;
  readonly remainingDistanceKm?: number;
  /** Priority before overdue bumps and the bump budget behind it. */
  readonly basePriority?: number;
  readonly overdueBumps?: number;
  readonly bumpCap?: number;
  readonly bumpsRemaining?: number;
  /** Priority the next nightly overdue bump would reach, or null at the cap. */
  readonly nextBumpPriority?: number | null;
  /** Seed identity and cost the order planted, from its plant effect data. */
  readonly cropId?: string;
  readonly seedUnits?: number;
  readonly seedUnit?: string;
  readonly seedExpenseCents?: number;
  readonly seedSettled?: boolean;
};

/** Structured alert observation exchanged between observe callers. */
export interface AlertObservation {
  readonly id: string;
  readonly kind: 'event' | 'work_order' | 'finance';
  readonly message: string;
  /** Basis for advisory estimates quoted in the message (pressure, payback). */
  readonly basis?: ObservationBasis;
  readonly settlementInput?: boolean;
  readonly severity?: EventState['severity'] | 'critical';
  readonly status?: WorkOrderState['status'];
  readonly expiresAtTick?: number;
  /** Reduction or lever that resolves this alert, when one applies. */
  readonly requires?: string;
  /** Read/action tool that explains or resolves this alert, when one applies. */
  readonly enablingTool?: string;
  /** Structured ids/kinds an enabling tool needs, without message parsing. */
  readonly data?: Record<string, unknown>;
  /** Incident playbook actions still outstanding. */
  readonly remainingActions?: readonly string[];
  /** Crop-year day by which the incident should be contained. */
  readonly deadlineDay?: number;
  /** Daily cash loss while the incident stays open. */
  readonly lossPerDayCents?: number;
  /** Incident response effectiveness score, when one applies. */
  readonly responseScore?: number;
  /** Paid-consult reply timing and published quality, when one applies. */
  readonly arrivalDay?: number;
  readonly arrivalYearIndex?: number;
  readonly briefQuality?: number;
  readonly conflictOfInterest?: boolean;
  readonly costCents?: number;
  readonly used?: number;
  readonly max?: number;
  readonly perSpecialist?: number;
  readonly maxPerSpecialist?: number;
  readonly suggestion?: string;
  readonly confidence?: number;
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
  /** Calibrated late-planting tiers in run days, when published for the crop. */
  readonly lateTiers?: readonly {
    readonly startRunDay: number;
    readonly endRunDay: number | null;
    readonly lossPerDay: number;
  }[];
  /** Replant advice tool for late-window stands, when tiers apply. */
  readonly replantTool?: string;
  /** Escalates with proximity (overdue/same-day high, three-day medium); a forced-window deadline carries its published severity. */
  readonly severity?: EventState['severity'] | 'critical';
  /** Affected record ids for a forced-window deadline, bounded and state-derived. */
  readonly affectedIds?: readonly string[];
  /** Union-rep wage gate that blocks this deadline, when published. */
  readonly unionHold?: {
    readonly code: 'ADVICE_EXPIRED' | 'BELOW_ACTION_THRESHOLD';
    readonly reason: string;
    readonly enablingTool: 'manage_consultation';
  };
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

/** One bounded before/after reading attached to a transcript entry. */
export interface TranscriptDeltaObservation {
  readonly key: string;
  readonly label: string;
  readonly before?: number;
  readonly after?: number;
  /** Signed change (after - before); always present when both sides are. */
  readonly delta?: number;
  readonly unit?: string;
}

/** One current-day provider/tool interaction summary, never future data. */
export interface TranscriptObservation {
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
  readonly promptFingerprint?: string;
  /**
   * Structured before/after readings for the state this call touched (cash,
   * debt, herd head, inventory lots, work orders, colonies, fields, parcels).
   * Only fields that actually moved are listed.
   */
  readonly deltas?: readonly TranscriptDeltaObservation[];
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
  /** Bushels lost to harvest exposure (moisture/delay/shatter) at completion. */
  readonly exposureLossBushels?: number;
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
    /** Rated capacity and field hours, so completed rows compare throughput. */
    readonly areaRateAcH?: number;
    readonly lastProgressHours?: number;
    /** Seed planted and its booked seed cost, when the order planted. */
    readonly cropId?: string;
    readonly seedUnits?: number;
    readonly seedUnit?: string;
    readonly seedExpenseCents?: number;
    /** Terminal receipt stamp and audit id from the completed order. */
    readonly terminalTick?: number;
    readonly terminalDay?: number;
    readonly terminalPhase?: string;
    readonly receiptId?: string;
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
  /**
   * Per-category night-close settlement rows from the previous day's ledger
   * postings (insurance, payroll, tax, obligation, upkeep, interest), each
   * carrying the posting (order) number that booked it.
   */
  readonly settlementRows?: readonly NightSettlementRowObservation[];
  /**
   * Work orders whose status or priority the previous Night pass changed
   * (auto-resumed, auto-cancelled, paused, completed, priority bumped).
   */
  readonly orderChanges?: readonly DayOrderChangeObservation[];
}

/** One work order whose status or priority the Night pass changed. */
export interface DayOrderChangeObservation {
  readonly orderId: string;
  readonly kind:
    | 'auto-resumed'
    | 'auto-cancelled'
    | 'cancelled'
    | 'paused'
    | 'completed'
    | 'priority-bump';
  readonly detail?: string;
}

/** One per-category night-close settlement row from the previous day's postings. */
export interface NightSettlementRowObservation {
  readonly postingId: string;
  readonly category:
    | 'insurance'
    | 'payroll'
    | 'tax'
    | 'obligation'
    | 'upkeep'
    | 'interest';
  readonly memo: string;
  /** Cash paid out on this row (cents); 0 when the posting was a receipt. */
  readonly paidCents: number;
  readonly onceKey?: string;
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
  /** Settlement flower grade for ornamental lots, when the lot carries one. */
  readonly flowerGrade?: string | null;
  readonly basePriceCentsPerUnit: number;
  readonly gradeDiscountRate: number;
  /** True when the grade was not in the published haircut table. */
  readonly unknownGrade?: boolean;
  readonly buyerStandingMultiplier: number;
  readonly netQuoteCentsPerUnit: number;
  readonly proteinPct: number | null;
  readonly testWeightLbPerBu: number | null;
  /** Catalog typical test weight for this crop, the honest gauge scale. */
  readonly typicalTestWeightLbPerBu: number | null;
  readonly moisturePct: number | null;
  /** Recorded grain temperature driving the mycotoxin readout; null when unmeasured. */
  readonly grainTemperatureC: number | null;
  /** Crop-safe storage moisture band from the catalog handling profile. */
  readonly safeStorageMoistureMinPct?: number;
  readonly safeStorageMoistureMaxPct?: number;
  readonly phiViolated: boolean;
  readonly mycotoxinRiskIndex: number | null;
  readonly sampleGradeSuspected: boolean;
  /** Fusarium/DON risk stamped at harvest; null when the lot carries none. */
  readonly donRiskPct?: number | null;
  readonly fusariumRejected?: boolean;
  /** Wet-harvest sprout damage persisted with the graded lot; null when none. */
  readonly sproutDamagePct?: number | null;
  /** Field stone state persisted at harvest; null when the lot carries none. */
  readonly stoneStatePct?: number | null;
  readonly wetHoldingHours: number;
  readonly wetHoldingLimitHours: number | null;
  readonly moistureDiscountCents: number | null;
  readonly projectedMoisturePct: number | null;
  readonly spotQuoteCentsPerUnit: number;
  readonly spotQuoteSource: 'lot-value' | 'market-grade';
  /** Catalog/engine authority behind the published price, when reportable. */
  readonly priceSourceId?: string;
  /** Pre-delivery cracked-grain share (0..1) the elevator ticket will dock. */
  readonly crackedGrainPct?: number | null;
  /** Mixing dockage share (0..1) from the lot's storage-provenance spread. */
  readonly binMixingDockagePct?: number;
  /** Combined cracked + mixing dockage share preview (0..1). */
  readonly dockagePct?: number;
  /** True when mycotoxin, cracked-grain or mixing risk warrants inspection. */
  readonly inspectionRecommended?: boolean;
  readonly traceable: boolean;
  readonly provenanceLotId: string;
  /** True while a live collateral pledge blocks a free sale of this lot. */
  readonly pledged?: boolean;
  /** True when a payoff artifact is posted for a pledged lot. */
  readonly payoffReady?: boolean;
  /** True when the lender released its lien on this lot. */
  readonly lienReleased?: boolean;
  /** Crop-year and day the market close behind this quote was struck. */
  readonly quoteYearIndex: number;
  readonly quoteDay: number;
  /** Whole days between the quote's close and the farm clock. */
  readonly quoteAgeDays: number;
  readonly enablingTool: string;
}

/** Engine-marked futures and option positions for a market-facing persona. */
export interface SalesMarketPositions {
  /** Open futures before the bounded slice, so the cap is visible. */
  readonly futuresTotal?: number;
  /** Open options before the bounded slice, so the cap is visible. */
  readonly optionsTotal?: number;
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
    /** Equity against this position's own maintenance floor, percent. */
    readonly marginCoveragePct?: number | null;
    readonly maintenanceFloorCents?: number;
    readonly equityCents?: number;
    readonly marginCallAmountCents?: number;
    readonly marginCallRisk: boolean;
    readonly marginCallDeadlineDay?: number;
    /** Crop-year index of an open margin call. */
    readonly marginCallYearIndex?: number;
    /** Crop-year/day of the last nightly mark that priced this position. */
    readonly lastMarkYearIndex?: number;
    readonly lastMarkDay?: number;
    /** Calendar days remaining until the delivery expiry. */
    readonly daysToExpiry?: number;
    /** Carry cost the term structure adds for one more night, in cents. */
    readonly nightlyCarryCents?: number;
    /** Days left to cure an open margin call before forced liquidation. */
    readonly marginCallDaysLeft?: number;
    /** Price at which the maintenance floor forces liquidation. */
    readonly liquidationPriceCents?: number;
    /** Loss if the broker forces liquidation at the maintenance floor. */
    readonly worstCaseLossCents?: number;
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
    /** Published underlying close behind the mark, in cents per unit. */
    readonly underlyingPriceCents?: number;
    /** Days remaining until the option expires. */
    readonly daysToExpiry?: number;
    /** Strike ± premium paid: the price the crop must beat to profit. */
    readonly breakEvenCentsPerUnit?: number;
    /** Premium paid, the most a long option can lose. */
    readonly maxLossCents?: number;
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
  /** Published cull-price curve multiplier against the prime schedule. */
  readonly priceMultiplier: number;
  /** Why the quote sits where it does (class and months late). */
  readonly priceNote: string;
  readonly enablingTool: string;
}

/** Per-persona sales and valuation decision slices derived from live seams. */
export interface SalesObservation {
  /** Saleable lots with reputation/grade-adjusted payable quotes and quality. */
  readonly saleableLots?: readonly SaleableLotObservation[];
  /** Published grade-haircut ladder so a read can explain the applied rate. */
  readonly gradeDiscountLadder?: readonly {
    readonly grade: string;
    readonly rate: number;
  }[];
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
      readonly opensDay?: number;
      readonly opensYearIndex?: number;
      readonly closesDay?: number;
      readonly closesYearIndex?: number;
      readonly isOpen?: boolean;
      readonly windowStatus?: 'upcoming' | 'open' | 'closed';
      readonly daysUntilOpen?: number;
      readonly daysUntilClose?: number;
      readonly reserveCentsPerAcre?: number;
      /** Engine soil/cycle reserve guide, in place of the exact catalog reserve. */
      readonly engineReserveCentsPerAcre?: number;
      readonly neighbourBidIncrementPct?: number;
      readonly topNeighbourId?: string;
      readonly topNeighbourBidCentsPerAcre?: number;
      readonly neighbourBidCount?: number;
      readonly winAtCentsPerAcre?: number;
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
    readonly hoursRemaining?: number;
    readonly overdue?: boolean;
    readonly warningBand?: 'ok' | 'due' | 'overdue';
    readonly enablingTool: string;
  }[];
  /** Enrolled programs with a provider-visible next enabling tool. */
  readonly programHints?: readonly {
    readonly id: string;
    readonly enablingTool: string;
  }[];
  /** Certification, welfare, identity-preserved and chain-duty status. */
  readonly credentials?: {
    readonly certifications: readonly {
      readonly id: string;
      readonly certificationId: string;
      readonly name?: string;
      readonly status: string;
      readonly recordCount: number;
      readonly expectedRecords?: number;
      readonly recordsComplete?: boolean;
      readonly cropIds?: readonly string[];
      readonly transitionYears?: number;
      readonly auditChancePct?: number;
      readonly feeCentsPerAcre?: number;
      readonly premiumPct?: number;
      readonly enablingTool: string;
    }[];
    /** Every catalog certification program, enrolled or not. */
    readonly availablePrograms?: readonly {
      readonly id: string;
      readonly name: string;
      readonly category: string;
      readonly transitionYears: number;
      readonly premiumPct: number;
      readonly premiumCarryoverOnly: boolean;
      readonly feeCentsPerAcre: number;
      readonly auditProbabilityPct: number;
      readonly annualRecordRequirement: number;
      readonly eligibleCrops: readonly string[];
      readonly eligibleProducts: readonly string[];
      readonly reachableThisRun: boolean;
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
      readonly issues: readonly string[];
    } | null;
    readonly honeyBuyerPremiumPct: number;
    /** Stored grade for every colony, not only the lead hive. */
    readonly honeyGrades?: readonly {
      readonly colonyId: string;
      readonly grade: string;
      readonly moisturePct: number;
      readonly priceMultiplier: number;
      readonly issues: readonly string[];
    }[];
  };
  /** Buyer standing, band premium and published fee bands. */
  readonly buyerStanding?: {
    readonly counterparties: readonly {
      readonly counterpartyId: string;
      readonly score: number;
      readonly band: string;
      readonly priceMultiplier: number;
      readonly termsMultiplier?: number;
      readonly reputationScore?: number;
      readonly deliveryStanding?: number | null;
      readonly deliveryMissPenaltyCents?: number;
      readonly blacklisted?: boolean;
      readonly blacklistCause?: 'band' | 'list' | null;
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
    /** Share of generation routed to the grid, as a percent. */
    readonly exportSharePct?: number;
    /** Installed digester revenue; omitted when no digester exists. */
    readonly digesterAnnualRevenueCents?: number;
    readonly digesters?: readonly {
      readonly id: string;
      readonly installedYearIndex: number;
      readonly installedDay: number;
      readonly capitalCents: number;
      readonly annualRevenueCents: number;
      readonly decommissionLiabilityCents?: number;
      readonly lastSettledYearIndex?: number;
      readonly settledThisYear: boolean;
      readonly enablingTool: string;
    }[];
    readonly enablingTool: string;
  };
  /** Ecosystem program, evidence and credit position. */
  readonly ecosystem?: {
    readonly records: readonly {
      readonly id: string;
      readonly programId: string;
      readonly status: string;
      readonly creditsIssued?: number;
      /** Omitted when the engine has not published a settlement quote. */
      readonly settlementQuoteCents?: number;
      /** Omitted when the engine has not published an evidence count. */
      readonly evidenceLogged?: number;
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
      readonly farmBookedUnits?: number;
      readonly availableUnits?: number;
      readonly ownerId: string | null;
      readonly queueWaitDays?: number;
      readonly queueWaitHours?: number;
    }[];
    readonly capacityUnits: number;
    readonly bookedUnits: number;
    /** Per-owner split of the pooled NPC bookings, for an honest contention table. */
    readonly bookedUnitsByOwner?: readonly {
      readonly ownerId: string;
      readonly bookedUnits: number;
      readonly sharePct: number;
    }[];
    readonly queueDays: number;
    readonly queueWaitDays?: number | null;
    readonly queueWaitHours?: number | null;
    /** Published receiving hours and catalog delivery slots for spot grain. */
    readonly operatingHoursPerDay?: number;
    readonly deliverySlots?: readonly string[];
    readonly handlingCentsPerBu?: number;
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
      readonly topic: string;
      readonly value: number;
      readonly errorBand: number;
      readonly observedDay: number;
      readonly expiresDay: number;
      readonly capBps?: number;
      readonly standingEffect?: string;
      readonly signalRef: string;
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
  /** Machine auction listings omitted by the bounded slice (row cap or budget). */
  readonly machineListingsDropped?: number;
  /** Land auction lots omitted by the bounded slice (row cap or budget). */
  readonly auctionsDropped?: number;
}

/**
 * Welfare certification card: program terms, covered livestock products,
 * processor outlets, the enrolled application and bounded per-herd standing.
 * Purpose: one projection for the animals and certification desks, so they
 * never re-derive welfare or product coverage client-side.
 */
export interface WelfareCertificationObservation {
  readonly certificationId: string;
  readonly name: string;
  readonly status: string;
  readonly premiumPct: number;
  readonly feeCentsPerAcre: number;
  readonly auditChancePct: number;
  readonly annualRecordRequirement: number;
  readonly transitionYears: number;
  /** Score at which the buyer minimum standard is met. */
  readonly minimumStandard: number;
  /** Score at which the welfare premium starts to accrue. */
  readonly premiumFloor: number;
  /** Enrolment date the transition clock starts from, when enrolled. */
  readonly transitionStartedYearIndex?: number;
  readonly transitionStartedDay?: number;
  /** Certificate date once the transition has completed. */
  readonly transitionCertifiedYearIndex?: number;
  readonly transitionCertifiedDay?: number;
  /** Days left in the transition; 0 once certified. */
  readonly transitionDaysRemaining?: number;
  readonly premiumCarryoverOnly: boolean;
  readonly activationNote: string;
  readonly productIds: readonly string[];
  readonly processorOutlets: readonly {
    readonly id: string;
    readonly name: string;
  }[];
  readonly recordsComplete: boolean;
  readonly recordCount: number;
  readonly expectedRecords: number;
  readonly herds: readonly {
    readonly herdId: string;
    readonly speciesId: string;
    readonly score: number;
    readonly band: string;
    readonly meetsStandard: boolean;
    readonly premiumMultiplier: number;
    readonly issues: readonly string[];
  }[];
}

/**
 * Grass-fed certification card: program terms, covered ruminant products, the
 * enrolled application's dated records and the pasture herds the claim stands
 * on. Purpose: one projection for the certification desk, so it never
 * re-derives coverage or eligibility client-side.
 */
export interface GrassFedCertificationObservation {
  readonly certificationId: string;
  readonly name: string;
  readonly status: string;
  readonly premiumPct: number;
  readonly feeCentsPerAcre: number;
  readonly auditChancePct: number;
  readonly annualRecordRequirement: number;
  readonly transitionYears: number;
  /** Enrolment date the transition clock starts from, when enrolled. */
  readonly transitionStartedYearIndex?: number;
  readonly transitionStartedDay?: number;
  /** Certificate date once the transition has completed. */
  readonly transitionCertifiedYearIndex?: number;
  readonly transitionCertifiedDay?: number;
  /** Days left in the transition; 0 once certified. */
  readonly transitionDaysRemaining?: number;
  readonly premiumCarryoverOnly: boolean;
  readonly activationNote: string;
  readonly productIds: readonly string[];
  readonly recordsComplete: boolean;
  readonly recordCount: number;
  readonly expectedRecords: number;
  /** Dated records filed against the application, most recent last, bounded. */
  readonly records: readonly {
    readonly herdId: string | null;
    readonly fieldId: string | null;
    readonly kind: string;
    readonly day: number;
    readonly yearIndex: number;
  }[];
  /** Herds on pasture: range housing or a persisted paddock assignment. */
  readonly grazingHerds: readonly {
    readonly herdId: string;
    readonly speciesId: string;
    readonly head: number;
    readonly housing: string;
    readonly paddockId: string | null;
  }[];
  readonly pasture: {
    readonly pastureAcres: number;
    readonly paddockCount: number;
  };
  readonly eligibility: {
    readonly ready: boolean;
    readonly reason: string | null;
  };
  /** Claim limits the engine does not model, stated instead of implied. */
  readonly notModelled: readonly string[];
}

/** One persisted source-to-output processing link, for mint/consume checks. */
export interface LineageObservation {
  readonly sourceLotId: string;
  readonly outputLotId: string;
  readonly batchId: string;
  /** Herds reached through the output lot's persisted lineage chain. */
  readonly sourceHerdIds?: readonly string[];
  /** Persisted residue-test outcome on the output lot, when one was tested. */
  readonly residueTest?: {
    readonly tested: boolean;
    readonly passed: boolean;
    readonly reason: string;
    readonly riskPct: number;
    readonly fineCents: number;
  };
}

/** Watch-list kind of one durable asset. */
export type AssetWatchKind =
  | 'machine'
  | 'structure'
  | 'pump'
  | 'gate'
  | 'lane'
  | 'entrance'
  | 'ditch'
  | 'power';

/** Engine surface an asset can gate, in the proposal's closed vocabulary. */
export type AssetWatchAffect =
  | 'field_access'
  | 'drainage'
  | 'irrigation'
  | 'theft'
  | 'power';

/** Service state of one watched asset, derived from persisted condition. */
export type AssetWatchServiceState = 'ok' | 'degraded' | 'blocked';

// @lat: [[land-water#Land, leases, and water#Farm utilities#Infrastructure inventory and power]]
/**
 * One row of the unified asset watch list (P-05-1).
 */
export interface AssetWatchView {
  readonly assetId: string;
  readonly kind: AssetWatchKind;
  readonly condition: number;
  readonly serviceState: AssetWatchServiceState;
  readonly affects: readonly AssetWatchAffect[];
  readonly enablingTool: string;
  readonly pausedWorkOrderIds: readonly string[];
  /** Field(s) this asset serves, from the persisted infrastructure binding. */
  readonly servesFieldIds: readonly string[];
  /** Persisted inspection cycle, when the asset carries one. */
  readonly dueDay?: number;
  readonly overdueDays?: number;
  /** Year-aware whole days until the deadline; negative when overdue. */
  readonly daysUntilDue?: number;
  readonly lastInspectedYearIndex?: number;
  readonly lastInspectedDay?: number;
  /** Storm/flood exposure the asset persists, not a synthetic risk score. */
  readonly floodProtected?: boolean;
  readonly floodProtectedThroughDay?: number;
  /** True when the asset is not flood-protected in the persisted seam. */
  readonly floodExposed?: boolean;
  /** Unmitigated flood loss per deadline and the deadline length. */
  readonly floodLossPerDayCents?: number;
  readonly floodDeadlineDays?: number;
  readonly stormDamagePct?: number;
  readonly repairCostCents?: number;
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
  /** Welfare certification card with product scope, outlets and herd panel. */
  readonly welfareCertification?: WelfareCertificationObservation;
  /** Grass-fed certification card with product scope, records and pasture. */
  readonly grassFedCertification?: GrassFedCertificationObservation;
  /** Consolidated dairy parlour and crew readiness view. */
  readonly parlourCrew?: readonly {
    readonly herdId: string;
    readonly milkingsDue: number;
    readonly milkingsDone: number;
    readonly milkingsMissed: number;
    readonly tankTempC: number;
    readonly scc: number | null;
    readonly withdrawalTicks: number;
    readonly qualifiedCrew: number;
    readonly enablingTool: string;
  }[];
  /** Flower-enterprise budget read; always state-derived. */
  readonly flowerEnterprise?: import('./flower-enterprise.ts').FlowerEnterpriseObservation;
  /** Persisted flower-cooler runtime readout (per structure). */
  readonly flowerCooler?: readonly {
    readonly structureId: string;
    readonly assetId: string;
    readonly conditionPct: number;
    readonly failed: boolean;
    readonly capacityBunches: number;
    readonly heldBunches: number;
    readonly remainingBunches: number;
    readonly holdingTempC: number | null;
    readonly holdingRhPct: number | null;
    readonly spoilageFactor: number;
    readonly enablingTool: string;
  }[];
  /** Active enterprise domains derived from state presence. */
  readonly domains: readonly string[];
  /** Capability map distinguishing absent seams from misconfigured ones. */
  readonly capabilities?: readonly DomainCapability[];
  /** FSA base-acre and APH maps, discoverable before the first election. */
  readonly programs?: {
    readonly baseAcres: Readonly<Record<string, number>>;
    readonly aph: Readonly<Record<string, number>>;
    readonly eligibleCrops: readonly string[];
    readonly enablingTools: readonly string[];
  };
  readonly systems: readonly TickSystemName[];
  readonly carryover?: CarryoverObservation;
  readonly manureReadiness?: ManureReadinessObservation;
  readonly lender?: LenderObservation;
  /** Current-year whole-farm plan, present only once one is filed. */
  readonly farmPlan?: FarmPlan;
  /** Persisted processing lineage: source lots consumed into output lots. */
  readonly lineage?: readonly LineageObservation[];
  /** Live scheduler slots and queue depth derived from the same capacity model. */
  readonly capacity: {
    readonly active: number;
    readonly queued: number;
    readonly paused: number;
    readonly machineSlots: number;
    readonly crewSlots: number;
    /** Current phase the capacity slice was computed for. */
    readonly phase?: Phase;
    /** Phase-window hours and the daylight/field hours inside it. */
    readonly windowHours?: number;
    readonly daylightHours?: number;
    readonly fieldHours?: number;
    readonly overtimeHours?: number;
    /** Budgeted hours per resource for the current phase. */
    readonly crewHours?: number;
    readonly machineHours?: number;
    readonly truckHours?: number;
    /** Truck fleet slots: serviceable count, bound count and free remainder. */
    readonly truckSlots?: number;
    readonly truckSlotsBound?: number;
    readonly truckSlotsFree?: number;
    /** Per-phase capacity boards, one entry per simulated phase. */
    readonly phases?: readonly {
      readonly phase: Phase;
      readonly windowHours: number;
      readonly daylightHours: number;
      readonly fieldHours: number;
      readonly overtimeHours: number;
      readonly crewHours: number;
      readonly machineHours: number;
      readonly truckHours: number;
    }[];
    readonly serviceableTrucks?: number;
    readonly overheadReserveHours?: number;
    readonly overheadReserveHoursPerDay?: number;
    /** Machine fleet readout behind the machine slot count. */
    readonly totalMachines?: number;
    readonly outOfServiceMachines?: number;
    readonly lowConditionMachines?: number;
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
  /**
   * Advisory vs persisted settlement basis (A19). Persisted deadline/notice
   * ids below may feed settlement; advisory projection ids (herd growth and
   * daily output, `weed_projection:*`, `soil:compaction_projection`,
   * soil-memory projections) are disclosed here and excluded from
   * settlement inputs.
   */
  readonly settlementBasis?: {
    readonly basis: 'persisted-settlement-input';
    readonly persistedIds: readonly string[];
    readonly projectionIds: readonly string[];
    readonly projectionsExcludedFromSettlement: boolean;
    /** Forecast-typed ids asserted never to be settlement inputs (F-01-01). */
    readonly forecastIds?: readonly string[];
  };
  /**
   * Distinct advisory label carried by every projection-only field spread into
   * a herd/field slice (F-01-01 High). Persisted siblings stay unlabelled so
   * an agent can tell a projection from a mutated production value.
   */
  readonly advisoryProjection?: {
    readonly basis: 'advisory-projection';
    readonly settlementInput: false;
    readonly fieldIds: readonly string[];
    readonly herdIds: readonly string[];
    readonly forecastFieldIds: readonly string[];
    readonly note: string;
  };
  readonly notices: readonly NoticeObservation[];
  /** Notices omitted by the bounded, actionable-first notice slice. */
  readonly noticesDropped?: number;
  /** Notices remaining after a fidelity projection omitted records. */
  readonly noticesShown?: number;
  /** Count of notices carrying an enabling read/action tool. */
  readonly actionableNotices?: number;
  /** Grain-storage capacity and lots; explicit `active:false` when absent. */
  readonly storage?: StorageObservation;
  /** Wagon-mixed ration seam: pad/feed condition and setting read from the lot, never a caller label. */
  readonly tmrMixing?: {
    readonly lotCount: number;
    readonly frozenFeedCount: number;
    readonly untrafficablePadCount: number;
    readonly lots: readonly {
      readonly lotId: string;
      readonly components: readonly string[];
      readonly grainSharePct: number;
      readonly calibrationDebitPct: number;
      readonly frozenSilage: boolean;
      readonly soakedHay: boolean;
      readonly waterFraction: number | null;
      readonly temperatureC: number | null;
      readonly trafficOverride: boolean;
    }[];
    readonly enablingTool: string;
  };
  readonly workOrderIds: readonly string[];
  /** Near-term payable wall computed from the same items as `get_upcoming_obligations`. */
  readonly cashFlow?: {
    readonly horizonDays: number;
    readonly payableCents: number;
    readonly overdueCents: number;
    readonly runwayDays: number | null;
    readonly critical: boolean;
    /** Undrawn operating-line credit counted before calling a wall critical. */
    readonly lineHeadroomCents?: number;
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
    /** Emergency micro-credit terms, distress reason and open loans. */
    readonly emergencyLoan?: EmergencyMicroCreditObservation;
  };
  readonly fields: readonly FieldObservation[];
  readonly herds: readonly HerdObservation[];
  readonly poultryNextActions?: ReturnType<typeof poultryNextActions>;
  /** Species-specific chores due now, with the capped projection. */
  readonly speciesChoreView?: {
    readonly due: number;
    readonly chores: readonly {
      readonly id: string;
      readonly choreId: string;
      readonly message: string;
      readonly severity: 'low' | 'medium' | 'high';
      readonly requires: string;
      readonly enablingTool: string;
      readonly dueDay: number;
    }[];
  };
  readonly perennialPayback?: readonly AlertObservation[];
  /** Colony-condition slices; present only when an apiary exists. */
  readonly apiary?: readonly ApiaryObservation[];
  /** Fish-pond grow-out slices; present only when a pond exists. */
  readonly ponds?: readonly PondObservation[];
  /** Co-op equity/terms view; present only when a co-op seam exists. */
  readonly coop?: {
    readonly equityCents: number;
    readonly valueCents: number;
    readonly membershipShares: number;
    readonly capitalCallCents: number;
    readonly cashPatronageCents?: number;
    /** Outstanding patronage on delivered-but-unpatronized bushels. */
    readonly patronageDueCents?: number;
    readonly deliveredBushels?: number;
    readonly patronizedBushels?: number;
    /** Resolved co-op buyer standing, never a caller-supplied score. */
    readonly standing: number;
    readonly band: string;
    /** Next public action and the concrete prerequisite that unlocks it. */
    readonly enablingTool: string;
    readonly prerequisite: string;
    /** Advisory helpers made visible rather than silently dropped. */
    readonly communityTermsMultiplier: number;
    /** Human-readable label for the co-op buyer's standing terms factor. */
    readonly communityTermsMultiplierLabel: string;
    readonly label: string;
    /** Patronage earned on delivered bushels (`delivered × published rate`). */
    readonly patronageOnDeliveredCents: number;
    readonly cooldownDaysRemaining: number;
  };
  /** Counterparty reputation scores and bands; present only with a seam. */
  readonly reputation?: readonly {
    readonly counterpartyId: string;
    readonly score: number;
    readonly band: string;
  }[];
  readonly regulatorStanding?: {
    readonly id: string;
    readonly score: number;
    readonly band: string;
    readonly filings: number;
    readonly openViolations: number;
    readonly nextEnablingTool: string;
  };
  /**
   * Purchased information services and retained advice reads, when the seam
   * exists. Observation noise, expiry and published precision are advisory
   * readings (B779/B893): they never settle a sale, so the slice and each read
   * carry `settlementInput: false`.
   */
  readonly info?: {
    readonly basis: 'advisory-projection';
    readonly settlementInput: false;
    readonly projectedFields: readonly string[];
    readonly subscriptionIds: readonly string[];
    readonly noiseMultiplier: number;
    /** Installed sensor coverage by source kind, with the devices themselves. */
    readonly sensorCoverage: {
      readonly installedCount: number;
      readonly marketNoiseMultiplier: number;
      readonly weatherNoiseMultiplier: number;
      readonly sensors: readonly {
        readonly id: string;
        readonly sensorId: string;
        readonly kind: string;
        readonly fieldId: string | null;
        readonly coverageAcres: number | null;
        readonly noiseMultiplier: number;
      }[];
    };
    readonly coveredSourceIds: readonly string[];
    readonly availableSubscriptions: readonly {
      readonly id: string;
      readonly costCents: number;
      readonly noiseMultiplier: number;
      readonly durationDays: number;
      readonly coveredSourceIds: readonly string[];
      readonly enablingTool: string;
      /** Days the plan removes from a covered advice read's lag. */
      readonly lagReductionDays: number;
    }[];
    /** Held knowledge flags with their source event and published effect. */
    readonly knowledgeFlags: readonly {
      readonly flagId: string;
      readonly sourceEventId: string | null;
      readonly reduction: number | null;
      readonly appliesTo: 'advice-fidelity';
      readonly expiresAt: null;
      readonly enablingTool: string;
    }[];
    /** Published event calendar with the held-flag attendance state. */
    readonly eventOffers: readonly {
      readonly eventId: string;
      readonly phase: string;
      readonly ownerHours: number;
      readonly feeCents: number;
      readonly flagId: string | null;
      readonly flagReduction: number | null;
      readonly alreadyAttended: boolean;
      readonly enablingTool: string;
    }[];
    /** Published advisor terms: accuracy, bias, price, lag and hours. */
    readonly adviceSources: readonly {
      readonly id: string;
      readonly kind: string;
      readonly accuracy: number;
      readonly bias: number;
      readonly costCents: number;
      readonly lagDays: number;
      readonly ownerHours: number;
      readonly sellsRecommendation: boolean;
    }[];
    readonly adviceReads: readonly {
      readonly id: string;
      readonly sourceId: string;
      readonly topic: string;
      /** Observed reading and its published error band, in `unit`. */
      readonly value?: number;
      readonly errorBand?: number;
      /** Unit the topic's value is expressed in. */
      readonly unit?: string;
      /** Forecast overnight low behind a topic-driven frost gate. */
      readonly minTempC?: number;
      /** Crop subject of a crop-scoped read; absent for farm-wide topics. */
      readonly subjectId?: string;
      /** Day the read was observed; age is measured from it. */
      readonly observedAt?: {
        readonly yearIndex: number;
        readonly day: number;
      };
      /** Whole days between `observedAt` and the run clock; null without one. */
      readonly ageDays: number | null;
      readonly expiresAt: { readonly yearIndex: number; readonly day: number };
      readonly costCents: number;
      readonly ownerHours: number;
      readonly lagDays: number;
      /** Lag actually delivered after covering subscriptions. */
      readonly deliveredLagDays?: number;
      /** Fee actually charged after covering subscriptions (0 when covered). */
      readonly chargedCostCents?: number;
      readonly accuracy: number;
      readonly bias: number;
      /** Accuracy/bias as a display label only; no accuracy is computed. */
      readonly confidence: {
        readonly accuracy: number;
        readonly bias: number;
        readonly label: 'high' | 'medium' | 'low';
      };
      /** Resolved engine forecast record for the same topic, when one exists. */
      readonly outcomeToDate?: {
        readonly forecastId: string;
        readonly topic: string;
        readonly subjectId: string;
        readonly resolvedAt: {
          readonly yearIndex: number;
          readonly day: number;
        };
        readonly realizedValue: number | null;
        readonly error: number | null;
        readonly intervalHit: boolean | null;
        readonly basis: 'persisted-state';
        readonly settlementInput: false;
      };
      readonly basis: 'advisory-projection';
      readonly settlementInput: false;
    }[];
    /** Paid reads still in flight, with the state-derived delivery date. */
    readonly pendingAdvice: readonly {
      readonly id: string;
      readonly sourceId: string;
      readonly topic?: string;
      /** Crop subject of a crop-scoped request; absent for farm-wide topics. */
      readonly subjectId?: string;
      readonly signalRef: string;
      readonly requestedAt?: {
        readonly yearIndex: number;
        readonly day: number;
      };
      readonly dueAt: { readonly yearIndex: number; readonly day: number };
      readonly expiresAt?: { readonly yearIndex: number; readonly day: number };
      readonly costCents: number;
      readonly ownerHours: number;
      readonly basis: 'advisory-projection';
      readonly settlementInput: false;
    }[];
    readonly enablingTool: string;
  };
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
  /** Static beneficial catalogue from the same authority the release tool uses. */
  readonly catalogues?: {
    readonly beneficials: readonly {
      readonly id: string;
      readonly name: string;
      readonly targetPestIds: readonly string[];
      readonly targetKind: 'pest' | 'disease';
      readonly efficacy: number;
      readonly costCentsPerAcre: number;
      readonly persistenceDays: number;
      readonly provenanceId: string;
      readonly provisional: boolean;
    }[];
    /** Active-release cap per field, from MAX_BENEFICIAL_RELEASES_PER_FIELD. */
    readonly maxActivePerField?: number;
    readonly enablingTool?: string;
    /** Purchasable sensor catalogue ids for the buy_sensor picker. */
    readonly sensors?: readonly {
      readonly id: string;
      readonly name: string;
      readonly kind: string;
      readonly costCents: number;
      readonly installOwnerHours: number;
      readonly coverageAcres: number | null;
      readonly lifetimeDays: number;
      readonly noiseMultiplier: number;
      readonly description: string;
    }[];
    /** Published agritourism offering ids for the booking picker. */
    readonly agritourismOfferings?: readonly {
      readonly id: string;
      readonly label: string;
      readonly pricePerHeadCents: number;
      readonly labourMinutesPerHead: number;
      readonly maxHeadsPerDay: number;
      readonly seasonStartDay: number;
      readonly seasonEndDay: number;
      readonly standingDelta: number;
    }[];
    /** Published land-parcel candidate rows for the buy-land picker. */
    readonly parcels?: readonly {
      readonly id: string;
      readonly name: string;
      readonly acres: number;
      readonly soilClass: string;
      readonly features: readonly string[];
      readonly startingLease: boolean;
      readonly annualRentCentsPerAcre: number | null;
      readonly purchasePriceCentsPerAcre: number | null;
    }[];
    /** Published market channel rows for direct-sale pickers. */
    readonly channels?: readonly {
      readonly id: string;
      readonly name: string;
      readonly channelType: string;
      readonly cropIds: readonly string[];
    }[];
    /** Listed option series: strike range, premium, margin and expiry. */
    readonly optionsContracts?: readonly {
      readonly id: string;
      readonly name: string;
      readonly underlyingCropId: string;
      readonly kind: 'call' | 'put';
      readonly unit: string;
      readonly contractSize: number;
      readonly minStrikeCents: number;
      readonly maxStrikeCents: number;
      readonly premiumPct: number;
      readonly marginPct: number;
      readonly expiryMonth: number;
      readonly expiryDay: number;
    }[];
    /** Published perennial training systems for the block-establish picker. */
    readonly trainingSystems?: readonly {
      readonly id: string;
      readonly yieldFactor: number;
      readonly costFactor: number;
    }[];
    /** Published perennial crop profiles so crop pickers include them. */
    readonly perennialCrops?: readonly {
      readonly id: string;
      readonly label: string;
      readonly bearingAgeYears: number;
    }[];
    /** Published farm security controls for the install-security picker. */
    readonly securityControls?: readonly {
      readonly id: string;
      readonly label: string;
      readonly costCents: number;
      readonly coverage: number;
      readonly powerRequired: boolean;
      readonly persistenceDays: number;
    }[];
    /** Published ecosystem-market programs for the biodiversity card and picker. */
    readonly ecosystemPrograms?: readonly {
      readonly id: string;
      readonly name: string;
      readonly kind: string;
      readonly practice: string;
      readonly creditUnit: string;
      readonly creditPriceCents: number;
      readonly registryFeeCentsPerAcre: number;
      readonly contractYears: number;
      readonly creditRatePerAcreYear: number;
      readonly eligibleCropIds: readonly string[];
      readonly enablingTool: string;
    }[];
  };
  /** Wildlife control catalogue: costs, targets and efficacy from WILDLIFE_CONTROLS. */
  readonly wildlife?: {
    readonly controls: readonly {
      readonly id: string;
      readonly name: string;
      readonly targetIds: readonly string[];
      readonly costCentsPerAcre: number;
      readonly efficacy: number;
      readonly persistenceDays: number;
      readonly habituationPerDay: number;
    }[];
    readonly species?: readonly {
      readonly id: string;
      readonly name: string;
      readonly crops: readonly string[];
      readonly peakDay: number;
      readonly spreadDays: number;
      readonly vulnerableFromDay: number;
      readonly vulnerableToDay: number;
      readonly damagePerAnimalDay: number;
      readonly economicThreshold: number;
      /** Which part of its season the species is in on this run day. */
      readonly flockPhase?: string;
    }[];
    readonly maxControlsPerField?: number;
    readonly maxDamageShare?: number;
    readonly cropValueCentsPerAcre?: number;
    readonly enablingTool?: string;
  };
  /** Diversified-enterprise counts; present only when the seam exists. */
  readonly diversified?: {
    readonly events: number;
    readonly energySites: number;
    readonly digesters: number;
    /** Fields converted to energy sites; crop actions refuse them. */
    readonly energySiteFieldIds?: readonly string[];
    /** Published conversion quotes per field and technology (bounded). */
    readonly energyQuotes?: readonly {
      readonly fieldId: string;
      readonly technology: string;
      readonly acres: number;
      readonly capitalCents: number;
      readonly annualRevenueCents: number;
      readonly paybackYears: number;
      readonly paybackBasis: 'catalog' | 'metered';
      readonly capacityKw: number;
      readonly affordable: boolean;
      /** F-02: staged conversion diagnostics so the 1-acre path is visible. */
      readonly minStageAcres: number;
      readonly minCapitalCents: number;
      readonly affordableAcres: number;
      readonly financing: string;
      /** F-01: no-capex hosted lease option priced on the same field. */
      readonly leaseCapitalCents: number;
      readonly leaseAnnualRevenueCents: number;
      readonly leaseAffordable: boolean;
      readonly financingModes: readonly string[];
    }[];
  };
  /** Current-day weather signal and derived risk indices, when a seed is known. */
  /** Persisted water-right allocations with annual limit, use and expiry. */
  readonly waterRights?: readonly {
    readonly id: string;
    readonly sourceType: string;
    readonly acres: number;
    readonly annualLimitMl: number;
    readonly usedMl: number;
    readonly remainingMl: number;
    readonly priorityYear?: number;
    readonly expiresYearIndex?: number;
    readonly energyCostCentsPerKwh?: number;
  }[];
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
    readonly dailyAnchorGapMm?: number;
    readonly seasonAnchorGapMm?: number;
    readonly solarAnchorGapMj?: number;
    readonly smokeIndex?: number | null;
    readonly smokeRestrictIndex?: number;
    readonly smokeBasis?: string;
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
    readonly spikeProbabilityBand?: SpikeProbabilityBand;
    /**
     * Bounded next-days outlook, every variable as its central 80% band.
     * Purpose: decision surfaces read lower/upper bounds; no UI forecast.
     */
    readonly forecastOutlook?: readonly PublishedForecastBandDay[];
    readonly forecastBand?: {
      readonly band: string;
      readonly wetStreakDays: number;
      readonly dryStreakDays: number;
      readonly pWetTomorrow: number;
      readonly regime: string;
    };
    readonly trafficabilityByFieldId?: Readonly<
      Record<
        string,
        {
          readonly fieldId: string;
          readonly trafficable: boolean;
          readonly reason: string;
          readonly sprayCode: string;
          readonly harvestCode: string;
        }
      >
    >;
    readonly worstCase?: {
      readonly fieldId: string;
      readonly trafficable: boolean;
      readonly reason: string;
      readonly sprayCode: string;
      readonly harvestCode: string;
    } | null;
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
    /**
     * Unified bounded watch list over every durable asset that can gate work
     * (P-05-1). Built from persisted asset condition, work-order pause/binding
     * records and the water/power seams; never a second gating model.
     */
    readonly assetWatch: readonly AssetWatchView[];
    readonly machines: readonly {
      readonly machineId: string;
      readonly coldStartRiskPct: number;
      readonly laidUp: boolean;
      readonly layUpProtected?: boolean;
      readonly idle?: boolean;
      readonly busy?: boolean;
      readonly activeWorkOrderIds?: readonly string[];
      readonly freezing: boolean;
      readonly freezingBasis?: 'temperature' | 'calendar';
      readonly daysUntilFreeze?: number;
      readonly freezeWindowStartDay?: number;
      readonly mudWorkHours: number;
      readonly condition: number;
      readonly grounded: boolean;
      readonly available: boolean;
      readonly layUpStructureId: string | null;
      readonly layUpThroughYearIndex?: number | null;
      readonly coldExposureCount?: number;
      readonly coldExposureCap?: number;
      readonly lastColdExposureYearIndex?: number | null;
      readonly lastColdExposureDay?: number | null;
      readonly readyTick?: number | undefined;
      readonly enablingTool?: string | undefined;
    }[];
    readonly structures: readonly {
      readonly id: string;
      readonly condition: number;
      readonly resaleValueCents: number;
      readonly stormDamagePct: number;
      readonly floodProtected: boolean;
      readonly cause: string | null;
      readonly dustLoadPct?: number | undefined;
      readonly dustAdvisory?: boolean | undefined;
      readonly dustRefusal?: boolean | undefined;
      readonly lotCount?: number | undefined;
      readonly enablingTool?: string | undefined;
    }[];
    /**
     * Gate rows for the Security desk: condition, inspection clock, served
     * scope, site lock state and the access entries the engine gates today.
     */
    readonly gates: readonly {
      readonly id: string;
      readonly conditionPct: number;
      readonly dueDay: number;
      readonly daysUntilDue: number;
      readonly overdueDays: number;
      readonly failed: boolean;
      readonly servesFieldId: string | null;
      readonly lastInspectedDay: number | null;
      readonly lastInspectedYearIndex: number | null;
      readonly lock: {
        readonly siteId: string;
        readonly installed: boolean;
      };
      readonly access: readonly {
        readonly entry: string;
        readonly state: 'open' | 'locked' | 'blocked';
        readonly reason: string;
      }[];
    }[];
    /** Perimeter theft read shared by the gate card and the security desk. */
    readonly perimeter: {
      readonly theftExposureFactor: number;
      readonly theftDeterrenceFactor: number;
      readonly gateUpliftPct: number;
      readonly fenceUpliftPct: number;
      readonly failedAssetIds: readonly string[];
    };
    /** Typed security status shared with the security desk tool. */
    readonly securityStatus?: ReturnType<
      typeof import('./farm-security.ts').securityStatusView
    >;
    readonly power: {
      readonly gridUp: boolean;
      readonly cause?: string;
      readonly outageDaysRemaining: number;
      readonly generatorFuelL: number;
      readonly reportAgainExtends?: boolean;
      readonly availabilityFactor?: number;
      readonly outageDaysUsedYear?: number;
      readonly outageDaysTotalYear?: number;
      readonly outageDaysUnservedYear?: number;
      readonly maxOutageDaysPerYear?: number;
    } | null;
    readonly binDustRisk: readonly {
      readonly lotId: string;
      readonly riskIndex: number;
      readonly advisory: boolean;
      readonly lossRisk: boolean;
    }[];
    readonly winterisation: {
      readonly deadlineDay: number;
      readonly dueCount: number;
      readonly burstCostEstimateCents: number;
      /** Coldest field-local overnight minimum from the burst rule's field weather. */
      readonly forecastMinC: number;
      /** True when an active frost or a sub-zero field forecast can burst a pipe. */
      readonly freezeRiskTonight: boolean;
      readonly basis: 'advisory-forecast';
      readonly settlementInput: false;
      readonly projectedFields: readonly string[];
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
    /**
     * Community observation block sourced from `communityObservationBlock`.
     * Purpose: exposes the persisted complaint chain (neighbour, kind, day,
     * standing delta) alongside the conduct channel without duplicating alerts.
     */
    readonly community?: {
      readonly averageStanding: number;
      readonly band: string;
      readonly neighbourCount: number;
      readonly donationCount?: number;
      readonly intakeRemainingUnits?: number | null;
      readonly complaintChain: readonly {
        readonly id: string;
        readonly code: string;
        readonly kind: string;
        readonly source: string;
        readonly neighbourId?: string;
        readonly day: number;
        readonly yearIndex: number;
        readonly standingDelta: number;
      }[];
    };
    readonly ecosystemCredits: number;
    readonly compoundFactor?: number;
    readonly activeHazardCount: number;
    readonly campaignId?: string;
    readonly neighbours: readonly {
      readonly id: string;
      readonly name?: string;
      readonly kind?: string;
      readonly acres?: number;
      readonly cropId?: string;
      readonly distanceKm?: number;
      readonly bearing?: string;
      readonly sensitiveCrop?: boolean;
      readonly standing?: number;
      readonly complaints?: number;
      readonly lastInteractionDay?: number | undefined;
      readonly donations?: number;
      readonly donationHistory?: readonly {
        readonly day: number;
        readonly yearIndex: number;
        readonly standingGain: number;
        readonly productId?: string;
        readonly amountCents?: number;
      }[];
    }[];
    readonly incidents: readonly {
      readonly id: string;
      readonly kind: string;
      readonly status: string;
      readonly remainingActions: readonly string[];
      readonly deadlineDay: number;
      /** Year of the deadline; day alone was wrong across New Year. */
      readonly deadlineYearIndex?: number;
      /** Steps already filed, so the card can show done of total. */
      readonly completedActions?: readonly string[];
      readonly actionCount?: number;
      readonly completedCount?: number;
      readonly lossPerDayCents: number;
      readonly responseScore?: number;
    }[];
    readonly floodProtected: {
      readonly machines: number;
      readonly structures: number;
    };
  };
  /** Contractor bookings, standing and shared NPC capacity. */
  readonly contractor: {
    readonly bookings: readonly {
      readonly id: string;
      readonly kind: string;
      readonly dueDay: number;
      readonly dueYearIndex: number;
      readonly amountCents: number | null;
      readonly service?: string | null;
      readonly fieldId?: string | null;
      readonly weekIndex?: number;
      readonly crewDays?: number;
      readonly lockedCostCents?: number;
      readonly ratePerAcre?: number | null;
      readonly quotedRatePerAcre?: number | null;
      readonly status?: string;
      readonly standStage?: string | null;
      readonly enablingTool?: string | null;
      readonly nextEnablingTool?: string | null;
      readonly remainingCapacityPct?: number;
      readonly recordedOnly?: boolean;
      readonly cancellationPenaltyCents?: number;
      readonly enablingApplied?: boolean;
    }[];
    readonly quotes?: {
      readonly spraying: {
        readonly firstWeek: number;
        readonly weeks: readonly {
          readonly remainingCapacityPct: number;
          readonly quotedRateCents: number;
        }[];
        readonly nextAction: string;
      };
      readonly combineHarvest?: {
        readonly firstWeek: number;
        readonly weeks: readonly {
          readonly poolCrewDays: number;
          readonly bookedCrewDays: number;
          readonly remainingCapacityPct: number;
          readonly quotedRateCents: number;
        }[];
        readonly nextWeekWithCapacity: number | null;
        readonly nextAction: string;
      };
      readonly till?: {
        readonly firstWeek: number;
        readonly weeks: readonly {
          readonly remainingCapacityPct: number;
          readonly quotedRateCents: number;
          readonly availableCrewDays: number;
        }[];
        readonly nextAvailableWeek: number | null;
        readonly nextAction: string;
      };
      readonly drill?: {
        readonly firstWeek: number;
        readonly weeks: readonly {
          readonly weekIndex: number;
          readonly remainingCapacityPct: number;
          readonly quotedRateCents: number;
        }[];
        readonly nextAction: string;
      };
    };
    readonly contractorScore?: number;
    readonly contractorBand?: string;
    /** Published 0.8-1.2x pool multiplier for the standing score. */
    readonly contractorAllocationFactor?: number;
    readonly bookingsRemainingCapacityPct?: number;
    readonly npcContractorCapacityPct: number;
  };
  /** Compact crew and herd-care readiness for delegation and daily chores. */
  readonly readiness: {
    readonly crew: readonly CrewReadinessObservation[];
    readonly herdCare: readonly HerdCareObservation[];
    /** Per-foreman autonomy policy with the Night outcome it would produce. */
    readonly delegationPolicies?: readonly DelegationPolicyObservation[];
  };
  /** Delegation gates disclosed before an agent names a chore or work order. */
  readonly foremanAllowlist?: readonly string[];
  readonly foremanBlockedOperations?: readonly string[];
  readonly taskKindMinSkill?: Readonly<Record<string, number>>;
  /** Critical delegated work still awaiting a manager review. */
  readonly reviewBacklog?: {
    readonly criticalUnreviewed: number;
    readonly taskIds: readonly string[];
    /** Per-ticket status so a failed ticket is not read as accepted. */
    readonly entries?: readonly {
      readonly id: string;
      readonly status?: string;
    }[];
  };
  /** Owner capacity and hours, always derived from state; seam extras when present. */
  readonly owner?: ReturnType<typeof ownerStatusPayload> & {
    readonly status?: string;
    readonly unavailable?: boolean;
    readonly recoveryDaysRemaining?: number;
    readonly laborFactor?: number;
    readonly coverageHint?: string;
    readonly blockedCapabilities?: readonly string[];
    readonly alternatives?: readonly string[];
    readonly condition?: string;
    readonly capacityMultiplier?: number;
    readonly expectedRecoveryDay?: number;
    readonly ownerHoursUsed?: number;
    readonly ownerHoursBudget?: number;
    readonly directReports?: number;
  };
  /** Present when value-added processing state exists; never synthesized. */
  readonly valueAdded?: ReturnType<typeof valueAddedObservation>;
  readonly tax?: {
    readonly incomeCents: number;
    readonly taxDueCents: number;
    readonly prepaidCents: number;
    readonly balanceDueCents: number;
    /** Overpayment the engine would refund; same formula as the tax sheet. */
    readonly refundCents: number;
    readonly filedThisYear: boolean;
    readonly extensionThisYear: boolean;
  };
  /** Labour penalty disclosure and reserve from the Night markers. */
  readonly labourComplianceView?: {
    readonly assessedPenaltyCents: number;
    readonly lastPenaltyNight: {
      readonly yearIndex: number;
      readonly day: number;
    } | null;
    readonly penaltyNoticeCount: number;
    readonly unfiledMarkers: readonly string[];
    readonly enablingTool: string;
    readonly freshAsOfDay: number;
  };
  readonly labourReserveView?: {
    readonly onCallHead: number;
    readonly bondCents: number;
    readonly lastDraw: {
      readonly yearIndex: number;
      readonly day: number;
    } | null;
    readonly configured: boolean;
    readonly enablingTool: string;
    readonly freshAsOfDay: number;
  };
  readonly protected?: {
    readonly structureCount: number;
    readonly coveredFieldIds: readonly string[];
    /** Per-structure profile and age rows; absent on legacy observations. */
    readonly structures?: readonly {
      readonly id: string;
      readonly fieldId: string;
      readonly kind: string;
      readonly label: string;
      readonly coveredAcres: number;
      readonly yieldMultiplier: number;
      readonly energyCentsPerNight: number;
      readonly seasonExtensionDays: number;
      readonly capitalCents: number;
      readonly installedYearIndex: number;
      readonly installedDay: number;
      readonly ageDays: number;
    }[];
    readonly enablingTool?: string;
  };
  readonly postharvest?: {
    readonly lineCount: number;
    readonly maxLines: number;
    readonly processedKgToday: number;
    readonly lines?: readonly {
      readonly id: string;
      readonly kind: string;
      readonly capacityKgPerDay: number;
      readonly remainingKg: number;
    }[];
    readonly gradedLots?: readonly {
      readonly lotId: string;
      readonly grade: string | null;
      readonly ageDays: number;
      readonly shelfLifeDays: number;
      readonly quantity?: number;
      readonly unit?: string;
      readonly valueCents?: number;
      readonly spoiled: boolean;
      readonly enablingTool: string;
    }[];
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
  /**
   * The run's loaded catalog bundle. Catalog-backed views resolve rows through
   * it so a custom bundle's provisional/uncertainty provenance reaches the
   * player; the shipped JSON imports remain a documented fallback.
   */
  readonly catalog?: LoadedCatalogBundle;
  readonly systemNames?: readonly TickSystemName[];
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
  /** Disclosed drops from the bounded notice slice, with a same-day delta. */
  readonly noticesDropped?: number;
  readonly noticesDroppedDelta?: number;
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

import { fishGrade } from './animal-enterprises.ts';
import {
  type EmergencyMicroCreditObservation,
  emergencyMicroCreditObservation,
} from './credit.ts';
import { honeyLotHoldUntilTick, lotSourceHerdIds } from './food-safety.ts';
import {
  greenhouseDiseaseFactor,
  greenhouseEnergyRateForDay,
} from './greenhouse-climate.ts';
import {
  adviceConfidenceLabel,
  alertPriority,
  byId,
  crewPayRampProjection,
  domainObservationAlerts,
  fieldDecisionProjection,
  herdDecisionProjection,
  humanizeAlertMessage,
  mergeAlertsById,
  optionalChanges,
  type PublishedForecastBandDay,
  perennialPaybackAlerts,
  resolveDate,
  resolvedForecastOutcomes,
  resolveEnablingTool,
  valueAddedObservation,
} from './observe-alerts.ts';
import {
  bindObservationCatalog,
  buildObservationContext,
  buildObservationTail,
  drainageRetentionReadout,
  ecosystemProgramCatalogue,
  herdClimateProjection,
  herdDetailView,
  withdrawalDaysRemaining,
} from './observe-views.ts';
import { protectedCoverShare } from './protected-cultivation.ts';
import { COMPACTION_PROJECTION_ID } from './soil-grading.ts';
import { effectiveDrainageCoefficientMmPerDay } from './tile-drainage.ts';

export { resolveDate } from './observe-alerts.ts';
export {
  MAX_OBSERVED_NOTICES,
  NEAR_TERM_DEADLINE_DAYS,
  TERMINAL_WORK_ORDER_STATUSES,
} from './observe-views.ts';

function copperRiskAlerts(state: FarmState): AlertObservation[] {
  const mineralMix = state.inventory.find(
    (lot) => lot.productId === 'mineral-mix' && lot.quantity > 0,
  );
  if (mineralMix === undefined) return [];
  const enabling = validateRegisteredToolReference('assess_copper_risk');
  return state.livestock.flatMap((herd) => {
    if (herd.speciesId !== 'sheep') return [];
    const risk = assessCopperRisk({
      speciesId: herd.speciesId,
      productId: mineralMix.productId,
      quantityKg: Math.min(1, mineralMix.quantity),
      head: Math.max(1, herd.head),
    });
    if (!risk.poisoned) return [];
    return [
      {
        id: `copper-risk:${herd.id}`,
        kind: 'event' as const,
        severity: 'high' as const,
        message: `COPPER_RISK: sheep herd ${herd.id} is fed cattle mineral-mix, which carries copper sheep cannot excrete (${risk.band} band); switch to sheep-mineral`,
        requires: 'assess_copper_risk',
        ...(enabling.ok ? { enablingTool: enabling.tool } : {}),
        data: {
          code: 'COPPER_RISK',
          band: risk.band,
          severity: risk.severity,
          doseMgPerHead: risk.doseMgPerHead,
          recommendedProductId: risk.recommendedProductId,
          provisional: risk.provisional,
        },
      },
    ];
  });
}

/** Collects value-added batch and post-harvest graded-lot source/output links. */
function observationLineage(state: FarmState): readonly LineageObservation[] {
  const rows: LineageObservation[] = [];
  const readout = (outputLotId: string) => {
    const lot = state.inventory.find(
      (candidate) => candidate.id === outputLotId,
    );
    if (lot === undefined) return {};
    const sourceHerdIds = lotSourceHerdIds(lot, state.inventory);
    return {
      ...(sourceHerdIds.length === 0 ? {} : { sourceHerdIds }),
      ...(lot.residueTestResult === undefined
        ? {}
        : { residueTest: { ...lot.residueTestResult } }),
    };
  };
  for (const batch of state.extendedSystems?.valueAdded?.batches ?? []) {
    if (batch.sourceLotId === undefined) continue;
    rows.push({
      sourceLotId: batch.sourceLotId,
      outputLotId: batch.outputLotId,
      batchId: batch.id,
      ...readout(batch.outputLotId),
    });
  }
  for (const lot of state.inventory) {
    if (!isGradedLotId(lot.id)) continue;
    const sourceLotId = lot.id.slice(0, lot.id.indexOf(GRADED_LOT_ID_SUFFIX));
    if (sourceLotId.length === 0) continue;
    rows.push({
      sourceLotId,
      outputLotId: lot.id,
      batchId: lot.id,
      ...readout(lot.id),
    });
  }
  return rows.sort((left, right) =>
    compareCodeUnits(
      `${left.sourceLotId}|${left.outputLotId}`,
      `${right.sourceLotId}|${right.outputLotId}`,
    ),
  );
}

export interface CarryoverObservation {
  readonly yearIndex: number;
  readonly day: number;
  readonly orders: readonly {
    readonly id: string;
    readonly status: string;
    readonly operation?: string;
    readonly machineId?: string | null;
    /** Persisted pause code, so a blocked order can say why it is held. */
    readonly pausedReason?: string | null;
    readonly pausedDay?: number | null;
    readonly pausedYearIndex?: number | null;
    readonly pausedDays: number;
    readonly machineHoldRemainingDays: number;
    readonly overdueDays: number;
    readonly overdueBumps: number;
    readonly bumpCap: number;
    readonly autoCancelDays: number;
    readonly windowOpen: boolean;
    /** Resume read/action that matches the window state. */
    readonly nextEnablingTool?: string;
  }[];
  readonly lifecycleAges?: readonly {
    readonly kind: string;
    readonly status: string;
    readonly sinceYearIndex: number;
    readonly sinceDay: number;
    readonly ageDays: number;
  }[];
}

export interface ManureReadinessObservation {
  readonly mmp: {
    readonly planFiled: boolean;
    readonly annualUpdateDue: boolean;
    readonly annualUpdateOverdue: boolean;
    readonly overduePenaltyCents: number;
    readonly recordCount: number;
    readonly thresholdAu: number;
    readonly enablingTool?: string;
  };
  /** Pollution-liability rider cover persisted on the farm. */
  readonly pollutionRider: {
    readonly active: boolean;
    readonly capCents: number;
    readonly premiumCents: number;
  };
  readonly storageKinds: readonly {
    readonly kind: string;
    readonly label: string;
    readonly overflowFineCents: number;
  }[];
  readonly storage: readonly {
    readonly id: string;
    readonly kind: string;
    readonly label: string;
    readonly capacityKg: number;
    readonly levelKg: number;
    readonly fillPct: number;
    readonly freeboardKg: number;
    readonly daysToFull: number;
    readonly overflowFineCents: number;
    readonly conditionPct: number;
    readonly enablingTool?: string;
  }[];
  readonly windrows: readonly {
    readonly id: string;
    readonly facilityId: string;
    readonly feedstockKg: number;
    readonly finishedKg: number;
    readonly turnCount: number;
    readonly temperatureC: number;
    readonly cured: boolean;
    readonly stage: 'turning' | 'curing' | 'ready';
    readonly ageDays: number;
    readonly cureTargetDays: number;
    readonly lastTurnDay: number;
    readonly lastTurnYearIndex?: number;
  }[];
  readonly massLedger?: {
    readonly filledKg: number;
    readonly appliedKg: number;
    readonly hauledKg: number;
    readonly windrowFeedKg: number;
    readonly clampLossKg: number;
  };
  readonly applications: readonly {
    readonly id: string;
    readonly fieldId: string;
    readonly herdId: string;
    readonly yearIndex: number;
    readonly day: number;
    readonly manureKg: number;
    readonly acres: number;
    readonly applicationMethod: string;
    readonly appliedNitrogenLb: number;
    readonly phosphorusP2o5Lb: number;
    readonly potassiumK2oLb: number;
    readonly efficacyFactor?: number;
    readonly setbackBreach?: boolean;
    readonly setbackWarnings?: readonly string[];
    readonly enablingTool?: string;
  }[];
}

export interface LenderObservation {
  readonly pledgedCollateralIds: readonly string[];
  readonly payoffReadyIds: readonly string[];
  readonly releasedLienIds: readonly string[];
  readonly pledgedLots: readonly {
    readonly lotId: string;
    readonly valueCents: number;
    readonly warehouseReceipt: boolean;
    readonly payoffReady: boolean;
    readonly lienReleased: boolean;
  }[];
  readonly receiptedGrainCents: number;
  readonly advanceCents: number;
  readonly enforcementActive: boolean;
  readonly nextCovenantCheckDay: number;
  /** Operating-line due date and undrawn credit, from the lender schedule. */
  readonly operatingLineDueDay?: number;
  readonly operatingLineDaysRemaining?: number;
  readonly operatingLineHeadroomCents?: number;
  readonly enablingTool?: string;
  readonly payoffEnablingTool?: string;
}

function observedSystemNames(state: FarmState): readonly TickSystemName[] {
  const options = {
    events: {},
    ...(state.livestock.length > 0 ? { animals: {} } : {}),
    ...(state.apiary.length > 0 ? { apiary: {} } : {}),
    ...(state.supplyShocks === undefined ? {} : { supplyShocks: {} }),
  } as StandardSystemOptions;
  return standardSystemNames(options);
}

function carryoverObservation(
  state: FarmState,
): CarryoverObservation | undefined {
  const { yearIndex, day } = state.clock;
  const orders = state.workOrders
    .filter(
      (order) =>
        isPaused(order) ||
        overdueDays(order, day, yearIndex) > 0 ||
        (order.dueYearIndex ?? yearIndex) < yearIndex,
    )
    .map((order) => {
      const age = pausedDays(order, day, yearIndex);
      const windowOpen = resumeWindowOpen(order, day, yearIndex);
      return {
        id: order.id,
        status: order.status,
        operation: order.operation,
        machineId: order.machineId,
        pausedReason: order.pausedReason,
        pausedDay: order.pausedDay,
        ...(order.pausedYearIndex === undefined
          ? {}
          : { pausedYearIndex: order.pausedYearIndex }),
        pausedDays: age,
        machineHoldRemainingDays:
          isPaused(order) && order.machineId !== null
            ? Math.max(0, MACHINE_HOLD_DAYS - age)
            : 0,
        overdueDays: overdueDays(order, day, yearIndex),
        overdueBumps: order.overdueBumps ?? 0,
        bumpCap: OVERDUE_BUMP_CAP,
        autoCancelDays: AUTO_CANCEL_PAUSED_DAYS,
        windowOpen,
        nextEnablingTool: windowOpen
          ? 'resume_work_order'
          : 'get_work_order_resume',
      };
    })
    .sort((left, right) => compareCodeUnits(left.id, right.id));
  if (orders.length === 0) return undefined;
  return {
    yearIndex,
    day,
    orders,
  };
}

const CARE_DUE_INTERVAL_DAYS: Readonly<Record<string, number>> = {
  feed: 1,
  water: 1,
  bedding: 7,
  vet: 7,
  inspection: 14,
};

function herdCareWithDueDay(
  state: FarmState,
  rows: readonly HerdCareObservation[],
): readonly HerdCareObservation[] {
  if (rows.length === 0) return rows;
  const now = absoluteRunDay(state.clock.yearIndex, state.clock.day);
  return rows.map((row) => {
    const care = state.livestock.find((item) => item.id === row.herdId)?.care;
    let due = Number.POSITIVE_INFINITY;
    let lastDone: {
      reason: string;
      yearIndex: number;
      day: number;
    } | null = null;
    const consider = (
      reason: string,
      yearIndex: number | undefined,
      day: number | undefined,
      interval: number,
    ): void => {
      if (yearIndex === undefined || day === undefined) return;
      const candidate = absoluteRunDay(yearIndex, day) + interval;
      if (candidate < due) {
        due = candidate;
        lastDone = { reason, yearIndex, day };
      }
    };
    for (const reason of row.due) {
      const interval = CARE_DUE_INTERVAL_DAYS[reason];
      if (interval === undefined) {
        due = Math.min(due, now);
        continue;
      }
      if (reason === 'feed') {
        consider(reason, care?.lastFedYearIndex, care?.lastFedDay, interval);
      } else if (reason === 'water') {
        consider(
          reason,
          care?.lastWaterCheckYearIndex,
          care?.lastWaterCheckDay,
          interval,
        );
      } else if (reason === 'bedding') {
        consider(
          reason,
          care?.lastBeddingYearIndex,
          care?.lastBeddingDay,
          interval,
        );
      } else if (reason === 'vet') {
        consider(reason, care?.lastVetYearIndex, care?.lastVetDay, interval);
      } else if (reason === 'inspection') {
        consider(
          reason,
          care?.lastInspectionYearIndex,
          care?.lastInspectionDay,
          interval,
        );
      }
    }
    if (!Number.isFinite(due)) return row;
    const dueYearIndex = Math.floor(due / DAYS_PER_CROP_YEAR);
    return {
      ...row,
      dueYearIndex,
      dueDay: due - dueYearIndex * DAYS_PER_CROP_YEAR + 1,
      lastDone,
      overdueDays: Math.max(0, now - due),
      daysUntilDue: due - now,
    };
  });
}

function manureReadinessObservation(
  state: FarmState,
): ManureReadinessObservation | undefined {
  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  const storage = manureStorageFor(state);
  const records =
    state.extendedSystems?.compliance?.manureApplicationRecords ?? [];
  if (plan === undefined && storage === undefined && records.length === 0) {
    return undefined;
  }
  const cadence = mmpCadenceView(state);
  const mmpTool = validateRegisteredToolReference('get_mmp_status');
  const storageTool = validateRegisteredToolReference('manage_manure');
  const applicationTool = validateRegisteredToolReference(
    'get_manure_applications',
  );
  const now = state.clock.yearIndex * 365 + state.clock.day;
  return {
    mmp: {
      planFiled: cadence.planFiled,
      annualUpdateDue: cadence.annualUpdateDue,
      annualUpdateOverdue: cadence.annualUpdateOverdue,
      overduePenaltyCents: cadence.overduePenaltyCents,
      recordCount: records.length,
      thresholdAu: MMP_ANIMAL_UNIT_THRESHOLD,
      ...(mmpTool.ok ? { enablingTool: mmpTool.tool } : {}),
    },
    pollutionRider: (() => {
      const rider = pollutionRiderFor(state);
      return {
        active: rider.riderActive,
        capCents: rider.riderCapCents,
        premiumCents: pollutionRiderPremiumCents(rider.riderCapCents),
      };
    })(),
    storageKinds: Object.entries(MANURE_STORAGE_KINDS).map(([kind, entry]) => ({
      kind,
      label: entry.label,
      overflowFineCents: entry.overflowFineCents,
    })),
    storage: (storage?.facilities ?? []).map((facility) => ({
      id: facility.id,
      kind: facility.kind,
      label: MANURE_STORAGE_KINDS[facility.kind].label,
      capacityKg: facility.capacityKg,
      levelKg: facility.levelKg,
      fillPct: Math.round(
        (facility.levelKg / Math.max(1, facility.capacityKg)) * 100,
      ),
      freeboardKg: Math.max(0, facility.capacityKg - facility.levelKg),
      daysToFull: daysToFull(state, facility.id),
      overflowFineCents: MANURE_STORAGE_KINDS[facility.kind].overflowFineCents,
      conditionPct: facility.conditionPct,
      ...(storageTool.ok ? { enablingTool: storageTool.tool } : {}),
    })),
    windrows: (storage?.windrows ?? []).map((windrow) => ({
      id: windrow.id,
      facilityId: windrow.facilityId,
      feedstockKg: windrow.feedstockKg,
      finishedKg: windrow.finishedKg,
      turnCount: windrow.turnCount,
      temperatureC: windrow.temperatureC,
      cured: windrow.cured,
      stage: windrow.cured
        ? ('ready' as const)
        : windrow.turnCount >= COMPOST_TURNS_REQUIRED
          ? ('curing' as const)
          : ('turning' as const),
      ageDays: Math.max(
        0,
        now - (windrow.builtYearIndex * 365 + windrow.builtDay),
      ),
      cureTargetDays: COMPOST_CURE_DAYS,
      lastTurnDay: windrow.lastTurnDay,
      ...(windrow.lastTurnYearIndex === undefined
        ? {}
        : { lastTurnYearIndex: windrow.lastTurnYearIndex }),
    })),
    ...(storage?.massLedger === undefined
      ? {}
      : { massLedger: { ...storage.massLedger } }),
    applications: records.map((record) => ({
      id: record.id,
      fieldId: record.fieldId,
      herdId: record.herdId,
      yearIndex: record.appliedAt.yearIndex,
      day: record.appliedAt.day,
      manureKg: record.manureKg,
      acres: record.acres,
      applicationMethod: record.applicationMethod,
      appliedNitrogenLb: record.appliedNitrogenLb,
      phosphorusP2o5Lb: record.phosphorusP2o5Lb,
      potassiumK2oLb: record.potassiumK2oLb,
      ...(record.efficacyFactor === undefined
        ? {}
        : { efficacyFactor: record.efficacyFactor }),
      ...(record.setbackBreach === undefined
        ? {}
        : { setbackBreach: record.setbackBreach }),
      ...(record.setbackWarnings === undefined
        ? {}
        : { setbackWarnings: record.setbackWarnings.slice(0, 4) }),
      ...(applicationTool.ok ? { enablingTool: applicationTool.tool } : {}),
    })),
  };
}

function lenderObservation(state: FarmState): LenderObservation | undefined {
  const applications = state.programsState?.applications ?? [];
  const breaches = openCovenantBreaches(applications, state.clock.yearIndex);
  const collateralIds = [
    ...new Set(
      applications
        .filter((entry) => entry.startsWith(COLLATERAL_PLEDGE_PREFIX))
        .map((entry) => entry.slice(COLLATERAL_PLEDGE_PREFIX.length)),
    ),
  ].sort(compareCodeUnits);
  if (
    collateralIds.length === 0 &&
    breaches.length === 0 &&
    state.finance.defaultedLoanId == null
  ) {
    return undefined;
  }
  const tool = validateRegisteredToolReference('get_lender_status');
  const payoffTool = validateRegisteredToolReference('pay_off_lien');
  const pledgedIds = collateralIds.filter((id) =>
    isCollateralPledged(applications, id),
  );
  const collateral = eligibleCollateralFromState(state);
  return {
    pledgedCollateralIds: pledgedIds,
    payoffReadyIds: collateralIds.filter((id) =>
      hasLienPayoff(applications, id),
    ),
    releasedLienIds: collateralIds.filter((id) =>
      hasLienRelease(applications, id),
    ),
    pledgedLots: pledgedIds.map((lotId) => ({
      lotId,
      valueCents: resolveCollateralValueCents(state, lotId) ?? 0,
      warehouseReceipt: hasWarehouseReceipt(applications, lotId),
      payoffReady: hasLienPayoff(applications, lotId),
      lienReleased: hasLienRelease(applications, lotId),
    })),
    receiptedGrainCents: collateral.grainWithReceiptsCents,
    advanceCents: borrowingBaseFromState(state),
    enforcementActive:
      breaches.length > 0 || state.finance.defaultedLoanId != null,
    nextCovenantCheckDay: COVENANT_CHECK_DAY,
    operatingLineDueDay: OPERATING_LINE_DUE_DAY,
    operatingLineDaysRemaining: OPERATING_LINE_DUE_DAY - state.clock.day,
    operatingLineHeadroomCents: Math.max(
      0,
      state.finance.operatingLineCents - state.finance.debtCents,
    ),
    ...(tool.ok ? { enablingTool: tool.tool } : {}),
    ...(payoffTool.ok ? { payoffEnablingTool: payoffTool.tool } : {}),
  };
}

export function observationPoultryNextActions(state: FarmState) {
  return poultryNextActions(state);
}

// @lat: [[design-decisions#Design decisions#Hash order]]
// @lat: [[architecture#Architecture#Module layers]]
/**
 * Builds the agent-visible observation without leaking internal state: the single
 * projection consumed by prompts, tools and scoring, deterministic and bounded.
 * Collections are ordered by code units, never locale.
 */
export function buildObservation(
  state: FarmState,
  options: ObservationOptions = {},
): Observation {
  // Bind before any view is built: catalog-backed projections must read the
  // run's bundle, not the shipped fallback JSON. Rebinding per call keeps two
  // runs with different bundles from sharing a stale catalog.
  bindObservationCatalog(options.catalog);
  const { clock } = state;
  const programs = {
    baseAcres: state.programs.baseAcres,
    aph: state.programs.aph,
    eligibleCrops: Object.keys(state.programs.baseAcres)
      .filter((crop) => (state.programs.baseAcres[crop] ?? 0) > 0)
      .sort(),
    enablingTools: ['get_fsa_payment', 'file_acreage_report', 'apply_grant'],
  };
  const context = buildObservationContext(state, options);
  const tail = buildObservationTail(state, options, context);
  const v6 = v6ObservationViews(state, options.seed, options.catalog?.climate);
  const farmPlan = latestFarmPlan(state);
  const lineage = observationLineage(state);
  const carryover = carryoverObservation(state);
  const manure = manureReadinessObservation(state);
  const poultryNext = observationPoultryNextActions(state);
  const lender = lenderObservation(state);
  const tmrMixLots = state.inventory.filter(
    (lot) => lot.productId === 'tmr-ration' && lot.tmrMix !== undefined,
  );
  const tmrMixing = {
    lotCount: tmrMixLots.length,
    frozenFeedCount: tmrMixLots.filter(
      (lot) =>
        lot.tmrMix?.frozenSilage === true || lot.tmrMix?.soakedHay === true,
    ).length,
    untrafficablePadCount: tmrMixLots.filter(
      (lot) =>
        (lot.tmrMix?.pad?.waterFraction ?? 0) >= 0.85 ||
        (lot.tmrMix?.pad?.temperatureC ?? 99) < 2,
    ).length,
    lots: tmrMixLots.map((lot) => ({
      lotId: lot.id,
      components: lot.components ?? [],
      grainSharePct: lot.grainSharePct ?? lot.tmrMix?.grainSharePct ?? 0,
      calibrationDebitPct: lot.tmrMix?.calibrationDebitPct ?? 0,
      frozenSilage: lot.tmrMix?.frozenSilage === true,
      soakedHay: lot.tmrMix?.soakedHay === true,
      waterFraction: lot.tmrMix?.pad?.waterFraction ?? null,
      temperatureC: lot.tmrMix?.pad?.temperatureC ?? null,
      trafficOverride: lot.tmrMix?.pad?.trafficOverride === true,
    })),
    enablingTool: 'mix_tmr',
  };
  const flowerCooler = flowerCoolerStructures(state).map((structure) => {
    const heldBunches = flowerCoolerLoadBunches(state, structure.id);
    const capacityBunches = structure.bunchCapacity ?? 0;
    const failed = structure.condition <= STRUCTURE_FAILED_CONDITION_PCT;
    return {
      structureId: structure.id,
      assetId: structure.infrastructureAssetId ?? structure.id,
      conditionPct: structure.condition,
      failed,
      capacityBunches,
      heldBunches,
      remainingBunches: Math.max(0, capacityBunches - heldBunches),
      holdingTempC: structure.holdingTempC ?? null,
      holdingRhPct: structure.holdingRhPct ?? null,
      spoilageFactor: flowerCoolerSpoilageFactor(structure),
      enablingTool: failed ? 'repair_structure' : 'manage_storage',
    };
  });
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
    foremanAllowlist,
    foremanBlockedOperations,
    taskKindMinSkill,
  } = context;
  const {
    cashFlow,
    cashFlowAlerts,
    allAlerts,
    deadlines,
    notices,
    noticeCount,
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
    welfareCertification,
    grassFedCertification,
    flowerEnterpriseView,
    parlourCrew,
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
    speciesChoreView,
    labourComplianceView,
    labourReserveView,
  } = tail;
  const fieldById = new Map(state.fields.map((field) => [field.id, field]));
  const herdById = new Map(state.livestock.map((herd) => [herd.id, herd]));
  const workerById = new Map(
    (state.labour?.workers ?? []).map((w) => [w.id, w]),
  );
  const infoNetwork = state.extendedSystems?.infoNetwork;
  const resolvedOutcomes = resolvedForecastOutcomes(state.forecasts);
  const infoView =
    infoNetwork === undefined
      ? undefined
      : (() => {
          const current = { yearIndex: clock.yearIndex, day: clock.day };
          const active = activeSubscriptions(
            infoNetwork.subscriptionRecords,
            current,
          );
          const currentSubscriptionNoise = subscriptionNoiseMultiplier(
            infoNetwork.subscriptionRecords,
            current,
          );
          return {
            ...ADVISORY_PROJECTION_BASIS,
            projectedFields: [
              'noiseMultiplier',
              'sensorCoverage',
              'adviceReads.observedAt',
              'adviceReads.ageDays',
              'adviceReads.expiresAt',
              'adviceReads.accuracy',
              'adviceReads.bias',
              'adviceReads.confidence',
              'adviceReads.lagDays',
              'adviceReads.outcomeToDate',
              'pendingAdvice.dueAt',
            ],
            subscriptionIds: active.map((item) => item.subscriptionId),
            noiseMultiplier: currentSubscriptionNoise,
            adviceReadExpiry: (() => {
              const now = current.yearIndex * 365 + current.day;
              const expiring: string[] = [];
              const expired: string[] = [];
              for (const read of infoNetwork.adviceReads ?? []) {
                const daysToExpiry =
                  read.expiresAt.yearIndex * 365 + read.expiresAt.day - now;
                if (daysToExpiry < 0) expired.push(read.id);
                else if (daysToExpiry <= ADVICE_FRESHNESS_WARNING_DAYS) {
                  expiring.push(read.id);
                }
              }
              return { expiring, expired };
            })(),
            // Which hardware tightened the read, and by how much: coverage is
            // per source kind, never one blended number.
            sensorCoverage: {
              installedCount: (infoNetwork.sensors ?? []).length,
              marketNoiseMultiplier: marketSensorMultiplier(
                infoNetwork.sensors,
                current,
              ),
              weatherNoiseMultiplier: weatherSensorMultiplier(
                infoNetwork.sensors,
                current,
              ),
              sensors: (infoNetwork.sensors ?? [])
                .slice(0, 8)
                .map((sensor) => ({
                  id: sensor.id,
                  sensorId: sensor.sensorId,
                  kind: sensor.kind,
                  fieldId: sensor.fieldId,
                  coverageAcres: sensor.coverageAcres,
                  noiseMultiplier: sensor.noiseMultiplier,
                })),
            },
            coveredSourceIds: [
              ...new Set(active.flatMap((item) => item.coveredSourceIds)),
            ].sort(compareCodeUnits),
            availableSubscriptions: SUBSCRIPTION_CATALOG.map((offer) => {
              const expectedNoiseMultiplier =
                Math.round(
                  Math.max(
                    0.15,
                    Math.min(
                      1,
                      currentSubscriptionNoise * offer.noiseMultiplier,
                    ),
                  ) * 1000,
                ) / 1000;
              return {
                id: offer.id,
                costCents: offer.costCents,
                noiseMultiplier: offer.noiseMultiplier,
                expectedNoiseMultiplier,
                expectedNoiseReductionPct: Math.round(
                  (1 - expectedNoiseMultiplier / currentSubscriptionNoise) *
                    100,
                ),
                durationDays: offer.durationDays,
                coveredSourceIds: offer.coveredSourceIds,
                enablingTool: 'subscribe',
                lagReductionDays: offer.lagReductionDays,
              };
            }),
            knowledgeFlags: knowledgeFlagReadouts(
              infoNetwork.knowledgeFlags ?? [],
            ),
            eventOffers: eventOfferReadouts(infoNetwork.knowledgeFlags ?? []),
            adviceSources: PUBLISHED_ADVICE_SOURCES.map((source) => ({
              id: source.id,
              kind: source.kind,
              accuracy: source.accuracy,
              bias: source.bias,
              biasScore: adviceBiasScore(source.accuracy, source.bias),
              qualityMultiplier: adviceQualityMultiplier(source.id),
              costCents: source.costCents,
              lagDays: source.lagDays,
              ownerHours: source.ownerHours,
              sellsRecommendation: source.sellsRecommendation,
            })),
            adviceReads: activeAdviceReads(
              infoNetwork.adviceReads,
              current,
            ).map((read) => {
              const terms = publishedAdviceTerms(read.sourceId);
              const ageDays =
                read.observedAt === undefined
                  ? null
                  : Math.max(
                      0,
                      current.yearIndex * 365 +
                        current.day -
                        (read.observedAt.yearIndex * 365 + read.observedAt.day),
                    );
              const outcome =
                resolvedOutcomes.find(
                  (entry) =>
                    entry.topic === read.topic &&
                    entry.subjectId === read.subjectId,
                ) ??
                // A farm-wide read has no subject; fall back to the topic so
                // it keeps its outcome. A subject-scoped read never falls
                // back, so another subject's outcome is never credited.
                (read.subjectId === undefined
                  ? resolvedOutcomes.find((entry) => entry.topic === read.topic)
                  : undefined);
              return {
                ...ADVISORY_PROJECTION_BASIS,
                id: read.id,
                sourceId: read.sourceId,
                topic: read.topic,
                value: read.value,
                errorBand: read.errorBand,
                unit: adviceTopicUnit(read.topic),
                ...(read.minTempC === undefined
                  ? {}
                  : { minTempC: read.minTempC }),
                ...(read.subjectId === undefined
                  ? {}
                  : { subjectId: read.subjectId }),
                ...(read.observedAt === undefined
                  ? {}
                  : { observedAt: read.observedAt }),
                ageDays,
                expiresAt: read.expiresAt,
                // List terms stay visible, and the lag and fee actually
                // delivered after covering subscriptions ride beside them.
                deliveredLagDays: advisedLagDays(
                  terms.lagDays,
                  infoNetwork.subscriptionRecords,
                  current,
                  read.sourceId,
                ),
                chargedCostCents: advisedVisitCostCents(
                  read.sourceId,
                  terms.costCents,
                  infoNetwork.subscriptionRecords,
                  current,
                ),
                ...terms,
                // Accuracy and bias are published as a confidence label only,
                // never as a hidden multiplier or a UI-computed score.
                confidence: {
                  accuracy: terms.accuracy,
                  bias: terms.bias,
                  label: adviceConfidenceLabel(terms.accuracy),
                },
                // Per-source judgment: does this source fit the question?
                questionFit: adviceQuestionFit(read.sourceId, read.topic),
                ...(outcome === undefined ? {} : { outcomeToDate: outcome }),
              };
            }),
            pendingAdvice: [
              ...(infoNetwork.pendingAdviceRequests ?? []),
              ...(infoNetwork.weatherSignalRequests ?? []),
            ].map((request) => {
              const terms = publishedAdviceTerms(request.sourceId);
              return {
                ...ADVISORY_PROJECTION_BASIS,
                id: request.id,
                sourceId: request.sourceId,
                topic: request.topic,
                ...(request.subjectId === undefined
                  ? {}
                  : { subjectId: request.subjectId }),
                signalRef: request.signalRef,
                requestedAt: request.requestedAt,
                dueAt: request.dueAt,
                expiresAt: {
                  yearIndex: request.expiresYearIndex,
                  day: request.expiresDay,
                },
                costCents: terms.costCents,
                ownerHours: terms.ownerHours,
              };
            }),
            enablingTool: 'get_advice',
          };
        })();

  const advisoryLabel = ADVISORY_PROJECTION_BASIS;
  const advisoryFieldList = [
    'waterBudget.irrigationWindowAdvice',
    'establishment.yieldPotentialPerAcre',
    'establishment.nitrogenRecommendationLbAc',
    'beneficialReleases',
    'perennialBlock.yearsToBearing',
    'perennialBlock.nextHarvestYearIndex',
    'perennialBlock.horizonYears',
    'perennialBlock.bearsWithinHorizon',
    'forage.cutWindow',
    'forage.windrows',
  ];
  const advisoryHerdList = [
    'dailyOutput',
    'growth',
    'dailyOutputBasis',
    'growthBasis',
  ];
  const forecastFieldIds: string[] = [];
  const labeledWeather =
    weatherView.forecastBand === undefined
      ? weatherView
      : {
          ...weatherView,
          forecastBand: {
            ...weatherView.forecastBand,
            basis: FORECAST_ADVISORY_BASIS,
            settlementInput: false as const,
          },
        };
  if (weatherView.forecastBand !== undefined) {
    forecastFieldIds.push('weather:forecastBand');
  }
  if ((labeledWeather.forecastOutlook ?? []).length > 0) {
    forecastFieldIds.push('weather:forecastOutlook');
  }
  const labeledMarketReport =
    marketRhythm === undefined
      ? undefined
      : {
          enabled: true,
          appliedReports: marketRhythm.appliedReports.length,
          forecastSubjects: v6.forecast.subjects,
          forecastCount: v6.forecast.count,
          forecastSpreadPct: v6.forecast.spreadPct,
          basis: FORECAST_ADVISORY_BASIS,
          settlementInput: false as const,
          enablingTool: v6.forecast.enablingTool,
        };
  if (marketRhythm !== undefined) {
    forecastFieldIds.push('market:forecastSubjects');
  }
  forecastFieldIds.push('v6:forecast');
  assertForecastNotSettlementInput(
    labeledWeather.forecastBand,
    'weather.forecastBand',
  );
  for (const forecastDay of labeledWeather.forecastOutlook ?? []) {
    assertForecastNotSettlementInput(
      forecastDay,
      `weather.forecastOutlook:${forecastDay.targetDay}`,
    );
  }
  assertForecastNotSettlementInput(labeledMarketReport, 'marketReport');

  const forcedWindow = forcedWindowDeadline(state);
  const forcedDeadline =
    forcedWindow === undefined
      ? []
      : (() => {
          const tool = validateRegisteredToolReference(
            forcedWindow.enablingTool,
          );
          // An unresolved enabling tool must not erase the forced-liquidation
          // deadline itself: keep the row and drop only the bad tool reference.
          const { enablingTool: _raw, ...window } = forcedWindow;
          return [
            {
              ...window,
              ...(tool.ok === true ? { enablingTool: tool.tool } : {}),
            },
          ];
        })();
  const publishedDeadlines: readonly DeadlineObservation[] = [
    ...deadlines,
    ...forcedDeadline,
  ];
  const persistedDeadlineIds = publishedDeadlines.map(
    (deadline) => deadline.id,
  );
  const projectedIds = [
    ...state.fields.map((field) => `field_projection:${field.id}`),
    ...herds.flatMap((herd) => [
      `herd_projection:${herd.id}:daily_output`,
      `herd_projection:${herd.id}:growth`,
    ]),
    'soil:compaction_projection',
    ...state.fields.map((field) => `weed_projection:${field.id}:seedbank`),
    ...state.fields.map((field) => `${COMPACTION_PROJECTION_ID}:${field.id}`),
    ...forecastFieldIds,
  ];
  const persistedIdSet = new Set(persistedDeadlineIds);
  for (const id of projectedIds) {
    if (persistedIdSet.has(id)) {
      throw new Error(
        `advisory projection ${id} cannot be a persisted settlement input`,
      );
    }
  }
  const emergencyLoan = emergencyMicroCreditObservation(state);
  const channelRows = (options.catalog?.markets ??
    marketsCatalog) as unknown as {
    readonly channels?: readonly {
      readonly id: string;
      readonly name: string;
      readonly channel_type?: string;
      readonly crop_ids?: readonly string[];
    }[];
  };
  const parcelRows = (options.catalog?.parcels ??
    parcelsCatalog) as unknown as {
    readonly parcels?: readonly {
      readonly id: string;
      readonly name: string;
      readonly acres: number;
      readonly soil_class?: string;
      readonly features?: readonly string[];
      readonly starting_lease?: boolean;
      readonly annual_rent_cents_per_acre?: number | null;
      readonly purchase_price_cents_per_acre?: number | null;
    }[];
  };
  const optionRows = (options.catalog?.options ??
    optionsContractsCatalog) as unknown as {
    readonly contracts?: readonly {
      readonly id: string;
      readonly name: string;
      readonly underlying_crop_id: string;
      readonly kind: 'call' | 'put';
      readonly unit: string;
      readonly contract_size: number;
      readonly min_strike_cents: number;
      readonly max_strike_cents: number;
      readonly premium_pct: number;
      readonly margin_pct: number;
      readonly expiry_month: number;
      readonly expiry_day: number;
    }[];
  };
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
            enablingTool: item.enablingTool ?? tool.tool,
          },
        ];
      },
    ),
    ...(salesView === undefined ? {} : { sales: salesView }),
    ...(welfareCertification === undefined ? {} : { welfareCertification }),
    ...(grassFedCertification === undefined ? {} : { grassFedCertification }),
    ...(infoView === undefined ? {} : { info: infoView }),
    ...(parlourCrew.length === 0 ? {} : { parlourCrew }),
    ...(flowerEnterpriseView.byCrop.some(
      (budget) =>
        budget.revenueCents > 0 ||
        budget.costCents > 0 ||
        budget.cutCount > 0 ||
        budget.bunchesOnHand > 0,
    )
      ? { flowerEnterprise: flowerEnterpriseView }
      : {}),
    ...(flowerCooler.length === 0 ? {} : { flowerCooler }),
    domains: activeDomains(state),
    capabilities: domainCapabilityMap(state),
    programs,
    systems: options.systemNames ?? observedSystemNames(state),
    ...(carryover === undefined ? {} : { carryover }),
    ...(manure === undefined ? {} : { manureReadiness: manure }),
    ...(lender === undefined ? {} : { lender }),
    ...(farmPlan === undefined ? {} : { farmPlan }),
    ...(lineage.length === 0 ? {} : { lineage }),
    capacity,
    allowExternalLabor: externalLaborAllowed(state),
    ...(options.rounds === undefined ? {} : { rounds: options.rounds }),
    crewHired,
    crewHint: crewStrategyHint(state),
    fieldCount: state.fields.length,
    workOrderCount: workOrders.length,
    noticeCount,
    notices,
    ...(noticesDropped === 0 ? {} : { noticesDropped }),
    ...(actionableNotices === 0 ? {} : { actionableNotices }),
    storage: storageView,
    ...(tmrMixLots.length > 0 ? { tmrMixing } : {}),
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
      ...(emergencyLoan === undefined ? {} : { emergencyLoan }),
    },
    fields: fields.map((field): FieldObservation => {
      const source = fieldById.get(field.id);
      // The status belongs to this field's own texture constants: a clay
      // field must not inherit the silt-loam row's evidence, and an
      // unregistered texture is honestly untracked.
      const texture = source?.soil.texture;
      const evidenceStatus: EvidenceStatus =
        texture === undefined
          ? 'untracked'
          : evidenceStatusFor(
              `soil-${texture.replaceAll('_', '-')}-field-capacity-mm`,
            );
      const soilEvidence =
        texture === undefined
          ? undefined
          : (() => {
              const slug = texture.replaceAll('_', '-');
              return {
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
              };
            })();
      if (source === undefined) {
        return {
          ...field,
          evidenceStatus,
          ...(soilEvidence === undefined ? {} : { soilEvidence }),
        };
      }
      return {
        ...field,
        evidenceStatus,
        ...(soilEvidence === undefined ? {} : { soilEvidence }),
        dayLengthHours: dayLengthHours(clock.day, DAYLIGHT_LATITUDE_DEG),
        ...(source.plowRequiredNext === undefined
          ? {}
          : { plowRequiredNext: source.plowRequiredNext }),
        ...(source.cropStand === undefined
          ? {}
          : (() => {
              const ky = waterStressKyDiagnostics({
                cropId: source.cropStand.cropId,
                stage: source.cropStand.stage,
              });
              return {
                waterStressKy: ky.ky,
                waterStressKyStageFallback: ky.kyStageFallback,
                ...(source.cropStand.waterStressKyStage === undefined
                  ? {}
                  : {
                      waterStressKyStage: source.cropStand.waterStressKyStage,
                    }),
              };
            })()),
        ...(source.drainage === undefined
          ? {}
          : {
              drainageRetention: drainageRetentionReadout(source, clock),
              effectiveDrainageMmPerDay:
                Math.round(
                  effectiveDrainageCoefficientMmPerDay(
                    source.drainage,
                    clock.day,
                  ) * 10,
                ) / 10,
              ...(source.drainage.tile === null
                ? {}
                : {
                    tileCapacityMmPerDay:
                      source.drainage.tile.drainageCoefficientMmPerDay,
                  }),
            }),
        ...(source.greenhouseClimate === undefined
          ? {}
          : (() => {
              const climate = source.greenhouseClimate;
              const weatherSeed = options.seed ?? 'farmbench';
              const weather =
                weatherForStateRead({
                  seed: weatherSeed,
                  climate: state.climate,
                  yearIndex: clock.yearIndex,
                  day: clock.day,
                  ...(options.catalog?.climate === undefined
                    ? {}
                    : { climateCatalog: options.catalog.climate }),
                }) ?? dailyWeather(weatherSeed, clock.day);
              const coverShare =
                source.protectedStructure === undefined
                  ? 1
                  : protectedCoverShare(source);
              return {
                greenhouse: {
                  humidityPct: climate.humidityPct,
                  mode: climate.mode,
                  setpointC: climate.setpointC,
                  ...(climate.targetHumidityPct === undefined
                    ? {}
                    : { targetHumidityPct: climate.targetHumidityPct }),
                  degreeHours: climate.degreeHours,
                  stickyCount: climate.stickyCount,
                  beneficialReleases: climate.beneficialReleases,
                  fault: climate.fault ?? null,
                  energyRateCentsPerNight: greenhouseEnergyRateForDay(
                    weatherSeed,
                    clock.day,
                    climate,
                    weather,
                  ),
                  diseaseFactor:
                    1 +
                    (greenhouseDiseaseFactor({
                      humidityPct: climate.humidityPct,
                      beneficialReleases: climate.beneficialReleases,
                    }) -
                      1) *
                      coverShare,
                  enablingTool:
                    climate.stickyCount > 0
                      ? 'manage_greenhouse action=beneficials'
                      : 'manage_greenhouse action=climate',
                },
              };
            })()),
        ...(source.distanceToWaterM === undefined
          ? {}
          : { distanceToWaterM: source.distanceToWaterM }),
        ...(source.distanceToWellM === undefined
          ? {}
          : { distanceToWellM: source.distanceToWellM }),
        ...(source.distanceToHouseM === undefined
          ? {}
          : { distanceToHouseM: source.distanceToHouseM }),
        pestIncidentAdvisory: pestIncidentAdvisory(state, source),
        ...fieldDecisionProjection(
          source,
          state,
          options.seed,
          options.catalog,
        ),
        advisoryProjection: {
          ...advisoryLabel,
          projectedFields: advisoryFieldList,
        },
        ...(source.zones === undefined || source.zones.length === 0
          ? {}
          : {
              zones: source.zones.map((zone) => ({
                id: zone.id,
                displayName: zone.id,
                acres: zone.acres,
                ...(source.acres > 0
                  ? {
                      weightSharePct:
                        Math.round((zone.acres / source.acres) * 1000) / 10,
                    }
                  : {}),
                ...(zone.cropStand === undefined
                  ? {}
                  : { cropId: zone.cropStand.cropId }),
                ...(zone.soilWaterMm === undefined
                  ? {}
                  : { soilWaterMm: zone.soilWaterMm }),
                ...(source.zoneSoils?.[zone.id] === undefined
                  ? {}
                  : (() => {
                      const zoneSoil = source.zoneSoils[zone.id];
                      return {
                        soil: {
                          nitrogenKgHa:
                            Math.round(zoneSoil.nitrogenKgHa * 10) / 10,
                          phosphorusKgHa:
                            Math.round(zoneSoil.phosphorusKgHa * 10) / 10,
                          potassiumKgHa:
                            Math.round(zoneSoil.potassiumKgHa * 10) / 10,
                          ph: Math.round(zoneSoil.ph * 10) / 10,
                        },
                      };
                    })()),
                ...(zone.cropStand === undefined
                  ? {}
                  : {
                      standStage: zone.cropStand.stage,
                      gddAccrued: zone.cropStand.gddAccrued,
                      gddTarget: zone.cropStand.gddTarget,
                      waterStressKyStage:
                        zone.cropStand.waterStressKyStage ?? null,
                      etDeficitFactor: zone.cropStand.etDeficitFactor ?? null,
                      ...(() => {
                        const ky = waterStressKyDiagnostics({
                          cropId: zone.cropStand.cropId,
                          stage: zone.cropStand.stage,
                        });
                        return {
                          waterStressKy: ky.ky,
                          kyStageFallback: ky.kyStageFallback,
                        };
                      })(),
                    }),
                ...(zone.standStatus === undefined
                  ? {}
                  : { status: zone.standStatus }),
                ...(source.zoneHistories?.[zone.id] === undefined
                  ? {}
                  : {
                      history: source.zoneHistories[zone.id].map((entry) => ({
                        cropId: entry.cropId,
                        yearIndex: entry.yearIndex,
                        ...(entry.yieldPerAcre === undefined
                          ? {}
                          : { yieldPerAcre: entry.yieldPerAcre }),
                      })),
                    }),
              })),
            }),
        trafficableSourceTick: clock.ticks,
        trafficableAsOf: `${clock.yearIndex}:${clock.day}:${clock.phase}`,
      };
    }),
    herds: herds.map((herd) => {
      const source = herdById.get(herd.id);
      if (source === undefined) return herd;
      const decision = herdDecisionProjection(source, state);
      const blockingClock =
        decision.withdrawal?.blocked === true
          ? (herd.withdrawalClocks ?? [])[0]
          : undefined;
      const withdrawal =
        decision.withdrawal === undefined
          ? undefined
          : {
              ...decision.withdrawal,
              ...(blockingClock === undefined
                ? {
                    daysRemaining: withdrawalDaysRemaining(
                      decision.withdrawal.ticksRemaining,
                    ),
                  }
                : {
                    treatmentId: blockingClock.treatmentId,
                    product: blockingClock.product,
                    startedTick: blockingClock.startedTick,
                    withdrawalUntilTick: blockingClock.withdrawalUntilTick,
                    daysRemaining: blockingClock.daysRemaining,
                  }),
            };
      const projected = {
        ...herd,
        ...decision,
        ...herdClimateProjection({
          tMaxC: weatherView.tMaxC,
          tMinC: weatherView.tMinC,
          relativeHumidityPct: weatherView.relativeHumidityPct,
          windMs: weatherView.windMs,
          speciesId: herd.speciesId,
          ...(herd.shelterKind === undefined
            ? {}
            : { shelterKind: herd.shelterKind }),
          ...(herd.ventilationAirflowHours === undefined
            ? {}
            : { airflowHours: herd.ventilationAirflowHours }),
          densityRatio:
            (HERD_HOUSING_CAPS[herd.speciesId] ?? 100) > 0
              ? herd.head / (HERD_HOUSING_CAPS[herd.speciesId] ?? 100)
              : 0,
          waterAvailable: (herd.waterReserveL ?? 0) > 0,
        }),
        droughtForageFactor: droughtForageFactor(
          droughtActiveForState(state, clock),
        ),
        coverDaysRemaining: forageCoverDays(state),
        shelterKind: herd.shelterKind ?? 'open',
        ...(herd.waterQuality?.frozenFraction === undefined
          ? {}
          : {
              frozenFraction:
                Math.round(herd.waterQuality.frozenFraction * 1000) / 1000,
            }),
        ...(withdrawal === undefined ? {} : { withdrawal }),
        advisoryProjection: {
          ...advisoryLabel,
          projectedFields: advisoryHerdList,
        },
      };
      return { ...projected, detail: herdDetailView(projected) };
    }),
    ...(poultryNext.length === 0 ? {} : { poultryNextActions: poultryNext }),
    speciesChoreView,
    perennialPayback: perennialPaybackAlerts(state),
    ...(state.apiary.length > 0
      ? {
          apiary: apiary.map((row) => {
            const withdrawalUntil =
              row.miteDynamics?.withdrawalUntilTick ?? null;
            const holdUntil =
              withdrawalUntil === null
                ? null
                : (honeyLotHoldUntilTick(withdrawalUntil) ?? null);
            return {
              ...row,
              taintReadout: {
                id: `apiary_taint:${row.colonyId}:${row.storedGrade ?? 'ungraded'}`,
                grade: row.storedGrade ?? null,
                basis: 'persisted-state' as const,
                settlementInput: true,
                enablingTool: 'get_food_safety_status',
              },
              holdCountdown: {
                id: `apiary_hold:${row.colonyId}:${holdUntil ?? 'none'}`,
                holdUntilTick: holdUntil,
                ticksRemaining:
                  holdUntil === null
                    ? null
                    : Math.max(0, holdUntil - clock.ticks),
                basis: 'persisted-state' as const,
                settlementInput: true,
                enablingTool: resolveEnablingTool('get_apiary_status'),
              },
            };
          }),
        }
      : {}),
    ...(ponds === undefined
      ? {}
      : {
          ponds: ponds.map((pond) => ({
            ...pond,
            grade: fishGrade(pond.healthPct),
            gradeBasis: 'persisted-state' as const,
            gradeSettlementInput: true,
          })),
        }),
    ...(coop === undefined
      ? {}
      : (() => {
          const coopStanding = getBuyerStanding(state, COOP_DELIVERY_BUYER_ID);
          const sinceDeparture = coopDaysSinceDeparture(state);
          const cooldownDaysRemaining =
            sinceDeparture === null
              ? 0
              : Math.max(0, COOP_REJOIN_COOLDOWN_DAYS - sinceDeparture);
          const defaulted = coopDefaultExposure(state).debtCents > 0;
          const dueCall = state.scheduled.some(
            (item) => item.kind === 'coop_capital_call',
          );
          const preferredTool = defaulted
            ? 'pay_coop_call'
            : cooldownDaysRemaining > 0
              ? 'get_coop_status'
              : dueCall
                ? 'pay_coop_call'
                : 'deliver_to_coop';
          const enabling = validateRegisteredToolReference(preferredTool);
          const fallback = validateRegisteredToolReference('deliver_to_coop');
          const prerequisite = defaulted
            ? 'pay the defaulted co-op call with pay_coop_call'
            : cooldownDaysRemaining > 0
              ? `wait ${cooldownDaysRemaining} day(s) before rejoining; get_coop_status reads the current state`
              : dueCall
                ? 'fund and pay the scheduled co-op capital call with pay_coop_call'
                : 'hold a bushel lot and deliver it with deliver_to_coop';
          return {
            coop: {
              equityCents: coop.equityCents,
              valueCents: coopEquityValueCents(coop.equityCents),
              membershipShares: coop.membershipShares ?? 0,
              capitalCallCents: coop.capitalCallCents ?? 0,
              ...(coop.cashPatronageCents === undefined
                ? {}
                : { cashPatronageCents: coop.cashPatronageCents }),
              // Outstanding patronage on delivered-but-unpatronized bushels,
              // from the same helper the year-end settlement uses.
              patronageDueCents: patronageDueCents(state),
              deliveredBushels: coop.deliveredBushels ?? 0,
              patronizedBushels: coop.patronizedBushels ?? 0,
              standing: coopStanding.score,
              band: coopStanding.band,
              enablingTool: enabling.ok ? enabling.tool : fallback.tool,
              prerequisite,
              communityTermsMultiplier: coopStanding.termsMultiplier,
              communityTermsMultiplierLabel:
                'co-op buyer standing multiplier applied to payable terms',
              label: 'community terms multiplier',
              patronageOnDeliveredCents: retainedMarginCents(
                coop.deliveredBushels ?? 0,
                COOP_PATRONAGE_CENTS_PER_BU,
              ),
              cooldownDaysRemaining,
            },
          };
        })()),
    ...(reputation === undefined ? {} : { reputation }),
    ...(tail.regulatorStanding === undefined
      ? {}
      : { regulatorStanding: tail.regulatorStanding }),
    ...(labeledMarketReport === undefined
      ? {}
      : { marketReport: labeledMarketReport }),
    diversified: {
      events: diversified?.events.length ?? 0,
      energySites: diversified?.energySites.length ?? 0,
      digesters: diversified?.digesters.length ?? 0,
      ...(diversified === undefined
        ? {}
        : {
            energySiteFieldIds: [
              ...new Set(diversified.energySites.map((site) => site.fieldId)),
            ],
          }),
      energyQuotes: state.fields
        .filter((field) => field.energyUse === undefined)
        .slice(0, 8)
        .flatMap((field) =>
          ENERGY_TECHNOLOGIES.map((technology) => {
            const quote = energyConversionQuote(state, field.id, technology);
            const leaseQuote = energyConversionQuote(
              state,
              field.id,
              technology,
              undefined,
              'lease',
            );
            return {
              fieldId: quote.fieldId,
              technology: quote.technology,
              financing: quote.financing,
              acres: quote.acres,
              capitalCents: quote.capitalCents,
              annualRevenueCents: quote.annualRevenueCents,
              paybackYears: quote.paybackYears,
              paybackBasis: quote.paybackBasis,
              capacityKw:
                quote.acres *
                ENERGY_METER_PROFILES[technology].capacityKwPerAcre,
              affordable: quote.affordable,
              minStageAcres: quote.minStageAcres,
              minCapitalCents: quote.minCapitalCents,
              affordableAcres: quote.affordableAcres,
              leaseCapitalCents: leaseQuote.capitalCents,
              leaseAnnualRevenueCents: leaseQuote.annualRevenueCents,
              leaseAffordable: leaseQuote.affordable,
              financingModes: [...ENERGY_FINANCING_MODES],
            };
          }),
        ),
    },
    v6,
    ...{
      catalogues: {
        ...v6.catalogues,
        channels: (channelRows.channels ?? []).map((channel) => ({
          id: channel.id,
          name: channel.name,
          channelType: channel.channel_type ?? '',
          cropIds: [...(channel.crop_ids ?? [])],
        })),
        parcels: (() => {
          const prospectiveFieldId = nextFieldId(state);
          const prospectiveLocationM = fieldLocationFromId(prospectiveFieldId);
          return (parcelRows.parcels ?? []).map((parcel) => ({
            id: parcel.id,
            name: parcel.name,
            acres: parcel.acres,
            soilClass: parcel.soil_class ?? 'unknown',
            features: [...(parcel.features ?? [])],
            startingLease: parcel.starting_lease === true,
            annualRentCentsPerAcre: parcel.annual_rent_cents_per_acre ?? null,
            purchasePriceCentsPerAcre:
              parcel.purchase_price_cents_per_acre ?? null,
            // The next acquisition takes a deterministic field id and centroid,
            // so a footprint can be compared before paying.
            prospectiveFieldId,
            prospectiveLocationM,
          }));
        })(),
        rentBand: {
          minCentsPerAcre: LEASE_RENT_PER_ACRE_BAND_CENTS.min,
          maxCentsPerAcre: LEASE_RENT_PER_ACRE_BAND_CENTS.max,
        },
        optionsContracts: (optionRows.contracts ?? []).map((contract) => ({
          id: contract.id,
          name: contract.name,
          underlyingCropId: contract.underlying_crop_id,
          kind: contract.kind,
          unit: contract.unit,
          contractSize: contract.contract_size,
          minStrikeCents: contract.min_strike_cents,
          maxStrikeCents: contract.max_strike_cents,
          premiumPct: contract.premium_pct,
          marginPct: contract.margin_pct,
          expiryMonth: contract.expiry_month,
          expiryDay: contract.expiry_day,
        })),
        ...(() => {
          const tool = validateRegisteredToolReference(
            v6.catalogues.enablingTool,
          );
          return tool.ok ? { enablingTool: tool.tool } : {};
        })(),
      },
      wildlife: {
        ...v6.wildlife,
        ...(() => {
          const tool = validateRegisteredToolReference(
            v6.wildlife.enablingTool,
          );
          return tool.ok ? { enablingTool: tool.tool } : {};
        })(),
      },
    },
    weather: labeledWeather,
    ...(state.water?.rights === undefined
      ? {}
      : {
          waterRights: state.water.rights.map((right) => ({
            id: right.id,
            sourceType: right.sourceType,
            acres: right.acres,
            annualLimitMl: right.annualLimitMl,
            usedMl: right.usedMl,
            remainingMl: Math.max(0, right.annualLimitMl - right.usedMl),
            ...(right.priorityYear === undefined
              ? {}
              : { priorityYear: right.priorityYear }),
            ...(right.expiresYearIndex === undefined
              ? {}
              : { expiresYearIndex: right.expiresYearIndex }),
            ...(right.energyCostCentsPerKwh === undefined
              ? {}
              : { energyCostCentsPerKwh: right.energyCostCentsPerKwh }),
          })),
        }),
    climate: climateView,
    infrastructure: infrastructureView,
    externalities,
    contractor,
    readiness: {
      crew: crewReadiness.map((worker) => {
        const source = workerById.get(worker.workerId);
        return {
          ...worker,
          ...(source === undefined ? {} : crewPayRampProjection(source, state)),
        };
      }),
      herdCare: herdCareWithDueDay(state, herdCare),
      ...(() => {
        const delegationPolicies = delegationPolicyObservations(state);
        return delegationPolicies.length === 0 ? {} : { delegationPolicies };
      })(),
    },
    foremanAllowlist,
    foremanBlockedOperations,
    taskKindMinSkill,
    ...(criticalUnreviewed.length === 0
      ? {}
      : {
          reviewBacklog: {
            criticalUnreviewed: criticalUnreviewed.length,
            taskIds: criticalUnreviewed.map((task) => task.id),
            entries: criticalUnreviewed.map((task) => ({
              id: task.id,
              ...(task.status === undefined ? {} : { status: task.status }),
            })),
          },
        }),
    owner: (() => {
      const ownerStatus = ownerStatusPayload({
        wellbeing: state.extendedSystems?.wellbeing,
      });
      const hours = ownerHoursForState(state);
      const directReports = orgChart(state)[0]?.directReports.length ?? 0;
      return {
        ...ownerStatus,
        ...hours,
        directReports,
        spanUsed: directReports,
        spanLimit: OWNER_SPAN_OF_CONTROL,
      };
    })(),
    ...(state.extendedSystems?.valueAdded === undefined
      ? {}
      : {
          valueAdded: valueAddedObservation(
            state.extendedSystems.valueAdded,
            state,
          ),
        }),
    tax,
    labourComplianceView,
    labourReserveView,
    ...(protectedView === undefined ? {} : { protected: protectedView }),
    ...(postharvestView === undefined ? {} : { postharvest: postharvestView }),
    ...(transplantView === undefined ? {} : { transplants: transplantView }),
    workOrders,
    alerts: mergeAlertsById([
      ...allAlerts,
      ...cashFlowAlerts,
      ...domainObservationAlerts(state, options.seed),
      ...copperRiskAlerts(state),
    ])
      .map((alert) => ({
        ...alert,
        message: humanizeAlertMessage(alert.message),
      }))
      .sort(
        (left, right) =>
          alertPriority(left) - alertPriority(right) || byId(left, right),
      ),
    deadlines: publishedDeadlines,
    ...(yesterday === undefined ? {} : { yesterday }),
    // Advisory vs persisted settlement basis (A19): projections disclosed
    // here never enter settlement inputs; assertForecastNotSettlementInput
    // and the projection-id disjointness check above fail closed on drift.
    settlementBasis: {
      basis: 'persisted-settlement-input' as const,
      persistedIds: persistedDeadlineIds,
      projectionIds: projectedIds,
      forecastIds: forecastFieldIds,
      projectionsExcludedFromSettlement: true,
    },
    advisoryProjection: {
      ...advisoryLabel,
      fieldIds: state.fields.map((field) => field.id),
      herdIds: herds.map((herd) => herd.id),
      forecastFieldIds,
      note: 'Projection-only fields are advisory and never settle cash, inventory or grade.',
    },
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
    ...(typeof previous.finance.navCents === 'number' &&
    typeof current.finance.navCents === 'number' &&
    previous.finance.navCents !== current.finance.navCents
      ? { navCents: current.finance.navCents - previous.finance.navCents }
      : {}),
  };
  const noticeChanges = optionalChanges(
    'notices',
    previous.notices,
    current.notices,
  );
  const noticesAdded = noticeChanges['notices']?.added.length ?? 0;
  const noticesRemoved = noticeChanges['notices']?.removedIds.length ?? 0;
  const noticesDroppedDelta =
    (current.noticesDropped ?? 0) - (previous.noticesDropped ?? 0);
  const noticeCountDelta = noticesAdded - noticesRemoved + noticesDroppedDelta;
  const changes = {
    ...optionalChanges('fields', previous.fields, current.fields),
    ...optionalChanges('herds', previous.herds, current.herds),
    ...optionalChanges('workOrders', previous.workOrders, current.workOrders),
    ...optionalChanges('alerts', previous.alerts, current.alerts),
    ...noticeChanges,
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
    ...(noticeCountDelta === 0 ? {} : { noticeCountDelta }),
    ...(current.noticesDropped === undefined
      ? {}
      : { noticesDropped: current.noticesDropped }),
    ...(previous.noticesDropped === undefined &&
    current.noticesDropped === undefined &&
    noticeCountDelta === 0
      ? {}
      : { noticesDroppedDelta }),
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
