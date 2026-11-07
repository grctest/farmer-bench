/** Implements crop, field, and fertilizer work-order creation and activation. */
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
import {
  asRecord,
  numberArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';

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
  if (operation === 'spray') {
    return {
      state,
      code: 'UNSUPPORTED',
      data: {
        reason:
          'spray work requires product-specific treatment, label, and field-buffer data that are not configured',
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
    (operation === 'fertilize' && effectData?.kind !== 'fertilize_soil') ||
    (effectData?.kind === 'fertilize_soil' && operation !== 'fertilize')
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'fertilize requires a fertilizer application plan' },
    };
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
    crop.yield_ceiling === null ||
    (crop.gdd.basis === 'per_cut' && crop.harvest.kind !== 'months')
  ) {
    return {
      state,
      code: 'UNSUPPORTED_CROP',
      data: { cropId, reason: 'crop lifecycle is not supported' },
    };
  }
  if (
    crop.base_price === null ||
    crop.base_price.unit !== crop.yield_ceiling.unit.split('/')[0]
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
  if (!field.trafficable) {
    return { state, code: 'FIELD_NOT_TRAFFICABLE', data: { fieldId } };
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
  const seedCostCents = provisionalCropSeedCostCents({
    annualYieldPerAcre: crop.yield_ceiling.quantity,
    referencePriceCentsPerUnit: crop.base_price.amount_cents,
    acres: field.acres,
    populationFactor,
  });
  if (seedCostCents > state.finance.cashCents) {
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
  };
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
  const posted = applyEffects(result.state, [
    {
      type: 'post',
      memo: `Crop seed expense ${crop.id}`,
      entries: [
        { accountId: 'seed', direction: 'debit', amountCents: seedCostCents },
        { accountId: 'cash', direction: 'credit', amountCents: seedCostCents },
      ],
    },
  ]);
  return {
    ...result,
    state: posted,
    data: { ...asRecord(result.data), seedCostCents },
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
  const otherOrders = state.workOrders.filter(
    (candidate) => candidate.id !== id,
  );
  if (boundMachineIds(otherOrders).includes(machineId)) {
    return { state, code: 'MACHINE_BUSY', data: { machineId } };
  }
  if (boundOperatorIds(otherOrders).includes(operatorId)) {
    return { state, code: 'OPERATOR_BUSY', data: { operatorId } };
  }
  if (
    boundMachineIds(otherOrders).length >= capacityResources.machines ||
    boundOperatorIds(otherOrders).length >= capacityResources.crew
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
