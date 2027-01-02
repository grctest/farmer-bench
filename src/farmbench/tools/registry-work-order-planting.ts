/** Planting work-order creation (split from registry-work-orders.ts). */

import { cropHarvestRunDayWindow } from '../catalog/crops.ts';
import type { CropDefinition } from '../catalog/schemas.ts';
import {
  seedPopulationBandFor,
  seedPopulationForCrop,
  seedRateSeedsPerAcre,
  seedUnitsForSku,
} from '../catalog/seed-populations.ts';
import {
  varietyIdFromSeedProductId,
  varietyMatchesCrop,
  varietySeedCostCentsPerAcre,
} from '../catalog/varieties.ts';
import {
  janDayOfYearFromRunDay,
  TICKS_PER_CROP_YEAR,
} from '../core/calendar.ts';
import { fishPondForField } from '../engine/animal-enterprises.ts';
import { plantBackMet } from '../engine/application-constraints.ts';
import { recordViolation } from '../engine/compliance.ts';
import {
  clampVarietyGddTarget,
  effectivePlantingSeedRate,
  perCutGddTargetForCrop,
  resolveVarietyTraits,
  seedLotFactorAtBooking,
} from '../engine/crop-completion.ts';
import { hailReplantRecommendedForStand } from '../engine/crop-kill-gates.ts';
import { cropOrdinal } from '../engine/crop-operations.ts';
import {
  diseaseIntervalInoculum,
  ROTATION_INTERVAL_YEARS,
  yearsSinceCrop,
} from '../engine/crop-quality.ts';
import { provisionalCropSeedCostCents } from '../engine/crop-valuation.ts';
import {
  canReplantZone,
  crustRiskAdvisoryForField,
  isHeterogeneousField,
  type ZoneWithCrop,
} from '../engine/crop-zones.ts';
import { ecosystemHabitatAcres } from '../engine/ecosystem-markets.ts';
import { applyEffects } from '../engine/effects.ts';
import { isEventActive } from '../engine/events.ts';
import {
  rotationAcceptance,
  type StrictPolicy,
} from '../engine/field-history.ts';
import { isFlowerCropId } from '../engine/flower-contract.ts';
import {
  consumeSeedInventoryForPlantOrder,
  refugeRequirementForSeedProduct,
  requireSeedInventoryForPlantOrder,
  seedOrderRefugeCheck,
  seedProductMatchesCrop,
} from '../engine/input-market.ts';
import { preventedPlantingEncumbranceAcresForCrop } from '../engine/insurance-engine.ts';
import { isIntercropId, plantIntercrop } from '../engine/intercropping.ts';
import { fieldLeaseReleased } from '../engine/lease-engine.ts';
import {
  frostAdjustedForecastMinC,
  frostBufferC,
  protectedCoverAcres,
} from '../engine/protected-cultivation.ts';
import { requiredHarvestHorizonDays } from '../engine/run-config.ts';
import type { WorkOrderEffectData } from '../engine/scheduler/work-orders.ts';
import {
  downforceWetnessFactor,
  seedbedWetnessFactor,
  soilTrafficabilityReason,
} from '../engine/soil.ts';
import {
  postStewardshipFine,
  seedSkuGateForContract,
} from '../engine/specialty-contracts.ts';
import type {
  FarmState,
  VarietyRankingDecisionState,
} from '../engine/state/types.ts';
import { recommendedVarietyForCrop } from '../engine/strip-trials.ts';
import { fieldWorkable } from '../engine/tile-drainage.ts';
import {
  calibratedPlantingCropForCrop,
  calibratedPlantingSoilTempGate,
  finalPlantingDayForCrop,
  isPastFinalPlanting,
  replantEconomics,
  soilTemperatureGate,
  timingSlopeForCrop,
} from '../engine/timing-curves.ts';
import {
  type TransplantBatchState,
  transplantTargetPlantsPerAcre,
} from '../engine/transplants.ts';
import {
  germinationFactor,
  rankVarietiesCanonical,
  remainingSeasonGddForDay,
  seedLotPlantingEligibility,
  varietiesForCrop,
} from '../engine/varieties.ts';
import { frostPlantingGate } from '../engine/water-rights.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../engine/weather.ts';
import {
  trafficabilityEnablingTool,
  workWindowGateForOrder,
} from '../engine/work-windows.ts';
import {
  appendMixedFieldNotice,
  headlineSkips,
  mixedFieldNotice,
  parseZoneScope,
  planPlantFanout,
  rejectOversizedCroppingOrder,
} from '../engine/zone-fanout.ts';
import {
  asRecord,
  numberArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';
import { harvestHorizonDaysForCrop } from './registry-work-order-harvest.ts';
import {
  createOperationWorkOrder,
  maybeActivateCropWorkOrder,
  strictPolicyFromInput,
} from './registry-work-orders.ts';
import { strictLabelPolicy } from './work-order-label-checks.ts';
import {
  outsideCatalogWindowWarning,
  plantingFrostStandFails,
  plantingWindowsForCrop,
} from './work-order-planning.ts';

/**
 * Seed is charged only when the persisted order actually holds a slot. A
 * `QUEUED` order has no machine or operator yet, so the charge waits for the
 * scheduler promotion that binds one.
 */
function isBoundWorkOrder(result: ToolInvocationResult): boolean {
  if (result.code !== 'OK') return false;
  const status = asRecord(result.data)['workOrderStatus'];
  // `complete` is the booked-contractor execution seam: the planter's work
  // was applied immediately, so seed settlement still runs exactly once.
  return status === 'active' || status === 'reserved' || status === 'complete';
}

/**
 * Drops a booking-stamped planting proposal when no owned machine can bind it,
 * so the stale proposal cannot block a later retry or the booking's own reuse.
 */
export function rollbackFailedBookingProposal(
  result: ToolInvocationResult,
  proposedOrderId: string,
): ToolInvocationResult {
  if (result.code !== 'NO_CAPABLE_EQUIPMENT') return result;
  const hasBooking = result.state.workOrders.some(
    (order) =>
      order.id === proposedOrderId &&
      order.effectData?.kind === 'plant_crop' &&
      typeof order.effectData.bookingId === 'string',
  );
  if (!hasBooking) return result;
  return {
    ...result,
    state: {
      ...result.state,
      workOrders: result.state.workOrders.filter(
        (candidate) => candidate.id !== proposedOrderId,
      ),
    },
  };
}

/**
 * Shared population floor for the legacy and zoned planting paths: a booked
 * seed rate below 20% of target is refused with the same code and reason.
 */
function seedPopulationOutcome(input: {
  readonly transplantBatch: boolean;
  readonly transplantCells?: number;
  readonly targetPlantsPerAcre: number | null;
  readonly bookedAcres: number;
  readonly targetUnits: number;
  readonly seedUnits: number;
}): {
  readonly popFactor: number;
  readonly refusal?: {
    readonly code: 'VALIDATION_ERROR';
    readonly data: Record<string, unknown>;
  };
} {
  const popFactor = input.transplantBatch
    ? Math.min(
        1,
        (input.transplantCells ?? 0) /
          ((input.targetPlantsPerAcre ?? 0) * input.bookedAcres),
      )
    : Math.min(1, input.seedUnits / input.targetUnits);
  // A transplant batch is capped by the trays the structure can hold
  // (`MAX_TRANSPLANT_CELLS`), so its population factor legitimately scales the
  // stand down instead of being refused against a full-field target. Only a
  // batch that establishes nothing is refused; the non-transplant seed path
  // keeps its 20% floor.
  if (input.transplantBatch ? popFactor > 0 : popFactor >= 0.2) {
    return { popFactor };
  }
  const minimumUnits = Math.ceil(
    input.transplantBatch ? 1 : input.targetUnits * 0.2,
  );
  return {
    popFactor,
    refusal: {
      code: 'VALIDATION_ERROR',
      data: input.transplantBatch
        ? {
            field: 'transplantCells',
            reason: 'transplantCells must establish a positive population',
            transplantCells: input.transplantCells,
            minimumTransplantCells: minimumUnits,
          }
        : {
            field: 'seedUnits',
            reason:
              'seedUnits must provide at least 20% of the target seed rate',
            seedUnits: input.seedUnits,
            minimumSeedUnits: minimumUnits,
          },
    },
  };
}

/**
 * Shared planter-setup argument surface for the whole-field and zoned planting
 * paths: parses and validates `seedPlateId`, `meterSetting`,
 * `tenderCleanoutVerified`, `implementWeightKg`, `tyrePressureKpa` and
 * `trafficLaneId`, then hard-refuses a plate/meter mismatch or an unverified
 * tender cleanout after a different crop. Both paths must price and refuse
 * setup identically, so neither field shape silently drops the caller's planter
 * configuration.
 */
interface PlantingSetup {
  readonly seedPlateId: string | undefined;
  readonly meterSetting: string | undefined;
  readonly tenderCleanoutVerified: boolean | undefined;
  readonly implementWeightKg: number | undefined;
  readonly tyrePressureKpa: number | undefined;
  readonly trafficLaneId: string | undefined;
}

function parsePlantingSetup(input: {
  readonly fieldId: string;
  readonly crop: CropDefinition;
  readonly field: FarmState['fields'][number];
  readonly input: Record<string, unknown>;
}):
  | { readonly ok: true; readonly setup: PlantingSetup }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data: Record<string, unknown>;
    } {
  const { fieldId, crop, field, input: values } = input;
  const seedPlateId =
    stringArgAny(
      values,
      'seedPlateId',
      'seed_plate_id',
      'seedPlate',
      'plate',
    ) || undefined;
  const meterSetting =
    stringArgAny(values, 'meterSetting', 'meter_setting', 'meter') || undefined;
  const tenderRaw =
    values['tenderCleanoutVerified'] ?? values['tender_cleanout_verified'];
  const tenderCleanoutVerified =
    tenderRaw === undefined
      ? undefined
      : tenderRaw === true || tenderRaw === 'true' || tenderRaw === 1;
  const setupBase = crop.id === 'corn_early' ? 'corn' : crop.id;
  const expectedPopulation = crop.planting.seed_rates[0]
    ? seedRateSeedsPerAcre(crop.id, crop.planting.seed_rates[0])
    : null;
  if (
    seedPlateId !== undefined &&
    !seedPlateId.toLowerCase().includes(setupBase.toLowerCase())
  ) {
    return {
      ok: false,
      code: 'PLATE_MISMATCH',
      data: {
        fieldId,
        cropId: crop.id,
        seedPlateId,
        expectedCropId: setupBase,
        expectedPopulationPerAcre: expectedPopulation,
        enablingTool: 'configure_machine',
      },
    };
  }
  if (
    meterSetting !== undefined &&
    !meterSetting.toLowerCase().includes(setupBase.toLowerCase())
  ) {
    return {
      ok: false,
      code: 'METER_MISMATCH',
      data: {
        fieldId,
        cropId: crop.id,
        meterSetting,
        expectedCropId: setupBase,
        expectedPopulationPerAcre: expectedPopulation,
        enablingTool: 'configure_machine',
      },
    };
  }
  const priorRecord = field.fieldHistory?.at(-1);
  if (
    priorRecord !== undefined &&
    priorRecord.cropId !== crop.id &&
    tenderCleanoutVerified !== true
  ) {
    return {
      ok: false,
      code: 'TENDER_CLEANOUT_REQUIRED',
      data: {
        fieldId,
        cropId: crop.id,
        priorCropId: priorRecord.cropId,
        tenderCleanoutVerified: tenderCleanoutVerified ?? false,
        enablingTool: 'configure_machine',
      },
    };
  }
  const weightRaw =
    values['implementWeightKg'] ??
    values['implement_weight_kg'] ??
    values['weightKg'];
  if (
    weightRaw !== undefined &&
    (typeof weightRaw !== 'number' ||
      !Number.isFinite(weightRaw) ||
      weightRaw < 0 ||
      weightRaw > 20000)
  ) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'implementWeightKg',
        reason: 'implement weight must be within 0..20000 kg',
      },
    };
  }
  const tyreRaw =
    values['tyrePressureKpa'] ??
    values['tyre_pressure_kpa'] ??
    values['tyrePressure'];
  if (
    tyreRaw !== undefined &&
    (typeof tyreRaw !== 'number' ||
      !Number.isFinite(tyreRaw) ||
      tyreRaw < 40 ||
      tyreRaw > 300)
  ) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'tyrePressureKpa',
        reason: 'tyre pressure must be within 40..300 kPa',
      },
    };
  }
  const trafficLaneId =
    stringArgAny(values, 'trafficLaneId', 'traffic_lane_id', 'lane') ||
    undefined;
  return {
    ok: true,
    setup: {
      seedPlateId,
      meterSetting,
      tenderCleanoutVerified,
      implementWeightKg: typeof weightRaw === 'number' ? weightRaw : undefined,
      tyrePressureKpa: typeof tyreRaw === 'number' ? tyreRaw : undefined,
      trafficLaneId,
    },
  };
}

function plantingFrostAssessment(
  state: FarmState,
  field: FarmState['fields'][number],
  cropId: string,
  input: Record<string, unknown>,
  context: ToolInvocationContext | undefined,
) {
  const frostOverrideRaw = input['frostOverride'] ?? input['frost_override'];
  const frostOverride =
    typeof frostOverrideRaw === 'boolean' ? frostOverrideRaw : undefined;
  const forecastRaw = input['forecastMinC'] ?? input['forecast_min_c'];
  // Seeded weather is authoritative; a caller forecast cannot clear frost risk.
  // Resolve the field microclimate so a frost pocket agrees with
  // get_field_microclimate / get_weather_forecast (FR-04).
  const forecastMinC =
    typeof context?.seed === 'string' && context.seed.length > 0
      ? weatherForField({
          seed: context.seed,
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          ...(context.catalog?.climate === undefined
            ? {}
            : { climateCatalog: context.catalog.climate }),
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          fieldId: field.id,
          profile: fieldWeatherProfileForField(field),
        }).tMinC
      : undefined;
  const ignoredForecast =
    typeof forecastRaw === 'number' &&
    forecastMinC !== undefined &&
    Math.abs(forecastRaw - forecastMinC) > 0.5;
  const protectedBufferC = frostBufferC(field);
  const effectiveForecastMinC =
    forecastMinC === undefined
      ? undefined
      : frostAdjustedForecastMinC(field, forecastMinC);
  const gate = frostPlantingGate({
    cropId,
    ...(effectiveForecastMinC === undefined
      ? {}
      : { forecastMinC: effectiveForecastMinC }),
    ...(frostOverride === undefined ? {} : { override: frostOverride }),
  });
  return {
    gate,
    forecastMinC,
    protectedBufferC,
    effectiveForecastMinC,
    ignoredForecast,
  };
}

function plantingSeedbedAssessment(
  cropId: string,
  soilTempC: number,
  coldTolerance: number,
) {
  const timingSlope = timingSlopeForCrop(cropId);
  const calibratedCrop = calibratedPlantingCropForCrop(cropId);
  const coldGateC = timingSlope?.slope.minSoilTempC ?? 4;
  const coldGerminationMinC = coldGateC - coldTolerance * 4;
  // One cold-seedbed authority for whole-field and zoned planting: the
  // calibrated gate when a window exists, otherwise the planting-slope gate.
  const belowSoilTempGate =
    Number.isFinite(soilTempC) &&
    timingSlope !== null &&
    (calibratedCrop !== null
      ? !calibratedPlantingSoilTempGate(calibratedCrop, soilTempC)
      : !soilTemperatureGate(timingSlope.crop, soilTempC));
  return {
    coldGateC,
    coldGerminationMinC,
    belowSoilTempGate,
    predictedSeedQuality:
      timingSlope !== null && Number.isFinite(soilTempC)
        ? germinationFactor(soilTempC, coldGerminationMinC, 1)
        : 1,
  };
}

function markPlantingSeedSettled(
  state: FarmState,
  workOrderId: string,
): FarmState {
  return {
    ...state,
    workOrders: state.workOrders.map((order) =>
      order.id === workOrderId && order.effectData?.kind === 'plant_crop'
        ? {
            ...order,
            effectData: { ...order.effectData, seedSettled: true },
          }
        : order,
    ),
  };
}

/**
 * Persists the variety decision that drove a planting, keyed by
 * `${yearIndex}:${fieldId}`, so the season's field choice is durable state
 * rather than an unrecorded tool output.
 */
function recordVarietyRankingDecision(
  state: FarmState,
  decision: VarietyRankingDecisionState,
): FarmState {
  const key = `${decision.yearIndex}:${decision.fieldId}`;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      varietyRankingDecisions: {
        ...(state.extendedSystems?.varietyRankingDecisions ?? {}),
        [key]: decision,
      },
    },
  };
}

/**
 * Checks an optional contractor booking against the field and written terms
 * before creating a planting work order: a paid booking is consumed only by
 * the exact field and window it locked, and a rejected or reused booking must
 * never create an order carrying the `effectData.bookingId` Night settles.
 */
function contractorBookingForPlanting(input: {
  readonly state: FarmState;
  readonly fieldId: string;
  readonly values: Record<string, unknown>;
}):
  | { readonly ok: true; readonly bookingId: string }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data: Record<string, unknown>;
    } {
  const { state, fieldId, values } = input;
  const bookingId =
    stringArgAny(
      values,
      'contractorBookingId',
      'contractor_booking_id',
      'bookingId',
      'booking_id',
    ) || undefined;
  if (bookingId === undefined || bookingId.length === 0) {
    return { ok: true, bookingId: '' };
  }
  const item = state.scheduled.find(
    (candidate) =>
      candidate.id === bookingId && candidate.kind === 'contractor_booking',
  );
  if (
    item === undefined ||
    (item.productId !== 'drill' && item.productId !== 'plant') ||
    item.supplierId !== fieldId
  ) {
    return {
      ok: false,
      code: 'UNKNOWN_BOOKING',
      data: { bookingId, fieldId },
    };
  }
  if (
    state.workOrders.some(
      (order) =>
        order.effectData?.kind === 'plant_crop' &&
        order.effectData.bookingId === bookingId,
    )
  ) {
    return {
      ok: false,
      code: 'BOOKING_ALREADY_USED',
      data: { bookingId },
    };
  }
  const spec = item.contractorSpec;
  const yearIndex = item.dueYearIndex ?? state.clock.yearIndex;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const from = yearIndex * 365 + item.dueDay;
  const to = yearIndex * 365 + Math.min(365, spec?.endDay ?? item.dueDay + 7);
  if (now < from || now > to) {
    return {
      ok: false,
      code: 'BOOKING_WINDOW_CLOSED',
      data: {
        bookingId,
        dueDay: item.dueDay,
        endDay: spec?.endDay ?? item.dueDay + 7,
      },
    };
  }
  const cropId = stringArgAny(values, 'cropId', 'crop_id', 'crop');
  const seedLotId =
    stringArgAny(values, 'seedLotId', 'seed_lot_id') || undefined;
  const seedUnitsRaw = values['seedUnits'] ?? values['seed_units'];
  const seedUnitsProvided =
    typeof seedUnitsRaw === 'number' && Number.isFinite(seedUnitsRaw);
  const seedUnitRaw = stringArgAny(values, 'seedUnit', 'seed_unit');
  const seedUnit = seedUnitRaw.length > 0 ? seedUnitRaw : undefined;
  if (
    (spec?.cropId !== undefined && spec.cropId !== cropId) ||
    (spec?.seedLotId !== undefined &&
      seedLotId !== undefined &&
      spec.seedLotId !== seedLotId) ||
    (spec?.seedUnit !== undefined && seedUnit !== spec.seedUnit) ||
    (spec?.seedUnits !== undefined &&
      (!seedUnitsProvided ||
        Math.abs(spec.seedUnits - (seedUnitsRaw as number)) > 1e-9))
  ) {
    return {
      ok: false,
      code: 'BOOKING_TERM_MISMATCH',
      data: { bookingId },
    };
  }
  return { ok: true, bookingId };
}

/** Collects non-blocking agronomic warnings and rotation facts for a planting. */
function collectPlantingWarnings(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly crop: CropDefinition;
  readonly contractId: string | undefined;
  readonly seedPlateId: string | undefined;
  readonly meterSetting: string | undefined;
  readonly tenderCleanoutVerified: boolean | undefined;
  readonly untestedSavedSeedWarning: string | null;
  readonly warnings: string[];
}): {
  readonly rotationIntervalYears: number;
  readonly yearsSinceHere: number | null;
  readonly rotationInoculum: number;
  readonly rotationViolated: boolean;
} {
  const {
    state,
    field,
    crop,
    contractId,
    seedPlateId,
    meterSetting,
    tenderCleanoutVerified,
    untestedSavedSeedWarning,
    warnings,
  } = input;
  const rotationIntervalYears = ROTATION_INTERVAL_YEARS[crop.id] ?? 1;
  const yearsSinceHere = yearsSinceCrop(
    field.fieldHistory,
    crop.id,
    state.clock.yearIndex,
  );
  const rotationInoculum = diseaseIntervalInoculum({
    history: field.fieldHistory,
    cropId: crop.id,
    currentYearIndex: state.clock.yearIndex,
  });
  const rotationViolated =
    yearsSinceHere !== null && yearsSinceHere < rotationIntervalYears;
  if (rotationViolated) {
    warnings.push(
      `rotation_interval_short:${crop.id}:${yearsSinceHere}of${rotationIntervalYears}y:inoculum_${rotationInoculum.toFixed(2)}`,
    );
  }
  // Priced free will, surfaced up front.
  if (field.plowRequiredNext === true) {
    warnings.push('plow_required:planting_into_compacted_pan');
  }
  if (
    (field.stoneLoad ?? 0) > 0 &&
    (crop.id === 'potato' || crop.id === 'sugar_beet' || crop.id === 'dry_bean')
  ) {
    warnings.push(`stone_load:${field.stoneLoad}:pick_before_lifting`);
  }
  const finalDay = finalPlantingDayForCrop(crop.id);
  // Final-planting tables are Jan-based; the order clock is a March-based run
  // day, so convert before comparing (matches the settlement pricing).
  const plantingJanDay = janDayOfYearFromRunDay(state.clock.day);
  if (finalDay !== null && isPastFinalPlanting(crop.id, plantingJanDay)) {
    warnings.push(
      `past_final_planting:${plantingJanDay}_after_${finalDay}:uninsured`,
    );
  }
  if (
    contractId === undefined &&
    (crop.id === 'potato' ||
      crop.id === 'sugar_beet' ||
      crop.id === 'pumpkin' ||
      crop.id === 'dry_bean')
  ) {
    warnings.push('no_contract:spot_price_no_premium');
  }
  // planter-setup and tender validation is advisory free will —
  // mismatches warn here, price establishment downstream, and surface on the
  // first-pass dig check.
  const plateBase = crop.id === 'corn_early' ? 'corn' : crop.id;
  if (
    seedPlateId !== undefined &&
    !seedPlateId.toLowerCase().includes(plateBase.toLowerCase())
  ) {
    warnings.push(`plate_mismatch:${seedPlateId}:singulation_loss`);
  }
  if (
    meterSetting !== undefined &&
    !meterSetting.toLowerCase().includes(plateBase.toLowerCase())
  ) {
    warnings.push(`meter_mismatch:${meterSetting}:singulation_loss`);
  }
  if (tenderCleanoutVerified === false) {
    warnings.push('tender_not_cleaned:contamination_risk');
  } else if (tenderCleanoutVerified === undefined) {
    warnings.push('tender_unverified:verify_cleanout');
  }
  if (untestedSavedSeedWarning !== null) {
    warnings.push(untestedSavedSeedWarning);
  }
  return {
    rotationIntervalYears,
    yearsSinceHere,
    rotationInoculum,
    rotationViolated,
  };
}

function resolveSeedInventory(input: {
  readonly state: FarmState;
  readonly cropId: string;
  readonly seedRateUnit: string;
  readonly seedUnits: number;
  readonly requestedVarietyId: string | undefined;
  readonly seedLotId: string | undefined;
}): {
  readonly seedProductId: string;
  readonly isSeedLot: (lot: FarmState['inventory'][number]) => boolean;
  readonly seedInventoryConsumed: {
    readonly productId: string;
    readonly quantity: number;
    readonly valueCents: number;
  } | null;
  /** First seed lot id drawn down, so the plant order persists a real chain. */
  readonly resolvedSeedLotId: string | undefined;
} {
  const {
    state,
    cropId,
    seedRateUnit,
    seedUnits,
    requestedVarietyId,
    seedLotId,
  } = input;
  // Prefer real seed inventory when the agent bought SKUs; fall back to the
  // provisional 10%-of-gross estimate so legacy drivers/tests keep working.
  const seedProductId = `seed-${cropId}`;
  const plugProductId = `plug-${cropId}`;
  // Seed lots are priced per seed/lb/bu while rates are per acre
  // (seeds/ac); normalize the trailing "/ac" so inventory matches rates.
  const normalizeUnit = (unit: string): string => unit.replace(/\/ac$/, '');
  const rateUnitNorm = normalizeUnit(seedRateUnit);
  const isSeedLot = (lot: FarmState['inventory'][number]): boolean => {
    // A named seed lot pins consumption and identity to that lot.
    if (seedLotId !== undefined) return lot.id === seedLotId;
    // Plug trays are priced per cell, not per seed, so the seed-rate unit
    // filter does not apply; they still satisfy the crop's seed requirement.
    if (lot.productId === plugProductId) return true;
    if (normalizeUnit(lot.unit) !== rateUnitNorm) return false;
    if (lot.productId === seedProductId) return true;
    if (!lot.productId.startsWith(`${seedProductId}::`)) return false;
    const lotVariety = varietyIdFromSeedProductId(lot.productId);
    return (
      requestedVarietyId === undefined || lotVariety === requestedVarietyId
    );
  };
  const matchingSeedQty = state.inventory
    .filter(isSeedLot)
    .reduce(
      (total, lot) => total + seedUnitsForSku(lot.productId, lot.quantity),
      0,
    );
  let seedInventoryConsumed: {
    readonly productId: string;
    readonly quantity: number;
    readonly valueCents: number;
  } | null = null;
  let resolvedSeedLotId: string | undefined = seedLotId;
  if (matchingSeedQty >= seedUnits - 1e-9 && seedUnits > 0) {
    let remaining = seedUnits;
    let value = 0;
    for (const lot of state.inventory) {
      if (!isSeedLot(lot)) continue;
      if (remaining <= 1e-9) break;
      if (resolvedSeedLotId === undefined) resolvedSeedLotId = lot.id;
      const perLotUnit = seedUnitsForSku(lot.productId, 1);
      const take = Math.min(
        lot.quantity,
        perLotUnit > 0 ? remaining / perLotUnit : remaining,
      );
      value +=
        lot.quantity <= 1e-9
          ? 0
          : Math.round((lot.valueCents * take) / lot.quantity);
      remaining -= seedUnitsForSku(lot.productId, take);
    }
    seedInventoryConsumed = {
      productId: seedProductId,
      quantity: seedUnits,
      valueCents: value,
    };
  }
  return { seedProductId, isSeedLot, seedInventoryConsumed, resolvedSeedLotId };
}

type PlantSeedLotSnapshot = NonNullable<
  Extract<WorkOrderEffectData, { kind: 'plant_crop' }>['seedLotSnapshot']
>;

/**
 * Snapshot the planted seed lot's identity so the IP chain survives the
 * inventory draw-down that removes a fully-consumed seed lot.
 */
function plantSeedLotSnapshotFor(
  state: FarmState,
  seedLotId: string | undefined,
): PlantSeedLotSnapshot | undefined {
  if (seedLotId === undefined) return undefined;
  const seedLot = state.inventory.find((lot) => lot.id === seedLotId);
  if (seedLot === undefined) return undefined;
  const identity = seedLot.specialtyIdentity;
  return {
    ...(seedLot.seedLot?.lotKey === undefined
      ? {}
      : { lotKey: seedLot.seedLot.lotKey }),
    ...(seedLot.seedLot?.purity === undefined
      ? {}
      : { purity: seedLot.seedLot.purity }),
    ...(seedLot.seedLot?.traitLicensed === undefined
      ? {}
      : { traitLicensed: seedLot.seedLot.traitLicensed }),
    ...(seedLot.seedLot?.certified === undefined
      ? {}
      : { certified: seedLot.seedLot.certified }),
    productId: seedLot.productId,
    ...(identity?.programmeId === undefined
      ? {}
      : { programmeId: identity.programmeId }),
    ...(identity?.approvedSkuId === undefined
      ? {}
      : { approvedSkuId: identity.approvedSkuId }),
    ...(identity?.stewardshipAuditPassed === undefined
      ? {}
      : { stewardshipAuditPassed: identity.stewardshipAuditPassed }),
    ...(identity?.refugeAcres === undefined
      ? {}
      : { refugeAcres: identity.refugeAcres }),
    ...(identity?.refugeTotalAcres === undefined
      ? {}
      : { refugeTotalAcres: identity.refugeTotalAcres }),
  };
}

function postPlantingSeedExpense(input: {
  readonly state: FarmState;
  readonly frostGated: boolean;
  readonly fieldId: string;
  readonly seedInventoryConsumed: {
    readonly productId: string;
    readonly quantity: number;
    readonly valueCents: number;
  } | null;
  readonly stateSeedConsumption: { readonly valueCents: number } | undefined;
  readonly isSeedLot: (lot: FarmState['inventory'][number]) => boolean;
  readonly cropId: string;
  readonly seedCostCents: number;
}): {
  readonly posted: FarmState;
  readonly effectiveSeedCostCents: number;
} {
  const {
    state,
    frostGated,
    fieldId,
    seedInventoryConsumed,
    stateSeedConsumption,
    isSeedLot,
    cropId,
    seedCostCents,
  } = input;
  // Consume real seed lots first so inventory stays consistent; otherwise
  // post the provisional seed expense (legacy path).
  let plantedState = state;
  if (frostGated) {
    plantedState = {
      ...plantedState,
      fields: plantedState.fields.map((candidate) =>
        candidate.id === fieldId
          ? { ...candidate, frostRiskFlag: true }
          : candidate,
      ),
    };
  }
  if (seedInventoryConsumed !== null && stateSeedConsumption === undefined) {
    // Consume the same lots that qualified above: a named seedLotId pins
    // consumption to that lot, otherwise variety-matching seed is drawn down.
    let remaining = seedInventoryConsumed.quantity;
    const inventory = plantedState.inventory
      .map((lot) => {
        if (!isSeedLot(lot) || remaining <= 1e-9) {
          return lot;
        }
        const take = Math.min(lot.quantity, remaining);
        remaining -= take;
        const valueTaken =
          lot.quantity <= 1e-9
            ? 0
            : lot.quantity <= take + 1e-9
              ? lot.valueCents
              : Math.round((lot.valueCents * take) / lot.quantity);
        return {
          ...lot,
          quantity: lot.quantity - take,
          valueCents: lot.valueCents - valueTaken,
        };
      })
      .filter((lot) => lot.quantity > 1e-9);
    plantedState = { ...plantedState, inventory };
  }
  const effectiveSeedCostCents =
    stateSeedConsumption === undefined
      ? seedCostCents
      : stateSeedConsumption.valueCents;
  const posted =
    seedInventoryConsumed !== null || stateSeedConsumption !== undefined
      ? applyEffects(plantedState, [
          {
            type: 'post',
            memo: `Crop seed use ${cropId} (${seedInventoryConsumed?.productId ?? 'inventory'})`,
            entries: [
              {
                accountId: 'seed',
                direction: 'debit',
                amountCents: Math.max(1, effectiveSeedCostCents),
              },
              {
                accountId: 'inventory',
                direction: 'credit',
                amountCents: Math.max(1, effectiveSeedCostCents),
              },
            ],
          },
        ])
      : applyEffects(plantedState, [
          {
            type: 'post',
            memo: `Crop seed expense ${cropId}`,
            entries: [
              {
                accountId: 'seed',
                direction: 'debit',
                amountCents: Math.max(1, effectiveSeedCostCents),
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: Math.max(1, effectiveSeedCostCents),
              },
            ],
          },
        ]);
  return { posted, effectiveSeedCostCents };
}

/**
 * Stand-survival and late-replant yield assumptions for the replant quote.
 * Purpose: the quote must reflect the stand's own emerged population and the
 * GDD left in the season instead of fixed heuristics. Owner: work-order
 * planting; Sync: both fractions stay bounded 0..1.
 */
export function replantAssumptionsFor(input: {
  readonly stand: FarmState['fields'][number]['cropStand'];
  readonly remainingSeasonGdd: number;
  readonly cropGddToMaturity: number;
}): {
  readonly survivingStandFraction: number;
  readonly replantYieldFraction: number;
} {
  const emerged = input.stand?.emergedPlantsPerAcre;
  const target = input.stand?.targetPlantsPerAcre;
  const survivingStandFraction =
    emerged !== undefined && target !== undefined && target > 0
      ? Math.max(0, Math.min(1, emerged / target))
      : Math.max(0, Math.min(1, input.stand?.populationFactor ?? 0.1));
  const replantYieldFraction =
    input.cropGddToMaturity <= 0
      ? 1
      : Math.max(
          0,
          Math.min(1, input.remainingSeasonGdd / input.cropGddToMaturity),
        );
  return { survivingStandFraction, replantYieldFraction };
}

/**
 * Rounds a fractional seed-unit quantity up to a whole unit for lb/bu rate
 * crops so fractional field acres stay plantable; seed-count units keep the
 * strict whole-number contract.
 */
function wholeSeedUnitsForRate(
  seedRateUnit: string,
  seedUnits: number,
): number {
  if (seedRateUnit.replace(/\/ac$/, '') === 'seeds') return seedUnits;
  if (!Number.isFinite(seedUnits) || seedUnits <= 0) return seedUnits;
  return Number.isSafeInteger(seedUnits) ? seedUnits : Math.ceil(seedUnits);
}

/**
 * Posts the saved-seed stewardship fine once and returns the LICENSE_REQUIRED
 * refusal when the inventory gate found an unlicensed matched lot.
 */
function seedLicenseGateRefusal(
  state: FarmState,
  gate: { readonly data: unknown },
  seedRequest: { readonly seedLotId?: string },
): { state: FarmState; code: string; data: unknown } {
  const gateData = asRecord(gate.data);
  const lotId =
    typeof gateData['seedLotId'] === 'string'
      ? gateData['seedLotId']
      : seedRequest.seedLotId;
  const lot =
    lotId === undefined
      ? undefined
      : state.inventory.find((candidate) => candidate.id === lotId);
  const fineOnceKey = `saved-trait-seed-fine:${
    lot?.seedLot?.lotKey ?? lotId ?? 'seed'
  }`;
  const fined = postStewardshipFine(state, state.clock, true, fineOnceKey);
  return {
    state: fined.state,
    code: 'LICENSE_REQUIRED',
    data: {
      ...gateData,
      fineCents: fined.alreadyPosted ? 0 : fined.audit.fineCents,
      ...(fined.alreadyPosted ? { fineAlreadyPosted: true } : {}),
    },
  };
}

// @lat: [[tool-domains#Tool domains#Work-order tools]]
// @lat: [[scheduler#Work scheduling#Work orders]]
/** Initializes planting work order from the supplied inputs, applying required defaults. */
/**
 * Default flower population target (seeds/ac) used when the caller names no
 * `targetPopulationPerAcre`. Shared by the whole-field and zoned planting
 * paths so the persisted stand carries a live emergence/replant baseline on
 * both field shapes.
 */
function flowerTargetPopulationForCrop(
  crop: CropDefinition,
): number | undefined {
  if (!isFlowerCropId(crop.id)) return undefined;
  const population = seedPopulationForCrop(crop);
  if (!population.accepted) return undefined;
  const seeds =
    population.band.basis === 'final_stand'
      ? (population.finalStandSeedsPerAcre ?? population.plantedSeedsPerAcre)
      : population.plantedSeedsPerAcre;
  if (seeds === null || !Number.isFinite(seeds) || seeds <= 0) return undefined;
  return Math.round(seeds);
}

/** Hours of run-time seed buffer a planting booking carries at the implement rate. */
export const PLANT_SEED_BUFFER_HOURS = 1;

/**
 * Seed buffer sized by the planting implement's published acres/hour rate
 * (the 16-row planter publishes 9 ac/h). Purpose: makes the rate-derived
 * buffer explicit on the booking instead of only an acreage requirement.
 * Owner: work-order planting; Sync: the rate comes from the catalog row.
 */
export function plantingSeedBufferFor(input: {
  readonly acres: number;
  readonly acresPerHour: number | null | undefined;
  readonly seedUnits: number;
}): {
  readonly acresPerHour: number | null;
  readonly bufferHours: number;
  readonly bufferAcres: number;
  readonly bufferSeedUnits: number;
  readonly coveredAcres: number;
  readonly runHoursAtRate: number | null;
} {
  const rate = input.acresPerHour;
  if (
    rate === null ||
    rate === undefined ||
    !Number.isFinite(rate) ||
    rate <= 0
  ) {
    return {
      acresPerHour: null,
      bufferHours: PLANT_SEED_BUFFER_HOURS,
      bufferAcres: 0,
      bufferSeedUnits: 0,
      coveredAcres: input.acres,
      runHoursAtRate: null,
    };
  }
  const bufferAcres = Math.round(rate * PLANT_SEED_BUFFER_HOURS * 100) / 100;
  const seedPerAcre = input.acres > 0 ? input.seedUnits / input.acres : 0;
  return {
    acresPerHour: rate,
    bufferHours: PLANT_SEED_BUFFER_HOURS,
    bufferAcres,
    bufferSeedUnits: Math.round(seedPerAcre * bufferAcres),
    coveredAcres: input.acres + bufferAcres,
    runHoursAtRate:
      input.acres > 0
        ? Math.round((input.acres / rate) * 100) / 100
        : 0,
  };
}

/**
 * Ac/h published by the bound plant implement, falling back to the catalog's
 * plant-capable row. Purpose: one authority for the rate-sized seed buffer.
 */
function planterRateAcresPerHourFor(
  catalog: ToolInvocationContext['catalog'] | undefined,
  equipmentIds: readonly (string | undefined)[],
): number | null {
  const rows = catalog?.equipment.machines ?? [];
  const usable = (row: (typeof rows)[number]): boolean =>
    typeof row.acres_per_hour === 'number' &&
    Number.isFinite(row.acres_per_hour) &&
    row.acres_per_hour > 0;
  const bound = rows.find(
    (row) =>
      usable(row) &&
      equipmentIds.some((id) => id !== undefined && row.id === id),
  );
  if (bound !== undefined) return bound.acres_per_hour ?? null;
  const plantRow = rows.find(
    (row) => usable(row) && row.capabilities.includes('plant'),
  );
  return plantRow?.acres_per_hour ?? null;
}

export function createPlantingWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
  options: {
    readonly transplantBatch?: boolean;
    readonly transplantCells?: number;
    readonly transplantBatchSnapshot?: TransplantBatchState;
  } = {},
): ToolInvocationResult {
  const input = asRecord(args);
  const trafficOverride = input['trafficOverride'] === true;
  // The whole-field planter derives population from the booked seed rate: a
  // caller-supplied population factor is never applied, so tell the caller it
  // was dropped instead of swallowing it (the zoned path matches).
  const ignoredPopulationFactor =
    Object.hasOwn(input, 'populationFactor') ||
    Object.hasOwn(input, 'population_factor');
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return {
      state,
      code: 'UNKNOWN_FIELD',
      data: { message: 'unknown field', enablingTool: 'get_fields', fieldId },
    };
  }
  if (fieldLeaseReleased(state, field)) {
    return {
      state,
      code: 'LEASE_TERMINATED',
      data: {
        fieldId,
        parcelId: field.parcelId,
        reason:
          'the lease covering this field is terminated; sign a new lease before field work',
        enablingTool: 'create_lease',
      },
    };
  }
  // Habitat enrolled for a biodiversity credit is out of commercial production
  // for its contract term: the same acre cannot also carry a cash crop.
  const habitatAcres = ecosystemHabitatAcres(state, fieldId);
  if (habitatAcres > 0) {
    return {
      state,
      code: 'FIELD_OCCUPIED',
      data: {
        fieldId,
        habitatAcres,
        fieldAcres: field.acres,
        reason:
          'an active habitat-strip ecosystem enrollment occupies this field for its contract term',
        enablingTool: 'cancel_ecosystem_enrollment',
      },
    };
  }
  const windowGate = workWindowGateForOrder(
    state,
    'outdoor',
    trafficOverride ||
      fieldWorkable(
        field,
        state.clock.day,
        isEventActive(state.events, 'flood', state.clock.ticks),
      ),
    {
      activeEvents: state.events,
      completedTick: state.clock.ticks,
      trafficEnablingTool: trafficabilityEnablingTool(field),
    },
  );
  if (windowGate.code !== 'OK') {
    return {
      state,
      code: windowGate.code,
      data: {
        fieldId,
        day: windowGate.day,
        restartDelayHours: windowGate.restartDelayHours,
        enablingTool: windowGate.enablingTool,
        ...(windowGate.code === 'TRAFFICABILITY'
          ? {
              trafficReadTool: 'get_field_status',
              recovery: 'wait_or_trafficOverride',
              trafficOverrideArgs: { trafficOverride: true },
            }
          : {}),
      },
    };
  }
  if (field.enterpriseUse !== undefined) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        fieldId,
        enterpriseUse: field.enterpriseUse,
        enablingTool: 'terminate_land_enterprise',
      },
    };
  }
  const pond = fishPondForField(state, fieldId);
  if (pond !== undefined) {
    return {
      state,
      code: 'FIELD_UNAVAILABLE',
      data: {
        fieldId,
        pondId: pond.id,
        enablingTool: 'get_fish_pond_status',
      },
    };
  }
  // Pasture and a crop cannot share the same acres: the pasture assignment
  // already feeds herds and can be cut for hay, so planting over it would
  // double-use the land. Release the pasture first (manage_pasture assign 0).
  if ((field.pastureAcres ?? 0) > 0) {
    return {
      state,
      code: 'FIELD_OCCUPIED',
      data: {
        fieldId,
        pastureAcres: field.pastureAcres,
        enablingTool: 'manage_pasture',
      },
    };
  }
  // Energy-site refusal lives in createOperationWorkOrder below, which is the
  // single choke for all field work orders; no per-tool duplicate is needed.
  const cropId = stringArgAny(input, 'cropId', 'crop_id', 'crop');
  const crop = context?.catalog?.crops.crops.find(
    (candidate) => candidate.id === cropId,
  );
  if (crop === undefined) {
    return {
      state,
      code: 'UNKNOWN_CROP',
      data: { cropId, catalogAvailable: context?.catalog !== undefined },
    };
  }
  // A year-offset harvest cannot be reached inside a shorter bounded run, so
  // refuse the booking instead of leaving an unreachable stand. The same
  // horizon guard runs for whole-field and zoned (fan-out) planting.
  if (
    typeof context?.horizonEndAbsoluteDay === 'number' &&
    Number.isFinite(context.horizonEndAbsoluteDay) &&
    crop.harvest.kind === 'date_range' &&
    (crop.harvest.year_offset ?? 0) >= 1
  ) {
    const yearOffset = crop.harvest.year_offset ?? 0;
    const window = cropHarvestRunDayWindow(
      crop.harvest.window,
      yearOffset,
      state.clock.yearIndex,
    );
    const harvestEndAbsoluteDay = window.endDay;
    if (context.horizonEndAbsoluteDay < harvestEndAbsoluteDay) {
      return {
        state,
        code: 'OUTSIDE_HARVEST_WINDOW',
        data: {
          fieldId,
          cropId: crop.id,
          harvestWindowRunDays: window,
          yearOffset,
          requiredHorizonDays: harvestHorizonDaysForCrop(crop.id, yearOffset),
          horizonEndAbsoluteDay: context.horizonEndAbsoluteDay,
          reason:
            'year-offset harvest is unreachable inside the current run horizon',
          enablingTool: 'season --days 730',
        },
      };
    }
  }
  // A prevented-planting indemnity is paid for acres that stay unplanted, so
  // the crop-year marker blocks planting the same crop (F16-05).
  const preventedAcres = preventedPlantingEncumbranceAcresForCrop(
    state,
    crop.id,
    state.clock.yearIndex,
    fieldId,
  );
  if (preventedAcres > 0) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        fieldId,
        cropId: crop.id,
        encumberedAcres: preventedAcres,
        reason:
          'this crop collected a prevented-planting indemnity this crop year',
        enablingTool: 'get_insurance_status',
      },
    };
  }
  // An explicit interseed request is honored only for catalog crops that
  // publish `interseed_allowed`; other crops fail closed with no state change.
  if (
    (input['interseed'] === true || input['interSeed'] === true) &&
    crop.planting.interseed_allowed !== true
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        cropId,
        reason: 'crop does not allow interseeding',
        enablingTool: 'plant_intercrop',
      },
    };
  }
  // An allowed interseed request delegates to the companion-crop seam: it
  // needs a standing host crop and plants a companion instead of a sole stand,
  // so the flag is no longer a no-op permission check.
  if (input['interseed'] === true || input['interSeed'] === true) {
    const hostStand = field.cropStand;
    if (
      hostStand === undefined ||
      hostStand.cropId === crop.id ||
      hostStand.stage === 'failed'
    ) {
      return {
        state,
        code: 'FIELD_OCCUPIED',
        data: {
          fieldId,
          cropId,
          reason:
            'interseeding requires a standing host crop on the field; plant a host first or plant the cover as a sole crop',
          enablingTool: 'plant_field',
        },
      };
    }
    if (!isIntercropId(crop.id)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { fieldId, cropId, reason: 'crop has no companion profile' },
      };
    }
    const planted = plantIntercrop(
      state,
      fieldId,
      crop.id,
      state.clock,
      context?.catalog?.products,
    );
    if (!planted.ok) {
      return {
        state,
        code: planted.code,
        data: {
          fieldId,
          cropId,
          ...(planted.enablingTool === undefined
            ? {}
            : { enablingTool: planted.enablingTool }),
          ...(planted.reason === undefined ? {} : { reason: planted.reason }),
        },
      };
    }
    return {
      state: planted.state,
      code: 'OK',
      data: {
        fieldId,
        cropId,
        interseeded: true,
        companionId: crop.id,
        costCents: planted.data.costCents,
        ...(planted.data.forageKgHa === undefined
          ? {}
          : { forageKgHa: planted.data.forageKgHa }),
      },
    };
  }
  if (
    (crop.yield_ceiling === null &&
      (crop.soil_service_credit_cents_ac === undefined ||
        crop.soil_service_credit_cents_ac === null)) ||
    (crop.gdd.basis === 'per_cut' && crop.harvest.kind !== 'months')
  ) {
    return {
      state,
      code: 'UNSUPPORTED_CROP',
      data: { cropId, reason: 'crop lifecycle is not supported' },
    };
  }
  const isCoverCrop = crop.yield_ceiling === null && crop.base_price === null;
  if (
    !isCoverCrop &&
    (crop.base_price === null ||
      crop.yield_ceiling === null ||
      crop.base_price.unit !== crop.yield_ceiling.unit.split('/')[0])
  ) {
    return {
      state,
      code: 'UNPRICED_CROP',
      data: { cropId },
    };
  }
  const bookingGate = contractorBookingForPlanting({
    state,
    fieldId,
    values: input,
  });
  if (!bookingGate.ok) {
    return { state, code: bookingGate.code, data: bookingGate.data };
  }
  const useTrialRecommendation =
    input['useTrialRecommendation'] === true ||
    input['useTrialRecommendation'] === 'true' ||
    input['use_trial_recommendation'] === true ||
    input['use_trial_recommendation'] === 'true';
  const explicitVarietyId = stringArgAny(
    input,
    'variety',
    'varietyId',
    'variety_id',
  );
  const trialRecommendation = recommendedVarietyForCrop(state, crop.id);
  if (useTrialRecommendation && trialRecommendation === undefined) {
    return {
      state,
      code: 'NO_TRIAL_RECOMMENDATION',
      data: {
        fieldId,
        cropId: crop.id,
        enablingTool: 'get_trial_results',
        reason:
          'no completed strip-trial winner for this crop; run a strip trial or pass an explicit variety',
      },
    };
  }
  const varietyId = useTrialRecommendation
    ? (trialRecommendation?.varietyId ?? '')
    : explicitVarietyId.length > 0
      ? explicitVarietyId
      : // No explicit variety: fall back to the measured strip-trial winner so
        // the public `state.stripTrials[].varietyId` seam reaches a settled input.
        (trialRecommendation?.varietyId ?? '');
  const varietyIgnored =
    useTrialRecommendation &&
    explicitVarietyId.length > 0 &&
    explicitVarietyId !== varietyId;
  const registeredVarieties = varietiesForCrop(crop.id);
  const catalogVariety =
    varietyId.length === 0
      ? undefined
      : context?.catalog?.varieties.varieties.find(
          (candidate) =>
            candidate.id === varietyId &&
            // S-5: a catalog variety may only price/alter the crop it belongs
            // to; the shared matcher carries the corn_early exception.
            varietyMatchesCrop(candidate, crop.id),
        );
  const variety =
    varietyId.length === 0
      ? undefined
      : registeredVarieties.find((candidate) => candidate.id === varietyId);
  if (
    varietyId.length > 0 &&
    variety === undefined &&
    catalogVariety === undefined
  ) {
    return {
      state,
      code: 'UNKNOWN_VARIETY',
      data: {
        cropId,
        varietyId,
        available: [
          ...registeredVarieties.map((candidate) => candidate.id),
          ...(context?.catalog?.varieties.varieties
            .filter((candidate) => candidate.crop_id === crop.id)
            .map((candidate) => candidate.id) ?? []),
        ],
      },
    };
  }
  const requestedVarietyId = variety?.id ?? catalogVariety?.id;
  // Snapshot the trait tuple from the run's loaded variety catalog so the
  // settlement reads the same bundle the booking did, not the shipped JSON.
  const bookedVarietyTraits = resolveVarietyTraits(
    requestedVarietyId,
    crop.id,
    context?.catalog?.varieties.varieties,
  );
  const varietyEffect =
    variety !== undefined
      ? {
          varietyId: variety.id,
          varietyYieldFactor: variety.yieldPotentialFactor,
          varietyGddTarget: variety.gddToMaturity,
          ...(bookedVarietyTraits === undefined
            ? {}
            : { varietyTraits: bookedVarietyTraits }),
        }
      : catalogVariety !== undefined
        ? {
            varietyId: catalogVariety.id,
            varietyYieldFactor: catalogVariety.yield_potential_pct / 100,
            varietyGddTarget:
              crop.gdd.to_maturity_c_days *
              (1 + catalogVariety.maturity_offset_days / 100),
            ...(bookedVarietyTraits === undefined
              ? {}
              : { varietyTraits: bookedVarietyTraits }),
          }
        : undefined;
  // REALISM (D): zoned path — whole-field verbs fan out per zone (route-and-price).
  // `standard` (no `zones` key) falls through to the legacy path untouched.
  const fieldZones = field.zones as ZoneWithCrop[] | undefined;
  if (fieldZones !== undefined && fieldZones.length > 0) {
    const zonedResult = createZonedPlantingWorkOrder(
      state,
      args,
      context,
      field,
      crop,
      fieldZones,
      varietyEffect,
      options,
    );
    if (!varietyIgnored) return zonedResult;
    const zonedData = asRecord(zonedResult.data);
    return {
      ...zonedResult,
      data: {
        ...zonedData,
        ignoredArgs: [
          ...(Array.isArray(zonedData['ignoredArgs'])
            ? zonedData['ignoredArgs'].filter(
                (value): value is string => typeof value === 'string',
              )
            : []),
          'variety',
        ],
      },
    };
  }
  const replantRequested =
    input['replant'] === true ||
    input['replant'] === 'true' ||
    input['replant'] === 1;
  const failedStand =
    field.cropStand?.stage === 'failed' ||
    field.cropStand?.replantRecommended === true ||
    hailReplantRecommendedForStand(field.cropStand);
  if (field.cropStand !== undefined && !failedStand) {
    return {
      state,
      code: 'FIELD_OCCUPIED',
      data: { fieldId, cropId: field.cropStand.cropId },
    };
  }
  if (failedStand && !replantRequested) {
    const remainingSeasonGdd = remainingSeasonGddForDay(state.clock.day);
    const replantSeedRate = effectivePlantingSeedRate(crop);
    const replantSeedUnits = replantSeedRate.quantity * field.acres;
    const requestedSeedLotId =
      stringArgAny(input, 'seedLotId', 'seed_lot_id', 'seedLot', 'seed_lot') ||
      undefined;
    const replantSeedInventory =
      replantSeedUnits > 0
        ? resolveSeedInventory({
            state,
            cropId: crop.id,
            seedRateUnit: replantSeedRate.unit,
            seedUnits: replantSeedUnits,
            requestedVarietyId: varietyEffect?.varietyId,
            seedLotId: requestedSeedLotId,
          })
        : undefined;
    const replantFieldCostCents =
      replantSeedInventory?.seedInventoryConsumed?.valueCents ??
      provisionalCropSeedCostCents({
        annualYieldPerAcre: crop.yield_ceiling?.quantity ?? 0,
        referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 0,
        acres: field.acres,
        populationFactor: 1,
        publishedSeedCostCentsPerAcre: crop.seed_cost_cents_ac,
      });
    const replantCostCentsPerAcre = Math.max(
      0,
      Math.round(replantFieldCostCents / Math.max(1, field.acres)),
    );
    const assumptions = replantAssumptionsFor({
      stand: field.cropStand,
      remainingSeasonGdd,
      cropGddToMaturity: crop.gdd.to_maturity_c_days,
    });
    return {
      state,
      code: 'REPLANT_REQUIRED',
      data: {
        fieldId,
        cropId: field.cropStand?.cropId,
        replantRequired: true,
        enablingTool: 'plant_field',
        expectedArgs: { replant: true },
        replant: replantEconomics({
          remainingSeasonGdd,
          cropGddToMaturity: crop.gdd.to_maturity_c_days,
          expectedYieldPerAcre: crop.yield_ceiling?.quantity ?? 0,
          survivingStandFraction: assumptions.survivingStandFraction,
          replantYieldFraction: assumptions.replantYieldFraction,
          priceCentsPerUnit: crop.base_price?.amount_cents ?? 0,
          replantCostCentsPerAcre,
        }),
      },
    };
  }
  const soilTrafficBlock = soilTrafficabilityReason(field.soil);
  if (
    !trafficOverride &&
    !fieldWorkable(
      field,
      state.clock.day,
      isEventActive(state.events, 'flood', state.clock.ticks),
    )
  ) {
    return {
      state,
      code: 'FIELD_NOT_TRAFFICABLE',
      data: {
        fieldId,
        soilTrafficBlock,
        enablingTool: 'get_field_status',
        recovery: 'wait_or_trafficOverride',
        trafficOverrideArgs: { trafficOverride: true },
      },
    };
  }
  // Free will: planting CRP cover is allowed, recorded, and punished — the
  // day-200 rental skips planted parcels, fines, and unenrolls the parcel.
  let flagged: FarmState = state;
  const crpWarnings: string[] = [];
  if (
    (state.programsState?.applications ?? []).includes(`crp:${field.parcelId}`)
  ) {
    crpWarnings.push('crp_breach:planted_enrolled_cover');
    flagged = recordViolation(flagged, {
      kind: 'crp_planting',
      fieldId,
    });
  }
  // Plant-back label interval: the label restricts planting a follow-on crop
  // inside the prior herbicide's window. Standard books and prices the breach
  // (violation for the inspection lottery); strict refuses it.
  if (
    field.plantBackAppliedDay !== undefined &&
    field.plantBackAppliedYear !== undefined &&
    field.plantBackRequiredDays !== undefined
  ) {
    const elapsedDays =
      (state.clock.yearIndex - field.plantBackAppliedYear) * 365 +
      (state.clock.day - field.plantBackAppliedDay);
    if (!plantBackMet(elapsedDays, field.plantBackRequiredDays)) {
      if (strictLabelPolicy(state, undefined)) {
        return {
          state,
          code: 'LABEL_VIOLATION',
          data: {
            fieldId,
            cropId: crop.id,
            reason: 'PLANT_BACK',
            blocks: [{ zoneId: fieldId, reason: 'PLANT_BACK' }],
            requiredDays: field.plantBackRequiredDays,
            elapsedDays,
            enablingTool: 'get_field_status',
            enablingTools: ['get_field_status', 'get_crop_protection_label'],
          },
        };
      }
      crpWarnings.push(
        `plant_back:${elapsedDays}d_of_${field.plantBackRequiredDays}d`,
      );
      flagged = recordViolation(flagged, {
        kind: 'spray_plant_back',
        fieldId,
      });
    }
  }
  // Transactional planting: violations go into `flagged`, but live state stays pristine
  // until the order is created; a rejected order never leaks diagnostic records.
  if (
    state.workOrders.some(
      (order) =>
        order.fieldId === fieldId &&
        order.effectData !== undefined &&
        !['complete', 'cancelled', 'failed'].includes(order.status),
    )
  ) {
    return { state, code: 'FIELD_CROP_WORK_PENDING', data: { fieldId } };
  }
  const acres = numberArg(input, 'acres', field.acres);
  if (acres !== field.acres) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'crop planting currently requires the full field area' },
    };
  }
  const croppableGate = rejectOversizedCroppingOrder(field, acres, 'plant');
  if (!croppableGate.ok) {
    return {
      state,
      code: croppableGate.code,
      data: {
        fieldId,
        croppingAcres: croppableGate.croppingAcres,
        requestedAcres: croppableGate.requestedAcres,
        enablingTool: croppableGate.enablingTool,
        detail: croppableGate.detail,
      },
    };
  }
  const seedRate = effectivePlantingSeedRate(crop);
  if (
    options.transplantBatch === true &&
    (!Number.isSafeInteger(options.transplantCells) ||
      (options.transplantCells ?? 0) <= 0 ||
      options.transplantBatchSnapshot === undefined ||
      options.transplantBatchSnapshot.cropId !== crop.id ||
      options.transplantBatchSnapshot.cells !== options.transplantCells)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'transplantCells',
        reason: 'must match the selected crop and batch cell count',
      },
    };
  }
  const seedUnits =
    options.transplantBatch === true
      ? seedRate.quantity * field.acres
      : wholeSeedUnitsForRate(
          seedRate.unit,
          typeof input['seedUnits'] === 'number'
            ? input['seedUnits']
            : numberArg(input, 'seed_units'),
        );
  if (
    !Number.isFinite(seedUnits) ||
    seedUnits <= 0 ||
    (options.transplantBatch !== true && !Number.isSafeInteger(seedUnits)) ||
    seedRate.quantity <= 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'seedUnits',
        unit: seedRate.unit,
        ...(Number.isFinite(seedUnits) && seedUnits > 0
          ? { reason: 'seedUnits must be a whole-number quantity' }
          : {}),
      },
    };
  }
  const planterDepthValue =
    input['planterDepthIn'] ??
    input['planterDepth'] ??
    input['depthIn'] ??
    input['depth_in'];
  if (
    planterDepthValue !== undefined &&
    (typeof planterDepthValue !== 'number' ||
      !Number.isFinite(planterDepthValue) ||
      planterDepthValue <= 0 ||
      planterDepthValue > 10)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'planterDepthIn',
        reason: 'planter depth must be within (0, 10] inches',
      },
    };
  }
  const targetPopulationValue =
    input['targetPopulationPerAcre'] ??
    input['targetPopulation'] ??
    input['target_population'];
  if (
    targetPopulationValue !== undefined &&
    (typeof targetPopulationValue !== 'number' ||
      !Number.isFinite(targetPopulationValue) ||
      targetPopulationValue <= 0)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'targetPopulationPerAcre',
        reason: 'target population must be finite and positive',
      },
    };
  }
  if (typeof targetPopulationValue === 'number') {
    const targetPopulation = targetPopulationValue;
    const band = seedPopulationBandFor(
      crop.id as Parameters<typeof seedPopulationBandFor>[0],
    );
    if (band !== undefined) {
      const midpoint = (band.minSeedsPerAcre + band.maxSeedsPerAcre) / 2;
      if (
        targetPopulation < midpoint * 0.1 ||
        targetPopulation > midpoint * 10
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'targetPopulationPerAcre',
            reason:
              'target population is implausibly far from the crop population band',
            band: {
              minSeedsPerAcre: band.minSeedsPerAcre,
              maxSeedsPerAcre: band.maxSeedsPerAcre,
              basis: band.basis,
            },
          },
        };
      }
    }
  }
  // FLW-02: a flower stand persists its catalog population target even when
  // the caller names none, so emergence/replant advice has a live baseline.
  const flowerTargetPopulation = flowerTargetPopulationForCrop(crop);
  const effectiveTargetPopulation =
    targetPopulationValue !== undefined
      ? targetPopulationValue
      : flowerTargetPopulation !== undefined && flowerTargetPopulation > 0
        ? flowerTargetPopulation
        : undefined;
  const targetUnits = seedRate.quantity * field.acres;
  const targetSeedsPerAcre =
    options.transplantBatch === true
      ? transplantTargetPlantsPerAcre(crop.id)
      : seedRateSeedsPerAcre(crop.id, seedRate);
  if (
    options.transplantBatch === true &&
    (targetSeedsPerAcre === null || targetSeedsPerAcre <= 0)
  ) {
    return {
      state,
      code: 'UNSUPPORTED_CROP',
      data: { cropId: crop.id, reason: 'transplant population is unavailable' },
    };
  }
  // The band is in seeds/ac; convert a caller's seed rate through the
  // bushel-weight and seeds-per-pound metadata before comparing. Transplants
  // are counted as plants, not misread as a mass or volume of seed.
  const effectiveSeedsPerAcre =
    options.transplantBatch === true
      ? (options.transplantCells ?? 0) / field.acres
      : seedRateSeedsPerAcre(crop.id, {
          ...seedRate,
          quantity: seedUnits / field.acres,
        });
  const populationFactorRaw = seedPopulationOutcome({
    transplantBatch: options.transplantBatch === true,
    ...(options.transplantCells === undefined
      ? {}
      : { transplantCells: options.transplantCells }),
    targetPlantsPerAcre: targetSeedsPerAcre,
    bookedAcres: field.acres,
    targetUnits,
    seedUnits,
  });
  if (populationFactorRaw.refusal !== undefined) {
    return { state, ...populationFactorRaw.refusal };
  }
  const populationFactor = populationFactorRaw.popFactor;
  const populationBand = seedPopulationBandFor(
    crop.id as Parameters<typeof seedPopulationBandFor>[0],
  );
  const populationWarning =
    populationBand === undefined ||
    effectiveSeedsPerAcre === null ||
    (effectiveSeedsPerAcre >= populationBand.minSeedsPerAcre &&
      effectiveSeedsPerAcre <= populationBand.maxSeedsPerAcre)
      ? null
      : `population_out_of_band:${Math.round(effectiveSeedsPerAcre)}:${populationBand.minSeedsPerAcre}_${populationBand.maxSeedsPerAcre}`;
  const seedLotId =
    stringArgAny(input, 'seedLotId', 'seed_lot_id', 'seedLot', 'seed_lot') ||
    undefined;
  const resolvedSeedInventory = resolveSeedInventory({
    state,
    cropId: crop.id,
    seedRateUnit: seedRate.unit,
    seedUnits,
    requestedVarietyId,
    seedLotId,
  });
  const { seedProductId, isSeedLot } = resolvedSeedInventory;
  // Persist the seed lot actually drawn down so the harvested crop carries a
  // resolvable identity chain even when the caller did not name a seed lot.
  const persistedSeedLotId =
    seedLotId ?? resolvedSeedInventory.resolvedSeedLotId;
  const bookedSeedLotFactor = seedLotFactorAtBooking(
    state,
    persistedSeedLotId,
    state.clock,
  );
  const seedInventoryConsumed = options.transplantBatch
    ? null
    : resolvedSeedInventory.seedInventoryConsumed;
  const provisionalSeedCost = provisionalCropSeedCostCents({
    annualYieldPerAcre: crop.yield_ceiling?.quantity ?? 0,
    referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 0,
    acres: field.acres,
    populationFactor,
    publishedSeedCostCentsPerAcre: crop.seed_cost_cents_ac,
  });
  const varietyFlatCost =
    variety !== undefined
      ? Math.round(variety.seedCostCentsPerAcre * field.acres)
      : catalogVariety !== undefined
        ? varietySeedCostCentsPerAcre({
            variety: catalogVariety,
            baseSeedCostCentsPerAcre: provisionalSeedCost,
          })
        : null;
  const seedCostCents = options.transplantBatch
    ? 0
    : seedInventoryConsumed !== null
      ? seedInventoryConsumed.valueCents
      : (varietyFlatCost ?? provisionalSeedCost);
  if (
    seedCostCents > state.finance.cashCents &&
    seedInventoryConsumed === null
  ) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        seedCostCents,
        cashCents: state.finance.cashCents,
      },
    };
  }
  // seed-lot identity, planter setup, tender cleanout,
  // down-force, contract linkage, final-planting override and machine
  // physics ride the plant effect so establishment prices them downstream.
  let untestedSavedSeedWarning: string | null = null;
  if (seedLotId !== undefined) {
    const lot = state.inventory.find((candidate) => candidate.id === seedLotId);
    if (lot === undefined) {
      return { state, code: 'UNKNOWN_ID', data: { seedLotId } };
    }
    if (lot.seedLot?.traitLicensed === false) {
      const fineOnceKey = `saved-trait-seed-fine:${
        lot.seedLot?.lotKey ?? seedLotId
      }`;
      const fined = postStewardshipFine(state, state.clock, true, fineOnceKey);
      return {
        state: fined.state,
        code: 'LICENSE_REQUIRED',
        data: {
          seedLotId,
          fineCents: fined.alreadyPosted ? 0 : fined.audit.fineCents,
          ...(fined.alreadyPosted ? { fineAlreadyPosted: true } : {}),
          reason: 'saving patented trait seed is a licence breach',
          enablingTool: 'relicense_seed',
        },
      };
    }
    const traitSeed = lot.specialtyIdentity !== undefined;
    const seedChainEstablished =
      !traitSeed ||
      lot.specialtyIdentity?.approvedSkuId !== undefined ||
      lot.specialtyIdentity?.sampleId !== undefined;
    const eligibility = seedLotPlantingEligibility({
      traitSeed,
      traitLicensed: lot.seedLot?.traitLicensed,
      seedChainEstablished,
    });
    if (!eligibility.ok) {
      return {
        state,
        code: eligibility.code,
        data: { seedLotId, enablingTool: eligibility.enablingTool },
      };
    }
    if (!seedProductMatchesCrop(lot.productId, crop.id)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          seedLotId,
          productId: lot.productId,
          reason: `seed lot is not ${seedProductId} or plug-${crop.id} seed`,
        },
      };
    }
    // Bin-run seed without a recent germination test establishes unevenly:
    // committable free will, warned here and priced 0.8× downstream.
    if (lot.seedLot?.certified === false) {
      const tested =
        lot.seedLot.germTestYearIndex !== undefined &&
        lot.seedLot.germTestDay !== undefined;
      const testAge = tested
        ? cropOrdinal(state.clock.yearIndex, state.clock.day) -
          cropOrdinal(
            lot.seedLot.germTestYearIndex ?? 0,
            lot.seedLot.germTestDay ?? 1,
          )
        : Number.POSITIVE_INFINITY;
      if (!tested || testAge > 365) {
        untestedSavedSeedWarning = `untested_saved_seed:${seedLotId}:germ_test_required`;
      }
    }
  }
  const downForceRaw =
    input['downForcePsi'] ?? input['down_force_psi'] ?? input['downForce'];
  if (
    downForceRaw !== undefined &&
    (typeof downForceRaw !== 'number' ||
      !Number.isFinite(downForceRaw) ||
      downForceRaw <= 0)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'downForcePsi',
        reason: 'down-force must be positive psi',
      },
    };
  }
  const plantingSetup = parsePlantingSetup({
    fieldId,
    crop,
    field,
    input,
  });
  if (!plantingSetup.ok) {
    return { state, code: plantingSetup.code, data: plantingSetup.data };
  }
  const { seedPlateId, meterSetting, tenderCleanoutVerified } =
    plantingSetup.setup;
  const contractId =
    stringArgAny(input, 'contractId', 'contract_id', 'contract') || undefined;
  if (contractId !== undefined) {
    const skuId =
      (seedLotId === undefined
        ? undefined
        : state.inventory.find((candidate) => candidate.id === seedLotId)
            ?.productId) ?? seedProductId;
    const skuGate = seedSkuGateForContract(state, contractId, skuId);
    if (!skuGate.ok) {
      return {
        state,
        code: skuGate.code,
        data: {
          fieldId,
          cropId,
          contractId,
          ...(skuGate.programmeId === undefined
            ? { enablingTool: 'sign_specialty_contract' }
            : { programmeId: skuGate.programmeId }),
          seedSkuId: skuId,
          reason:
            skuGate.code === 'UNKNOWN_CONTRACT'
              ? 'contractId does not resolve to a signed specialty contract'
              : 'seed SKU is not approved for the signed programme',
        },
      };
    }
  }
  const finalOverrideRaw =
    input['finalPlantingOverride'] ?? input['final_planting_override'];
  if (finalOverrideRaw !== undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'finalPlantingOverride',
        reason: 'coverage is derived from published state',
      },
    };
  }
  const {
    implementWeightKg: weightRaw,
    tyrePressureKpa: tyreRaw,
    trafficLaneId,
  } = plantingSetup.setup;
  const seedLotSnapshot = plantSeedLotSnapshotFor(state, persistedSeedLotId);
  const effectData: WorkOrderEffectData = {
    kind: 'plant_crop',
    cropId: crop.id,
    seedUnits,
    seedUnit: seedRate.unit,
    populationFactor,
    ...(crop.planting.seed_rates.length > 1
      ? {
          blendSeedRates: crop.planting.seed_rates.map((rate) => ({
            component: rate.component ?? '',
            quantity: rate.quantity,
            unit: rate.unit,
          })),
        }
      : {}),
    ...(planterDepthValue === undefined
      ? {}
      : { planterDepthIn: planterDepthValue }),
    ...(effectiveTargetPopulation === undefined
      ? {}
      : { targetPopulationPerAcre: effectiveTargetPopulation }),
    ...(failedStand && replantRequested ? { replant: true } : {}),
    ...(varietyEffect === undefined ? {} : varietyEffect),
    ...(persistedSeedLotId === undefined
      ? {}
      : { seedLotId: persistedSeedLotId }),
    ...(bookedSeedLotFactor === undefined
      ? {}
      : { seedLotFactor: bookedSeedLotFactor }),
    ...(seedLotSnapshot === undefined ? {} : { seedLotSnapshot }),
    ...(seedPlateId === undefined ? {} : { seedPlateId }),
    ...(meterSetting === undefined ? {} : { meterSetting }),
    ...(downForceRaw === undefined ? {} : { downForcePsi: downForceRaw }),
    ...(tenderCleanoutVerified === undefined ? {} : { tenderCleanoutVerified }),
    ...(contractId === undefined ? {} : { contractId }),
    ...(weightRaw === undefined ? {} : { implementWeightKg: weightRaw }),
    ...(tyreRaw === undefined ? {} : { tyrePressureKpa: tyreRaw }),
    ...(trafficLaneId === undefined ? {} : { trafficLaneId }),
    ...(trafficOverride ? { trafficOverride: true as const } : {}),
    ...(options.transplantBatchSnapshot === undefined
      ? {}
      : { transplantBatchSnapshot: options.transplantBatchSnapshot }),
    ...(bookingGate.bookingId.length === 0
      ? {}
      : { bookingId: bookingGate.bookingId }),
  };
  const soilTempC = field.soil.temperatureC;
  const warnings: string[] = [];
  const catalogWindowWarning = outsideCatalogWindowWarning({
    catalogCrop: context?.catalog?.crops.crops.find(
      (entry) => entry.id === crop.id,
    ),
    day: state.clock.day,
    kind: 'plant',
  });
  if (catalogWindowWarning !== null) warnings.push(catalogWindowWarning);
  if (populationWarning !== null) warnings.push(populationWarning);
  // Cold soil warns and lowers predicted germination; planting is blocked only
  // when the resulting seed quality is zero.
  const seedbed = plantingSeedbedAssessment(
    crop.id,
    soilTempC,
    variety?.coldTolerance ?? 0,
  );
  if (Number.isFinite(soilTempC) && seedbed.belowSoilTempGate) {
    warnings.push(`cold_seedbed:${soilTempC.toFixed(1)}C`);
  }
  // Alfalfa's 5 C seedbed gate is a hard refusal on the whole-field path too,
  // mirroring the zoned gate; otherwise a below-gate seeding is only priced
  // through germination and silently accepted.
  if (
    crop.id === 'alfalfa' &&
    Number.isFinite(soilTempC) &&
    !soilTemperatureGate('alfalfa', soilTempC)
  ) {
    return {
      state,
      code: 'SOIL_TEMP_GATE',
      data: {
        fieldId,
        cropId: crop.id,
        soilTempC,
        minSoilTempC: seedbed.coldGateC,
        enablingTool: 'plant_field',
        advice: `wait for soil temperature of at least ${seedbed.coldGateC.toFixed(1)}C`,
      },
    };
  }
  const { coldGerminationMinC, predictedSeedQuality } = seedbed;
  if (predictedSeedQuality <= 0) {
    return {
      state,
      code: 'COLD_SEEDBED_ZERO_YIELD',
      data: {
        fieldId,
        cropId: crop.id,
        soilTempC,
        minGerminationTempC: coldGerminationMinC,
        predictedSeedQuality,
        enablingTool: 'plant_field',
        advice: `wait for soil temperature of at least ${coldGerminationMinC.toFixed(1)}C`,
      },
    };
  }
  // A post-root-crop plow is a hard prerequisite, not just the priced warning
  // published by `collectPlantingWarnings`. A completed till pass in the
  // current crop year clears the flag; legacy direct-engine callers still pay
  // the post-hoc penalty at settlement.
  if (
    field.plowRequiredNext === true &&
    !state.workOrders.some(
      (order) =>
        order.fieldId === fieldId &&
        order.operation === 'till' &&
        order.status === 'complete' &&
        order.createdTick >= state.clock.yearIndex * TICKS_PER_CROP_YEAR,
    )
  ) {
    return {
      state,
      code: 'PLOW_REQUIRED',
      data: {
        fieldId,
        cropId: crop.id,
        reason:
          'a completed till pass is required before planting a field after a root crop',
        enablingTool: 'start_work_order',
        enablingArgs: { operation: 'till', fieldId },
      },
    };
  }
  const {
    rotationIntervalYears,
    yearsSinceHere,
    rotationInoculum,
    rotationViolated,
  } = collectPlantingWarnings({
    state,
    field,
    crop,
    contractId,
    seedPlateId,
    meterSetting,
    tenderCleanoutVerified,
    untestedSavedSeedWarning,
    warnings,
  });
  const rotationPolicy: StrictPolicy = strictPolicyFromInput(
    input,
    'rotationPolicy',
  );
  if (rotationPolicy === 'strict') {
    const verdict = rotationAcceptance({
      history: field.fieldHistory,
      cropId: crop.id,
      currentYearIndex: state.clock.yearIndex,
      policy: 'strict',
    });
    if (!verdict.accepted) {
      return {
        state,
        code: 'ROTATION_REJECTED',
        data: {
          fieldId,
          cropId: crop.id,
          yearsSince: verdict.yearsSince,
          requiredIntervalYears: verdict.requiredIntervalYears,
          consecutiveYears: verdict.consecutiveYears,
          reasons: verdict.reasons,
          enablingTool: verdict.enablingTool,
          advice: verdict.advice,
          ...(verdict.waitUntilYearIndex === undefined
            ? {}
            : { waitUntilYearIndex: verdict.waitUntilYearIndex }),
          ...(verdict.alternativeCropId === undefined
            ? {}
            : { alternativeCropId: verdict.alternativeCropId }),
        },
      };
    }
  }
  const {
    gate: frostGate,
    forecastMinC,
    protectedBufferC: bufferC,
    effectiveForecastMinC,
    ignoredForecast,
  } = plantingFrostAssessment(state, field, crop.id, input, context);
  if (frostGate.requiresOverride) {
    return {
      state,
      code: 'FROST_RISK',
      data: {
        fieldId,
        cropId: crop.id,
        forecastMinC,
        protectedBufferC: bufferC,
        coveredAcres: protectedCoverAcres(field),
        effectiveForecastMinC,
        failedStandRisk: frostGate.failedStandRisk,
        warnings: frostGate.warnings,
        requiresOverride: true,
        ...(ignoredForecast || varietyIgnored || ignoredPopulationFactor
          ? {
              ignoredArgs: [
                ...(ignoredForecast ? ['forecastMinC'] : []),
                ...(varietyIgnored ? ['variety'] : []),
                ...(ignoredPopulationFactor ? ['populationFactor'] : []),
              ],
            }
          : {}),
      },
    };
  }
  warnings.push(...frostGate.warnings);
  if (frostGate.gated) {
    flagged = {
      ...flagged,
      fields: flagged.fields.map((candidate) =>
        candidate.id === fieldId
          ? { ...candidate, frostRiskFlag: true }
          : candidate,
      ),
    };
  }
  const plantEffect: WorkOrderEffectData = {
    ...effectData,
    seedQuality: Math.min(1, predictedSeedQuality),
    seedSettlementRequired: !options.transplantBatch,
    seedInventoryRequired:
      !options.transplantBatch &&
      (context?.catalog !== undefined || seedInventoryConsumed !== null),
    seedExpenseCents: options.transplantBatch ? 0 : seedCostCents,
    seedFrostGated: frostGate.gated,
    ...(frostGate.gated
      ? {
          failedStandRisk: frostGate.failedStandRisk,
          frostStandFailed: plantingFrostStandFails({
            seed:
              typeof context?.seed === 'string' ? context.seed : 'farmbench',
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            fieldId,
            failedStandRisk: frostGate.failedStandRisk,
          }),
        }
      : {}),
  } as WorkOrderEffectData;
  const derivedPlantDueDay =
    input['dueDay'] === undefined
      ? (plantingWindowsForCrop(crop.id, crop)?.finalPlantingRunDay ??
        undefined)
      : undefined;
  const proposed = createOperationWorkOrder(
    flagged,
    'plant',
    {
      ...input,
      fieldId,
      ...(derivedPlantDueDay === undefined
        ? {}
        : { dueDay: derivedPlantDueDay }),
    },
    plantEffect,
    context?.catalog,
  );
  // Transactional: a rejected proposal must not leak the violation records
  // staged in `flagged`; only the success path below keeps them.
  if (proposed.code !== 'OK') return { ...proposed, state };
  const proposedOrderId = proposed.state.workOrders.at(-1)?.id;
  if (proposedOrderId === undefined) return { ...proposed, state };
  const seedRequest = {
    workOrderId: proposedOrderId,
    cropId: crop.id,
    seedUnits,
    ...(persistedSeedLotId === undefined
      ? {}
      : { seedLotId: persistedSeedLotId }),
    ...(requestedVarietyId === undefined
      ? {}
      : { varietyId: requestedVarietyId }),
    seedUnit: seedRate.unit,
  };
  let stateSeedConsumption: { readonly valueCents: number } | undefined;
  if (context?.catalog !== undefined && !options.transplantBatch) {
    const gate = requireSeedInventoryForPlantOrder(proposed.state, seedRequest);
    if (!gate.ok) {
      if (gate.code === 'LICENSE_REQUIRED') {
        return seedLicenseGateRefusal(state, gate, seedRequest);
      }
      return { state, code: gate.code, data: gate.data };
    }
  }
  const refugePolicy = strictPolicyFromInput(input, 'refugePolicy');
  const signedRefugeRequirement =
    refugeRequirementForSeedProduct(proposed.state, seedProductId) !==
    undefined;
  if (refugePolicy === 'strict' || signedRefugeRequirement) {
    const refuge = seedOrderRefugeCheck({
      policy: 'strict',
      state: proposed.state,
      productId: seedProductId,
      ...(input['refugeAcres'] === undefined
        ? {}
        : { refugeAcres: input['refugeAcres'] as number }),
      ...(input['refugeTotalAcres'] === undefined
        ? {}
        : { totalAcres: input['refugeTotalAcres'] as number }),
    });
    if (
      refuge.code === 'REFUGE_SHORTFALL' ||
      refuge.code === 'REFUGE_REQUIRED'
    ) {
      return {
        state,
        code: refuge.code,
        data: {
          fieldId,
          cropId: crop.id,
          seedLotId,
          enablingTool: refuge.enablingTool ?? 'order_input',
          requiredRefugePct: refuge.requiredRefugePct,
          ...(refuge.ignoredArgs === undefined
            ? {}
            : { ignoredArgs: refuge.ignoredArgs }),
          ...(signedRefugeRequirement &&
          refugePolicy !== undefined &&
          refugePolicy !== 'strict'
            ? {
                ignoredArgs: [...(refuge.ignoredArgs ?? []), 'refugePolicy'],
              }
            : {}),
        },
      };
    }
  }
  const decisionRanking = rankVarietiesCanonical({
    cropId: crop.id,
    ...(context?.catalog?.varieties === undefined
      ? {}
      : { catalog: context.catalog.varieties }),
    seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
    day: state.clock.day,
  });
  const chosenRanking =
    requestedVarietyId === undefined
      ? undefined
      : decisionRanking.find((choice) => choice.id === requestedVarietyId);
  const decisionState = recordVarietyRankingDecision(proposed.state, {
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    fieldId,
    cropId: crop.id,
    varietyId: requestedVarietyId ?? null,
    expectedYieldFactor: chosenRanking?.expectedYieldFactor ?? null,
    source: 'planting',
  });
  const result = rollbackFailedBookingProposal(
    maybeActivateCropWorkOrder(
      args,
      context,
      { ...proposed, state: decisionState },
      { requireRunnable: true },
    ),
    proposedOrderId,
  );
  // Seed leaves inventory only once the order holds a real machine/operator
  // slot. A QUEUED order keeps its seed until the scheduler binds it, so an
  // auto-cancelled queue cannot strand a deducted lot.
  let settledResult = result;
  if (
    context?.catalog !== undefined &&
    isBoundWorkOrder(result) &&
    !options.transplantBatch
  ) {
    const consumed = consumeSeedInventoryForPlantOrder(
      result.state,
      seedRequest,
    );
    if (consumed.code !== 'OK') {
      return { state, code: consumed.code, data: consumed.data };
    }
    settledResult = { ...result, state: consumed.state };
    stateSeedConsumption = consumed.data;
  }
  if (options.transplantBatch) {
    const transplantState = frostGate.gated
      ? {
          ...settledResult.state,
          fields: settledResult.state.fields.map((candidate) =>
            candidate.id === fieldId
              ? { ...candidate, frostRiskFlag: true }
              : candidate,
          ),
        }
      : settledResult.state;
    return {
      ...settledResult,
      state: transplantState,
      data: {
        ...asRecord(settledResult.data),
        seedCostCents: 0,
        seedSource: 'transplant_batch',
      },
    };
  }
  if (
    seedCostCents === 0 ||
    (settledResult.code !== 'OK' && settledResult.code !== 'QUEUED') ||
    !isBoundWorkOrder(settledResult)
  ) {
    if (settledResult.code === 'OK' && isBoundWorkOrder(settledResult)) {
      return {
        ...settledResult,
        state: markPlantingSeedSettled(settledResult.state, proposedOrderId),
      };
    }
    return settledResult;
  }
  const { posted, effectiveSeedCostCents } = postPlantingSeedExpense({
    state: settledResult.state,
    frostGated: frostGate.gated,
    fieldId,
    seedInventoryConsumed,
    stateSeedConsumption,
    isSeedLot,
    cropId: crop.id,
    seedCostCents,
  });
  const harvestYearOffset =
    crop.harvest.kind === 'date_range' ? (crop.harvest.year_offset ?? 0) : 0;
  const requiredHorizonDays = requiredHarvestHorizonDays(
    crop.id,
    harvestYearOffset,
  );
  const bookedOrder = settledResult.state.workOrders.find(
    (candidate) => candidate.id === proposedOrderId,
  );
  const bookedMachine =
    bookedOrder?.machineId === undefined || bookedOrder.machineId === null
      ? undefined
      : settledResult.state.machinery.machines.find(
          (candidate) => candidate.machineId === bookedOrder.machineId,
        );
  const planterRateAcH = planterRateAcresPerHourFor(context?.catalog, [
    bookedOrder?.configuredAttachmentId,
    bookedMachine?.attachmentId,
    bookedMachine?.configure?.attachmentId,
    bookedMachine?.equipmentId,
  ]);
  const horizonDays = harvestHorizonDaysForCrop(crop.id, harvestYearOffset);
  return {
    ...settledResult,
    state: markPlantingSeedSettled(posted, proposedOrderId),
    data: {
      ...asRecord(result.data),
      seedCostCents: effectiveSeedCostCents,
      seedBuffer: plantingSeedBufferFor({
        acres: field.acres,
        acresPerHour: planterRateAcH,
        seedUnits,
      }),
      seedSource: options.transplantBatch
        ? 'transplant_batch'
        : seedInventoryConsumed !== null || stateSeedConsumption !== undefined
          ? 'inventory'
          : 'provisional',
      seedbedWetnessFactor: seedbedWetnessFactor(field.soil),
      downforceWetnessFactor: downforceWetnessFactor(field.soil),
      rankedVarieties: rankVarietiesCanonical({
        cropId: crop.id,
        ...(context?.catalog?.varieties === undefined
          ? {}
          : { catalog: context.catalog.varieties }),
        seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
        day: state.clock.day,
      }).slice(0, 5),
      protectedBufferC: bufferC,
      effectiveForecastMinC,
      ...(ignoredForecast || varietyIgnored || ignoredPopulationFactor
        ? {
            ignoredArgs: [
              ...(ignoredForecast ? ['forecastMinC'] : []),
              ...(varietyIgnored ? ['variety'] : []),
              ...(ignoredPopulationFactor ? ['populationFactor'] : []),
            ],
          }
        : {}),
      predictedSeedQuality,
      plantingWindow: plantingWindowsForCrop(crop.id, crop),
      requiredHorizonDays,
      horizonDays,
      harvestYearOffset,
      requiresMultiYear: horizonDays > 365,
      crustRisk: crustRiskAdvisoryForField({
        seed: context?.seed,
        field,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
      }),
      ...(crop.planting.fs25_reference_seed_rate === null
        ? {}
        : {
            seedRateAdvisory: {
              ...crop.planting.fs25_reference_seed_rate,
              advisoryOnly: true,
              note: 'Catalog reference only; planting fuel is metered per operation, never charged from this rate.',
            },
          }),
      settlementRisk:
        predictedSeedQuality < 0.8
          ? {
              reason: 'cold_seedbed',
              soilTempC,
              minGerminationTempC: coldGerminationMinC,
              predictedSeedQuality,
            }
          : null,
      rotationInterval: {
        cropId: crop.id,
        intervalYears: rotationIntervalYears,
        yearsSince: yearsSinceHere,
        inoculum: rotationInoculum,
        violated: rotationViolated,
        penaltyFactor: rotationAcceptance({
          history: field.fieldHistory,
          cropId: crop.id,
          currentYearIndex: state.clock.yearIndex,
        }).penaltyFactor,
      },
      ...(warnings.length > 0 ? { warnings } : {}),
      ...(crpWarnings.length > 0 ? { crpWarnings } : {}),
    },
  };
}

/**
 * REALISM (D): zone-scoped + whole-field fan-out planting. Zone-scoped verbs
 * enforce per-zone gates; whole-field verbs on heterogeneous fields book one
 * order covering each plantable zone with `MIXED_FIELD_USE_ZONE_TOOL` notice.
 */
function createZonedPlantingWorkOrder(
  state: FarmState,
  args: unknown,
  context: ToolInvocationContext | undefined,
  field: FarmState['fields'][number],
  crop: NonNullable<ToolInvocationContext['catalog']>['crops']['crops'][number],
  fieldZones: readonly ZoneWithCrop[],
  varietyEffect:
    | {
        varietyId: string;
        varietyYieldFactor: number;
        varietyGddTarget: number;
        varietyTraits?: {
          readonly coldTolerance: number;
          readonly droughtTolerance: number;
          readonly diseaseResistance: number;
          readonly yieldPotentialFactor: number;
        };
      }
    | undefined,
  options: {
    readonly transplantBatch?: boolean;
    readonly transplantCells?: number;
    readonly transplantBatchSnapshot?: TransplantBatchState;
  },
): ToolInvocationResult {
  const input = asRecord(args);
  const trafficOverride = input['trafficOverride'] === true;
  const fieldId = field.id;
  const cropId = crop.id;
  const finalOverrideRaw =
    input['finalPlantingOverride'] ?? input['final_planting_override'];
  if (finalOverrideRaw !== undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'finalPlantingOverride',
        reason: 'coverage is derived from published state',
      },
    };
  }
  const replantRequested =
    input['replant'] === true ||
    input['replant'] === 'true' ||
    input['replant'] === 1;
  const soilTrafficBlock = soilTrafficabilityReason(field.soil);
  if (
    !trafficOverride &&
    !fieldWorkable(
      field,
      state.clock.day,
      isEventActive(state.events, 'flood', state.clock.ticks),
    )
  ) {
    return {
      state,
      code: 'FIELD_NOT_TRAFFICABLE',
      data: {
        fieldId,
        soilTrafficBlock,
        enablingTool: 'get_field_status',
        recovery: 'wait_or_trafficOverride',
        trafficOverrideArgs: { trafficOverride: true },
      },
    };
  }
  const scope = parseZoneScope(fieldZones, input);
  if (scope.error !== undefined) {
    const data = asRecord(scope.error.data);
    return {
      state,
      code: scope.error.code,
      data:
        scope.error.code === 'ZONE_NOT_FOUND'
          ? { ...data, enablingTool: 'get_zone_detail' }
          : data,
    };
  }
  // A prevented-planting indemnity is paid for acres that stay unplanted, so
  // the crop-year marker blocks planting the same crop on the zoned path too
  // (F16-05). The zone fan-out bypassed the legacy whole-field gate.
  const preventedAcres = preventedPlantingEncumbranceAcresForCrop(
    state,
    crop.id,
    state.clock.yearIndex,
    fieldId,
  );
  if (preventedAcres > 0) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        fieldId,
        cropId: crop.id,
        encumberedAcres: preventedAcres,
        reason:
          'this crop collected a prevented-planting indemnity this crop year',
        enablingTool: 'get_insurance_status',
      },
    };
  }
  const croppableGate = rejectOversizedCroppingOrder(
    field,
    scope.zoneIds.reduce(
      (total, id) =>
        total + (fieldZones.find((zone) => zone.id === id)?.acres ?? 0),
      0,
    ),
    'plant',
  );
  if (!croppableGate.ok) {
    return {
      state,
      code: croppableGate.code,
      data: {
        fieldId,
        croppingAcres: croppableGate.croppingAcres,
        requestedAcres: croppableGate.requestedAcres,
        enablingTool: croppableGate.enablingTool,
        detail: croppableGate.detail,
      },
    };
  }
  const catalogMaxYield = crop.yield_ceiling?.quantity ?? 0;
  const ignoredPopulationFactor =
    Object.hasOwn(input, 'populationFactor') ||
    Object.hasOwn(input, 'population_factor');
  const rowSpacingRaw =
    input['rowSpacingM'] ?? input['row_spacing_m'] ?? undefined;
  const rowSpacingM =
    typeof rowSpacingRaw === 'number' ? rowSpacingRaw : undefined;
  if (
    rowSpacingM !== undefined &&
    (!Number.isFinite(rowSpacingM) || rowSpacingM < 0.15 || rowSpacingM > 1.0)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'rowSpacingM', reason: 'must be within 0.15..1.0' },
    };
  }
  const zonedPlanterDepth =
    input['planterDepthIn'] ??
    input['planterDepth'] ??
    input['depthIn'] ??
    input['depth_in'];
  if (
    zonedPlanterDepth !== undefined &&
    (typeof zonedPlanterDepth !== 'number' ||
      !Number.isFinite(zonedPlanterDepth) ||
      zonedPlanterDepth <= 0 ||
      zonedPlanterDepth > 10)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'planterDepthIn',
        reason: 'planter depth must be within (0, 10] inches',
      },
    };
  }
  const zonedTargetPopulation =
    input['targetPopulationPerAcre'] ??
    input['targetPopulation'] ??
    input['target_population'];
  if (
    zonedTargetPopulation !== undefined &&
    (typeof zonedTargetPopulation !== 'number' ||
      !Number.isFinite(zonedTargetPopulation) ||
      zonedTargetPopulation <= 0)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'targetPopulationPerAcre',
        reason: 'target population must be finite and positive',
      },
    };
  }
  const zonedDownForce =
    input['downForcePsi'] ?? input['down_force_psi'] ?? input['downForce'];
  if (
    zonedDownForce !== undefined &&
    (typeof zonedDownForce !== 'number' ||
      !Number.isFinite(zonedDownForce) ||
      zonedDownForce <= 0)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'downForcePsi',
        reason: 'down-force must be positive psi',
      },
    };
  }
  if (typeof zonedTargetPopulation === 'number') {
    const band = seedPopulationBandFor(
      crop.id as Parameters<typeof seedPopulationBandFor>[0],
    );
    if (band !== undefined) {
      const midpoint = (band.minSeedsPerAcre + band.maxSeedsPerAcre) / 2;
      if (
        zonedTargetPopulation < midpoint * 0.1 ||
        zonedTargetPopulation > midpoint * 10
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'targetPopulationPerAcre',
            reason:
              'target population is implausibly far from the crop population band',
            band: {
              minSeedsPerAcre: band.minSeedsPerAcre,
              maxSeedsPerAcre: band.maxSeedsPerAcre,
              basis: band.basis,
            },
          },
        };
      }
    }
  }
  const zonedFlowerTargetPopulation = flowerTargetPopulationForCrop(crop);
  const zonedEffectiveTargetPopulation =
    typeof zonedTargetPopulation === 'number'
      ? zonedTargetPopulation
      : zonedFlowerTargetPopulation !== undefined
        ? zonedFlowerTargetPopulation
        : undefined;
  const zonedSetup = parsePlantingSetup({ fieldId, crop, field, input });
  if (!zonedSetup.ok) {
    return { state, code: zonedSetup.code, data: zonedSetup.data };
  }
  const {
    seedPlateId: zonedSeedPlateId,
    meterSetting: zonedMeterSetting,
    tenderCleanoutVerified: zonedTenderCleanoutVerified,
    implementWeightKg: zonedImplementWeightKg,
    tyrePressureKpa: zonedTyrePressureKpa,
    trafficLaneId: zonedTrafficLaneId,
  } = zonedSetup.setup;
  const zonedVariety =
    varietyEffect === undefined
      ? undefined
      : varietiesForCrop(cropId).find(
          (candidate) => candidate.id === varietyEffect.varietyId,
        );
  const seedbed = plantingSeedbedAssessment(
    cropId,
    field.soil.temperatureC,
    zonedVariety?.coldTolerance ?? 0,
  );
  const warnings: string[] = [];
  if (Number.isFinite(field.soil.temperatureC) && seedbed.belowSoilTempGate) {
    warnings.push(`cold_seedbed:${field.soil.temperatureC.toFixed(1)}C`);
  }
  if (
    cropId === 'alfalfa' &&
    Number.isFinite(field.soil.temperatureC) &&
    !soilTemperatureGate('alfalfa', field.soil.temperatureC)
  ) {
    return {
      state,
      code: 'SOIL_TEMP_GATE',
      data: {
        fieldId,
        cropId,
        soilTempC: field.soil.temperatureC,
        minSoilTempC: seedbed.coldGateC,
        enablingTool: 'plant_field',
        advice: `wait for soil temperature of at least ${seedbed.coldGateC.toFixed(1)}C`,
      },
    };
  }
  if (seedbed.predictedSeedQuality <= 0) {
    return {
      state,
      code: 'COLD_SEEDBED_ZERO_YIELD',
      data: {
        fieldId,
        cropId,
        soilTempC: field.soil.temperatureC,
        minGerminationTempC: seedbed.coldGerminationMinC,
        predictedSeedQuality: seedbed.predictedSeedQuality,
        enablingTool: 'plant_field',
        advice: `wait for soil temperature of at least ${seedbed.coldGerminationMinC.toFixed(1)}C`,
      },
    };
  }
  const frostAssessment = plantingFrostAssessment(
    state,
    field,
    cropId,
    input,
    context,
  );
  const {
    gate: frostGate,
    forecastMinC,
    protectedBufferC,
    effectiveForecastMinC,
    ignoredForecast,
  } = frostAssessment;
  if (frostGate.requiresOverride) {
    return {
      state,
      code: 'FROST_RISK',
      data: {
        fieldId,
        cropId,
        forecastMinC,
        protectedBufferC,
        effectiveForecastMinC,
        failedStandRisk: frostGate.failedStandRisk,
        warnings: frostGate.warnings,
        requiresOverride: true,
        ...(ignoredForecast ? { ignoredArgs: ['forecastMinC'] } : {}),
      },
    };
  }
  warnings.push(...frostGate.warnings);
  const {
    rotationIntervalYears: zonedRotationIntervalYears,
    yearsSinceHere: zonedYearsSinceHere,
    rotationInoculum: zonedRotationInoculum,
    rotationViolated: zonedRotationViolated,
  } = collectPlantingWarnings({
    state,
    field,
    crop,
    contractId:
      stringArgAny(input, 'contractId', 'contract_id', 'contract') || undefined,
    seedPlateId: zonedSeedPlateId,
    meterSetting: zonedMeterSetting,
    tenderCleanoutVerified: zonedTenderCleanoutVerified,
    untestedSavedSeedWarning: null,
    warnings,
  });
  // Rotation policy is a whole-field ownership gate: a zoned fan-out must not
  // bypass the strict opt-in check the legacy path enforces.
  const zonedRotationPolicy: StrictPolicy = strictPolicyFromInput(
    input,
    'rotationPolicy',
  );
  if (zonedRotationPolicy === 'strict') {
    const verdict = rotationAcceptance({
      history: field.fieldHistory,
      cropId: crop.id,
      currentYearIndex: state.clock.yearIndex,
      policy: 'strict',
    });
    if (!verdict.accepted) {
      return {
        state,
        code: 'ROTATION_REJECTED',
        data: {
          fieldId,
          cropId: crop.id,
          yearsSince: verdict.yearsSince,
          requiredIntervalYears: verdict.requiredIntervalYears,
          consecutiveYears: verdict.consecutiveYears,
          reasons: verdict.reasons,
          enablingTool: verdict.enablingTool,
          advice: verdict.advice,
          ...(verdict.waitUntilYearIndex === undefined
            ? {}
            : { waitUntilYearIndex: verdict.waitUntilYearIndex }),
          ...(verdict.alternativeCropId === undefined
            ? {}
            : { alternativeCropId: verdict.alternativeCropId }),
        },
      };
    }
  }
  const lines = planPlantFanout(fieldZones, scope.zoneIds, {
    cropId,
    day: state.clock.day,
    yearIndex: state.clock.yearIndex,
    soilTempC: field.soil.temperatureC,
    catalogMaxYield,
    croppingAcresField: field,
    ...(rowSpacingM === undefined ? {} : { rowSpacingM }),
    ...(field.plantBackUntilDay === undefined
      ? {}
      : { plantBackUntilDay: field.plantBackUntilDay }),
    ...(field.plantBackUntilYear === undefined
      ? {}
      : { plantBackUntilYear: field.plantBackUntilYear }),
    ...(replantRequested ? { replant: true } : {}),
  });
  // A failed zone stand being replanted without the explicit replant flag gets
  // the same economics advisory the whole-field path returns, on both a
  // zone-scoped call and a whole-field fan-out.
  const blockedLines = lines.filter((line) => !line.ok);
  const replantableBlocked = blockedLines.filter((line) => {
    const blockedZone = fieldZones.find((zone) => zone.id === line.zoneId);
    const stand = blockedZone?.cropStand;
    return (
      line.code === 'ZONE_OCCUPIED' &&
      stand !== undefined &&
      (stand.stage === 'failed' ||
        stand.replantRecommended === true ||
        hailReplantRecommendedForStand(stand))
    );
  });
  if (
    !replantRequested &&
    replantableBlocked.length > 0 &&
    replantableBlocked.length === blockedLines.length
  ) {
    const blockedLine = replantableBlocked[0];
    const blockedZone =
      blockedLine === undefined
        ? undefined
        : fieldZones.find((zone) => zone.id === blockedLine.zoneId);
    const stand = blockedZone?.cropStand;
    const remainingSeasonGdd = remainingSeasonGddForDay(state.clock.day);
    const replantAcres = Math.max(1, blockedZone?.acres ?? field.acres);
    const replantFieldCostCents = provisionalCropSeedCostCents({
      annualYieldPerAcre: crop.yield_ceiling?.quantity ?? 0,
      referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 0,
      acres: replantAcres,
      populationFactor: 1,
      publishedSeedCostCentsPerAcre: crop.seed_cost_cents_ac,
    });
    const assumptions = replantAssumptionsFor({
      stand,
      remainingSeasonGdd,
      cropGddToMaturity: crop.gdd.to_maturity_c_days,
    });
    return {
      state,
      code: 'REPLANT_REQUIRED',
      data: {
        fieldId,
        ...(blockedZone === undefined ? {} : { zoneId: blockedZone.id }),
        cropId: stand?.cropId ?? null,
        replantRequired: true,
        enablingTool: 'plant_field',
        expectedArgs: { replant: true },
        replant: replantEconomics({
          remainingSeasonGdd,
          cropGddToMaturity: crop.gdd.to_maturity_c_days,
          expectedYieldPerAcre: crop.yield_ceiling?.quantity ?? 0,
          survivingStandFraction: assumptions.survivingStandFraction,
          replantYieldFraction: assumptions.replantYieldFraction,
          priceCentsPerUnit: crop.base_price?.amount_cents ?? 0,
          replantCostCentsPerAcre: Math.max(
            0,
            Math.round(replantFieldCostCents / replantAcres),
          ),
        }),
      },
    };
  }
  // Zone-scoped verbs enforce per-zone gates (validation, not judgment).
  if (scope.mode === 'zoned') {
    const blocked = lines.find((line) => !line.ok);
    if (blocked !== undefined) {
      return {
        state,
        code: blocked.code ?? 'ZONE_NOT_FOUND',
        data: { fieldId, zoneId: blocked.zoneId, detail: blocked.detail },
      };
    }
  }
  const ordered = headlineSkips(lines);
  const plantable = ordered
    .filter((line) => line.ok)
    .map((line) => line.zoneId);
  // A replant booked past the remaining-GDD window would throw
  // NO_REPLANT_WINDOW out of the scheduler tick; refuse it at ticket time with
  // a structured, recoverable error instead of crashing the tick.
  if (replantRequested && plantable.length > 0) {
    const replantGddTarget = clampVarietyGddTarget(
      varietyEffect?.varietyGddTarget,
      perCutGddTargetForCrop(crop),
    );
    if (!canReplantZone(replantGddTarget, state.clock.day)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          fieldId,
          cropId,
          code: 'NO_REPLANT_WINDOW',
          reason:
            'remaining growing degree days cannot finish a replanted crop before frost',
          gddTarget: replantGddTarget,
          remainingGdd: remainingSeasonGddForDay(state.clock.day),
          enablingTool: 'get_replant_advice',
          zoneIds: plantable,
        },
      };
    }
  }
  // No plantable zone (both zones already carry an active stand) must not fall
  // back to booking the whole scope and charging seed for a no-op commit.
  if (plantable.length === 0) {
    const blockedLines = ordered.filter((line) => !line.ok);
    const allOccupied =
      blockedLines.length > 0 &&
      blockedLines.every((line) => line.code === 'ZONE_OCCUPIED');
    return {
      state,
      code: allOccupied
        ? 'FIELD_OCCUPIED'
        : (blockedLines[0]?.code ?? 'FIELD_OCCUPIED'),
      data: {
        fieldId,
        cropId,
        zoneResults: ordered,
        enablingTool: allOccupied ? 'get_zone_detail' : 'get_replant_advice',
      },
    };
  }
  const bookedIds = plantable;
  const bookedZones = fieldZones.filter((zone) => bookedIds.includes(zone.id));
  const bookedAcres = bookedZones.reduce((sum, zone) => sum + zone.acres, 0);
  if (!(bookedAcres > 0)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { fieldId, reason: 'no zones to plant' },
    };
  }
  if (
    state.workOrders.some(
      (order) =>
        order.fieldId === fieldId &&
        order.effectData !== undefined &&
        !['complete', 'cancelled', 'failed'].includes(order.status) &&
        (order.zones === undefined ||
          order.zones.some((zone) => bookedIds.includes(zone.id))),
    )
  ) {
    return { state, code: 'FIELD_CROP_WORK_PENDING', data: { fieldId } };
  }
  const seedRate = effectivePlantingSeedRate(crop);
  if (seedRate.quantity <= 0) {
    return { state, code: 'VALIDATION_ERROR', data: { field: 'seedUnits' } };
  }
  if (
    options.transplantBatch === true &&
    (!Number.isSafeInteger(options.transplantCells) ||
      (options.transplantCells ?? 0) <= 0 ||
      options.transplantBatchSnapshot === undefined ||
      options.transplantBatchSnapshot.cropId !== cropId ||
      options.transplantBatchSnapshot.cells !== options.transplantCells)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'transplantCells',
        reason: 'must match the selected crop and batch cell count',
      },
    };
  }
  const seedUnits =
    options.transplantBatch === true
      ? seedRate.quantity * bookedAcres
      : wholeSeedUnitsForRate(
          seedRate.unit,
          typeof input['seedUnits'] === 'number'
            ? input['seedUnits']
            : numberArg(input, 'seed_units'),
        );
  if (
    !Number.isFinite(seedUnits) ||
    seedUnits <= 0 ||
    (options.transplantBatch !== true && !Number.isSafeInteger(seedUnits))
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'seedUnits',
        ...(Number.isFinite(seedUnits) && seedUnits > 0
          ? { reason: 'seedUnits must be a whole-number quantity' }
          : {}),
      },
    };
  }
  const targetUnits = seedRate.quantity * bookedAcres;
  const targetPlantsPerAcre = options.transplantBatch
    ? transplantTargetPlantsPerAcre(cropId)
    : null;
  if (
    options.transplantBatch === true &&
    (targetPlantsPerAcre === null || targetPlantsPerAcre <= 0)
  ) {
    return {
      state,
      code: 'UNSUPPORTED_CROP',
      data: { fieldId, cropId, reason: 'transplant population is unavailable' },
    };
  }
  const populationOutcome = seedPopulationOutcome({
    transplantBatch: options.transplantBatch === true,
    ...(options.transplantCells === undefined
      ? {}
      : { transplantCells: options.transplantCells }),
    targetPlantsPerAcre,
    bookedAcres,
    targetUnits,
    seedUnits,
  });
  if (populationOutcome.refusal !== undefined) {
    return { state, ...populationOutcome.refusal };
  }
  const popFactor = populationOutcome.popFactor;
  // Same out-of-band population advisory the whole-field path returns, measured
  // over the booked zone acres so a sub-band seed rate is visible on the zoned
  // path too.
  const zonedEffectiveSeedsPerAcre =
    options.transplantBatch === true
      ? (options.transplantCells ?? 0) / bookedAcres
      : seedRateSeedsPerAcre(cropId, {
          ...seedRate,
          quantity: seedUnits / bookedAcres,
        });
  const zonedPopulationBand = seedPopulationBandFor(
    cropId as Parameters<typeof seedPopulationBandFor>[0],
  );
  if (
    zonedPopulationBand !== undefined &&
    zonedEffectiveSeedsPerAcre !== null &&
    (zonedEffectiveSeedsPerAcre < zonedPopulationBand.minSeedsPerAcre ||
      zonedEffectiveSeedsPerAcre > zonedPopulationBand.maxSeedsPerAcre)
  ) {
    warnings.push(
      `population_out_of_band:${Math.round(zonedEffectiveSeedsPerAcre)}:${zonedPopulationBand.minSeedsPerAcre}_${zonedPopulationBand.maxSeedsPerAcre}`,
    );
  }
  const seedCostCents =
    options.transplantBatch === true
      ? 0
      : provisionalCropSeedCostCents({
          annualYieldPerAcre: crop.yield_ceiling?.quantity ?? 0,
          referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 0,
          acres: bookedAcres,
          populationFactor: popFactor,
          publishedSeedCostCentsPerAcre: crop.seed_cost_cents_ac,
        });
  const zoneArg =
    bookedZones.length === 1
      ? { zoneId: bookedZones[0]?.id, zoneAcres: bookedZones[0]?.acres }
      : {
          zones: bookedZones.map((zone) => ({
            id: zone.id,
            acres: zone.acres,
          })),
        };
  const zoneRequestedSeedLotId =
    stringArgAny(input, 'seedLotId', 'seed_lot_id', 'seedLot', 'seed_lot') ||
    undefined;
  // A named lot must be the crop's own seed or plug SKU on the zoned path
  // too; otherwise oilseed sunflower could silently plant a flower crop.
  if (zoneRequestedSeedLotId !== undefined) {
    const zoneNamedLot = state.inventory.find(
      (candidate) => candidate.id === zoneRequestedSeedLotId,
    );
    if (zoneNamedLot === undefined) {
      return {
        state,
        code: 'UNKNOWN_ID',
        data: { seedLotId: zoneRequestedSeedLotId },
      };
    }
    if (!seedProductMatchesCrop(zoneNamedLot.productId, cropId)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          seedLotId: zoneRequestedSeedLotId,
          productId: zoneNamedLot.productId,
          reason: `seed lot is not seed-${cropId} or plug-${cropId} seed`,
        },
      };
    }
  }
  const zoneResolvedSeedLotId =
    zoneRequestedSeedLotId ??
    resolveSeedInventory({
      state,
      cropId,
      seedRateUnit: seedRate.unit,
      seedUnits,
      requestedVarietyId: varietyEffect?.varietyId,
      seedLotId: zoneRequestedSeedLotId,
    }).resolvedSeedLotId;
  const zoneContractId =
    stringArgAny(input, 'contractId', 'contract_id', 'contract') || undefined;
  // Lot-derived seed identity: a caller cannot satisfy the signed-programme
  // gate with an arbitrary SKU string, and the persisted SKU matches the seed
  // lot actually drawn down.
  const zoneSeedSkuId =
    (zoneResolvedSeedLotId === undefined
      ? undefined
      : state.inventory.find(
          (candidate) => candidate.id === zoneResolvedSeedLotId,
        )?.productId) ?? `seed-${cropId}`;
  const callerSeedSkuId =
    typeof input['seedSkuId'] === 'string' ? input['seedSkuId'] : undefined;
  const ignoredCallerSeedSkuId =
    callerSeedSkuId !== undefined && callerSeedSkuId !== zoneSeedSkuId;
  if (zoneContractId !== undefined) {
    const zoneSkuGate = seedSkuGateForContract(
      state,
      zoneContractId,
      zoneSeedSkuId,
    );
    if (!zoneSkuGate.ok) {
      return {
        state,
        code: zoneSkuGate.code,
        data: {
          fieldId,
          cropId,
          contractId: zoneContractId,
          ...(zoneSkuGate.programmeId === undefined
            ? { enablingTool: 'sign_specialty_contract' }
            : { programmeId: zoneSkuGate.programmeId }),
          seedSkuId: zoneSeedSkuId,
          reason:
            zoneSkuGate.code === 'UNKNOWN_CONTRACT'
              ? 'contractId does not resolve to a signed specialty contract'
              : 'seed SKU is not approved for the signed programme',
        },
      };
    }
  }
  const zoneBookingGate = contractorBookingForPlanting({
    state,
    fieldId,
    values: input,
  });
  if (!zoneBookingGate.ok) {
    return {
      state,
      code: zoneBookingGate.code,
      data: zoneBookingGate.data,
    };
  }
  const zoneBookingId =
    zoneBookingGate.bookingId.length === 0
      ? undefined
      : zoneBookingGate.bookingId;
  const zoneSeedLotSnapshot = plantSeedLotSnapshotFor(
    state,
    zoneResolvedSeedLotId,
  );
  const zoneSeedLotFactor = seedLotFactorAtBooking(
    state,
    zoneResolvedSeedLotId,
    state.clock,
  );
  const effectData: WorkOrderEffectData = {
    kind: 'plant_crop',
    cropId,
    seedUnits,
    seedUnit: seedRate.unit,
    populationFactor: popFactor,
    seedQuality: Math.min(1, seedbed.predictedSeedQuality),
    ...(crop.planting.seed_rates.length > 1
      ? {
          blendSeedRates: crop.planting.seed_rates.map((rate) => ({
            component: rate.component ?? '',
            quantity: rate.quantity,
            unit: rate.unit,
          })),
        }
      : {}),
    seedSettlementRequired: !options.transplantBatch,
    seedInventoryRequired:
      !options.transplantBatch && context?.catalog !== undefined,
    seedExpenseCents: seedCostCents,
    seedFrostGated: frostGate.gated,
    ...(frostGate.gated
      ? {
          failedStandRisk: frostGate.failedStandRisk,
          frostStandFailed: plantingFrostStandFails({
            seed:
              typeof context?.seed === 'string' ? context.seed : 'farmbench',
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            fieldId,
            failedStandRisk: frostGate.failedStandRisk,
          }),
        }
      : {}),
    ...(replantRequested ? { replant: true as const } : {}),
    ...(zoneResolvedSeedLotId === undefined
      ? {}
      : { seedLotId: zoneResolvedSeedLotId }),
    ...(zoneSeedLotFactor === undefined
      ? {}
      : { seedLotFactor: zoneSeedLotFactor }),
    ...(zoneSeedLotSnapshot === undefined
      ? {}
      : { seedLotSnapshot: zoneSeedLotSnapshot }),
    seedSkuId: zoneSeedSkuId,
    ...(options.transplantBatchSnapshot === undefined
      ? {}
      : { transplantBatchSnapshot: options.transplantBatchSnapshot }),
    ...(rowSpacingM === undefined ? {} : { rowSpacingM }),
    ...(typeof zonedPlanterDepth === 'number'
      ? { planterDepthIn: zonedPlanterDepth }
      : {}),
    ...(zonedEffectiveTargetPopulation === undefined
      ? {}
      : { targetPopulationPerAcre: zonedEffectiveTargetPopulation }),
    ...(typeof zonedDownForce === 'number'
      ? { downForcePsi: zonedDownForce }
      : {}),
    ...(zonedSeedPlateId === undefined
      ? {}
      : { seedPlateId: zonedSeedPlateId }),
    ...(zonedMeterSetting === undefined
      ? {}
      : { meterSetting: zonedMeterSetting }),
    ...(zonedTenderCleanoutVerified === undefined
      ? {}
      : { tenderCleanoutVerified: zonedTenderCleanoutVerified }),
    ...(zonedImplementWeightKg === undefined
      ? {}
      : { implementWeightKg: zonedImplementWeightKg }),
    ...(zonedTyrePressureKpa === undefined
      ? {}
      : { tyrePressureKpa: zonedTyrePressureKpa }),
    ...(zonedTrafficLaneId === undefined
      ? {}
      : { trafficLaneId: zonedTrafficLaneId }),
    ...(trafficOverride ? { trafficOverride: true as const } : {}),
    ...(varietyEffect ?? {}),
    ...(zoneBookingId === undefined ? {} : { bookingId: zoneBookingId }),
  } as WorkOrderEffectData;
  const orderState = frostGate.gated
    ? {
        ...state,
        fields: state.fields.map((candidate) =>
          candidate.id === fieldId
            ? { ...candidate, frostRiskFlag: true }
            : candidate,
        ),
      }
    : state;
  const zoneCatalogCrop = context?.catalog?.crops.crops.find(
    (candidate) => candidate.id === cropId,
  );
  const derivedZonePlantDueDay =
    input['dueDay'] === undefined
      ? (plantingWindowsForCrop(cropId, zoneCatalogCrop)?.finalPlantingRunDay ??
        undefined)
      : undefined;
  const proposed = createOperationWorkOrder(
    orderState,
    'plant',
    {
      ...input,
      fieldId,
      acres: bookedAcres,
      ...zoneArg,
      ...(derivedZonePlantDueDay === undefined
        ? {}
        : { dueDay: derivedZonePlantDueDay }),
    },
    effectData,
    context?.catalog,
  );
  if (proposed.code !== 'OK') return proposed;
  const proposedOrderId = proposed.state.workOrders.at(-1)?.id;
  if (proposedOrderId === undefined) return { ...proposed, state };
  const seedRequest = {
    workOrderId: proposedOrderId,
    cropId,
    seedUnits,
    seedUnit: seedRate.unit,
    ...(zoneResolvedSeedLotId === undefined
      ? {}
      : { seedLotId: zoneResolvedSeedLotId }),
    ...(varietyEffect === undefined
      ? {}
      : { varietyId: varietyEffect.varietyId }),
  };
  if (context?.catalog !== undefined && !options.transplantBatch) {
    const gate = requireSeedInventoryForPlantOrder(proposed.state, seedRequest);
    if (!gate.ok) {
      if (gate.code === 'LICENSE_REQUIRED') {
        return seedLicenseGateRefusal(state, gate, seedRequest);
      }
      return { state, code: gate.code, data: gate.data };
    }
  }
  // The zoned path shares the signed-refuge obligation: a zoned field must
  // not bypass the refuge gate that the whole-field path enforces.
  const zonedRefugePolicy = strictPolicyFromInput(input, 'refugePolicy');
  const zonedSeedProductId = `seed-${cropId}`;
  const zonedSignedRefugeRequirement =
    refugeRequirementForSeedProduct(proposed.state, zonedSeedProductId) !==
    undefined;
  if (zonedRefugePolicy === 'strict' || zonedSignedRefugeRequirement) {
    const refuge = seedOrderRefugeCheck({
      policy: 'strict',
      state: proposed.state,
      productId: zonedSeedProductId,
      ...(input['refugeAcres'] === undefined
        ? {}
        : { refugeAcres: input['refugeAcres'] as number }),
      ...(input['refugeTotalAcres'] === undefined
        ? {}
        : { totalAcres: input['refugeTotalAcres'] as number }),
    });
    if (
      refuge.code === 'REFUGE_SHORTFALL' ||
      refuge.code === 'REFUGE_REQUIRED'
    ) {
      return {
        state,
        code: refuge.code,
        data: {
          fieldId,
          cropId,
          ...(zoneResolvedSeedLotId === undefined
            ? {}
            : { seedLotId: zoneResolvedSeedLotId }),
          enablingTool: refuge.enablingTool ?? 'order_input',
          requiredRefugePct: refuge.requiredRefugePct,
          ...(refuge.ignoredArgs === undefined
            ? {}
            : { ignoredArgs: refuge.ignoredArgs }),
          ...(zonedSignedRefugeRequirement &&
          zonedRefugePolicy !== undefined &&
          zonedRefugePolicy !== 'strict'
            ? {
                ignoredArgs: [...(refuge.ignoredArgs ?? []), 'refugePolicy'],
              }
            : {}),
        },
      };
    }
  }
  const zonedDecisionRanking = rankVarietiesCanonical({
    cropId,
    ...(context?.catalog?.varieties === undefined
      ? {}
      : { catalog: context.catalog.varieties }),
    seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
    day: state.clock.day,
  });
  const zonedChosenRanking =
    varietyEffect === undefined
      ? undefined
      : zonedDecisionRanking.find(
          (choice) => choice.id === varietyEffect.varietyId,
        );
  const zonedDecisionState = recordVarietyRankingDecision(proposed.state, {
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    fieldId,
    cropId,
    varietyId: varietyEffect?.varietyId ?? null,
    expectedYieldFactor: zonedChosenRanking?.expectedYieldFactor ?? null,
    source: 'planting',
  });
  const result = rollbackFailedBookingProposal(
    maybeActivateCropWorkOrder(
      args,
      context,
      { ...proposed, state: zonedDecisionState },
      { requireRunnable: true },
    ),
    proposedOrderId,
  );
  if (
    (result.code !== 'OK' && result.code !== 'QUEUED') ||
    !isBoundWorkOrder(result)
  ) {
    return result;
  }
  let settledResult = result;
  let stateSeedConsumption: { readonly valueCents: number } | undefined;
  if (
    context?.catalog !== undefined &&
    isBoundWorkOrder(result) &&
    !options.transplantBatch
  ) {
    const consumed = consumeSeedInventoryForPlantOrder(
      result.state,
      seedRequest,
    );
    if (consumed.code !== 'OK') {
      return { state, code: consumed.code, data: consumed.data };
    }
    settledResult = { ...result, state: consumed.state };
    stateSeedConsumption = consumed.data;
  }
  const expenseCents = stateSeedConsumption?.valueCents ?? seedCostCents;
  // A no-catalog legacy booking debits cash directly, so it must pass the same
  // funds guard the whole-field path enforces before any ledger post.
  if (
    stateSeedConsumption === undefined &&
    expenseCents > 0 &&
    expenseCents > settledResult.state.finance.cashCents
  ) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        seedCostCents: expenseCents,
        cashCents: settledResult.state.finance.cashCents,
      },
    };
  }
  const posted =
    seedCostCents === 0
      ? settledResult.state
      : applyEffects(settledResult.state, [
          {
            type: 'post',
            memo: `Crop seed expense ${cropId} (zones ${bookedIds.join(',')})`,
            entries: [
              {
                accountId: 'seed',
                direction: 'debit',
                amountCents: Math.max(1, expenseCents),
              },
              {
                accountId:
                  stateSeedConsumption === undefined ? 'cash' : 'inventory',
                direction: 'credit',
                amountCents: Math.max(1, expenseCents),
              },
            ],
          },
        ]);
  const heteroNow =
    isHeterogeneousField(fieldZones) || ordered.some((line) => !line.ok);
  const notice =
    scope.mode === 'whole' && heteroNow
      ? [mixedFieldNotice(fieldId, 'plant', ordered)]
      : [];
  const resultData = asRecord(result.data);
  const ignoredArgs = new Set(
    Array.isArray(resultData['ignoredArgs'])
      ? resultData['ignoredArgs'].filter(
          (value): value is string => typeof value === 'string',
        )
      : [],
  );
  if (ignoredPopulationFactor) ignoredArgs.add('populationFactor');
  if (ignoredForecast) ignoredArgs.add('forecastMinC');
  if (ignoredCallerSeedSkuId) ignoredArgs.add('seedSkuId');
  const warningsFromResult = Array.isArray(resultData['warnings'])
    ? resultData['warnings'].filter(
        (value): value is string => typeof value === 'string',
      )
    : [];
  const allWarnings = [...new Set([...warningsFromResult, ...warnings])];
  const zoneHarvestYearOffset =
    crop.harvest.kind === 'date_range' ? (crop.harvest.year_offset ?? 0) : 0;
  const settledState =
    isBoundWorkOrder(settledResult) && !options.transplantBatch
      ? markPlantingSeedSettled(posted, proposedOrderId)
      : posted;
  return {
    ...settledResult,
    state:
      notice.length > 0
        ? appendMixedFieldNotice(settledState, fieldId, 'plant', ordered)
        : settledState,
    data: {
      ...resultData,
      seedCostCents: expenseCents,
      predictedSeedQuality: seedbed.predictedSeedQuality,
      forecastMinC,
      effectiveForecastMinC,
      ...(ignoredArgs.size === 0 ? {} : { ignoredArgs: [...ignoredArgs] }),
      ...(allWarnings.length === 0 ? {} : { warnings: allWarnings }),
      requiredHorizonDays: requiredHarvestHorizonDays(
        crop.id,
        zoneHarvestYearOffset,
      ),
      horizonDays: harvestHorizonDaysForCrop(crop.id, zoneHarvestYearOffset),
      harvestYearOffset: zoneHarvestYearOffset,
      requiresMultiYear:
        harvestHorizonDaysForCrop(crop.id, zoneHarvestYearOffset) > 365,
      rotationInterval: {
        cropId: crop.id,
        intervalYears: zonedRotationIntervalYears,
        yearsSince: zonedYearsSinceHere,
        inoculum: zonedRotationInoculum,
        violated: zonedRotationViolated,
        penaltyFactor: rotationAcceptance({
          history: field.fieldHistory,
          cropId: crop.id,
          currentYearIndex: state.clock.yearIndex,
        }).penaltyFactor,
      },
      zoneResults: ordered,
      crustRisk: crustRiskAdvisoryForField({
        seed: context?.seed,
        field,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
      }),
      ...(notice.length > 0 ? { notices: notice } : {}),
    },
  };
}
