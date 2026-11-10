/** Harvest work-order creation (split from registry-work-orders.ts). */
import type { WorkOrderEffectData } from '../engine/scheduler/work-orders.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';
import {
  createOperationWorkOrder,
  maybeActivateCropWorkOrder,
} from './registry-work-orders.ts';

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
  const headerId =
    stringArgAny(input, 'headerId', 'header_id', 'header') || undefined;
  const cylinderConcaveMm =
    input.cylinderConcaveMm ??
    input.cylinder_concave_mm ??
    input.cylinderConcave ??
    undefined;
  const fanRpm = input.fanRpm ?? input.fan_rpm ?? input.fanSpeed ?? undefined;
  const groundSpeedKph =
    input.groundSpeedKph ??
    input.ground_speed_kph ??
    input.groundSpeed ??
    undefined;
  const rotorSpeedRpm =
    input.rotorSpeedRpm ??
    input.rotor_speed_rpm ??
    input.rotorSpeed ??
    undefined;
  const sieveOpeningMm =
    input.sieveOpeningMm ?? input.sieve_opening_mm ?? undefined;
  const maturityAtCut =
    input.maturityAtCut ?? input.maturity_at_cut ?? undefined;
  for (const [label, value, min, max] of [
    ['cylinderConcaveMm', cylinderConcaveMm, 0, 30],
    ['fanRpm', fanRpm, 400, 1500],
    ['groundSpeedKph', groundSpeedKph, 2, 12],
  ] as const) {
    if (value !== undefined && typeof value !== 'number') {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { field: label, reason: 'combine setting must be a number' },
      };
    }
    if (
      typeof value === 'number' &&
      (!Number.isFinite(value) || value < min || value > max)
    ) {
      return {
        state,
        code: 'COMBINE_SETUP_OUT_OF_BOUNDS',
        data: { field: label, value, min, max },
      };
    }
  }
  for (const [label, value] of [
    ['rotorSpeedRpm', rotorSpeedRpm],
    ['sieveOpeningMm', sieveOpeningMm],
    ['maturityAtCut', maturityAtCut],
  ] as const) {
    if (
      value !== undefined &&
      (typeof value !== 'number' || !Number.isFinite(value))
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { field: label, reason: 'combine setting must be finite' },
      };
    }
  }
  const effectData: WorkOrderEffectData = {
    kind: 'harvest_crop',
    cropId: stand.cropId,
    ...(headerId === undefined ? {} : { headerId }),
    ...(typeof cylinderConcaveMm !== 'number' ? {} : { cylinderConcaveMm }),
    ...(typeof fanRpm !== 'number' ? {} : { fanRpm }),
    ...(typeof groundSpeedKph !== 'number' ? {} : { groundSpeedKph }),
    ...(typeof rotorSpeedRpm !== 'number' ? {} : { rotorSpeedRpm }),
    ...(typeof sieveOpeningMm !== 'number' ? {} : { sieveOpeningMm }),
    ...(typeof maturityAtCut !== 'number' ? {} : { maturityAtCut }),
  };
  const proposed = createOperationWorkOrder(
    state,
    'harvest',
    { ...input, fieldId },
    effectData,
  );
  return maybeActivateCropWorkOrder(state, args, context, proposed);
}
