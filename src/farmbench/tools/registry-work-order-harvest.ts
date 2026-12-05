/** Harvest work-order creation (split from registry-work-orders.ts). */

import { cropCalendarWindow } from '../catalog/crops.ts';
import { headerCompatibilityForCrop } from '../engine/application-constraints.ts';
import {
  isHeterogeneousField,
  type ZoneWithCrop,
} from '../engine/crop-zones.ts';
import { ZONE_ACRES_TOLERANCE } from '../engine/field-zones.ts';
import {
  combineSettingsInBounds,
  headerMismatchAtOrder,
} from '../engine/harvest.ts';
import { logisticsFor } from '../engine/harvest-logistics.ts';
import { flowerStandHarvestReady } from '../engine/phenology.ts';
import { frostBufferC } from '../engine/protected-cultivation.ts';
import { requiredHarvestHorizonDays } from '../engine/run-config.ts';
import { handHarvestLabourRequirementForCrop } from '../engine/scheduler/capacity.ts';
import type { WorkOrderEffectData } from '../engine/scheduler/work-orders.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  dailyWeather,
  forecastWeatherWithConfidence,
  frostHarvestGate,
} from '../engine/weather.ts';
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
import { outsideCatalogWindowWarning } from './work-order-planning.ts';

type HarvestSettingFields = Pick<
  Extract<WorkOrderEffectData, { readonly kind: 'harvest_crop' }>,
  | 'cylinderConcaveMm'
  | 'fanRpm'
  | 'groundSpeedKph'
  | 'rotorSpeedRpm'
  | 'sieveOpeningMm'
  | 'use'
  | 'trafficOverride'
>;

function parseHarvestSettingFields(
  input: Record<string, unknown>,
  state: FarmState,
  fieldId: string,
):
  | { readonly fields: HarvestSettingFields }
  | { readonly error: ToolInvocationResult } {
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
  if (
    !combineSettingsInBounds({
      ...(typeof cylinderConcaveMm === 'number' ? { cylinderConcaveMm } : {}),
      ...(typeof fanRpm === 'number' ? { fanRpm } : {}),
      ...(typeof groundSpeedKph === 'number' ? { groundSpeedKph } : {}),
      ...(typeof rotorSpeedRpm === 'number' ? { rotorSpeedRpm } : {}),
      ...(typeof sieveOpeningMm === 'number' ? { sieveOpeningMm } : {}),
    })
  ) {
    return {
      error: {
        state,
        code: 'COMBINE_SETTINGS_OUT_OF_BOUNDS',
        data: {
          fieldId,
          bounds: {
            cylinderConcaveMm: [0, 30],
            fanRpm: [400, 1500],
            groundSpeedKph: [2, 12],
          },
        },
      },
    };
  }
  for (const [label, value, min, max] of [
    ['cylinderConcaveMm', cylinderConcaveMm, 0, 30],
    ['fanRpm', fanRpm, 400, 1500],
    ['groundSpeedKph', groundSpeedKph, 2, 12],
  ] as const) {
    if (value !== undefined && typeof value !== 'number') {
      return {
        error: {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: label, reason: 'combine setting must be a number' },
        },
      };
    }
    if (
      typeof value === 'number' &&
      (!Number.isFinite(value) || value < min || value > max)
    ) {
      return {
        error: {
          state,
          code: 'COMBINE_SETUP_OUT_OF_BOUNDS',
          data: { field: label, value, min, max },
        },
      };
    }
  }
  for (const [label, value] of [
    ['rotorSpeedRpm', rotorSpeedRpm],
    ['sieveOpeningMm', sieveOpeningMm],
  ] as const) {
    if (
      value !== undefined &&
      (typeof value !== 'number' || !Number.isFinite(value))
    ) {
      return {
        error: {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: label, reason: 'combine setting must be finite' },
        },
      };
    }
  }
  const use =
    input['use'] === 'forage' || input['use'] === 'grain'
      ? input['use']
      : undefined;
  return {
    fields: {
      ...(typeof cylinderConcaveMm !== 'number' ? {} : { cylinderConcaveMm }),
      ...(typeof fanRpm !== 'number' ? {} : { fanRpm }),
      ...(typeof groundSpeedKph !== 'number' ? {} : { groundSpeedKph }),
      ...(typeof rotorSpeedRpm !== 'number' ? {} : { rotorSpeedRpm }),
      ...(typeof sieveOpeningMm !== 'number' ? {} : { sieveOpeningMm }),
      ...(use === undefined ? {} : { use }),
      ...(input['trafficOverride'] === true
        ? { trafficOverride: true }
        : {}),
    },
  };
}

/**
 * True when a booked crew window covers today's hand harvest with enough
 * pickers. Purpose: a hand-picked lot cannot settle free through the machine
 * work order. Owner: harvest logistics; Sync: crew terms are written by
 * `bookCustomCrew` from the catalog-derived hand-harvest requirement.
 */
function handHarvestCrewCovers(
  state: FarmState,
  cropId: string,
  day: number,
  requiredCrew: number,
): boolean {
  return logisticsFor(state).crews.some(
    (crew) =>
      crew.cropId === cropId &&
      (crew.crewSize ?? 0) >= requiredCrew &&
      day >= crew.startDay &&
      day < crew.startDay + crew.days,
  );
}

/**
 * Harvest horizon (run days) needed to reach a crop's harvest window.
 * Purpose: the single horizon authority harvest planning reads, so a
 * year-offset crop (winter wheat) advertises its 730-day requirement at
 * booking time instead of failing silently on a 365-day run. Owner: work-order
 * harvest gating; Sync: delegates to `requiredHarvestHorizonDays` and falls
 * back to one 365-day crop year for crops without a published requirement.
 */
export function harvestHorizonDaysForCrop(
  cropId: string,
  yearOffset?: number,
): number {
  return requiredHarvestHorizonDays(cropId, yearOffset ?? 0) ?? 365;
}

/**
 * Coldest forecast minimum across the near-term harvest horizon. Purpose: a
 * root-crop frost decision must see a freeze arriving before the lift finishes,
 * not just today's observed minimum. Owner: work-order harvest gating; Sync:
 * derived from the seeded forecast, never from a caller-supplied forecastMinC.
 */
function forwardHarvestForecastMinC(
  seed: string,
  issuedDay: number,
  lastDay: number,
): number {
  let coldest = Number.POSITIVE_INFINITY;
  for (let horizonDays = 0; horizonDays <= 4; horizonDays += 1) {
    const targetDay = Math.min(365, issuedDay + horizonDays);
    if (targetDay > lastDay) break;
    const forecast = forecastWeatherWithConfidence(
      seed,
      targetDay,
      targetDay - issuedDay,
      issuedDay,
    );
    coldest = Math.min(coldest, forecast.point.tMinC);
  }
  return Number.isFinite(coldest)
    ? coldest
    : dailyWeather(seed, issuedDay).tMinC;
}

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
  if (field.lastForageCutYearIndex === state.clock.yearIndex) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        fieldId,
        lastForageCutDay: field.lastForageCutDay,
        reason:
          'forage has already been cut this crop-year; normal harvest would double count the stand',
        enablingTool: 'manage_forage',
      },
    };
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
  // Purpose: repeat-cut flowers book only at `flowering` inside a catalog cut
  // window with cuts still owed; every other crop keeps the canonical mature
  // gate. Owner: work-order harvest gating. Sync: uses the same persisted-cycle
  // helper as zoned fan-out and completion, so a booking cannot select a cut
  // that settlement would later reject.
  const isFlowerStand = stand.flowerCutting !== undefined;
  const ready = isFlowerStand
    ? flowerStandHarvestReady(stand, state.clock.day, state.clock.yearIndex)
    : stand.stage === 'mature';
  if (!ready) {
    return {
      state,
      code: 'CROP_NOT_MATURE',
      data: {
        fieldId,
        cropId: stand.cropId,
        stage: stand.stage,
        ...(isFlowerStand ? { day: state.clock.day } : {}),
      },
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
  // Dry beans (Sep 20 - Oct 20) and sugar beets (Sep 20 - Nov 15) publish a
  // catalog harvest window; an early mature stand must wait instead of
  // silently paying shatter/delay loss. Other crops keep their legacy
  // maturity/trafficability/frost-only gating.
  const datedHarvest =
    crop.harvest.kind === 'date_range' ? crop.harvest : undefined;
  if (
    datedHarvest !== undefined &&
    (crop.id === 'dry_bean' ||
      crop.id === 'sugar_beet' ||
      (datedHarvest.year_offset ?? 0) >= 1)
  ) {
    const yearOffset = datedHarvest.year_offset ?? 0;
    const window = cropCalendarWindow(datedHarvest.window, yearOffset);
    const absoluteDay = state.clock.yearIndex * 365 + state.clock.day;
    const startOrdinal =
      yearOffset >= 1 ? 365 + window.startDay : window.startDay;
    const endOrdinal = window.endDay;
    const outside =
      yearOffset >= 1
        ? absoluteDay < startOrdinal || absoluteDay > endOrdinal
        : state.clock.day < window.startDay || state.clock.day > window.endDay;
    if (outside) {
      return {
        state,
        code: 'OUTSIDE_HARVEST_WINDOW',
        data: {
          fieldId,
          cropId: crop.id,
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          absoluteDay,
          window,
          ...(yearOffset >= 1
            ? {
                requiredHorizonDays: requiredHarvestHorizonDays(
                  crop.id,
                  yearOffset,
                ),
                horizonDays: harvestHorizonDaysForCrop(crop.id, yearOffset),
                yearOffset,
                reason: 'year-offset harvest is unreachable in a 365-day run',
              }
            : {}),
          enablingTool: 'end_day',
        },
      };
    }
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
  if (!Number.isFinite(acres) || acres <= 0 || acres > field.acres) {
    return {
      state,
      code: acres > field.acres ? 'CAPACITY_EXCEEDED' : 'VALIDATION_ERROR',
      data: { fieldId, acres, fieldAcres: field.acres },
    };
  }
  if (acres !== field.acres) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        fieldId,
        field: 'acres',
        acres,
        fieldAcres: field.acres,
        reason:
          'this field has a whole-field crop stand; omit acres to harvest it completely',
      },
    };
  }
  const headerId =
    stringArgAny(input, 'headerId', 'header_id', 'header') || undefined;
  // Explicit acknowledgement that an incompatible header is being forced
  // through. The priced mismatch branch at settlement then charges the real
  // 18% bushel loss plus dockage instead of the order being a dead notice.
  const mismatchOverrideRaw =
    input['mismatchOverride'] ?? input['mismatch_override'];
  const mismatchOverride = mismatchOverrideRaw === true;
  let mismatchAcknowledged = false;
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
      if (!mismatchOverride) {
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
      mismatchAcknowledged = true;
    }
  }
  // A scoped lifter bound at order time must cover this crop even when a
  // different lifter is owned elsewhere: a wrong-crop order never becomes a
  // QUEUED order that a later dispatch could wrongly bind.
  const machineId = stringArgAny(input, 'machineId', 'machine_id') || undefined;
  if (machineId !== undefined && context?.catalog !== undefined) {
    const boundMachine = state.machinery.machines.find(
      (candidate) =>
        candidate.machineId === machineId ||
        candidate.equipmentId === machineId,
    );
    const boundCatalog = context.catalog.equipment.machines.find(
      (entry) => entry.id === (boundMachine?.equipmentId ?? machineId),
    );
    const scope: readonly string[] | undefined = boundCatalog?.crop_scope;
    const rootCrop = stand.cropId === 'potato' || stand.cropId === 'sugar_beet';
    const coversCrop = scope !== undefined && scope.includes(stand.cropId);
    const wrongScope = scope !== undefined && scope.length > 0 && !coversCrop;
    const generalCombineOnRootCrop =
      rootCrop &&
      headerId === undefined &&
      boundCatalog?.capabilities.includes('harvest') === true &&
      !coversCrop;
    if (wrongScope || generalCombineOnRootCrop) {
      return {
        state,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          fieldId,
          machineId,
          equipmentId: boundCatalog?.id ?? null,
          cropId: stand.cropId,
          reason: wrongScope
            ? `bound machine is scoped to ${(scope ?? []).join(', ')}`
            : 'root-crop harvest requires a scoped lifter or a bound header',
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
  const parsedSettings = parseHarvestSettingFields(input, state, fieldId);
  if ('error' in parsedSettings) return parsedSettings.error;
  const effectData: WorkOrderEffectData = {
    kind: 'harvest_crop',
    cropId: stand.cropId,
    ...(headerId === undefined ? {} : { headerId }),
    ...(mismatchAcknowledged ? { headerMismatch: true as const } : {}),
    ...parsedSettings.fields,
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
    frostForecastMinC =
      stand.cropId === 'sugar_beet'
        ? forwardHarvestForecastMinC(
            context.seed,
            state.clock.day,
            crop.harvest.kind === 'date_range'
              ? cropCalendarWindow(
                  crop.harvest.window,
                  crop.harvest.year_offset ?? 0,
                ).endDay
              : state.clock.day,
          )
        : dailyWeather(context.seed, state.clock.day).tMinC;
  }
  const frostGate = frostHarvestGate({
    cropId: stand.cropId,
    ...(frostForecastMinC === undefined
      ? {}
      : { forecastMinC: frostForecastMinC }),
    ...(frostOverride === undefined ? {} : { override: frostOverride }),
    protectedBufferC: frostBufferC(field),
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
        ...(stand.cropId === 'sugar_beet'
          ? {
              notice: {
                code: 'FROST_BEFORE_COMPLETION',
                message:
                  'A forecast freeze falls inside the remaining sugar-beet harvest horizon; book an explicit frost override to lift with a graded quality risk.',
                forecastMinC: frostForecastMinC,
                enablingTool: 'harvest_field',
              },
            }
          : {}),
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
    { ...input, fieldId, acres },
    effectData,
  );
  const handLabour = handHarvestLabourRequirementForCrop(
    stand.cropId,
    field.acres,
  );
  if (
    handLabour !== null &&
    !handHarvestCrewCovers(
      state,
      stand.cropId,
      state.clock.day,
      handLabour.crewSize,
    )
  ) {
    return {
      state: proposed.state,
      code: 'QUEUED',
      data: {
        ...asRecord(proposed.data),
        handHarvestLabour: handLabour,
        reason: 'HAND_HARVEST_CREW_REQUIRED',
        enablingTool: 'activate_work_order',
        crewEnablingTool: 'manage_harvest',
      },
    };
  }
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
  const catalogWindowWarning = outsideCatalogWindowWarning({
    catalogCrop: context?.catalog?.crops.crops.find(
      (entry) => entry.id === stand.cropId,
    ),
    day: state.clock.day,
    kind: 'harvest',
  });
  const data = asRecord(result.data);
  // Horizon disclosure: a booked year-offset harvest carries its required
  // horizon so planning sees the 730-day requirement at booking time, not
  // only on the refusal path. Standard crops carry no horizon fields.
  const harvestYearOffset = datedHarvest?.year_offset ?? 0;
  const enriched: Record<string, unknown> = {
    ...data,
    ...(handLabour === null
      ? {}
      : {
          handHarvestLabour: handLabour,
          handHarvestEnablingTool: 'manage_harvest',
        }),
    ...(harvestYearOffset >= 1
      ? {
          yearOffset: harvestYearOffset,
          requiredHorizonDays: requiredHarvestHorizonDays(
            crop.id,
            harvestYearOffset,
          ),
          horizonDays: harvestHorizonDaysForCrop(crop.id, harvestYearOffset),
        }
      : {}),
  };
  if (
    catalogWindowWarning === null ||
    (result.code !== 'OK' && result.code !== 'QUEUED')
  ) {
    return { ...result, data: enriched };
  }
  const existingWarnings = enriched['warnings'];
  const existing = Array.isArray(existingWarnings) ? existingWarnings : [];
  return {
    ...result,
    data: { ...enriched, warnings: [...existing, catalogWindowWarning] },
  };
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
  if (input['acres'] !== undefined) {
    const requestedAcres = numberArg(input, 'acres', Number.NaN);
    if (
      !Number.isFinite(requestedAcres) ||
      requestedAcres <= 0 ||
      requestedAcres > field.acres
    ) {
      return {
        state,
        code:
          requestedAcres > field.acres
            ? 'CAPACITY_EXCEEDED'
            : 'VALIDATION_ERROR',
        data: { fieldId, acres: requestedAcres, fieldAcres: field.acres },
      };
    }
    if (Math.abs(requestedAcres - bookedAcres) > ZONE_ACRES_TOLERANCE) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          fieldId,
          field: 'acres',
          acres: requestedAcres,
          eligibleZoneAcres: bookedAcres,
          zoneIds: bookedIds,
          reason:
            'zoned harvest acreage is determined by complete eligible zones; use zoneId/zones[] or omit acres',
          enablingTool: 'get_zone_detail',
        },
      };
    }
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
  const parsedSettings = parseHarvestSettingFields(input, state, fieldId);
  if ('error' in parsedSettings) return parsedSettings.error;
  const selectedCropIds = Array.from(
    new Set(
      bookedZones
        .map((zone) => zone.cropStand?.cropId ?? zone.cropId)
        .filter((id): id is string => typeof id === 'string'),
    ),
  );
  const cropIds = selectedCropIds.length > 0 ? selectedCropIds : [cropId];
  const headerId =
    stringArgAny(input, 'headerId', 'header_id', 'header') || undefined;
  const mismatchOverride =
    (input['mismatchOverride'] ?? input['mismatch_override']) === true;
  let mismatchAcknowledged = false;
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
    const decisions = cropIds.map((selectedCropId) =>
      headerCompatibilityForCrop(
        headerRecord.crop_scope,
        selectedCropId,
        headerRecord.id,
      ),
    );
    const mismatchCount = decisions.filter(
      (decision) => !decision.compatible,
    ).length;
    if (mismatchCount > 0 && !mismatchOverride) {
      const mismatchIndex = decisions.findIndex(
        (candidate) => !candidate.compatible,
      );
      const decision = decisions[mismatchIndex];
      return {
        state,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          fieldId,
          headerId: headerRecord.id,
          cropId: cropIds[mismatchIndex],
          detail: decision?.detail,
        },
      };
    }
    if (mismatchCount > 0 && mismatchCount < cropIds.length) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          fieldId,
          headerId,
          cropIds,
          reason:
            'split a mixed-crop harvest into crop-specific zone orders before acknowledging a header mismatch',
          enablingTool: 'harvest_field',
        },
      };
    }
    mismatchAcknowledged = mismatchCount > 0;
  }
  const frostOverrideRaw = input['frostOverride'] ?? input['frost_override'];
  const frostOverride =
    typeof frostOverrideRaw === 'boolean' ? frostOverrideRaw : undefined;
  const frostForecastRaw = input['forecastMinC'] ?? input['forecast_min_c'];
  const requestedForecastMinC =
    typeof frostForecastRaw === 'number' ? frostForecastRaw : undefined;
  let frostQualityRisk = 0;
  let frostRiskCropId: string | undefined;
  let frostRiskForecastMinC: number | undefined;
  const frostWarnings = new Set<string>();
  for (const selectedCropId of cropIds) {
    let forecastMinC = requestedForecastMinC;
    if (
      forecastMinC === undefined &&
      typeof context?.seed === 'string' &&
      context.seed.length > 0
    ) {
      const selectedCrop = context.catalog?.crops.crops.find(
        (candidate) => candidate.id === selectedCropId,
      );
      forecastMinC =
        selectedCropId === 'sugar_beet'
          ? forwardHarvestForecastMinC(
              context.seed,
              state.clock.day,
              selectedCrop?.harvest.kind === 'date_range'
                ? cropCalendarWindow(
                    selectedCrop.harvest.window,
                    selectedCrop.harvest.year_offset ?? 0,
                  ).endDay
                : state.clock.day,
            )
          : dailyWeather(context.seed, state.clock.day).tMinC;
    }
    const frostGate = frostHarvestGate({
      cropId: selectedCropId,
      ...(forecastMinC === undefined ? {} : { forecastMinC }),
      ...(frostOverride === undefined ? {} : { override: frostOverride }),
      protectedBufferC: frostBufferC(field),
    });
    if (frostGate.requiresOverride) {
      return {
        state,
        code: 'FROST_RISK',
        data: {
          fieldId,
          cropId: selectedCropId,
          forecastMinC,
          qualityRisk: frostGate.qualityRisk,
          warnings: frostGate.warnings,
          requiresOverride: true,
          ...(selectedCropId === 'sugar_beet'
            ? {
                notice: {
                  code: 'FROST_BEFORE_COMPLETION',
                  message:
                    'A forecast freeze falls inside the remaining sugar-beet harvest horizon; book an explicit frost override to lift with a graded quality risk.',
                  forecastMinC,
                  enablingTool: 'harvest_field',
                },
              }
            : {}),
        },
      };
    }
    if (frostGate.gated) {
      if (frostGate.qualityRisk > frostQualityRisk) {
        frostQualityRisk = frostGate.qualityRisk;
        frostRiskCropId = selectedCropId;
        frostRiskForecastMinC = forecastMinC;
      }
      for (const warning of frostGate.warnings) frostWarnings.add(warning);
    }
  }
  const effectData: WorkOrderEffectData = {
    kind: 'harvest_crop',
    cropId,
    ...(headerId === undefined ? {} : { headerId }),
    ...(mismatchAcknowledged ? { headerMismatch: true as const } : {}),
    ...parsedSettings.fields,
    ...(frostQualityRisk > 0
      ? { frostOverride: true, frostQualityRisk }
      : {}),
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
  const frostGated = frostQualityRisk > 0;
  return {
    ...result,
    data: {
      ...asRecord(result.data),
      cropId,
      zoneResults: ordered,
      ...(frostGated
        ? {
            frostRiskCropId,
            forecastMinC: frostRiskForecastMinC,
            frostOverride: true,
            qualityRisk: frostQualityRisk,
            warnings: Array.from(frostWarnings),
          }
        : {}),
      ...(notice.length > 0 ? { notices: notice } : {}),
    },
    ...(frostGated
      ? {
          state: {
            ...result.state,
            fields: result.state.fields.map((candidate) =>
              candidate.id === fieldId
                ? { ...candidate, frostRiskFlag: true }
                : candidate,
            ),
          },
        }
      : {}),
  };
}
