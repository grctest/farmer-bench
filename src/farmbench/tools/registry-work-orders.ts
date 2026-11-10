/** Implements crop, field, and fertilizer work-order creation and activation. */

import { varietyIdFromSeedProductId } from '../catalog/varieties.ts';
import { plantBackMet } from '../engine/application-constraints.ts';
import { recordViolation } from '../engine/compliance.ts';
import { MIN_BALE_RESIDUE_KG_HA } from '../engine/crop-operations.ts';
import { provisionalCropSeedCostCents } from '../engine/crop-valuation.ts';
import { applyEffects } from '../engine/effects.ts';
import { isFertilizerProductId } from '../engine/fertilizer.ts';
import { planOperation } from '../engine/physics.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../engine/scheduler/capacity.ts';
import {
  createWorkOrder,
  WORK_ORDER_OPERATIONS,
  type WorkOrderEffectData,
} from '../engine/scheduler/work-orders.ts';
import { prescriptionRatePerAcre } from '../engine/soil.ts';
import type { FarmState } from '../engine/state/types.ts';
import { replantEconomics } from '../engine/timing-curves.ts';
import { varietiesForCrop } from '../engine/varieties.ts';
import {
  asRecord,
  numberArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';
import { activateOperationWorkOrder } from './registry-work-order-activation.ts';
import { applySprayLabelChecks } from './work-order-label-checks.ts';

export { activateOperationWorkOrder };

/** Initializes operation work order from the supplied inputs, applying required defaults. */
export function createOperationWorkOrder(
  state: FarmState,
  operation: string,
  args: unknown,
  effectData?: WorkOrderEffectData,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  if (!WORK_ORDER_OPERATIONS.includes(operation as never)) {
    return { state, code: 'VALIDATION_ERROR', data: { operation } };
  }
  if (operation === 'spray' && effectData === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason:
          'spray requires its crop-protection tool (spray_field with product_id + rate_l_ac)',
      },
    };
  }
  if (
    (operation === 'plant' || operation === 'harvest') &&
    effectData === undefined
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: `${operation} requires its crop-specific tool` },
    };
  }
  if (
    (operation === 'fertilize' &&
      effectData?.kind !== 'fertilize_soil' &&
      effectData?.kind !== 'lime_soil') ||
    ((effectData?.kind === 'fertilize_soil' ||
      effectData?.kind === 'lime_soil') &&
      operation !== 'fertilize')
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: 'fertilize requires a fertilizer or lime application plan',
      },
    };
  }
  if (operation === 'bale_straw' && effectData?.kind !== 'haul_grain') {
    // Baling needs balable surface residue; the completion handler converts
    // residue mass into straw-bedding inventory.
    const residueKgHa = field.residueKgHa ?? 0;
    if (residueKgHa < MIN_BALE_RESIDUE_KG_HA) {
      return {
        state,
        code: 'NO_RESIDUE',
        data: {
          fieldId,
          residueKgHa,
          minimumKgHa: MIN_BALE_RESIDUE_KG_HA,
        },
      };
    }
  }
  const acres = numberArg(input, 'acres', field.acres);
  if (acres <= 0 || acres > field.acres) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    {
      implementWidthM: numberArg(input, 'implementWidthM', 6),
      speedKmh: numberArg(input, 'speedKmh', 6),
      baseEfficiency: 0.8,
    },
  );
  const order = createWorkOrder({
    id: `WO-${String(state.workOrders.length + 1).padStart(3, '0')}`,
    operation:
      operation as import('../engine/scheduler/work-orders.ts').WorkOrderOperation,
    fieldId,
    acres,
    plan,
    createdTick: state.clock.ticks,
    ...(effectData === undefined ? {} : { effectData }),
  });
  return {
    state: { ...state, workOrders: [...state.workOrders, order] },
    code: 'OK',
    data: order,
  };
}

/** Creates a fertilizer work order backed by delivered product inventory. */
export function createFertilizerWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }

  const productId = stringArgAny(input, 'productId', 'product_id', 'product');
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  if (product === undefined) {
    return {
      state,
      code: 'UNKNOWN_ID',
      data: { productId, catalogAvailable: context?.catalog !== undefined },
    };
  }
  if (
    product.category !== 'fertilizer' ||
    product.base_price.unit !== 'lb' ||
    !isFertilizerProductId(productId)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        productId,
        reason:
          'fertilizer applications require a supported nutrient-basis product priced per lb',
      },
    };
  }

  const requestedRate = input.rateLbPerAcre ?? input.rate_lb_ac;
  const hasRequestedRate =
    input.rateLbPerAcre !== undefined || input.rate_lb_ac !== undefined;
  if (
    hasRequestedRate &&
    (typeof requestedRate !== 'number' ||
      !Number.isFinite(requestedRate) ||
      requestedRate <= 0)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'rate_lb_ac', reason: 'rate must be finite and positive' },
    };
  }
  const plannedPrescriptions = (field.prescriptions ?? []).filter(
    (line) => line.productId === productId && line.status === 'planned',
  );
  const prescriptionRate = prescriptionRatePerAcre({
    prescriptions: plannedPrescriptions,
    zones: field.managementZones,
    productId,
  });
  const rateValue =
    typeof requestedRate === 'number' ? requestedRate : prescriptionRate;
  if (
    rateValue === null ||
    rateValue === undefined ||
    !Number.isFinite(rateValue) ||
    rateValue <= 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'rate_lb_ac',
        reason:
          'rate must be finite and positive, or a planned zone prescription must exist',
      },
    };
  }
  const prescriptionIds =
    typeof requestedRate === 'number'
      ? []
      : plannedPrescriptions.map((line) => line.id);

  const acresValue = input.acres;
  const acres = acresValue === undefined ? field.acres : acresValue;
  if (acresValue !== undefined && typeof acresValue !== 'number') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'acres', reason: 'acres must be a number' },
    };
  }
  if (
    typeof acres !== 'number' ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    acres > field.acres
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  const requestedQuantityLb = rateValue * acres;
  if (!Number.isFinite(requestedQuantityLb) || requestedQuantityLb <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { rateLbPerAcre: rateValue, acres },
    };
  }

  const reservedQuantityLb = state.workOrders.reduce((total, order) => {
    if (
      order.status === 'complete' ||
      order.status === 'cancelled' ||
      order.status === 'failed' ||
      order.effectData?.kind !== 'fertilize_soil' ||
      order.effectData.productId !== productId
    ) {
      return total;
    }
    return total + order.acres * order.effectData.rateLbPerAcre;
  }, 0);
  const availableQuantityLb = state.inventory
    .filter((lot) => lot.productId === productId && lot.unit === 'lb')
    .reduce((total, lot) => total + lot.quantity, 0);
  if (reservedQuantityLb + requestedQuantityLb > availableQuantityLb + 1e-9) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: {
        productId,
        requestedQuantityLb,
        reservedQuantityLb,
        availableQuantityLb,
      },
    };
  }

  const created = createOperationWorkOrder(
    state,
    'fertilize',
    { ...input, acres },
    {
      kind: 'fertilize_soil',
      productId,
      rateLbPerAcre: rateValue,
      ...(prescriptionIds.length === 0 ? {} : { prescriptionIds }),
    },
  );
  if (created.code !== 'OK') return created;
  return {
    ...created,
    data: {
      ...asRecord(created.data),
      rateSource: typeof requestedRate === 'number' ? 'manual' : 'prescription',
      effectiveRateLbPerAcre: rateValue,
      ...(prescriptionIds.length === 0 ? {} : { prescriptionIds }),
    },
  };
}

/** Creates a lime work order backed by delivered lime inventory (tons). */
export function createLimeWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  const productId =
    stringArgAny(input, 'productId', 'product_id', 'product') || 'lime';
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  if (
    product === undefined ||
    product.category !== 'soil_amendment' ||
    product.base_price.unit !== 't'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        productId,
        reason: 'liming requires a soil-amendment product priced per ton',
      },
    };
  }
  const rateValue =
    input.tonsPerAcre ??
    input.rateTonsPerAcre ??
    input.rate_t_ac ??
    input.tons_per_acre;
  if (
    typeof rateValue !== 'number' ||
    !Number.isFinite(rateValue) ||
    rateValue <= 0 ||
    rateValue > 10
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'tonsPerAcre',
        reason: 'rate must be within (0, 10] t/ac',
      },
    };
  }
  const acresValue = input.acres;
  const acres = acresValue === undefined ? field.acres : acresValue;
  if (
    typeof acres !== 'number' ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    acres > field.acres
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  const requestedTons = rateValue * acres;
  const availableTons = state.inventory
    .filter((lot) => lot.productId === productId && lot.unit === 't')
    .reduce((total, lot) => total + lot.quantity, 0);
  if (requestedTons > availableTons + 1e-9) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { productId, requestedTons, availableTons },
    };
  }
  return createOperationWorkOrder(
    state,
    'fertilize',
    { ...input, acres },
    { kind: 'lime_soil', tonsPerAcre: rateValue },
  );
}

/** Creates a crop-protection spray work order backed by delivered inventory. */
export function createSprayWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  const productId = stringArgAny(input, 'productId', 'product_id', 'product');
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  if (product === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { productId } };
  }
  if (
    product.category !== 'crop_protection' ||
    product.base_price.unit !== 'L'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        productId,
        reason: 'spray requires a crop-protection product priced per L',
      },
    };
  }
  const rateValue = input.rateLPerAcre ?? input.rate_l_ac ?? input.rate;
  if (
    typeof rateValue !== 'number' ||
    !Number.isFinite(rateValue) ||
    rateValue <= 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'rate_l_ac', reason: 'rate must be finite and positive' },
    };
  }
  const acresValue = input.acres;
  const acres = acresValue === undefined ? field.acres : acresValue;
  if (
    typeof acres !== 'number' ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    acres > field.acres
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  const requestedL = rateValue * acres;
  const availableL = state.inventory
    .filter((lot) => lot.productId === productId && lot.unit === 'L')
    .reduce((total, lot) => total + lot.quantity, 0);
  if (requestedL > availableL + 1e-9) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { productId, requestedL, availableL },
    };
  }
  // Operator certification is enforced at activation (sprayer_applicator);
  // creation only reserves inventory so scouting can precede the hire.
  // Label compliance is evaluated here but recorded, never blocking: every
  // cut logs a violation for the Night inspection lottery.
  const labelChecks = applySprayLabelChecks({
    state,
    field,
    productId,
    rateLPerAcre: rateValue,
    seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
    operatorId: stringArgAny(input, 'operatorId', 'operator', 'operator_id'),
  });
  const flagged = labelChecks.state;
  const warnings = labelChecks.warnings;
  const created = createOperationWorkOrder(
    flagged,
    'spray',
    { ...input, acres },
    { kind: 'spray_field', productId, rateLPerAcre: rateValue },
  );
  if (created.code !== 'OK' && created.code !== 'QUEUED') return created;
  return {
    ...created,
    data: {
      ...asRecord(created.data),
      ...(warnings.length > 0 ? { warnings } : {}),
    },
  };
}

/** Creates an irrigation work order that adds soil water on completion. */
export function createIrrigateWorkOrder(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  const mmValue = input.mm ?? input.depthMm ?? input.depth_mm;
  if (
    typeof mmValue !== 'number' ||
    !Number.isFinite(mmValue) ||
    mmValue <= 0 ||
    mmValue > 100
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'mm',
        reason: 'irrigation depth must be within (0, 100] mm',
      },
    };
  }
  const acresValue = input.acres;
  const acres = acresValue === undefined ? field.acres : acresValue;
  if (
    typeof acres !== 'number' ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    acres > field.acres
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  return createOperationWorkOrder(
    state,
    'irrigate_run',
    { ...input, acres },
    { kind: 'irrigate_field', mm: mmValue },
  );
}

/** Creates a terminate-cover/crop work order that clears the field stand. */
export function createTerminateWorkOrder(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  if (field.cropStand === undefined) {
    return { state, code: 'NO_CROP', data: { fieldId } };
  }
  return createOperationWorkOrder(
    state,
    'terminate_cover',
    { ...input, fieldId, acres: field.acres },
    { kind: 'terminate_crop' },
  );
}

/** Adds scheduling details to a successful crop-work proposal when resources are specified. */
export function maybeActivateCropWorkOrder(
  state: FarmState,
  args: unknown,
  context: ToolInvocationContext | undefined,
  proposed: ToolInvocationResult,
): ToolInvocationResult {
  if (proposed.code !== 'OK') {
    return proposed;
  }
  const input = asRecord(args);
  const machineId = stringArgAny(input, 'machineId', 'machine_id');
  const operatorId = stringArgAny(
    input,
    'operatorId',
    'operator',
    'operator_id',
  );
  if (machineId.length === 0 && operatorId.length === 0) {
    return proposed;
  }
  if (machineId.length === 0 || operatorId.length === 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { fields: ['machine_id', 'operator'] },
    };
  }
  const order = proposed.state.workOrders.at(-1);
  if (order === undefined) {
    throw new TypeError('crop work order proposal was not persisted');
  }
  const activated = activateOperationWorkOrder(
    proposed.state,
    { id: order.id, machineId, operatorId },
    context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES,
    context?.catalog?.equipment
      ? { equipment: context.catalog.equipment }
      : undefined,
  );
  return activated.code === 'OK' ? activated : { ...activated, state };
}

/** Initializes planting work order from the supplied inputs, applying required defaults. */
export function createPlantingWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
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
  const replantRequested =
    input.replant === true || input.replant === 'true' || input.replant === 1;
  const failedStand = field.cropStand?.stage === 'failed';
  if (field.cropStand !== undefined && !failedStand) {
    return {
      state,
      code: 'FIELD_OCCUPIED',
      data: { fieldId, cropId: field.cropStand.cropId },
    };
  }
  if (failedStand && !replantRequested) {
    const remainingSeasonGdd = Math.max(0, (365 - state.clock.day) * 15);
    const replantCostCents = provisionalCropSeedCostCents({
      annualYieldPerAcre: crop.yield_ceiling?.quantity ?? 0,
      referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 0,
      acres: field.acres,
      populationFactor: 1,
    });
    return {
      state,
      code: 'REPLANT_REQUIRED',
      data: {
        fieldId,
        cropId: field.cropStand?.cropId,
        replant: replantEconomics({
          remainingSeasonGdd,
          cropGddToMaturity: crop.gdd.to_maturity_c_days,
          expectedYieldPerAcre: crop.yield_ceiling?.quantity ?? 0,
          survivingStandFraction: 0.1,
          replantYieldFraction: 0.75,
          priceCentsPerUnit: crop.base_price?.amount_cents ?? 0,
          replantCostCentsPerAcre: replantCostCents,
        }),
      },
    };
  }
  // Named varieties trade maturity, tolerance, and yield (varieties.ts).
  // Unspecified plantings keep catalog behavior; unknown names are rejected
  // with the registered options for the crop.
  const varietyId = stringArgAny(input, 'variety', 'varietyId', 'variety_id');
  const registeredVarieties = varietiesForCrop(crop.id);
  const catalogVariety =
    varietyId.length === 0
      ? undefined
      : context?.catalog?.varieties.varieties.find(
          (candidate) => candidate.id === varietyId,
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
  if (!field.trafficable) {
    return { state, code: 'FIELD_NOT_TRAFFICABLE', data: { fieldId } };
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
  // Plant-back label interval: planting inside the prior herbicide's window
  // is allowed (free will) but recorded for the inspection lottery.
  if (
    field.plantBackAppliedDay !== undefined &&
    field.plantBackAppliedYear !== undefined &&
    field.plantBackRequiredDays !== undefined
  ) {
    const elapsedDays =
      (state.clock.yearIndex - field.plantBackAppliedYear) * 365 +
      (state.clock.day - field.plantBackAppliedDay);
    if (!plantBackMet(elapsedDays, field.plantBackRequiredDays)) {
      crpWarnings.push(
        `plant_back:${elapsedDays}d_of_${field.plantBackRequiredDays}d`,
      );
      flagged = recordViolation(flagged, {
        kind: 'spray_plant_back',
        fieldId,
      });
    }
  }
  state = flagged;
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
  const seedUnits =
    typeof input.seedUnits === 'number'
      ? input.seedUnits
      : numberArg(input, 'seed_units');
  const seedRate = crop.planting.seed_rates[0];
  if (!Number.isFinite(seedUnits) || seedUnits <= 0 || seedRate === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'seedUnits', unit: seedRate?.unit },
    };
  }
  const planterDepthValue =
    input.planterDepthIn ??
    input.planterDepth ??
    input.depthIn ??
    input.depth_in;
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
    input.targetPopulationPerAcre ??
    input.targetPopulation ??
    input.target_population;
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
  const targetUnits = seedRate.quantity * field.acres;
  const populationFactor = Math.min(1, seedUnits / targetUnits);
  // Prefer real seed inventory when the agent bought SKUs; fall back to the
  // provisional 10%-of-gross estimate so legacy drivers/tests keep working.
  const seedProductId = `seed-${crop.id}`;
  // Seed lots are priced per seed/lb/bu while rates are per acre
  // (seeds/ac); normalize the trailing "/ac" so inventory matches rates.
  const normalizeUnit = (unit: string): string => unit.replace(/\/ac$/, '');
  const rateUnitNorm = normalizeUnit(seedRate.unit);
  const requestedVarietyId = variety?.id ?? catalogVariety?.id;
  const isSeedLot = (lot: FarmState['inventory'][number]): boolean => {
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
    .reduce((total, lot) => total + lot.quantity, 0);
  let seedInventoryConsumed: {
    readonly productId: string;
    readonly quantity: number;
    readonly valueCents: number;
  } | null = null;
  if (matchingSeedQty >= seedUnits - 1e-9 && seedUnits > 0) {
    let remaining = seedUnits;
    let value = 0;
    for (const lot of state.inventory) {
      if (!isSeedLot(lot)) continue;
      if (remaining <= 1e-9) break;
      const take = Math.min(lot.quantity, remaining);
      value +=
        lot.quantity <= 1e-9
          ? 0
          : Math.round((lot.valueCents * take) / lot.quantity);
      remaining -= take;
    }
    seedInventoryConsumed = {
      productId: seedProductId,
      quantity: seedUnits,
      valueCents: value,
    };
  }
  const provisionalSeedCost = provisionalCropSeedCostCents({
    annualYieldPerAcre: crop.yield_ceiling?.quantity ?? 0,
    referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 0,
    acres: field.acres,
    populationFactor,
  });
  const varietyFlatCost =
    variety !== undefined
      ? Math.round(variety.seedCostCentsPerAcre * field.acres)
      : catalogVariety !== undefined
        ? Math.round(
            provisionalSeedCost *
              (1 + catalogVariety.seed_cost_premium_pct / 100),
          )
        : null;
  const seedCostCents =
    seedInventoryConsumed !== null
      ? seedInventoryConsumed.valueCents
      : (varietyFlatCost ?? provisionalSeedCost);
  if (
    seedCostCents > state.finance.cashCents &&
    seedInventoryConsumed === null
  ) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { seedCostCents, cashCents: state.finance.cashCents },
    };
  }
  const varietyEffect =
    variety !== undefined
      ? {
          varietyId: variety.id,
          varietyYieldFactor: variety.yieldPotentialFactor,
          varietyGddTarget: variety.gddToMaturity,
        }
      : catalogVariety !== undefined
        ? {
            varietyId: catalogVariety.id,
            varietyYieldFactor: catalogVariety.yield_potential_pct / 100,
            varietyGddTarget:
              crop.gdd.to_maturity_c_days *
              (1 + catalogVariety.maturity_offset_days / 100),
          }
        : undefined;
  const effectData: WorkOrderEffectData = {
    kind: 'plant_crop',
    cropId: crop.id,
    seedUnits,
    seedUnit: seedRate.unit,
    populationFactor,
    ...(planterDepthValue === undefined
      ? {}
      : { planterDepthIn: planterDepthValue }),
    ...(targetPopulationValue === undefined
      ? {}
      : { targetPopulationPerAcre: targetPopulationValue }),
    ...(failedStand && replantRequested ? { replant: true } : {}),
    ...(varietyEffect === undefined ? {} : varietyEffect),
  };
  const soilTempC = field.soil.temperatureC;
  const warnings: string[] = [];
  // Best-effort agronomic warnings (non-blocking to preserve legacy drivers):
  // cold seedbed and off-window planting reduce germination/fitness downstream.
  if (Number.isFinite(soilTempC) && soilTempC < 4) {
    warnings.push(`cold_seedbed:${soilTempC.toFixed(1)}C`);
  }
  const proposed = createOperationWorkOrder(
    state,
    'plant',
    { ...input, fieldId },
    effectData,
  );
  const result = maybeActivateCropWorkOrder(state, args, context, proposed);
  if (
    seedCostCents === 0 ||
    (result.code !== 'OK' && result.code !== 'QUEUED')
  ) {
    return result;
  }
  // Consume real seed lots first so inventory stays consistent; otherwise
  // post the provisional seed expense (legacy path).
  let plantedState = result.state;
  if (seedInventoryConsumed !== null) {
    let remaining = seedInventoryConsumed.quantity;
    const inventory = plantedState.inventory
      .map((lot) => {
        if (
          lot.productId !== seedInventoryConsumed?.productId ||
          normalizeUnit(lot.unit) !== rateUnitNorm ||
          remaining <= 1e-9
        ) {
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
  const posted =
    seedInventoryConsumed !== null
      ? applyEffects(plantedState, [
          {
            type: 'post',
            memo: `Crop seed use ${crop.id} (${seedInventoryConsumed.productId})`,
            entries: [
              {
                accountId: 'seed',
                direction: 'debit',
                amountCents: Math.max(1, seedCostCents),
              },
              {
                accountId: 'inventory',
                direction: 'credit',
                amountCents: Math.max(1, seedCostCents),
              },
            ],
          },
        ])
      : applyEffects(plantedState, [
          {
            type: 'post',
            memo: `Crop seed expense ${crop.id}`,
            entries: [
              {
                accountId: 'seed',
                direction: 'debit',
                amountCents: Math.max(1, seedCostCents),
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: Math.max(1, seedCostCents),
              },
            ],
          },
        ]);
  return {
    ...result,
    state: posted,
    data: {
      ...asRecord(result.data),
      seedCostCents,
      seedSource: seedInventoryConsumed !== null ? 'inventory' : 'provisional',
      ...(warnings.length > 0 ? { warnings } : {}),
      ...(crpWarnings.length > 0 ? { crpWarnings } : {}),
    },
  };
}

/** Initializes harvest work order from the supplied inputs, applying required defaults. */
export function createHarvestWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  const stand = field.cropStand;
  if (stand === undefined) {
    return { state, code: 'NO_CROP', data: { fieldId } };
  }
  if (stand.stage === 'failed') {
    return {
      state,
      code: 'CROP_FAILED',
      data: {
        fieldId,
        cropId: stand.cropId,
        reason: 'stand failed; terminate before replanting',
      },
    };
  }
  if (stand.stage !== 'mature') {
    return {
      state,
      code: 'CROP_NOT_MATURE',
      data: { fieldId, cropId: stand.cropId, stage: stand.stage },
    };
  }
  if (!field.trafficable) {
    return { state, code: 'FIELD_NOT_TRAFFICABLE', data: { fieldId } };
  }
  const crop = context?.catalog?.crops.crops.find(
    (candidate) => candidate.id === stand.cropId,
  );
  if (
    crop === undefined ||
    crop.base_price === null ||
    crop.base_price.unit !== stand.yieldUnit
  ) {
    return {
      state,
      code: 'UNPRICED_CROP',
      data: {
        cropId: stand.cropId,
        catalogAvailable: context?.catalog !== undefined,
      },
    };
  }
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
      data: { reason: 'crop harvest currently requires the full field area' },
    };
  }
  const effectData: WorkOrderEffectData = {
    kind: 'harvest_crop',
    cropId: stand.cropId,
  };
  const proposed = createOperationWorkOrder(
    state,
    'harvest',
    { ...input, fieldId },
    effectData,
  );
  return maybeActivateCropWorkOrder(state, args, context, proposed);
}

/** Activates an operation's queued work order when its prerequisites are satisfied. */
