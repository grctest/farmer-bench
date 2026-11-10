/** Implements crop, field, and fertilizer work-order creation and activation. */

import { plantBackMet } from '../engine/application-constraints.ts';
import { recordViolation } from '../engine/compliance.ts';
import { MIN_BALE_RESIDUE_KG_HA } from '../engine/crop-operations.ts';
import { provisionalCropSeedCostCents } from '../engine/crop-valuation.ts';
import { applyEffects } from '../engine/effects.ts';
import { isFertilizerProductId } from '../engine/fertilizer.ts';
import { planOperation } from '../engine/physics.ts';
import {
  type CapacityResources,
  DEFAULT_CAPACITY_RESOURCES,
} from '../engine/scheduler/capacity.ts';
import {
  activateWorkOrder,
  boundMachineIds,
  boundOperatorIds,
  createWorkOrder,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  WORK_ORDER_OPERATIONS,
  type WorkOrderEffectData,
} from '../engine/scheduler/work-orders.ts';
import type { FarmState } from '../engine/state/types.ts';
import { varietiesForCrop } from '../engine/varieties.ts';
import { ownerWellbeingScore } from '../engine/wellbeing-system.ts';
import {
  asRecord,
  numberArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';
import { applySprayLabelChecks } from './work-order-label-checks.ts';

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

  const rateValue = input.rateLbPerAcre ?? input.rate_lb_ac;
  if (
    typeof rateValue !== 'number' ||
    !Number.isFinite(rateValue) ||
    rateValue <= 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'rate_lb_ac', reason: 'rate must be finite and positive' },
    };
  }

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

  return createOperationWorkOrder(
    state,
    'fertilize',
    { ...input, acres },
    {
      kind: 'fertilize_soil',
      productId,
      rateLbPerAcre: rateValue,
    },
  );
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
  if (field.cropStand !== undefined) {
    return {
      state,
      code: 'FIELD_OCCUPIED',
      data: { fieldId, cropId: field.cropStand.cropId },
    };
  }
  // Named varieties trade maturity, tolerance, and yield (varieties.ts).
  // Unspecified plantings keep catalog behavior; unknown names are rejected
  // with the registered options for the crop.
  const varietyId = stringArgAny(input, 'variety', 'varietyId', 'variety_id');
  const registeredVarieties = varietiesForCrop(crop.id);
  const variety =
    varietyId.length === 0
      ? undefined
      : registeredVarieties.find((candidate) => candidate.id === varietyId);
  if (varietyId.length > 0 && variety === undefined) {
    return {
      state,
      code: 'UNKNOWN_VARIETY',
      data: {
        cropId,
        varietyId,
        available: registeredVarieties.map((candidate) => candidate.id),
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
  const targetUnits = seedRate.quantity * field.acres;
  const populationFactor = Math.min(1, seedUnits / targetUnits);
  // Prefer real seed inventory when the agent bought SKUs; fall back to the
  // provisional 10%-of-gross estimate so legacy drivers/tests keep working.
  const seedProductId = `seed-${crop.id}`;
  // Seed lots are priced per seed/lb/bu while rates are per acre
  // (seeds/ac); normalize the trailing "/ac" so inventory matches rates.
  const normalizeUnit = (unit: string): string => unit.replace(/\/ac$/, '');
  const rateUnitNorm = normalizeUnit(seedRate.unit);
  const matchingSeedQty = state.inventory
    .filter(
      (lot) =>
        lot.productId === seedProductId &&
        normalizeUnit(lot.unit) === rateUnitNorm,
    )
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
      if (
        lot.productId !== seedProductId ||
        normalizeUnit(lot.unit) !== rateUnitNorm
      )
        continue;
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
    variety === undefined
      ? null
      : Math.round(variety.seedCostCentsPerAcre * field.acres);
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
  const effectData: WorkOrderEffectData = {
    kind: 'plant_crop',
    cropId: crop.id,
    seedUnits,
    seedUnit: seedRate.unit,
    populationFactor,
    ...(variety === undefined
      ? {}
      : {
          varietyId: variety.id,
          varietyYieldFactor: variety.yieldPotentialFactor,
          varietyGddTarget: variety.gddToMaturity,
        }),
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
export function activateOperationWorkOrder(
  state: FarmState,
  args: unknown,
  capacityResources: CapacityResources = DEFAULT_CAPACITY_RESOURCES,
  catalog?: {
    readonly equipment?: {
      readonly machines: readonly {
        readonly id: string;
        readonly capabilities: readonly string[];
      }[];
    };
  },
): ToolInvocationResult {
  const input = asRecord(args);
  const id = stringArgAny(input, 'id', 'orderId', 'order_id');
  const index = state.workOrders.findIndex((order) => order.id === id);
  const order = state.workOrders[index];
  if (order === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { id } };
  }

  const machineId =
    order.status === 'reserved'
      ? order.machineId
      : stringArgAny(input, 'machineId', 'machine_id');
  const operatorId =
    order.status === 'reserved'
      ? order.operatorId
      : stringArgAny(input, 'operatorId', 'operator', 'operator_id');
  if (machineId === null || machineId.length === 0) {
    return { state, code: 'VALIDATION_ERROR', data: { field: 'machineId' } };
  }
  if (operatorId === null || operatorId.length === 0) {
    return { state, code: 'NO_OPERATOR', data: { id } };
  }
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { machineId } };
  }
  if (machine.condition <= 0 || machine.outOfService === true) {
    return { state, code: 'MACHINE_OUT_OF_SERVICE', data: { machineId } };
  }
  const operatorExists =
    operatorId === 'W-owner' ||
    state.labour?.workers.some(
      (worker) => worker.id === operatorId && worker.employed,
    ) === true;
  if (!operatorExists) {
    return { state, code: 'NO_OPERATOR', data: { operatorId } };
  }
  if (operatorId === 'W-owner') {
    const wellbeing = state.m7?.wellbeing;
    if (wellbeing !== undefined) {
      const score = ownerWellbeingScore({
        fatigue: wellbeing.fatigue,
        sleepDebt: wellbeing.sleepDebt ?? 0,
        stress: wellbeing.stress,
        health: wellbeing.health ?? 100,
        consecutiveWorkDays: wellbeing.consecutiveWorkDays ?? 0,
      });
      if (wellbeing.fatigue >= 90 || score < 30) {
        return {
          state,
          code: 'OPERATOR_EXHAUSTED',
          data: { operatorId, fatigue: wellbeing.fatigue, wellbeing: score },
        };
      }
    }
  }
  // Fatigue + onboarding + certification enforcement (owner exempt from certs).
  if (operatorId !== 'W-owner') {
    const worker = state.labour?.workers.find((w) => w.id === operatorId);
    if (worker !== undefined) {
      if (worker.fatigue >= 90) {
        return {
          state,
          code: 'OPERATOR_EXHAUSTED',
          data: { operatorId, fatigue: worker.fatigue },
        };
      }
      if (order.operation === 'spray') {
        const certs = worker.certifications ?? [];
        if (!certs.includes('sprayer_applicator')) {
          return {
            state,
            code: 'NOT_CERTIFIED',
            data: { operatorId, required: 'sprayer_applicator' },
          };
        }
      }
      if (
        (order.operation === 'haul' ||
          order.operation === 'transport_machine') &&
        worker.skill < 0.5
      ) {
        return {
          state,
          code: 'INSUFFICIENT_SKILL',
          data: { operatorId, skill: worker.skill },
        };
      }
    }
  }
  // Equipment capability: fleet must cover the operation; bound machine should
  // be capable or a tractor power unit when an implement in the fleet covers it.
  if (catalog?.equipment !== undefined) {
    const fleetCaps = new Set<string>();
    for (const m of catalog.equipment.machines) {
      for (const cap of m.capabilities) fleetCaps.add(cap);
    }
    if (!fleetCaps.has(order.operation) && order.operation !== 'custom_hire') {
      return {
        state,
        code: 'NO_CAPABLE_EQUIPMENT',
        data: { operation: order.operation },
      };
    }
    const boundEquip = machine.equipmentId
      ? catalog.equipment.machines.find((m) => m.id === machine.equipmentId)
      : undefined;
    if (
      boundEquip !== undefined &&
      !boundEquip.capabilities.includes(order.operation) &&
      (order.operation === 'spray' || order.operation === 'harvest')
    ) {
      // Spray/harvest need a capable bound machine; other ops allow tractor+implement chains.
      const capableOwned = state.machinery.machines.some((owned) => {
        const eq = owned.equipmentId
          ? catalog.equipment?.machines.find((m) => m.id === owned.equipmentId)
          : undefined;
        return eq?.capabilities.includes(order.operation) === true;
      });
      if (!capableOwned) {
        return {
          state,
          code: 'NO_CAPABLE_EQUIPMENT',
          data: { operation: order.operation, machineId },
        };
      }
    }
  }
  const otherOrders = state.workOrders.filter(
    (candidate) => candidate.id !== id,
  );
  // Crew capacity derives from headcount: owner + employed workers.
  const employedCount = (state.labour?.workers ?? []).filter(
    (w) => w.employed,
  ).length;
  const effectiveCrew = Math.max(capacityResources.crew, 1 + employedCount);
  if (boundMachineIds(otherOrders).includes(machineId)) {
    return { state, code: 'MACHINE_BUSY', data: { machineId } };
  }
  if (boundOperatorIds(otherOrders).includes(operatorId)) {
    return { state, code: 'OPERATOR_BUSY', data: { operatorId } };
  }
  if (
    boundMachineIds(otherOrders).length >= capacityResources.machines ||
    boundOperatorIds(otherOrders).length >= effectiveCrew
  ) {
    const queued = queueWorkOrder(order, 'phase_capacity');
    const workOrders = [...state.workOrders];
    workOrders[index] = queued;
    return {
      state: { ...state, workOrders },
      code: 'OK',
      data: queued,
    };
  }

  try {
    const active =
      order.status === 'paused_weather' || order.status === 'paused_operator'
        ? resumeWorkOrder(order, operatorId, state.clock.ticks)
        : activateWorkOrder(
            order.status === 'reserved'
              ? order
              : reserveWorkOrder(order, machineId, operatorId),
            state.clock.ticks,
          );
    const workOrders = [...state.workOrders];
    workOrders[index] = active;
    return { state: { ...state, workOrders }, code: 'OK', data: active };
  } catch (error) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        id,
        reason: error instanceof Error ? error.message : 'invalid order state',
      },
    };
  }
}
