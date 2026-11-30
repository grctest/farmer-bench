/**
 * Lime work-order creation (split from `registry-work-orders.ts` for the
 * 1,250-line file-size gate). Pure move with re-export; no behavior change.
 */
import { applyLime } from '../engine/soil.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  asRecord,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';
import { acresForZoneCreate } from './registry-work-order-zones.ts';
import {
  createOperationWorkOrder,
  maybeActivateCropWorkOrder,
} from './registry-work-orders.ts';

export const LIME_HOPPER_CAPACITY_KG = 400;
export const LIME_PH_CEILING = 7;

// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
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
    input['tonsPerAcre'] ??
    input['rateTonsPerAcre'] ??
    input['rate_t_ac'] ??
    input['tons_per_acre'];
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
  // REALISM (work-order coverage): zoneId/zones[] scope lime to zone acres.
  const limeZones = acresForZoneCreate(field, input);
  if (limeZones.error !== undefined) {
    return { state, code: limeZones.error.code, data: limeZones.error.data };
  }
  const acres = limeZones.acres;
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
  if (requestedTons * 1000 > LIME_HOPPER_CAPACITY_KG) {
    return {
      state,
      code: 'SPREADER_CAPACITY_EXCEEDED',
      data: { requestedTons, limeHopperCapacityKg: LIME_HOPPER_CAPACITY_KG },
    };
  }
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
  // Lime-capable spreader: the gate resolves an owned unit against the
  // catalog and requires the factory kit. There is no caller-optional legacy
  // path: without a kitted spreader the full sufficiency benefit cannot be
  // booked, so the load is refused before any inventory or ledger mutation.
  const limeSpreaderId = stringArgAny(input, 'spreaderId', 'spreader_id');
  const limeIncorporationRaw =
    input['incorporationPlanned'] ?? input['incorporation_planned'];
  const spreaderMachine =
    limeSpreaderId.length > 0
      ? state.machinery.machines.find(
          (candidate) =>
            candidate.machineId === limeSpreaderId ||
            candidate.equipmentId === limeSpreaderId,
        )
      : undefined;
  const catalogMachine = context?.catalog?.equipment.machines.find(
    (candidate) =>
      candidate.id === (spreaderMachine?.equipmentId ?? limeSpreaderId) ||
      candidate.id === limeSpreaderId,
  );
  const spreaderDenied = (
    reason: string,
    enablingTool: 'buy_machine' | 'configure_machine',
  ): ToolInvocationResult => ({
    state,
    code: 'LIME_SPREADER_REQUIRED',
    data: {
      spreaderId: limeSpreaderId.length > 0 ? limeSpreaderId : null,
      reason,
      enablingTool,
    },
  });
  if (spreaderMachine === undefined) {
    return spreaderDenied(
      'lime requires an owned lime-capable spreader',
      'buy_machine',
    );
  }
  if (
    catalogMachine === undefined ||
    catalogMachine.kind !== 'spreader' ||
    !catalogMachine.capabilities.includes('fertilize')
  ) {
    return spreaderDenied(
      'lime requires a spreader with the fertilize capability',
      'buy_machine',
    );
  }
  if (
    !spreaderMachine.configure?.installedOptions?.includes('lime_spreader_kit')
  ) {
    return spreaderDenied(
      'lime requires the lime_spreader_kit factory option',
      'configure_machine',
    );
  }
  if (field.soil.ph >= LIME_PH_CEILING) {
    return {
      state,
      code: 'LIME_AGRONOMIC_WINDOW_CLOSED',
      data: { fieldId, ph: field.soil.ph, ceilingPh: LIME_PH_CEILING },
    };
  }
  // An omitted incorporation flag is a surface pass: only ~30% of the pH
  // correction is credited now, full credit needs an explicit incorporation.
  const incorporationPlanned =
    typeof limeIncorporationRaw === 'boolean' ? limeIncorporationRaw : false;
  const limeOrder = createOperationWorkOrder(
    state,
    'fertilize',
    { ...input, acres },
    {
      kind: 'lime_soil',
      tonsPerAcre: rateValue,
      spreaderId: limeSpreaderId,
      incorporationPlanned,
    },
  );
  if (limeOrder.code !== 'OK') return limeOrder;
  const booked = maybeActivateCropWorkOrder(input, context, limeOrder, {
    requireRunnable: true,
  });
  if (booked.code !== 'OK' && booked.code !== 'QUEUED') return booked;
  // Pre-consumption disclosure: the rate, field area, published working width
  // and the expected pH step are visible before the lime tons are spent. The
  // rate is locked once the pass completes, so a mis-set rate is not silently
  // discovered as a yield shortfall after the fact.
  const effectiveRate = incorporationPlanned
    ? rateValue
    : Math.max(0.05, rateValue * 0.3);
  const expectedPhDelta =
    Math.round(
      (applyLime(field.soil, effectiveRate).ph - field.soil.ph) * 1000,
    ) / 1000;
  const bookedData = asRecord(booked.data);
  const priorWarnings = Array.isArray(bookedData['warnings'])
    ? (bookedData['warnings'] as string[])
    : [];
  return {
    ...booked,
    data: {
      ...bookedData,
      tonsPerAcre: rateValue,
      fieldAcres: acres,
      workingWidthM: catalogMachine?.working_width_m ?? null,
      limeHopperCapacityKg: LIME_HOPPER_CAPACITY_KG,
      incorporationPlanned,
      expectedPhDelta,
      warnings: [
        ...priorWarnings,
        `lime rate ${rateValue} t/ac is locked at completion; expected pH change ${expectedPhDelta}${incorporationPlanned ? '' : ' (surface credit only, pending incorporation)'}`,
      ],
    },
  };
}
