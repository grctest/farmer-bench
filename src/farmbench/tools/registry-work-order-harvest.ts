/** Harvest work-order creation (split from registry-work-orders.ts). */

import { cropCalendarWindow } from '../catalog/crops.ts';
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import { headerCompatibilityForCrop } from '../engine/application-constraints.ts';
import { estimateHarvestMoisture } from '../engine/crop-completion.ts';
import { fieldPhiClock } from '../engine/crop-completion-harvest.ts';
import { recordZoneHarvestSkip } from '../engine/crop-zone-commit.ts';
import {
  isHeterogeneousField,
  type ZoneWithCrop,
} from '../engine/crop-zones.ts';
import { ecosystemHabitatAcres } from '../engine/ecosystem-markets.ts';
import { ZONE_ACRES_TOLERANCE } from '../engine/field-zones.ts';
import { flowerCutRefusalReason } from '../engine/flower-contract.ts';
import { WET_BALING_SEVERE_MOISTURE_PCT } from '../engine/forage-constants.ts';
import {
  combineSettingsInBounds,
  headerMismatchAtOrder,
} from '../engine/harvest.ts';
import { preventedPlantingEncumbranceAcresForCrop } from '../engine/insurance-engine.ts';
import { headerCoversCrop } from '../engine/machinery.ts';
import { hasOpenBuyerContract } from '../engine/market-sale-paths.ts';
import {
  flowerCutCycleForYear,
  flowerStandHarvestReady,
} from '../engine/phenology.ts';
import { protectedSeasonExtensionDays } from '../engine/protected-cultivation.ts';
import { requiredHarvestHorizonDays } from '../engine/run-config.ts';
import { handHarvestLabourRequirementForCrop } from '../engine/scheduler/capacity.ts';
import type { WorkOrderEffectData } from '../engine/scheduler/work-orders.ts';
import type { FarmState } from '../engine/state/types.ts';
import { fieldTrafficableForWork } from '../engine/tile-drainage.ts';
import { CONTRACT_LIFT_REQUIRED_CROPS } from '../engine/timing-curves.ts';
import {
  appendMixedFieldNotice,
  headlineSkips,
  mixedFieldNotice,
  parseZoneScope,
  planHarvestFanout,
  rejectOversizedCroppingOrder,
} from '../engine/zone-fanout.ts';
import {
  handHarvestCrewCovers,
  harvestFrostOutcome,
  harvestFrostRefusal,
  harvestHorizonDaysForCrop,
  harvestWindowBlock,
} from './harvest-gates.ts';
import { strictLabelPolicy } from './work-order-label-checks.ts';

export { harvestHorizonDaysForCrop };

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

/**
 * Wet-baling combustion refusal shared by whole-field and zoned alfalfa
 * harvest booking. A hay crop harvested above the catalog severe moisture
 * band is refused with the forage seam's code instead of minting a wet lot.
 */
function alfalfaWetBalingBlock(
  state: FarmState,
  field: FarmState['fields'][number],
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
  crop: { readonly id: string } | undefined,
  seed: string | undefined,
  handling: GrainHandlingCatalog | undefined,
): {
  readonly code: 'WET_BALING_COMBUSTION_RISK';
  readonly data: Record<string, unknown>;
} | null {
  if (crop?.id !== 'alfalfa') return null;
  const profile = handling?.profiles.find(
    (entry) => entry.crop_id === 'alfalfa',
  );
  if (profile === undefined) return null;
  const harvestMoisturePct = estimateHarvestMoisture(
    stand,
    profile,
    state.clock,
    seed,
    undefined,
    state.climate,
    field,
  );
  if (
    harvestMoisturePct === null ||
    harvestMoisturePct < WET_BALING_SEVERE_MOISTURE_PCT
  ) {
    return null;
  }
  return {
    code: 'WET_BALING_COMBUSTION_RISK',
    data: {
      fieldId: field.id,
      cropId: 'alfalfa',
      harvestMoisturePct,
      severeMoisturePct: WET_BALING_SEVERE_MOISTURE_PCT,
      enablingTool: 'advance_one_day',
      advice:
        'hay is too wet to bale safely; wait for a dry window before harvesting',
    },
  };
}

/** Crop-year day a dated harvest window closes, used as the booking due day. */
function harvestDueDayForCrop(
  crop:
    | {
        readonly harvest:
          | {
              readonly kind: 'date_range';
              readonly window: Parameters<typeof cropCalendarWindow>[0];
              readonly year_offset?: number;
            }
          | { readonly kind: string };
      }
    | undefined,
): number | undefined {
  if (crop === undefined) return undefined;
  if (crop.harvest.kind !== 'date_range' || !('window' in crop.harvest)) {
    return undefined;
  }
  if ((crop.harvest.year_offset ?? 0) > 0) return undefined;
  return cropCalendarWindow(crop.harvest.window).endDay;
}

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
      ...(input['trafficOverride'] === true ? { trafficOverride: true } : {}),
    },
  };
}

/**
 * Strict-policy pre-harvest-interval pre-check at harvest booking. Standard
 * mode books the pass and prices the breach at completion (sample grade plus a
 * spray_label violation); strict mode refuses the booking with LABEL_VIOLATION.
 */
function harvestPhiBookingBlock(
  state: FarmState,
  field: FarmState['fields'][number],
  input: Record<string, unknown>,
): ToolInvocationResult | undefined {
  const phi = fieldPhiClock(state, field);
  if (phi === undefined) return undefined;
  const policyRaw = input['labelPolicy'] ?? input['label_policy'];
  const policy =
    policyRaw === 'strict' || policyRaw === 'standard' ? policyRaw : undefined;
  const strict =
    strictLabelPolicy(
      state,
      policy === undefined ? undefined : { labelPolicy: policy },
    ) || input['strict'] === true;
  if (!strict) return undefined;
  return {
    state,
    code: 'LABEL_VIOLATION',
    data: {
      fieldId: field.id,
      productId: phi.productId,
      reason: 'PHI',
      blocks: [{ zoneId: field.id, reason: 'PHI' }],
      opensDay: phi.opensDay,
      opensYearIndex: phi.opensYearIndex,
      opensInDays: phi.opensInDays,
      enablingTool: 'get_field_status',
      enablingTools: ['get_field_status', 'get_crop_protection_label'],
    },
  };
}

function withHarvestOperator(
  proposed: ToolInvocationResult,
  operatorId: string,
): ToolInvocationResult {
  if (proposed.code !== 'OK' || operatorId.length === 0) return proposed;
  const orders = proposed.state.workOrders;
  const last = orders.at(-1);
  if (last === undefined) return proposed;
  return {
    ...proposed,
    state: {
      ...proposed.state,
      workOrders: orders.map((order) =>
        order.id === last.id ? { ...order, operatorId } : order,
      ),
    },
  };
}

// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
// @lat: [[crops#Crops and soil#Forage enterprise]]
/** Initializes harvest work order from the supplied inputs, applying required defaults. */
export function createHarvestWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const harvestOperatorId = stringArgAny(
    input,
    'operatorId',
    'operator',
    'operator_id',
  );
  const trafficOverride = input['trafficOverride'] === true;
  // The frost gate reads the seeded forecast only. A caller-supplied forecast
  // is declared in the schema for forward compatibility, so echo it as an
  // ignored argument instead of silently dropping it.
  const forecastIgnoredFields: Record<string, unknown> =
    input['forecastMinC'] === undefined && input['forecast_min_c'] === undefined
      ? {}
      : { ignoredArgs: ['forecastMinC'], forecastSource: 'seeded' };
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return {
      state,
      code: 'UNKNOWN_FIELD',
      data: { message: 'unknown field', enablingTool: 'get_fields', fieldId },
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
  const phiBlock = harvestPhiBookingBlock(state, field, input);
  if (phiBlock !== undefined) return phiBlock;
  const fieldZones = field.zones as ZoneWithCrop[] | undefined;
  // A co-op-contract crop (sugar beet) cannot be sold without an open buyer
  // contract, so the costly lift is refused before any stand is cut instead of
  // booking a lot no outlet will take. Applies to the whole-field stand and to
  // every zone stand of a zoned field.
  const standingCropIds = new Set<string>();
  if (field.cropStand !== undefined) {
    standingCropIds.add(field.cropStand.cropId);
  }
  for (const zone of fieldZones ?? []) {
    if (zone.cropStand !== undefined)
      standingCropIds.add(zone.cropStand.cropId);
  }
  for (const cropId of standingCropIds) {
    if (
      CONTRACT_LIFT_REQUIRED_CROPS.has(cropId) &&
      !hasOpenBuyerContract(state.market?.contracts, cropId)
    ) {
      return {
        state,
        code: 'NO_CONTRACT',
        data: {
          fieldId,
          cropId,
          reason: `${cropId} requires a signed open buyer contract before it can be lifted`,
          enablingTool: 'sign_marketing_contract',
        },
      };
    }
  }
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
  // Harvesting a crop that already collected a prevented-planting indemnity
  // would pay twice for the same acres; the crop-year marker closes it (F16-05).
  const preventedAcres = preventedPlantingEncumbranceAcresForCrop(
    state,
    stand.cropId,
    state.clock.yearIndex,
    fieldId,
  );
  if (preventedAcres > 0) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        fieldId,
        cropId: stand.cropId,
        encumberedAcres: preventedAcres,
        reason:
          'this crop collected a prevented-planting indemnity this crop year',
        enablingTool: 'get_insurance_status',
      },
    };
  }
  // Repeat-cut flowers book only at `flowering` inside a catalog cut window with
  // cuts still owed; every other crop keeps the canonical mature gate. The same
  // persisted-cycle helper as zoned fan-out and completion means a booking cannot select a cut that settlement would later reject.
  const isFlowerStand = stand.flowerCutting !== undefined;
  const ready = isFlowerStand
    ? flowerStandHarvestReady(stand, state.clock.day, state.clock.yearIndex)
    : stand.stage === 'mature';
  if (!ready) {
    const flowerReason = (() => {
      const cutting = stand.flowerCutting;
      if (!isFlowerStand || cutting === undefined) return undefined;
      const cycle = flowerCutCycleForYear(
        cutting,
        state.clock.yearIndex,
        state.clock.day,
      );
      return flowerCutRefusalReason({
        stage: stand.stage,
        cutsThisYear: cycle.cutsThisYear,
        expectedCutsPerYear: cycle.expectedCutsPerYear,
        day: state.clock.day,
        windows: cycle.windows,
      });
    })();
    return {
      state,
      code: 'CROP_NOT_MATURE',
      data: {
        fieldId,
        cropId: stand.cropId,
        stage: stand.stage,
        ...(isFlowerStand ? { day: state.clock.day } : {}),
        ...(flowerReason === undefined ? {} : flowerReason),
      },
    };
  }
  if (
    stand.valuation?.kind === 'perennial' &&
    stand.cutsYearIndex === state.clock.yearIndex &&
    (stand.cutsThisYear ?? 0) >= (stand.valuation.expectedCutsPerYear ?? 1)
  ) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        fieldId,
        cropId: stand.cropId,
        cutsThisYear: stand.cutsThisYear ?? 0,
        expectedCutsPerYear: stand.valuation.expectedCutsPerYear ?? 1,
        reason:
          'perennial stand has taken its crop-year cut allowance; wait for the next crop year',
        enablingTool: 'advance_one_day',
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
  // One window authority for every harvest path.
  const windowBlock = harvestWindowBlock(
    state,
    fieldId,
    crop,
    protectedSeasonExtensionDays(field),
  );
  if (windowBlock !== null) {
    return { state, code: windowBlock.code, data: windowBlock.data };
  }
  const wetBalingBlock = alfalfaWetBalingBlock(
    state,
    field,
    stand,
    crop,
    typeof context?.seed === 'string' ? context.seed : undefined,
    context?.catalog?.grainHandling,
  );
  if (wetBalingBlock !== null) {
    return {
      state,
      code: wetBalingBlock.code,
      data: wetBalingBlock.data,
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
  // Habitat enrolled for a biodiversity credit is out of commercial production
  // for its contract term: the same acre cannot also be harvested as a crop.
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
  const croppableGate = rejectOversizedCroppingOrder(field, acres, 'harvest');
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
    if (headerRecord.kind !== 'header') {
      return {
        state,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          fieldId,
          headerId: headerRecord.id,
          reason: `not a header: ${headerRecord.kind ?? 'unknown kind'}`,
        },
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
  const compatibleHeaderIds = context?.catalog?.equipment.machines
    .filter(
      (entry) =>
        entry.kind === 'header' &&
        headerCoversCrop(entry.crop_scope ?? [], stand.cropId),
    )
    .map((entry) => entry.id);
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
  // Seeded weather is authoritative; a caller forecast cannot clear frost risk.
  const frostOverrideRaw = input['frostOverride'] ?? input['frost_override'];
  const frost = harvestFrostOutcome({
    state,
    field,
    cropId: stand.cropId,
    crop,
    ...(typeof context?.seed === 'string' ? { seed: context.seed } : {}),
    ...(typeof frostOverrideRaw === 'boolean'
      ? { frostOverride: frostOverrideRaw }
      : {}),
  });
  if (frost.requiresOverride) {
    const refusal = harvestFrostRefusal(fieldId, stand.cropId, frost);
    return { state, code: refusal.code, data: refusal.data };
  }
  if (frost.gated) {
    (effectData as { frostOverride?: boolean }).frostOverride = true;
    (effectData as { frostQualityRisk?: number }).frostQualityRisk =
      frost.qualityRisk;
  }
  const derivedHarvestDueDay =
    input['dueDay'] === undefined ? harvestDueDayForCrop(crop) : undefined;
  const proposedOrder = createOperationWorkOrder(
    state,
    'harvest',
    {
      ...input,
      fieldId,
      acres,
      ...(derivedHarvestDueDay === undefined
        ? {}
        : { dueDay: derivedHarvestDueDay }),
    },
    effectData,
  );
  const proposed = withHarvestOperator(proposedOrder, harvestOperatorId);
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
      field.acres,
      harvestOperatorId,
    )
  ) {
    return {
      state: proposed.state,
      code: 'QUEUED',
      data: {
        ...asRecord(proposed.data),
        handHarvestLabour: handLabour,
        reason: 'HAND_HARVEST_CREW_REQUIRED',
        enablingTool: 'manage_harvest',
        crewEnablingTool: 'manage_harvest',
        nextEnablingTool: 'activate_work_order',
        ...forecastIgnoredFields,
      },
    };
  }
  const result = maybeActivateCropWorkOrder(args, context, proposed, {
    requireRunnable: true,
  });
  if (frost.gated && (result.code === 'OK' || result.code === 'QUEUED')) {
    const flaggedFields = result.state.fields.map((candidate) =>
      candidate.id === fieldId
        ? { ...candidate, frostRiskFlag: true }
        : candidate,
    );
    return {
      ...result,
      data: {
        ...asRecord(result.data),
        ...(frost.forecastMinC === undefined
          ? {}
          : { forecastMinC: frost.forecastMinC }),
        frostOverride: true,
        qualityRisk: frost.qualityRisk,
        warnings: frost.warnings,
        ...forecastIgnoredFields,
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
  const harvestYearOffset =
    crop.harvest.kind === 'date_range' && 'year_offset' in crop.harvest
      ? (crop.harvest.year_offset ?? 0)
      : 0;
  const enriched: Record<string, unknown> = {
    ...data,
    ...forecastIgnoredFields,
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
  const harvestOperatorId = stringArgAny(
    input,
    'operatorId',
    'operator',
    'operator_id',
  );
  const trafficOverride = input['trafficOverride'] === true;
  const forecastIgnoredFields: Record<string, unknown> =
    input['forecastMinC'] === undefined && input['forecast_min_c'] === undefined
      ? {}
      : { ignoredArgs: ['forecastMinC'], forecastSource: 'seeded' };
  const fieldId = field.id;
  // Per-zone trafficability: each strip is gated on its own soil reading, so
  // a wet or frozen zone is refused without blocking a dry neighbour. Zones
  // without a persisted flag fall back to the live soil settlement.
  const zoneTrafficableFor = (zone: ZoneWithCrop): boolean => {
    if (trafficOverride) return true;
    if (zone.trafficable !== undefined) return zone.trafficable;
    const zoneSoil = field.zoneSoils?.[zone.id] ?? field.soil;
    return fieldTrafficableForWork(
      { ...field, soil: zoneSoil },
      state.clock.day,
    );
  };
  const phiBlock = harvestPhiBookingBlock(state, field, input);
  if (phiBlock !== undefined) return phiBlock;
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
  // Harvesting a crop that already collected a prevented-planting indemnity
  // would pay twice for the same acres; the crop-year marker closes it on the
  // zoned path too (F16-05). The zoned dispatch returned before the legacy
  // whole-field gate, so re-check each zone's stand here.
  const preventedZone = scope.zoneIds
    .map((zoneId) => fieldZones.find((zone) => zone.id === zoneId))
    .find((zone) => {
      const cropId = zone?.cropStand?.cropId;
      if (cropId === undefined) return false;
      return (
        preventedPlantingEncumbranceAcresForCrop(
          state,
          cropId,
          state.clock.yearIndex,
          fieldId,
        ) > 0
      );
    });
  if (preventedZone !== undefined) {
    const preventedCropId = preventedZone.cropStand?.cropId;
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        fieldId,
        zoneId: preventedZone.id,
        cropId: preventedCropId,
        encumberedAcres:
          preventedCropId === undefined
            ? 0
            : preventedPlantingEncumbranceAcresForCrop(
                state,
                preventedCropId,
                state.clock.yearIndex,
                fieldId,
              ),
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
    'harvest',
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
  // Mirror the whole-field `UNPRICED_CROP` gate: a zoned cover crop has no
  // sale price, so booking a harvest would commit into `harvestZone`, which
  // throws `UNSELLABLE_CROP` mid-tick. Refuse up front instead.
  const unpricedZone = scope.zoneIds
    .map((zoneId) => fieldZones.find((zone) => zone.id === zoneId))
    .find((zone) => {
      const cropId = zone?.cropStand?.cropId;
      if (cropId === undefined) return false;
      const crop = context?.catalog?.crops.crops.find(
        (candidate) => candidate.id === cropId,
      );
      return crop !== undefined && crop.base_price === null;
    });
  if (unpricedZone !== undefined) {
    return {
      state,
      code: 'UNPRICED_CROP',
      data: {
        fieldId,
        zoneId: unpricedZone.id,
        cropId: unpricedZone.cropStand?.cropId,
        catalogAvailable: context?.catalog !== undefined,
        enablingTool: 'terminate_crop',
        reason:
          'cover crops have no sale price; terminate the stand with terminate_crop instead of harvesting',
      },
    };
  }
  const lines = planHarvestFanout(
    fieldZones,
    scope.zoneIds,
    state.clock.day,
    state.clock.yearIndex,
    field,
    zoneTrafficableFor,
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
  // No harvestable zone: refuse instead of booking a no-op pass that can never
  // settle a zone or mint a lot.
  if (harvestable.length === 0) {
    const blocked = ordered.filter((line) => !line.ok);
    return {
      state,
      code: blocked[0]?.code ?? 'NO_CROP',
      data: {
        fieldId,
        zoneResults: ordered,
        ...(blocked[0]?.detail === undefined
          ? {}
          : { detail: blocked[0].detail }),
        enablingTool: 'get_zone_detail',
      },
    };
  }
  // Route-and-price: book even when partially ripe — skips head-line the notice.
  const bookedIds = harvestable;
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
  const cropId =
    firstZone?.cropStand?.cropId ??
    firstZone?.cropId ??
    field.cropStand?.cropId ??
    'corn';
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
  // Zoned harvest obeys the same dated window as whole-field harvest: check
  // every booked zone crop, falling back to the field stand when zones carry
  // no stand of their own.
  const windowCropIds =
    selectedCropIds.length > 0
      ? selectedCropIds
      : field.cropStand === undefined
        ? []
        : [field.cropStand.cropId];
  for (const windowCropId of windowCropIds) {
    const windowCrop = context?.catalog?.crops.crops.find(
      (candidate) => candidate.id === windowCropId,
    );
    const block = harvestWindowBlock(
      state,
      fieldId,
      windowCrop,
      protectedSeasonExtensionDays(field),
    );
    if (block !== null) {
      return { state, code: block.code, data: block.data };
    }
  }
  for (const zone of bookedZones) {
    const zoneStand = zone.cropStand;
    if (zoneStand === undefined) continue;
    if (
      zoneStand.valuation?.kind === 'perennial' &&
      zoneStand.cutsYearIndex === state.clock.yearIndex &&
      (zoneStand.cutsThisYear ?? 0) >=
        (zoneStand.valuation.expectedCutsPerYear ?? 1)
    ) {
      return {
        state,
        code: 'PRECONDITION_FAILED',
        data: {
          fieldId,
          zoneId: zone.id,
          cropId: zoneStand.cropId,
          cutsThisYear: zoneStand.cutsThisYear ?? 0,
          expectedCutsPerYear: zoneStand.valuation.expectedCutsPerYear ?? 1,
          reason:
            'perennial stand has taken its crop-year cut allowance; wait for the next crop year',
          enablingTool: 'advance_one_day',
        },
      };
    }
    const zoneCrop = context?.catalog?.crops.crops.find(
      (candidate) => candidate.id === zoneStand.cropId,
    );
    const wetBlock = alfalfaWetBalingBlock(
      state,
      field,
      zoneStand,
      zoneCrop,
      typeof context?.seed === 'string' ? context.seed : undefined,
      context?.catalog?.grainHandling,
    );
    if (wetBlock !== null) {
      return { state, code: wetBlock.code, data: wetBlock.data };
    }
  }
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
    if (headerRecord.kind !== 'header') {
      return {
        state,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          fieldId,
          headerId: headerRecord.id,
          reason: `not a header: ${headerRecord.kind ?? 'unknown kind'}`,
        },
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
  // Seeded weather is authoritative; a caller forecast cannot clear frost risk.
  let frostQualityRisk = 0;
  let frostRiskCropId: string | undefined;
  let frostRiskForecastMinC: number | undefined;
  const frostWarnings = new Set<string>();
  for (const selectedCropId of cropIds) {
    const selectedCrop = context?.catalog?.crops.crops.find(
      (candidate) => candidate.id === selectedCropId,
    );
    const frost = harvestFrostOutcome({
      state,
      field,
      cropId: selectedCropId,
      ...(selectedCrop === undefined ? {} : { crop: selectedCrop }),
      ...(typeof context?.seed === 'string' ? { seed: context.seed } : {}),
      ...(typeof frostOverrideRaw === 'boolean'
        ? { frostOverride: frostOverrideRaw }
        : {}),
    });
    if (frost.requiresOverride) {
      const refusal = harvestFrostRefusal(fieldId, selectedCropId, frost);
      return { state, code: refusal.code, data: refusal.data };
    }
    if (frost.gated) {
      if (frost.qualityRisk > frostQualityRisk) {
        frostQualityRisk = frost.qualityRisk;
        frostRiskCropId = selectedCropId;
        frostRiskForecastMinC = frost.forecastMinC;
      }
      for (const warning of frost.warnings) frostWarnings.add(warning);
    }
  }
  const effectData: WorkOrderEffectData = {
    kind: 'harvest_crop',
    cropId,
    ...(headerId === undefined ? {} : { headerId }),
    ...(mismatchAcknowledged ? { headerMismatch: true as const } : {}),
    ...parsedSettings.fields,
    ...(frostQualityRisk > 0 ? { frostOverride: true, frostQualityRisk } : {}),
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
  const zoneHarvestCrop = context?.catalog?.crops.crops.find(
    (candidate) => candidate.id === cropId,
  );
  const derivedZoneHarvestDueDay =
    input['dueDay'] === undefined
      ? harvestDueDayForCrop(zoneHarvestCrop)
      : undefined;
  const proposedOrder = createOperationWorkOrder(
    state,
    'harvest',
    {
      ...input,
      fieldId,
      acres: bookedAcres,
      ...zoneArg,
      ...(derivedZoneHarvestDueDay === undefined
        ? {}
        : { dueDay: derivedZoneHarvestDueDay }),
    },
    effectData,
  );
  const proposed = withHarvestOperator(proposedOrder, harvestOperatorId);
  if (proposed.code !== 'OK') return proposed;
  // Zoned fields share the whole-field hand-harvest crew gate: a hand-picked
  // crop stays proposed until the booked or employed crew covers it instead
  // of settling free through the machine path.
  for (const selectedCropId of cropIds) {
    const handLabour = handHarvestLabourRequirementForCrop(
      selectedCropId,
      bookedAcres,
    );
    if (
      handLabour !== null &&
      !handHarvestCrewCovers(
        state,
        selectedCropId,
        state.clock.day,
        handLabour.crewSize,
        bookedAcres,
        harvestOperatorId,
      )
    ) {
      return {
        state: proposed.state,
        code: 'QUEUED',
        data: {
          ...asRecord(proposed.data),
          handHarvestLabour: handLabour,
          reason: 'HAND_HARVEST_CREW_REQUIRED',
          enablingTool: 'manage_harvest',
          crewEnablingTool: 'manage_harvest',
          nextEnablingTool: 'activate_work_order',
          ...forecastIgnoredFields,
        },
      };
    }
  }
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
  let bookedState = result.state;
  for (const line of ordered) {
    if (line.ok) continue;
    bookedState = recordZoneHarvestSkip(
      bookedState,
      fieldId,
      line.zoneId,
      line.code ?? 'ZONE_NOT_MATURE',
      line.detail ?? '',
    );
  }
  const frostState = frostGated
    ? {
        ...bookedState,
        fields: bookedState.fields.map((candidate) =>
          candidate.id === fieldId
            ? { ...candidate, frostRiskFlag: true }
            : candidate,
        ),
      }
    : bookedState;
  return {
    ...result,
    state:
      notice.length > 0
        ? appendMixedFieldNotice(frostState, fieldId, 'harvest', ordered)
        : frostState,
    data: {
      ...asRecord(result.data),
      cropId,
      zoneResults: ordered,
      ...forecastIgnoredFields,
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
  };
}
