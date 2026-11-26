/** Harvest work-order creation (split from registry-work-orders.ts). */

import { headerCompatibilityForCrop } from '../engine/application-constraints.ts';
import {
  isHeterogeneousField,
  type ZoneWithCrop,
} from '../engine/crop-zones.ts';
import { headerMismatchAtOrder } from '../engine/harvest.ts';
import type { WorkOrderEffectData } from '../engine/scheduler/work-orders.ts';
import type { FarmState } from '../engine/state/types.ts';
import { dailyWeather, frostHarvestGate } from '../engine/weather.ts';
import {
  headlineSkips,
  mixedFieldNotice,
  parseZoneScope,
  planHarvestFanout,
} from '../engine/zone-fanout.ts';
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

// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
/** Initializes harvest work order from the supplied inputs, applying required defaults. */
export function createHarvestWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const trafficOverride = input['trafficOverride'] === true;
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  // REALISM (D): zoned path — harvest fans out per mature/unblocked zone.
  // `standard` (no `zones` key) falls through untouched.
  const fieldZones = field.zones as ZoneWithCrop[] | undefined;
  if (fieldZones !== undefined && fieldZones.length > 0) {
    return createZonedHarvestWorkOrder(state, args, context, field, fieldZones);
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
  if (!field.trafficable && !trafficOverride) {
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
  if (headerId !== undefined) {
    const headerRecord = context?.catalog?.equipment.machines.find(
      (entry) => entry.id === headerId,
    );
    if (headerRecord === undefined) {
      return {
        state,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: { fieldId, headerId, reason: 'unknown header' },
      };
    }
    const decision = headerCompatibilityForCrop(
      headerRecord.crop_scope,
      stand.cropId,
      headerRecord.id,
    );
    if (!decision.compatible) {
      return {
        state,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          fieldId,
          headerId: headerRecord.id,
          cropId: stand.cropId,
          detail: decision.detail,
        },
      };
    }
  }
  const compatibleHeaderIds = context?.catalog?.equipment.machines.map(
    (entry) => entry.id,
  );
  const headerMismatch = headerMismatchAtOrder({
    requestedHeaderId: headerId,
    machineHeaderId: undefined,
    ...(compatibleHeaderIds !== undefined ? { compatibleHeaderIds } : {}),
  });
  if (headerMismatch !== undefined) {
    return {
      state,
      code: headerMismatch.code,
      data: {
        fieldId,
        headerId,
        enablingTool: headerMismatch.enablingTool,
      },
    };
  }
  const cylinderConcaveMm =
    input['cylinderConcaveMm'] ??
    input['cylinder_concave_mm'] ??
    input['cylinderConcave'] ??
    undefined;
  const fanRpm =
    input['fanRpm'] ?? input['fan_rpm'] ?? input['fanSpeed'] ?? undefined;
  const groundSpeedKph =
    input['groundSpeedKph'] ??
    input['ground_speed_kph'] ??
    input['groundSpeed'] ??
    undefined;
  const rotorSpeedRpm =
    input['rotorSpeedRpm'] ??
    input['rotor_speed_rpm'] ??
    input['rotorSpeed'] ??
    undefined;
  const sieveOpeningMm =
    input['sieveOpeningMm'] ?? input['sieve_opening_mm'] ?? undefined;
  const maturityAtCut =
    input['maturityAtCut'] ?? input['maturity_at_cut'] ?? undefined;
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
    ...(trafficOverride ? { trafficOverride: true as const } : {}),
  };
  // Frost gate (08 remainder 1.2): tender crops lifted into forecast frost
  // discount the grade instead of killing a stand, so the gate warns with an
  // explicit override and a bounded quality risk rather than blocking the pass.
  const frostOverrideRaw = input['frostOverride'] ?? input['frost_override'];
  const frostOverride =
    typeof frostOverrideRaw === 'boolean' ? frostOverrideRaw : undefined;
  const frostForecastRaw = input['forecastMinC'] ?? input['forecast_min_c'];
  let frostForecastMinC: number | undefined =
    typeof frostForecastRaw === 'number' ? frostForecastRaw : undefined;
  if (
    frostForecastMinC === undefined &&
    typeof context?.seed === 'string' &&
    context.seed.length > 0
  ) {
    frostForecastMinC = dailyWeather(context.seed, state.clock.day).tMinC;
  }
  const frostGate = frostHarvestGate({
    cropId: stand.cropId,
    ...(frostForecastMinC === undefined
      ? {}
      : { forecastMinC: frostForecastMinC }),
    ...(frostOverride === undefined ? {} : { override: frostOverride }),
  });
  if (frostGate.requiresOverride) {
    return {
      state,
      code: 'FROST_RISK',
      data: {
        fieldId,
        cropId: stand.cropId,
        forecastMinC: frostForecastMinC,
        qualityRisk: frostGate.qualityRisk,
        warnings: frostGate.warnings,
        requiresOverride: true,
      },
    };
  }
  if (frostGate.gated) {
    (effectData as { frostOverride?: boolean }).frostOverride = true;
    (effectData as { frostQualityRisk?: number }).frostQualityRisk =
      frostGate.qualityRisk;
  }
  const proposed = createOperationWorkOrder(
    state,
    'harvest',
    { ...input, fieldId },
    effectData,
  );
  const result = maybeActivateCropWorkOrder(args, context, proposed, {
    requireRunnable: true,
  });
  if (frostGate.gated && (result.code === 'OK' || result.code === 'QUEUED')) {
    const flaggedFields = result.state.fields.map((candidate) =>
      candidate.id === fieldId
        ? { ...candidate, frostRiskFlag: true }
        : candidate,
    );
    return {
      ...result,
      data: {
        ...asRecord(result.data),
        ...(frostForecastMinC === undefined
          ? {}
          : { forecastMinC: frostForecastMinC }),
        frostOverride: true,
        qualityRisk: frostGate.qualityRisk,
        warnings: frostGate.warnings,
      },
      state: { ...result.state, fields: flaggedFields },
    };
  }
  return result;
}

/**
 * REALISM (D): zone-scoped + whole-field fan-out harvest. Zone verbs enforce
 * per-zone gates; whole-field verbs harvest each mature/unblocked zone with a
 * `MIXED_FIELD_USE_ZONE_TOOL` notice — never refused.
 */
function createZonedHarvestWorkOrder(
  state: FarmState,
  args: unknown,
  context: ToolInvocationContext | undefined,
  field: FarmState['fields'][number],
  fieldZones: readonly ZoneWithCrop[],
): ToolInvocationResult {
  const input = asRecord(args);
  const trafficOverride = input['trafficOverride'] === true;
  const fieldId = field.id;
  if (!field.trafficable && !trafficOverride) {
    return { state, code: 'FIELD_NOT_TRAFFICABLE', data: { fieldId } };
  }
  const scope = parseZoneScope(fieldZones, input);
  if (scope.error !== undefined) {
    return { state, code: scope.error.code, data: scope.error.data };
  }
  const lines = planHarvestFanout(
    fieldZones,
    scope.zoneIds,
    state.clock.day,
    state.clock.yearIndex,
  );
  if (scope.mode === 'zoned') {
    const blocked = lines.find((line) => !line.ok);
    if (blocked !== undefined) {
      return {
        state,
        code: blocked.code ?? 'ZONE_NOT_MATURE',
        data: { fieldId, zoneId: blocked.zoneId, detail: blocked.detail },
      };
    }
  }
  const ordered = headlineSkips(lines);
  const harvestable = ordered
    .filter((line) => line.ok)
    .map((line) => line.zoneId);
  // Route-and-price: book even when partially ripe — skips head-line the notice.
  const bookedIds = harvestable.length > 0 ? harvestable : scope.zoneIds;
  const bookedZones = fieldZones.filter((zone) => bookedIds.includes(zone.id));
  const bookedAcres = bookedZones.reduce((sum, zone) => sum + zone.acres, 0);
  if (!(bookedAcres > 0)) {
    return { state, code: 'NO_CROP', data: { fieldId } };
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
  const firstZone = fieldZones.find((zone) => zone.id === bookedIds[0]);
  const cropId = firstZone?.cropStand?.cropId ?? firstZone?.cropId ?? 'corn';
  const effectData: WorkOrderEffectData = {
    kind: 'harvest_crop',
    cropId,
    ...(trafficOverride ? { trafficOverride: true as const } : {}),
  };
  const zoneArg =
    bookedZones.length === 1
      ? { zoneId: bookedZones[0]?.id, zoneAcres: bookedZones[0]?.acres }
      : {
          zones: bookedZones.map((zone) => ({
            id: zone.id,
            acres: zone.acres,
          })),
        };
  const proposed = createOperationWorkOrder(
    state,
    'harvest',
    { ...input, fieldId, acres: bookedAcres, ...zoneArg },
    effectData,
  );
  if (proposed.code !== 'OK') return proposed;
  const result = maybeActivateCropWorkOrder(args, context, proposed, {
    requireRunnable: true,
  });
  if (result.code !== 'OK' && result.code !== 'QUEUED') return result;
  const hetero =
    isHeterogeneousField(fieldZones) || ordered.some((line) => !line.ok);
  const notice =
    scope.mode === 'whole' && hetero
      ? [mixedFieldNotice(fieldId, 'harvest', ordered)]
      : [];
  return {
    ...result,
    data: {
      ...asRecord(result.data),
      cropId,
      zoneResults: ordered,
      ...(notice.length > 0 ? { notices: notice } : {}),
    },
  };
}
