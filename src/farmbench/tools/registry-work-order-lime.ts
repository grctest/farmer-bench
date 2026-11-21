/**
 * Lime work-order creation (split from `registry-work-orders.ts` for the
 * 1,250-line file-size gate). Pure move with re-export; no behavior change.
 */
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
  // Lime-capable spreader: booking the load on the wrong machine hires the
  // emergency custom run at peak rates — confirm capability up front.
  const limeCapableRaw =
    input['spreaderLimeCapable'] ?? input['spreader_lime_capable'];
  if (limeCapableRaw === false) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'spreaderId',
        reason: 'liming requires a lime-capable spreader',
      },
    };
  }
  const limeSpreaderId = stringArgAny(input, 'spreaderId', 'spreader_id');
  const limeIncorporationRaw =
    input['incorporationPlanned'] ?? input['incorporation_planned'];
  // lime-capable spreader gate against the equipment catalog.
  // A spreaderId naming a non-spreader (or unknown machine) is rejected with
  // a dedicated code; omitting it keeps the explicitly provisional legacy
  // path (full pH credit without a capability check, pending external review)
  // and ships a logged warning on the order so the gap stays auditable.
  if (limeSpreaderId.length > 0) {
    const machine = state.machinery.machines.find(
      (candidate) =>
        candidate.machineId === limeSpreaderId ||
        candidate.equipmentId === limeSpreaderId,
    );
    const catalogMachine = context?.catalog?.equipment.machines.find(
      (candidate) =>
        candidate.id === (machine?.equipmentId ?? limeSpreaderId) ||
        candidate.id === limeSpreaderId,
    );
    const kind = catalogMachine?.kind;
    const haystack =
      `${machine?.equipmentId ?? ''} ${machine?.machineId ?? ''} ${limeSpreaderId}`.toLowerCase();
    const looksCapable =
      kind === 'spreader' ||
      (kind === undefined &&
        (haystack.includes('lime') || haystack.includes('spread')));
    if (machine === undefined && catalogMachine === undefined) {
      return {
        state,
        code: 'LIME_SPREADER_INCOMPATIBLE',
        data: {
          spreaderId: limeSpreaderId,
          reason: 'unknown spreader machine',
        },
      };
    }
    if (!looksCapable) {
      return {
        state,
        code: 'LIME_SPREADER_INCOMPATIBLE',
        data: {
          spreaderId: limeSpreaderId,
          reason: 'lime requires a lime-capable spreader (kind spreader)',
        },
      };
    }
  }
  const limeOrder = createOperationWorkOrder(
    state,
    'fertilize',
    { ...input, acres },
    {
      kind: 'lime_soil',
      tonsPerAcre: rateValue,
      ...(limeSpreaderId.length === 0 ? {} : { spreaderId: limeSpreaderId }),
      ...(typeof limeIncorporationRaw !== 'boolean'
        ? {}
        : { incorporationPlanned: limeIncorporationRaw }),
    },
  );
  if (limeOrder.code !== 'OK') return limeOrder;
  const booked = maybeActivateCropWorkOrder(input, context, limeOrder, {
    requireRunnable: true,
  });
  if (booked.code !== 'OK' && booked.code !== 'QUEUED') return booked;
  if (limeSpreaderId.length > 0) return booked;
  return {
    ...booked,
    data: {
      ...asRecord(booked.data),
      warnings: [
        'lime_spreader_unspecified:legacy_full_credit_provisional_pending_M9_09',
      ],
    },
  };
}
