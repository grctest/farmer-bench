import { cropCalendarWindow, withinPlantingWindow } from '../catalog/crops.ts';
import grainHandlingCatalog from '../catalog/data/grain-handling.json' with {
  type: 'json',
};
import type { CropCatalog } from '../catalog/schemas.ts';
import {
  runDayFromJanDayOfYear,
  TICKS_PER_CROP_YEAR,
} from '../core/calendar.ts';
import { type RNGStream, rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  CROP_PROTECTION_LABELS,
  protectionProductLabel,
} from '../engine/application-constraints.ts';
import {
  communityStandingMultiplier,
  nearestSensitiveNeighbour,
  sensitiveNeighbourForSpray,
} from '../engine/community.ts';
import {
  ELEVATOR_OPERATING_HOURS_PER_DAY,
  ELEVATOR_UNLOADING_RATE_BU_PER_HOUR,
  harvestIntakeCeiling,
} from '../engine/elevator.ts';
import { isNitrogenFertilizerProductId } from '../engine/fertilizer.ts';
import { fallNitrogenAssessment } from '../engine/nutrient-recommendations.ts';
import {
  type NitrogenForm,
  type SplitNStage,
  splitNitrogenEfficacy,
} from '../engine/nutrient-timing.ts';
import type { DeadlineObservation } from '../engine/observe.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  CALIBRATED_PLANTING_WINDOWS,
  calibratedLateTierNote,
  calibratedPlantingCropForCrop,
  FINAL_PLANTING_DAYS,
  PLANTING_SLOPES,
  type PlantingPenaltyTier,
  type TimingCropId,
} from '../engine/timing-curves.ts';
import { weatherForRunDay } from '../engine/weather.ts';
import { asRecord, type ToolInvocationResult } from './registry-types.ts';
import type {
  LabelPolicy,
  ZoneSprayLegalContext,
} from './work-order-label-checks.ts';

// @lat: [[scheduler#Work scheduling#Work-order planning helpers#Planting windows and deadlines]]
// @lat: [[scheduler#Work scheduling#Work-order planning helpers#Fall nitrogen and split-N staging]]
/** Split-N notes use completed N applications from the current crop year. */
export function splitNStagingNotes(
  state: FarmState,
  fieldId: string,
  growthStageAtApplication: SplitNStage | undefined,
): {
  readonly warnings: readonly string[];
  readonly splitNote: string | undefined;
  readonly efficacyFactor: number;
  readonly genuineSplit: boolean;
} {
  const yearStartTick = state.clock.yearIndex * TICKS_PER_CROP_YEAR;
  const priorStages = state.workOrders
    .filter(
      (order) =>
        order.fieldId === fieldId &&
        order.status === 'complete' &&
        order.effectData?.kind === 'fertilize_soil' &&
        isNitrogenFertilizerProductId(order.effectData.productId) &&
        (order.lastProgressTick ?? order.createdTick) >= yearStartTick &&
        (order.lastProgressTick ?? order.createdTick) <
          yearStartTick + TICKS_PER_CROP_YEAR,
    )
    .map((order) =>
      order.effectData?.kind === 'fertilize_soil'
        ? (order.effectData.growthStageAtApplication ?? 'pre_plant')
        : 'pre_plant',
    );
  const currentStage = growthStageAtApplication ?? 'pre_plant';
  const efficacy = splitNitrogenEfficacy([...priorStages, currentStage]);
  return {
    warnings: efficacy.warnings,
    splitNote: efficacy.genuineSplit
      ? 'genuine_split:second_layer_counts_fully'
      : undefined,
    efficacyFactor: efficacy.efficacyFactor,
    genuineSplit: efficacy.genuineSplit,
  };
}

// @lat: [[scheduler#Work scheduling#Work-order planning helpers#Activation view and spill records]]
/** Records a metered mixing-pad spill as a bounded waste record. */
export function recordFertilizerSpill(
  state: FarmState,
  input: {
    readonly spillKg: number | null;
    readonly productId: string;
    readonly fieldId: string;
    readonly contained: boolean;
  },
): { readonly state: FarmState; readonly spill: unknown } {
  const priorSpills = state.extendedSystems?.waste?.spills ?? [];
  const record =
    input.spillKg === null
      ? null
      : {
          id: `SP-${String(priorSpills.length + 1).padStart(4, '0')}`,
          material: `fertilizer:${input.productId}`,
          quantity: input.spillKg,
          unit: 'kg',
          fieldId: input.fieldId,
          recordedAt: { ...state.clock },
          ...(input.contained ? { containedAt: { ...state.clock } } : {}),
          reportingThresholdStatus: 'unconfigured' as const,
        };
  if (record === null) return { state, spill: null };
  const waste = state.extendedSystems?.waste;
  return {
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        waste: { ...waste, spills: [...priorSpills, record] },
      },
    },
    spill: record,
  };
}

/** Annotates a crop-work result with the persisted order's lifecycle state. */
export function withActivationView(
  result: ToolInvocationResult,
  state: FarmState,
  orderId: string,
  enablingTool?: string,
): ToolInvocationResult {
  const order = state.workOrders.find((candidate) => candidate.id === orderId);
  return {
    ...result,
    data: {
      ...asRecord(result.data),
      workOrderId: orderId,
      workOrderStatus: order?.status ?? 'unknown',
      ...(enablingTool === undefined ? {} : { enablingTool }),
    },
  };
}

export const PLANTING_FROST_STREAM = 'planting.frost' as RNGStream;

export interface PlantingWindowView {
  readonly cropId: string;
  readonly optimalStartRunDay: number;
  readonly optimalEndRunDay: number;
  /** Catalog authority window and optimum in run days, when a catalog crop is supplied. */
  readonly catalogWindowStartRunDay?: number;
  readonly catalogWindowEndRunDay?: number;
  readonly catalogOptimalStartRunDay?: number;
  readonly catalogOptimalEndRunDay?: number;
  readonly minSoilTempC: number;
  /** Registered provenance note for the published soil-temperature gate. */
  readonly soilTempGateSource?: string;
  readonly finalPlantingRunDay: number | null;
  /** Calibrated late tiers quoted verbatim from the settlement authority. */
  readonly publishedCurveNote?: string;
  readonly lateTiers: readonly {
    readonly startRunDay: number;
    readonly endRunDay: number | null;
    readonly lossPerDay: number;
  }[];
}

function tierToRunDay(
  tier: PlantingPenaltyTier,
): PlantingWindowView['lateTiers'][number] {
  return {
    startRunDay: runDayFromJanDayOfYear(tier.startDay),
    ...(tier.endDay === null
      ? { endRunDay: null }
      : { endRunDay: runDayFromJanDayOfYear(tier.endDay) }),
    lossPerDay: tier.lossPerDay,
  };
}

/**
 * Canonical planting window in March-based run days, or null when unpublished.
 * When the catalog crop definition is supplied its `window`/`optimal_window`
 * are the authority for the published optimum; the legacy slope still supplies
 * the soil-temperature gate and late penalty tiers.
 */
export function plantingWindowsForCrop(
  cropId: string,
  catalogCrop?: CropCatalog['crops'][number],
): PlantingWindowView | null {
  const calibrated = calibratedPlantingCropForCrop(cropId);
  let optimalStartDay: number;
  let optimalEndDay: number;
  let minSoilTempC: number;
  let lateTiers: readonly PlantingPenaltyTier[];
  if (calibrated !== null) {
    const window = CALIBRATED_PLANTING_WINDOWS[calibrated];
    optimalStartDay = window.optimalStartDay;
    optimalEndDay = window.optimalEndDay;
    minSoilTempC = window.minSoilTempC;
    lateTiers = window.lateTiers;
  } else {
    const slope = PLANTING_SLOPES[cropId as TimingCropId];
    if (slope === undefined) return null;
    optimalStartDay = slope.optimalDay;
    optimalEndDay = slope.optimalDay;
    minSoilTempC = slope.minSoilTempC;
    lateTiers = [
      {
        startDay: slope.optimalDay + 1,
        endDay: null,
        lossPerDay: slope.lossPerDayLate,
      },
    ];
  }
  const finalJanDay = FINAL_PLANTING_DAYS[cropId];
  const catalogWindow =
    catalogCrop === undefined
      ? undefined
      : cropCalendarWindow(catalogCrop.planting.window);
  const catalogOptimal =
    catalogCrop === undefined || catalogCrop.planting.optimal_window === null
      ? undefined
      : cropCalendarWindow(catalogCrop.planting.optimal_window);
  return {
    cropId,
    optimalStartRunDay:
      catalogOptimal?.startDay ?? runDayFromJanDayOfYear(optimalStartDay),
    optimalEndRunDay:
      catalogOptimal?.endDay ?? runDayFromJanDayOfYear(optimalEndDay),
    ...(catalogWindow === undefined
      ? {}
      : {
          catalogWindowStartRunDay: catalogWindow.startDay,
          catalogWindowEndRunDay: catalogWindow.endDay,
        }),
    ...(catalogOptimal === undefined
      ? {}
      : {
          catalogOptimalStartRunDay: catalogOptimal.startDay,
          catalogOptimalEndRunDay: catalogOptimal.endDay,
        }),
    minSoilTempC,
    ...(cropId === 'pumpkin'
      ? {
          soilTempGateSource:
            'registered constant planting-pumpkin-min-soil-temp-c: 12 C calibrated warm-cucurbit gate (provisional/low confidence); the 10 C prompt figure is not the published gate',
        }
      : {}),
    ...(finalJanDay === undefined
      ? { finalPlantingRunDay: null }
      : { finalPlantingRunDay: runDayFromJanDayOfYear(finalJanDay) }),
    ...(calibratedLateTierNote(cropId) === null
      ? {}
      : {
          publishedCurveNote: `calibrated_late_tiers:${calibratedLateTierNote(cropId)}`,
        }),
    lateTiers: lateTiers.map(tierToRunDay),
  };
}

/** Calibrated late-tier suffix for warnings, with the replant advice tool. */
function calibratedLateTierSuffix(cropId: string): string | null {
  const note = calibratedLateTierNote(cropId);
  return note === null
    ? null
    : `calibrated_late_tiers:${note};enablingTool:get_replant_advice`;
}

/** Non-blocking catalog-window warning that cites the converted run days. */
export function outsideCatalogWindowWarning(input: {
  readonly catalogCrop: CropCatalog['crops'][number] | undefined;
  readonly day: number;
  readonly kind: 'plant' | 'harvest';
}): string | null {
  const crop = input.catalogCrop;
  if (crop === undefined) return null;
  const planting = cropCalendarWindow(crop.planting.window);
  const harvest =
    crop.harvest.kind === 'date_range'
      ? cropCalendarWindow(crop.harvest.window)
      : null;
  const inside =
    input.kind === 'plant'
      ? withinPlantingWindow(crop, input.day)
      : harvest !== null &&
        input.day >= harvest.startDay &&
        input.day <= harvest.endDay;
  if (inside) return null;
  const base = `outside_catalog_window:${input.kind}:${crop.id}:day_${input.day}:plant_${planting.startDay}-${planting.endDay}${harvest === null ? '' : `:harvest_${harvest.startDay}-${harvest.endDay}`}`;
  const tierSuffix = calibratedLateTierSuffix(crop.id);
  return tierSuffix === null ? base : `${base};${tierSuffix}`;
}

function cropIdsForField(
  field: FarmState['fields'][number],
): readonly string[] {
  const fromZones = (field.zones ?? []).flatMap((zone) =>
    'cropId' in zone && typeof zone.cropId === 'string' ? [zone.cropId] : [],
  );
  const history = field.fieldHistory ?? [];
  const fromHistory =
    history.length > 0 ? [history[history.length - 1]?.cropId ?? ''] : [];
  return [
    ...new Set([...fromZones, ...fromHistory].filter((id) => id.length > 0)),
  ];
}

/** Planting-window deadlines for unplanted fields, actionable with plant_field. */
export function plantingWindowDeadlines(
  state: FarmState,
): DeadlineObservation[] {
  const deadlines: DeadlineObservation[] = [];
  const pendingFields = new Set(
    state.workOrders
      .filter(
        (order) =>
          order.effectData !== undefined &&
          !['complete', 'cancelled', 'failed'].includes(order.status),
      )
      .map((order) => order.fieldId),
  );
  for (const field of state.fields) {
    if (field.cropStand !== undefined || pendingFields.has(field.id)) continue;
    for (const cropId of cropIdsForField(field)) {
      const window = plantingWindowsForCrop(cropId);
      if (window === null || window.finalPlantingRunDay === null) continue;
      deadlines.push({
        id: `planting_window:${field.id}:${cropId}`,
        kind: 'planting_window',
        dueYearIndex: state.clock.yearIndex,
        dueDay: window.finalPlantingRunDay,
        daysUntil: window.finalPlantingRunDay - state.clock.day,
        amountCents: null,
        enablingTool: 'plant_field',
        lateTiers: window.lateTiers,
        replantTool: 'get_replant_advice',
      });
    }
  }
  return deadlines.sort((left, right) => left.dueDay - right.dueDay);
}

export interface PlanningDeadlineRow extends DeadlineObservation {
  readonly basis: 'state-derived';
  readonly settlementInput: false;
}

export function deadlineObservation(
  state: FarmState,
): readonly PlanningDeadlineRow[] {
  return plantingWindowDeadlines(state).map((deadline) => ({
    ...deadline,
    basis: 'state-derived',
    settlementInput: false,
  }));
}

/** Seeded frost-override stand failure, isolated on the planting.frost stream. */
export function plantingFrostStandFails(input: {
  readonly seed: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly fieldId: string;
  readonly failedStandRisk: number;
}): boolean {
  const risk = Math.max(0, Math.min(1, input.failedStandRisk));
  if (!(risk > 0)) return false;
  const phase = rngPhaseCoordinate(
    input.yearIndex,
    'planting.frost',
    'field',
    input.fieldId,
  );
  return uniform(input.seed, PLANTING_FROST_STREAM, input.day, phase, 0) < risk;
}

export interface FallNitrogenOrderCheck {
  readonly allowed: boolean;
  readonly retentionFactor: number;
  readonly warnings: readonly string[];
  readonly code: string | null;
  readonly form: NitrogenForm;
}

const NITROGEN_FORMS: readonly NitrogenForm[] = [
  'anhydrous',
  'urea',
  'uan',
  'manure',
];

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Timing and retention]]
/**
 * Spring precipitation actually observed on the run's seeded weather up to the
 * application day. Callers cannot pick their own loss factor: when a seed is
 * available the persisted weather is the authority.
 */
export function observedSpringPrecipMm(input: {
  readonly seed?: string | undefined;
  readonly state: FarmState;
  readonly applicationDay: number;
  readonly windowDays?: number;
}): number | undefined {
  if (input.seed === undefined || input.seed.length === 0) return undefined;
  const windowDays = input.windowDays ?? 90;
  const end = Math.max(1, Math.min(365, Math.floor(input.applicationDay)));
  const start = Math.max(1, end - windowDays + 1);
  let total = 0;
  for (let day = start; day <= end; day++) {
    total += weatherForRunDay({
      seed: input.seed,
      ...(input.state.climate === undefined
        ? {}
        : { climate: input.state.climate }),
      yearIndex: input.state.clock.yearIndex,
      day,
    }).precipMm;
  }
  return Math.round(total * 10) / 10;
}

/** State-timed fall-N gate and wet-spring retention with optional forecasts. */
export function fallNitrogenOrderCheck(input: {
  readonly productId: string;
  readonly rateLbPerAcre: number;
  readonly applicationDay: number;
  readonly soilTempC: number;
  readonly form?: string;
  readonly inhibitorUsed?: boolean;
  readonly springPrecipMm?: number;
  /** Observed spring rain from persisted field weather; wins over caller. */
  readonly observedSpringPrecipMm?: number;
}): FallNitrogenOrderCheck | null {
  if (!isNitrogenFertilizerProductId(input.productId)) {
    return null;
  }
  const hasExplicitTimingInputs =
    input.form !== undefined ||
    input.inhibitorUsed !== undefined ||
    input.springPrecipMm !== undefined ||
    input.observedSpringPrecipMm !== undefined;
  // Spring applications are assessed too: the wet-spring loss still applies
  // to N that sits in a wet profile.
  if (input.applicationDay < 274 && !hasExplicitTimingInputs) {
    return null;
  }
  const form = NITROGEN_FORMS.find((candidate) => candidate === input.form);
  if (input.form !== undefined && form === undefined) {
    return {
      allowed: false,
      retentionFactor: 1,
      warnings: ['unsupported_nitrogen_form'],
      code: 'VALIDATION_ERROR',
      form: 'urea',
    };
  }
  const resolvedForm = form ?? 'urea';
  const assessment = fallNitrogenAssessment({
    form: resolvedForm,
    rateLbNPerAcre: input.rateLbPerAcre,
    applicationDay: input.applicationDay,
    soilTempC: input.soilTempC,
    inhibitorUsed: input.inhibitorUsed === true,
    springPrecipMm: input.observedSpringPrecipMm ?? input.springPrecipMm ?? 0,
  });
  return {
    ...assessment,
    code: assessment.allowed ? null : 'FALL_N_GATED',
    form: resolvedForm,
  };
}

/** Hours represented by one simulation tick in the REI arithmetic. */
const SPRAY_HOURS_PER_TICK = 6;

// @lat: [[scheduler#Work scheduling#Work-order planning helpers#Spray legal context and standing]]
/**
 * Spray label context for a booking: persisted state takes precedence over
 * caller hints, so a caller cannot relax a gate once its state authority exists.
 * REI uses the same hours-per-tick as `reiUntilTickFromHours`, plant-back uses
 * absolute day ordinals, and the buffer reads the zone checker's neighbour geometry.
 */
export function sprayLegalContextWithBuffer(
  input: Record<string, unknown>,
  state?: FarmState,
  field?: FarmState['fields'][number],
  productId?: string,
): ZoneSprayLegalContext {
  const bufferRaw =
    input['bufferMRequired'] ??
    input['zoneBufferM'] ??
    input['requiredBufferM'];
  const strictRaw =
    input['strict'] ?? input['strictLabelMode'] ?? input['strict_label_mode'];
  const labelPolicyRaw = input['labelPolicy'] ?? input['label_policy'];
  const labelPolicy: LabelPolicy | undefined =
    labelPolicyRaw === 'strict' || labelPolicyRaw === 'standard'
      ? labelPolicyRaw
      : undefined;
  // Only an explicit distance is a distance: a ticket `bufferM` is the
  // ticket's own retention buffer, never a substitute sensitive-target
  // setback for the label checker.
  const callerDistanceRaw =
    input['distanceToSensitiveM'] ?? input['distance_to_sensitive_m'];

  const pendingHarvest =
    state !== undefined && field !== undefined
      ? state.workOrders.find(
          (order) =>
            order.fieldId === field.id &&
            order.operation === 'harvest' &&
            order.status !== 'complete' &&
            order.status !== 'cancelled' &&
            order.dueDay !== null &&
            (order.dueYearIndex === undefined ||
              order.dueYearIndex === state.clock.yearIndex),
        )
      : undefined;
  const derivedHarvestDay = pendingHarvest?.dueDay ?? undefined;
  const reiHours =
    productId === undefined
      ? undefined
      : CROP_PROTECTION_LABELS[productId] === undefined
        ? undefined
        : protectionProductLabel(
            productId,
            CROP_PROTECTION_LABELS[productId] as Parameters<
              typeof protectionProductLabel
            >[1],
          ).reiHours;
  const remainingReiTicks =
    field?.rei?.untilTick === undefined || state === undefined
      ? undefined
      : Math.max(0, field.rei.untilTick - state.clock.ticks);
  const derivedHoursSinceApplication =
    remainingReiTicks === undefined || reiHours === undefined
      ? undefined
      : Math.max(0, reiHours - remainingReiTicks * SPRAY_HOURS_PER_TICK);
  const derivedPlantBackElapsedDays =
    state === undefined ||
    field?.plantBackAppliedDay === undefined ||
    field.plantBackAppliedYear === undefined
      ? undefined
      : (state.clock.yearIndex - field.plantBackAppliedYear) * 365 +
        (state.clock.day - field.plantBackAppliedDay);
  const neighbour =
    state === undefined ? undefined : nearestSensitiveNeighbour(state);
  // Buffer authority is the minimum of every state distance (nearest sensitive
  // neighbour and the field's water setback). A known state distance is never
  // overridden by a caller; the caller value is used only when no state
  // distance exists at all.
  const stateDistances = [
    neighbour?.distanceKm !== undefined
      ? neighbour.distanceKm * 1000
      : undefined,
    field?.distanceToWaterM,
  ].filter((value): value is number => value !== undefined);
  const derivedDistanceM =
    stateDistances.length > 0 ? Math.min(...stateDistances) : undefined;

  return {
    ...(derivedHarvestDay === undefined
      ? {}
      : { harvestDay: derivedHarvestDay }),
    ...(derivedHoursSinceApplication === undefined
      ? {}
      : { hoursSinceApplication: derivedHoursSinceApplication }),
    ...(derivedPlantBackElapsedDays === undefined
      ? {}
      : { plantBackElapsedDays: derivedPlantBackElapsedDays }),
    ...(derivedDistanceM !== undefined
      ? { distanceToSensitiveM: derivedDistanceM }
      : typeof callerDistanceRaw === 'number'
        ? { distanceToSensitiveM: callerDistanceRaw }
        : {}),
    ...(typeof bufferRaw === 'number' ? { bufferM: bufferRaw } : {}),
    ...(typeof strictRaw === 'boolean' ? { strict: strictRaw } : {}),
    ...(labelPolicy === undefined ? {} : { labelPolicy }),
  };
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Equipment cross-cutting behavior]]
/**
 * Standing multiplier applied to a priced spray after a community complaint.
 * One accessor keeps the gate and the price on the same neighbour standing.
 */
export function pricedSprayStandingMultiplier(
  state: FarmState,
  fieldId?: string,
): number {
  const field =
    fieldId === undefined
      ? undefined
      : state.fields.find((candidate) => candidate.id === fieldId);
  const neighbour = sensitiveNeighbourForSpray(state, {
    ...(field?.cropStand?.cropId === undefined
      ? {}
      : { sprayedCropId: field.cropStand.cropId }),
  });
  if (neighbour === undefined) return 1;
  return communityStandingMultiplier(neighbour.standing ?? 50);
}

export interface SprayBillPricingRow {
  readonly sprayBillMultiplier: number;
  readonly basis: 'pricedSprayStandingMultiplier';
  readonly settlementInput: false;
}

export function sprayBillPricing(state: FarmState): SprayBillPricingRow {
  return {
    sprayBillMultiplier: pricedSprayStandingMultiplier(state),
    basis: 'pricedSprayStandingMultiplier',
    settlementInput: false,
  };
}

export interface HarvestCeilingAdvisory {
  readonly ceilingExceeded?: boolean;
}

export function harvestCeilingAdvisory(
  order: FarmState['workOrders'][number],
  field: FarmState['fields'][number],
): HarvestCeilingAdvisory {
  const cropId =
    order.effectData?.kind === 'harvest_crop'
      ? order.effectData.cropId
      : field.cropStand?.cropId;
  const profile = grainHandlingCatalog.profiles.find(
    (candidate) =>
      candidate.crop_id === (cropId === 'corn_early' ? 'corn' : cropId) &&
      (candidate.handling_class === 'grain' ||
        candidate.handling_class === 'oilseed'),
  );
  if (profile === undefined) return {};
  const harvestInflowBuPerDay = Math.max(
    0,
    order.acres * (field.cropStand?.yieldPotentialPerAcre ?? 0),
  );
  const elevatorIntakeBuPerDay =
    ELEVATOR_UNLOADING_RATE_BU_PER_HOUR * ELEVATOR_OPERATING_HOURS_PER_DAY;
  const intake = harvestIntakeCeiling({
    harvestInflowBuPerDay,
    dryerCapacityBuPerHour: ELEVATOR_UNLOADING_RATE_BU_PER_HOUR,
    dryerHoursPerDay: ELEVATOR_OPERATING_HOURS_PER_DAY,
    elevatorIntakeBuPerDay,
    freeWetBinBu: 0,
  });
  return { ceilingExceeded: intake.pauseCombines };
}
