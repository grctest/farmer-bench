/** Implements crop, field, and fertilizer work-order creation and activation. */

import { kilogramsPerHectareToPoundsPerAcre } from '../core/units.ts';
import {
  fieldMoaResistance,
  WINTER_WHEAT_CHILLING_HOURS,
} from '../engine/agronomy.ts';
import { fishPondForField } from '../engine/animal-enterprises.ts';
import {
  CONSTRUCT_SUB_TASKS,
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  cropProtectionLotExpired,
  firstTankMixConflict,
  stageAllowed,
  weedPassChargeCents,
  weedStageFromSeedbank,
  weedToolDecision,
  weedToolForOrder,
} from '../engine/application-constraints.ts';
import type { ConstructSubTask } from '../engine/application-constraints.ts';
import { clockAtTick } from '../engine/clock.ts';
import { hailReplantRecommendedForStand } from '../engine/crop-kill-gates.ts';
import {
  MIN_BALE_RESIDUE_KG_HA,
  nitrogenRetentionBreakdownForOrder,
} from '../engine/crop-operations.ts';
import {
  isHeterogeneousField,
  representativeFieldStand,
} from '../engine/crop-zones.ts';
import { applyEffects } from '../engine/effects.ts';
import { isEventActive } from '../engine/events.ts';
import {
  fertilizerNutrientApplication,
  isFertilizerProductId,
} from '../engine/fertilizer.ts';
import type { StrictPolicy } from '../engine/field-history.ts';
import { isFlowerCropId } from '../engine/flower-contract.ts';
import { forageFieldCutThisYear } from '../engine/forage.ts';
import {
  CONSTRUCT_CONDITION_GAIN_PCT,
  structureConstructConditionGainPct,
} from '../engine/infrastructure-assets.ts';
import { infrastructureFieldGate } from '../engine/infrastructure-service.ts';
import { intercropNitrogenRecommendationInput } from '../engine/intercropping.ts';
import { flowerCutHoursForAcres } from '../engine/labor.ts';
import { fieldLeaseReleased } from '../engine/lease-engine.ts';
import { accountBalanceCents, postLedgerEntry } from '../engine/ledger.ts';
import {
  COLD_WEAR_MULTIPLIER,
  hasLowGroundPressureTyres,
  isFreezingSeason,
  LOW_GROUND_PRESSURE_MAX_TYRE_KPA,
  machineDelivered,
} from '../engine/machinery.ts';
import {
  ADVICE_COLD_TRIGGER_C,
  ADVICE_HEAT_TRIGGER_C,
  ADVICE_SALE_PRICE_CAP_BPS,
  ADVICE_SALE_PRICE_CAP_MAX_BPS,
  adviceSaleDecision,
} from '../engine/market-advice.ts';
import { burnFactorsForSoil } from '../engine/nutrient-burn.ts';
import { cropPotentialNutrientUptakeKgHa } from '../engine/nutrient-demand.ts';
import {
  authoritativeCreditedNRecommendation,
  fallNitrogenAssessmentFromState,
  isAlfalfaStandQuality,
  recordedManureNitrogenCreditLbNPerAcre,
  smallGrainNitrogenRecommendation,
} from '../engine/nutrient-recommendations.ts';
import {
  fertilizerLotExpiryDay,
  fertilizerMaxRateLbPerAcre,
  fertilizerSeasonalMaxLbPerAcre,
  isFertilizerProductExpired,
  isPkPastApplicationWindow,
  isSplitNStage,
  isTopDressPastCutoff,
  mixingPadSpillOutcome,
  NITROGEN_INHIBITOR_CENTS_PER_ACRE,
  type SplitNStage,
  spreaderUniformityOutcome,
} from '../engine/nutrient-timing.ts';
import {
  persistedProfileIdForGuild,
  pestGuildForProduct,
  pestTreatmentChargeCents,
  treatmentProfileForGuild,
} from '../engine/pests.ts';
import { vernalizationSatisfied } from '../engine/phenology.ts';
import {
  DEFAULT_IMPLEMENT_WORK_SPEED_KPH,
  IMPLEMENT_BASE_EFFICIENCY,
} from '../engine/physics.ts';
import { frostBufferC } from '../engine/protected-cultivation.ts';
import {
  requireSprayTicketCompleteEnabledFor,
  sprayStandingPricingEnabledFor,
} from '../engine/run-config.ts';
import {
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  HAND_WEED_HOURS_PER_ACRE,
} from '../engine/scheduler/capacity.ts';
import {
  allocateWorkOrderId,
  completeRecordedWorkOrder,
  createWorkOrder,
  FOUNDATION_EFFECT_WHITELISTS,
  NON_EXECUTABLE_WORK_ORDER_OPERATIONS,
  queueWorkOrder,
  WORK_ORDER_DOMAINS,
  WORK_ORDER_OPERATIONS,
  type WorkOrderDomain,
  type WorkOrderEffectData,
} from '../engine/scheduler/work-orders.ts';
import { prescriptionRatePerAcre, type ResidueFate } from '../engine/soil.ts';
import { stoneCeilingByCrop } from '../engine/soil-grading.ts';
import {
  soilTestNitrateCreditForRecommendation,
  soilTestResultAvailable,
} from '../engine/soil-test.ts';
import {
  extractSprayTicketFields,
  reconcileSprayTicketBuffer,
  scoreSprayTicketInstruction,
  sprayTicketEffectFields,
} from '../engine/spray-ticket-terms.ts';
import {
  bindPollinatorNoticeToOrder,
  changeoverReason,
  pollinatorNoticeActive,
  sprayChangeoverRefusal,
} from '../engine/sprayer-hygiene.ts';
import {
  MACHINE_PHYSICS_BOUNDS,
  TILL_SETTINGS_DEFAULTS,
} from '../engine/state/foundation-seams.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  appendInstructionAudit,
  nextAuditId,
  scoreWorkInstruction,
} from '../engine/task-assignments.ts';
import { fieldWorkable } from '../engine/tile-drainage.ts';
import {
  tillageConflictReason,
  tillageSystemForbids,
} from '../engine/tillage-policy.ts';
import {
  applyWinteriseCompletion,
  hasIrrigationSystem,
  WINTERISATION_COST_CENTS,
  winterisationStatus,
} from '../engine/water-rights.ts';
import {
  fieldWeatherProfileForField,
  frostHarvestGate,
  frostPocketOffsetForProfile,
  isFrostTenderCrop,
} from '../engine/weather.ts';
import {
  trafficabilityEnablingTool,
  WORK_WINDOW_CLOSED,
  workWindowGateForOrder,
} from '../engine/work-windows.ts';
import {
  headlineSkips,
  mixedFieldNotice,
  parseZoneScope,
  type ZoneOutcomeLine,
} from '../engine/zone-fanout.ts';
import {
  asRecord,
  numberArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';
import { activateOperationWorkOrder } from './registry-work-order-activation.ts';
import {
  fallNitrogenOrderCheck,
  harvestCeilingAdvisory,
  observedSpringPrecipMm,
  pricedSprayStandingMultiplier,
  recordFertilizerSpill,
  splitNStagingNotes,
  sprayLegalContextWithBuffer,
  withActivationView,
} from './work-order-planning.ts';

declare module '../engine/scheduler/work-orders.ts' {
  interface WorkOrderState {
    readonly strictTicketPolicy?: boolean;
    readonly sprayStandingMultiplier?: number;
  }
}

declare module '../engine/state/advanced-systems-state.ts' {
  interface RunConfigState {
    readonly sprayStandingPricingEnabled?: boolean;
  }
}

function policyAlias(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function strictPolicyFromInput(
  input: Record<string, unknown>,
  ...keys: readonly string[]
): StrictPolicy {
  if (
    input['strictPolicy'] === true ||
    input['strict'] === true ||
    input['strict_policy'] === true
  ) {
    return 'strict';
  }
  for (const key of keys) {
    const value = input[key] ?? input[policyAlias(key)];
    if (value === 'strict' || value === true) return 'strict';
  }
  return 'advisory';
}

function withStrictTicketPolicy(
  result: ToolInvocationResult,
): ToolInvocationResult {
  const last = result.state.workOrders.at(-1);
  if (
    last === undefined ||
    (result.code !== 'OK' && result.code !== 'QUEUED')
  ) {
    return result;
  }
  return {
    ...result,
    state: {
      ...result.state,
      workOrders: result.state.workOrders.map((order) =>
        order.id === last.id ? { ...order, strictTicketPolicy: true } : order,
      ),
    },
  };
}

/**
 * Surfaces a zone-scope refusal with get_zone_detail as the enabling tool so
 * agents can discover valid zone ids instead of retrying blind.
 */
function zoneScopeRefusal(
  state: FarmState,
  error: { readonly code: string; readonly data: unknown },
): ToolInvocationResult {
  const unknownZone =
    error.code === 'UNKNOWN_ZONE' || error.code === 'ZONE_NOT_FOUND';
  return {
    state,
    code: error.code,
    data: {
      ...asRecord(error.data),
      ...(unknownZone ? { enablingTool: 'get_zone_detail' } : {}),
    },
  };
}

interface ZoneLike {
  readonly id: string;
  readonly acres: number;
  readonly cropStand?: { readonly cropId: string } | undefined;
  readonly standStatus?: string | undefined;
}

/** Tool code for terminating a stand that has no bankable cover credit. */
export const NOT_A_COVER = 'NOT_A_COVER';

/** Crop ids whose termination banks an N/residue credit instead of losing it. */
const COVER_TERMINATION_CROP_IDS: readonly string[] = ['cover_mix', 'alfalfa'];

/**
 * True when a stand is a cover whose termination has a bankable credit.
 * Purpose: keeps the mulcher termination effect from silently erasing a cash
 * crop. Owner: work-order termination domain; the same predicate guards both
 * whole-field and zoned orders. Sync: the crop ids mirror the cover profiles
 * published in the grain-handling catalog.
 */
export function coverTerminationEligible(
  stand: { readonly cropId: string } | undefined,
): boolean {
  return (
    stand !== undefined && COVER_TERMINATION_CROP_IDS.includes(stand.cropId)
  );
}

// @lat: [[scheduler#Work scheduling#Work orders]]
/**
 * True when a stand may be cleared without erasing bankable value: a failed
 * stand is residue that must be cleared before replanting, and a zone with no
 * stand has nothing to bank. A stand is failed when either its stage or its
 * zone status says so, so legacy zone state carrying only `standStatus` works.
 */
export function terminationAllowedForStand(
  stand:
    | {
        readonly cropId?: string;
        readonly stage?: string;
        readonly deathCause?: string;
        readonly hailDamagePct?: number;
        readonly vernalizationIncluded?: boolean;
        readonly vernalizationHours?: number;
      }
    | undefined,
  standStatus?: string,
): boolean {
  if (stand === undefined) return true;
  if (stand.stage === 'failed' || standStatus === 'failed') return true;
  if (hailReplantRecommendedForStand(stand)) return true;
  // A winter stand diagnosed chilling-short can never joint or head, so the
  // agent may abandon it to cut losses and switch to a spring crop instead of
  // being trapped behind the failed-stand/cover-only termination guard.
  if (
    stand.vernalizationIncluded === true &&
    stand.stage !== 'mature' &&
    !vernalizationSatisfied(
      stand.vernalizationHours,
      WINTER_WHEAT_CHILLING_HOURS,
    )
  ) {
    return true;
  }
  return coverTerminationEligible(stand as { readonly cropId: string });
}

/** Catalog equipment slice that owns published field-work capacity. */
interface CapacityCatalog {
  readonly equipment?: {
    readonly machines: readonly {
      readonly id: string;
      readonly kind?: string;
      readonly working_width_m?: number | null;
      readonly working_speed_kph?: number | null;
      readonly acres_per_hour?: number | null;
      /** Published loader construct sub-tasks; booking derives a default from it. */
      readonly suitableConstructTasks?: readonly string[];
      /** Published loader lift rating; the binding overload gate reads it. */
      readonly ratedLoadT?: number | null;
    }[];
  };
}

/** Books a zone-scoped or fanned-out terminate order (owned by the hub to
 * avoid a hub/leaf import cycle; the split leaf imports the hub primitives). */
function createZonedTerminateWorkOrder(
  state: FarmState,
  input: Record<string, unknown>,
  field: FarmState['fields'][number],
  fieldZones: readonly ZoneLike[],
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const fieldId = field.id;
  const scope = parseZoneScope(
    fieldZones as readonly { id: string; acres: number }[],
    input,
  );
  if (scope.error !== undefined) {
    return zoneScopeRefusal(state, scope.error);
  }
  const lines: ZoneOutcomeLine[] = scope.zoneIds.map((zoneId) => {
    const zone = fieldZones.find((fieldZone) => fieldZone.id === zoneId);
    if (zone === undefined) {
      return {
        zoneId,
        ok: false,
        code: 'ZONE_NOT_FOUND',
        detail: `zone ${zoneId} not found`,
      };
    }
    if (zone.cropStand === undefined) {
      return {
        zoneId,
        ok: false,
        code: 'ZONE_NOT_MATURE',
        detail: `zone ${zoneId} has no standing crop`,
      };
    }
    return { zoneId, ok: true };
  });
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
  const standing = ordered.filter((line) => line.ok).map((line) => line.zoneId);
  const bookedIds = standing.length > 0 ? standing : [...scope.zoneIds];
  const booked = fieldZones.filter((zone) => bookedIds.includes(zone.id));
  const notCover = booked.find((zone) => {
    const stand = zone.cropStand as
      | {
          cropId?: string;
          stage?: string;
          vernalizationIncluded?: boolean;
          vernalizationHours?: number;
        }
      | undefined;
    return !terminationAllowedForStand(stand, zone.standStatus);
  });
  if (notCover !== undefined) {
    return {
      state,
      code: NOT_A_COVER,
      data: {
        fieldId,
        zoneId: notCover.id,
        cropId:
          (notCover.cropStand as { cropId?: string } | undefined)?.cropId ??
          null,
        reason:
          'termination requires a failed stand, a hail-damaged stand at the replant threshold, a chilling-short vernalizing stand, or a bankable cover crop',
      },
    };
  }
  const bookedAcres = booked.reduce((sum, zone) => sum + zone.acres, 0);
  if (!(bookedAcres > 0)) {
    return { state, code: 'NO_CROP', data: { fieldId } };
  }
  const zoneArg =
    booked.length === 1
      ? { zoneId: booked[0]?.id, zoneAcres: booked[0]?.acres }
      : { zones: booked.map((zone) => ({ id: zone.id, acres: zone.acres })) };
  const zonedResidueFate = residueFateArg(input);
  const proposed = createOperationWorkOrder(
    state,
    'terminate_cover',
    { ...input, fieldId, acres: bookedAcres, ...zoneArg },
    {
      kind: 'terminate_crop',
      ...(zonedResidueFate === undefined
        ? {}
        : { residueFate: zonedResidueFate }),
    },
  );
  if (proposed.code !== 'OK') return proposed;
  const result = maybeActivateCropWorkOrder(input, context, proposed);
  if (result.code !== 'OK' && result.code !== 'QUEUED') return result;
  const hetero =
    fieldZones.filter((fieldZone) => fieldZone.cropStand !== undefined).length >
      1 || ordered.some((line) => !line.ok);
  const notice =
    scope.mode === 'whole' && hetero
      ? [mixedFieldNotice(fieldId, 'terminate', ordered)]
      : [];
  return {
    ...result,
    data: {
      ...asRecord(result.data),
      zoneResults: ordered,
      ...(notice.length > 0 ? { notices: notice } : {}),
    },
  };
}

import {
  acresForZoneCreate,
  bindRunnableCropWorkOrder,
  cellMValidationError,
  coveragePolygonFromInput,
  planForZoneRequest,
} from './registry-work-order-zones.ts';
import {
  applySprayLabelChecks,
  checkStandardSprayBlocks,
  checkZoneSprayBlocks,
  labelReasonEnablingTools,
  waterSetbackSprayRefusal,
} from './work-order-label-checks.ts';

// @lat: [[tool-domains#Tool domains#Work-order tools]]
// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
export type { ResolvedZoneRequest } from './registry-work-order-zones.ts';
export { activateOperationWorkOrder };

/**
 * Published working speed used when a catalog implement is resolved but its
 * row carries no `working_speed_kph`. Purpose: keep a caller-supplied
 * `speedKmh` from overriding a catalog-derived field-capacity plan (the baler
 * publishes 1.5 m but no speed). Owner: tools/registry-work-orders.
 * Sync: matches the legacy fallback in `numberArg(input, 'speedKmh', 6)`.
 */
const PUBLISHED_WORK_SPEED_KMH = DEFAULT_IMPLEMENT_WORK_SPEED_KPH;

/**
 * Working speed used when a harvest header row carries no `working_speed_kph`
 * and the order supplies no combine ground speed. Owner: tools/registry-work-orders.
 * Sync: matches the catalog `grain_header_20ft` / `corn_header_8row` speed (8 kph).
 */
const DEFAULT_HEADER_WORK_SPEED_KPH = 8;

/**
 * Bounds for a legacy caller-supplied implement geometry when no catalog row
 * resolves. Purpose: a 10,000 m width or a 0 kph speed cannot mint capacity in
 * one tick. Owner: tools/registry-work-orders; catalog width/speed still win
 * whenever a bound implement publishes them. Sync: defaults stay 6 m / 6 kph;
 * an out-of-band override is clamped and echoed in `ignoredArgs`.
 */
const LEGACY_IMPLEMENT_WIDTH_BAND_M = [0.5, 30] as const;
const LEGACY_WORK_SPEED_BAND_KMH = [1, 20] as const;

/**
 * Field-speed derate per centimetre of subsoiler working depth above the
 * default. Purpose: a deeper shank pass takes longer per acre even though the
 * working width is unchanged. Owner: tools/registry-work-orders; bounded so a
 * 60 cm pass keeps 70 % of the shallow field speed.
 */
const DEEP_TILL_DEPTH_RATE_DERATE_PER_CM = 0.008;
const DEEP_TILL_MIN_DEPTH_RATE_FACTOR = 0.7;

/** Bounded capacity rate factor for a deep-rip working depth. */
function deepTillDepthRateFactor(workingDepthCm: number): number {
  if (!Number.isFinite(workingDepthCm)) return 1;
  const extraCm = Math.max(
    0,
    workingDepthCm - TILL_SETTINGS_DEFAULTS.workingDepthCm,
  );
  return Math.max(
    DEEP_TILL_MIN_DEPTH_RATE_FACTOR,
    Math.min(1, 1 - extraCm * DEEP_TILL_DEPTH_RATE_DERATE_PER_CM),
  );
}

/**
 * Inventory already promised to other open work orders of one effect shape.
 * Purpose: fertilizer, lime and spray bookings share one reservation ledger so
 * two open orders cannot pass on the same stock. Owner: work-order registry;
 * Sync: completed, cancelled and failed orders release their reservation.
 */
export function reservedInventoryQuantity(
  state: FarmState,
  rateFor: (effect: WorkOrderEffectData) => number | null,
): number {
  return state.workOrders.reduce((total, order) => {
    if (
      order.status === 'complete' ||
      order.status === 'cancelled' ||
      order.status === 'failed'
    ) {
      return total;
    }
    const effect = order.effectData;
    if (effect === undefined) return total;
    const rate = rateFor(effect);
    if (rate === null || !Number.isFinite(rate) || rate <= 0) return total;
    return total + Math.round(order.acres * rate);
  }, 0);
}

type StepResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly result: ToolInvocationResult };

function planTillEffect(
  state: FarmState,
  input: Record<string, unknown>,
  trafficOverride: boolean,
): StepResult<WorkOrderEffectData | undefined> {
  const depthRaw =
    input['depthCm'] ?? input['depth_cm'] ?? input['workingDepthCm'];
  const passesRaw =
    input['passes'] ?? input['passCount'] ?? input['pass_count'];
  if (depthRaw === undefined && passesRaw === undefined) {
    return { ok: true, value: undefined };
  }
  const depthCm =
    typeof depthRaw === 'number' && Number.isFinite(depthRaw) ? depthRaw : 10;
  const passes =
    typeof passesRaw === 'number' && Number.isFinite(passesRaw) ? passesRaw : 1;
  if (!(depthCm > 0 && depthCm <= 20)) {
    return {
      ok: false,
      result: {
        state,
        code: 'VALIDATION_ERROR',
        data: { field: 'depthCm', depthCm },
      },
    };
  }
  if (!(Number.isInteger(passes) && passes >= 1 && passes <= 3)) {
    return {
      ok: false,
      result: {
        state,
        code: 'VALIDATION_ERROR',
        data: { field: 'passes', passes },
      },
    };
  }
  return {
    ok: true,
    value: {
      kind: 'till_soil',
      depthCm,
      passes,
      ...(trafficOverride ? { trafficOverride: true as const } : {}),
    },
  };
}

function firstFiniteNumberArg(
  input: Record<string, unknown>,
  ...keys: string[]
): number | undefined {
  for (const key of keys) {
    const value = input[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

/** True when the call carries any deep-rip (subsoiler) setting. */
function hasDeepTillArguments(input: Record<string, unknown>): boolean {
  return [
    'deepDepthCm',
    'deep_depth_cm',
    'deepDepthMm',
    'deep_depth_mm',
    'deepDepthIn',
    'deep_depth_in',
    'shankSpacingCm',
    'shank_spacing_cm',
    'spacingCm',
    'spacing_cm',
  ].some((key) => input[key] !== undefined);
}

function planDeepTillEffect(
  state: FarmState,
  input: Record<string, unknown>,
  trafficOverride: boolean,
): StepResult<WorkOrderEffectData | undefined> {
  const deepDepthMm = firstFiniteNumberArg(
    input,
    'deepDepthMm',
    'deep_depth_mm',
  );
  const deepDepthIn = firstFiniteNumberArg(
    input,
    'deepDepthIn',
    'deep_depth_in',
  );
  const deepDepthCm = firstFiniteNumberArg(
    input,
    'deepDepthCm',
    'deep_depth_cm',
  );
  const spacingCm = firstFiniteNumberArg(
    input,
    'shankSpacingCm',
    'shank_spacing_cm',
    'spacingCm',
    'spacing_cm',
  );
  if (
    deepDepthCm !== undefined ||
    spacingCm !== undefined ||
    deepDepthMm !== undefined ||
    deepDepthIn !== undefined
  ) {
    const workingDepthCm =
      deepDepthCm ??
      (deepDepthMm === undefined ? undefined : deepDepthMm / 10) ??
      (deepDepthIn === undefined ? undefined : deepDepthIn * 2.54) ??
      TILL_SETTINGS_DEFAULTS.workingDepthCm;
    const shankSpacingCm = spacingCm ?? TILL_SETTINGS_DEFAULTS.shankSpacingCm;
    const bounds = MACHINE_PHYSICS_BOUNDS;
    if (
      workingDepthCm < bounds.minTillDepthCm ||
      workingDepthCm > bounds.maxTillDepthCm ||
      shankSpacingCm < bounds.minShankSpacingCm ||
      shankSpacingCm > bounds.maxShankSpacingCm
    ) {
      return {
        ok: false,
        result: {
          state,
          code: 'INVALID_TILL_SETTINGS',
          data: {
            workingDepthCm,
            shankSpacingCm,
            bounds: {
              minDepthCm: bounds.minTillDepthCm,
              maxDepthCm: bounds.maxTillDepthCm,
              minSpacingCm: bounds.minShankSpacingCm,
              maxSpacingCm: bounds.maxShankSpacingCm,
            },
          },
        },
      };
    }
    return {
      ok: true,
      value: {
        kind: 'deep_till',
        workingDepthCm,
        shankSpacingCm,
        passes: TILL_SETTINGS_DEFAULTS.passes,
        ...(trafficOverride ? { trafficOverride: true as const } : {}),
      },
    };
  }
  return { ok: true, value: undefined };
}

type CapacityMachineRow = NonNullable<
  CapacityCatalog['equipment']
>['machines'][number];

function boundedNumber(
  value: number,
  band: readonly [number, number],
  fallback: number,
): number {
  return Number.isFinite(value)
    ? Math.min(band[1], Math.max(band[0], value))
    : fallback;
}

interface OperationCapacityPlan {
  readonly plan: ReturnType<typeof planForZoneRequest>['plan'];
  readonly cellM: ReturnType<typeof planForZoneRequest>['cellM'];
  readonly capacityRow: CapacityMachineRow | undefined;
  readonly requestedWidth: number;
  readonly requestedWidthRaw: number;
  readonly requestedSpeed: number;
  readonly requestedSpeedRaw: number;
}

function planOperationCapacity(
  state: FarmState,
  operation: string,
  input: Record<string, unknown>,
  field: FarmState['fields'][number],
  effectData: WorkOrderEffectData | undefined,
  zoneRequest: ReturnType<typeof acresForZoneCreate>,
  capacityCatalog?: CapacityCatalog,
): OperationCapacityPlan {
  const catalogRows = capacityCatalog?.equipment?.machines;
  const attachmentArg = stringArgAny(
    input,
    'attachmentId',
    'attachment_id',
    'implementId',
    'implement_id',
  );
  const machineArg = stringArgAny(input, 'machineId', 'machine_id');
  const ownedAttachment =
    attachmentArg.length > 0
      ? state.machinery.machines.find(
          (candidate) =>
            candidate.machineId === attachmentArg ||
            candidate.equipmentId === attachmentArg,
        )
      : undefined;
  const ownedMachine =
    machineArg.length > 0
      ? state.machinery.machines.find(
          (candidate) => candidate.machineId === machineArg,
        )
      : undefined;
  const sprayerId =
    effectData?.kind === 'spray_field'
      ? effectData.sprayerMachineId
      : undefined;
  const ownedSprayer = sprayerId
    ? state.machinery.machines.find(
        (candidate) =>
          candidate.machineId === sprayerId ||
          candidate.equipmentId === sprayerId,
      )
    : undefined;
  // A lime order's stamped spreader owns the published working width (12.2 m),
  // so its catalog row must be considered alongside a caller attachment.
  const limeSpreaderId =
    effectData?.kind === 'lime_soil' ? effectData.spreaderId : undefined;
  const ownedLimeSpreader = limeSpreaderId
    ? state.machinery.machines.find(
        (candidate) =>
          candidate.machineId === limeSpreaderId ||
          candidate.equipmentId === limeSpreaderId,
      )
    : undefined;
  const implementIds = [
    ownedSprayer?.equipmentId,
    sprayerId,
    ownedLimeSpreader?.equipmentId,
    limeSpreaderId,
    ownedAttachment?.equipmentId,
    attachmentArg,
    ownedMachine?.attachmentId,
    ownedMachine?.configure?.attachmentId,
    ownedMachine?.equipmentId,
  ].filter((id): id is string => typeof id === 'string' && id.length > 0);
  const implementRow = catalogRows
    ?.map((row) => (implementIds.includes(row.id) ? row : undefined))
    .find(
      (row) =>
        row !== undefined &&
        ((typeof row.acres_per_hour === 'number' &&
          Number.isFinite(row.acres_per_hour) &&
          row.acres_per_hour > 0) ||
          (typeof row.working_width_m === 'number' &&
            Number.isFinite(row.working_width_m) &&
            row.working_width_m > 0)),
    );
  const requestedWidthRaw = numberArg(input, 'implementWidthM', 6);
  const requestedSpeedRaw = numberArg(input, 'speedKmh', 6);
  const requestedWidth = boundedNumber(
    requestedWidthRaw,
    LEGACY_IMPLEMENT_WIDTH_BAND_M,
    6,
  );
  const requestedSpeed = boundedNumber(
    requestedSpeedRaw,
    LEGACY_WORK_SPEED_BAND_KMH,
    6,
  );
  const headerEquipmentId =
    operation === 'harvest'
      ? stringArgAny(input, 'headerId', 'header_id', 'header') ||
        ownedMachine?.headerId ||
        ownedMachine?.configure?.headerId ||
        (effectData?.kind === 'harvest_crop' ? effectData.headerId : undefined)
      : undefined;
  // Only an owned fleet header earns the catalog width/speed row: a caller
  // naming a header it never bought must not inherit the 6.1 m / 8 kph
  // capacity (CH-01).
  const ownedHeaderEquipmentId =
    headerEquipmentId === undefined
      ? undefined
      : state.machinery.machines.find(
          (candidate) =>
            candidate.machineId === headerEquipmentId ||
            candidate.equipmentId === headerEquipmentId,
        )?.equipmentId;
  const headerRow =
    ownedHeaderEquipmentId === undefined
      ? undefined
      : catalogRows?.find(
          (row) =>
            row.id === ownedHeaderEquipmentId &&
            (row.kind === 'header' ||
              (typeof row.working_width_m === 'number' &&
                row.working_width_m > 0)),
        );
  const capacityRow = headerRow ?? implementRow;
  // A combine's ground-speed setting is the live work-rate control: it
  // scales the harvest capacity plan (faster = fewer field hours) and is
  // priced as extra rotor loss at settlement.
  const combineGroundSpeedKph =
    operation === 'harvest'
      ? ((effectData?.kind === 'harvest_crop'
          ? effectData.groundSpeedKph
          : undefined) ?? ownedMachine?.combineSettings?.groundSpeedKph)
      : undefined;
  const implement = {
    implementWidthM:
      typeof capacityRow?.working_width_m === 'number' &&
      Number.isFinite(capacityRow.working_width_m) &&
      capacityRow.working_width_m > 0
        ? capacityRow.working_width_m
        : requestedWidth,
    speedKmh:
      typeof combineGroundSpeedKph === 'number' &&
      Number.isFinite(combineGroundSpeedKph) &&
      combineGroundSpeedKph > 0
        ? combineGroundSpeedKph
        : headerRow !== undefined
          ? typeof headerRow.working_speed_kph === 'number' &&
            Number.isFinite(headerRow.working_speed_kph) &&
            headerRow.working_speed_kph > 0
            ? headerRow.working_speed_kph
            : DEFAULT_HEADER_WORK_SPEED_KPH
          : typeof implementRow?.working_speed_kph === 'number' &&
              Number.isFinite(implementRow.working_speed_kph) &&
              implementRow.working_speed_kph > 0
            ? implementRow.working_speed_kph
            : implementRow === undefined
              ? requestedSpeed
              : PUBLISHED_WORK_SPEED_KMH,
    baseEfficiency: IMPLEMENT_BASE_EFFICIENCY,
  };
  const planned = planForZoneRequest(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    zoneRequest,
    implement,
    input,
    field.gridRef?.cellM,
  );
  const catalogAcresPerHour =
    headerRow === undefined ? implementRow?.acres_per_hour : undefined;
  const publishedRate =
    typeof catalogAcresPerHour === 'number' &&
    Number.isFinite(catalogAcresPerHour) &&
    catalogAcresPerHour > 0
      ? catalogAcresPerHour
      : undefined;
  const basePlan =
    publishedRate === undefined
      ? planned.plan
      : { ...planned.plan, areaRateAcH: publishedRate };
  // A deeper subsoiler pass runs slower across the field, so the working depth
  // derates the plan rate (width stays authoritative). A shallow or non-deep
  // order leaves the rate untouched.
  const depthRateFactor =
    effectData?.kind === 'deep_till'
      ? deepTillDepthRateFactor(effectData.workingDepthCm)
      : 1;
  const plan =
    depthRateFactor === 1
      ? basePlan
      : {
          ...basePlan,
          fieldEfficiency: basePlan.fieldEfficiency * depthRateFactor,
          areaRateHaH: basePlan.areaRateHaH * depthRateFactor,
          areaRateAcH: basePlan.areaRateAcH * depthRateFactor,
          timeHours: basePlan.timeHours / depthRateFactor,
        };
  return {
    plan,
    cellM: planned.cellM,
    capacityRow,
    requestedWidth,
    requestedWidthRaw,
    requestedSpeed,
    requestedSpeedRaw,
  };
}

interface OperationSeams {
  readonly configuredAttachmentId?: string;
  readonly configuredHeaderId?: string;
  readonly reiAcknowledgedBy?: string;
  readonly resolvedWeedTool?: 'hoe' | 'weeder' | 'hand';
}

function resolveOperationSeams(
  state: FarmState,
  operation: string,
  input: Record<string, unknown>,
  effectData: WorkOrderEffectData | undefined,
): StepResult<OperationSeams> {
  let configuredAttachmentId: string | undefined;
  let resolvedWeedTool: 'hoe' | 'weeder' | 'hand' | undefined;
  let configuredHeaderId: string | undefined;
  let reiAcknowledgedBy: string | undefined;
  if (operation === 'weed') {
    const rawTool = stringArgAny(input, 'tool', 'implementId', 'implement_id');
    if (rawTool.toLowerCase() === 'hand') {
      configuredAttachmentId = 'hand';
      resolvedWeedTool = 'hand';
    } else if (rawTool.length > 0) {
      const ownedMachine = state.machinery.machines.find(
        (candidate) =>
          candidate.machineId === rawTool || candidate.equipmentId === rawTool,
      );
      const requestedTool = rawTool.toLowerCase();
      const requestedKind =
        requestedTool === 'hoe' || requestedTool === 'row_hoe'
          ? 'hoe'
          : requestedTool === 'weeder' || requestedTool === 'mechanical_weeder'
            ? 'weeder'
            : undefined;
      const matchingImplement =
        ownedMachine ??
        (requestedKind === undefined
          ? undefined
          : state.machinery.machines.find((candidate) => {
              const equipmentId = candidate.equipmentId?.toLowerCase() ?? '';
              return requestedKind === 'hoe'
                ? equipmentId.includes('hoe') && !equipmentId.includes('weeder')
                : equipmentId.includes('weeder');
            }));
      if (matchingImplement === undefined) {
        return {
          ok: false,
          result: {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              tool: rawTool,
              ownedImplements: [
                ...new Set(
                  state.machinery.machines
                    .map((candidate) => candidate.equipmentId)
                    .filter((id): id is string => id !== undefined),
                ),
              ],
              enablingTool: 'get_machinery_status',
            },
          },
        };
      }
      configuredAttachmentId =
        ownedMachine === undefined
          ? (matchingImplement.equipmentId ?? matchingImplement.machineId)
          : rawTool;
      const equipmentId = matchingImplement.equipmentId?.toLowerCase() ?? '';
      resolvedWeedTool =
        equipmentId.includes('hoe') && !equipmentId.includes('weeder')
          ? 'hoe'
          : 'weeder';
    }
  }
  if (operation === 'harvest') {
    const rawHeader = stringArgAny(input, 'headerId', 'header_id', 'header');
    if (rawHeader.length > 0) configuredHeaderId = rawHeader;
    if (
      effectData?.kind === 'harvest_crop' &&
      effectData.headerId !== undefined
    ) {
      configuredHeaderId = effectData.headerId;
    }
    const operatorId = stringArgAny(
      input,
      'operatorId',
      'operator',
      'operator_id',
    );
    if (
      effectData?.kind === 'harvest_crop' &&
      isFlowerCropId(effectData.cropId) &&
      operatorId === 'W-owner'
    ) {
      configuredAttachmentId = 'hand';
    }
  }
  const rawReiAck = stringArgAny(
    input,
    'reiAcknowledgedBy',
    'rei_acknowledged_by',
  );
  if (rawReiAck.length > 0) reiAcknowledgedBy = rawReiAck;
  return {
    ok: true,
    value: {
      ...(configuredAttachmentId === undefined
        ? {}
        : { configuredAttachmentId }),
      ...(configuredHeaderId === undefined ? {} : { configuredHeaderId }),
      ...(reiAcknowledgedBy === undefined ? {} : { reiAcknowledgedBy }),
      ...(resolvedWeedTool === undefined ? {} : { resolvedWeedTool }),
    },
  };
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Equipment cross-cutting behavior]]
/** Initializes operation work order from the supplied inputs, applying required defaults. */
export function createOperationWorkOrder(
  state: FarmState,
  operation: string,
  args: unknown,
  effectData?: WorkOrderEffectData,
  capacityCatalog?: CapacityCatalog,
): ToolInvocationResult {
  const input = asRecord(args);
  const trafficOverride = input['trafficOverride'] === true;
  // A non-executable vocabulary operation (milking, herd_work, storage) must be
  // refused before the field lookup: a herd-bound milking has no field, and a
  // missing field must not mask the actionable "use the dedicated tool" hint.
  if (!WORK_ORDER_OPERATIONS.includes(operation as never)) {
    return { state, code: 'VALIDATION_ERROR', data: { operation } };
  }
  const nonExecutableEnablingTool =
    NON_EXECUTABLE_WORK_ORDER_OPERATIONS[operation as never];
  if (nonExecutableEnablingTool !== undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        operation,
        reason:
          'operation is not executable as a generic work order; use its dedicated tool',
        enablingTool: nonExecutableEnablingTool,
      },
    };
  }
  const sprayStandingPricingEnabled = sprayStandingPricingEnabledFor(
    state.runConfig,
  );
  const sprayStandingMultiplier =
    operation === 'spray' && sprayStandingPricingEnabled
      ? pricedSprayStandingMultiplier(state)
      : undefined;
  let fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const structureId =
    operation === 'construct'
      ? stringArgAny(input, 'structureId', 'structure_id')
      : '';
  const assetId =
    operation === 'construct' ? stringArgAny(input, 'assetId', 'asset_id') : '';
  const callerConditionGain = numberArg(input, 'conditionGain', 0);
  const ignoredConditionGain =
    input['conditionGain'] !== undefined &&
    callerConditionGain !== CONSTRUCT_CONDITION_GAIN_PCT;
  const ignoredConstructArgs: string[] = [];
  let constructActualLoadT: number | undefined;
  let constructEffect: WorkOrderEffectData | undefined;
  if (assetId.length > 0) {
    const asset = state.extendedSystems?.infrastructure?.assets.find(
      (item) => item.id === assetId,
    );
    if (asset === undefined) {
      return { state, code: 'UNKNOWN_ASSET', data: { assetId } };
    }
    if (fieldId.length === 0) {
      fieldId =
        asset.fieldId ??
        state.fields.find((item) => item.trafficable)?.id ??
        state.fields[0]?.id ??
        '';
    }
    constructEffect = {
      kind: 'construct_infrastructure',
      assetId,
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
    };
  }
  if (structureId.length > 0) {
    const structure = state.structures.find((item) => item.id === structureId);
    if (structure === undefined) {
      return { state, code: 'UNKNOWN_STRUCTURE', data: { structureId } };
    }
    if (fieldId.length === 0) {
      fieldId =
        state.fields.find((item) => item.trafficable)?.id ??
        state.fields[0]?.id ??
        '';
    }
    const requiredAttachmentId =
      stringArgAny(input, 'requiredAttachmentId', 'required_attachment_id') ||
      undefined;
    const attachmentKind =
      stringArgAny(input, 'attachmentKind', 'attachment_kind') || undefined;
    // Loader construct booking: read the sub-task, the scoped attachment and
    // the booked load so the binding-time suitability/overload gate is live on
    // the public path instead of only when a direct engine caller stamps them.
    const callerSubTaskRaw = stringArgAny(input, 'subTask', 'sub_task');
    const callerSubTask =
      callerSubTaskRaw.length > 0 &&
      (CONSTRUCT_SUB_TASKS as readonly string[]).includes(callerSubTaskRaw)
        ? (callerSubTaskRaw as ConstructSubTask)
        : undefined;
    if (callerSubTaskRaw.length > 0 && callerSubTask === undefined) {
      ignoredConstructArgs.push('subTask');
    }
    const constructAttachmentId =
      stringArgAny(input, 'attachmentId', 'attachment_id') || undefined;
    const loadRaw = input['actualLoadT'] ?? input['actual_load_t'];
    const callerActualLoadT =
      typeof loadRaw === 'number' && Number.isFinite(loadRaw) && loadRaw >= 0
        ? Math.min(1_000, loadRaw)
        : undefined;
    if (loadRaw !== undefined && callerActualLoadT === undefined) {
      ignoredConstructArgs.push('actualLoadT');
    }
    constructActualLoadT = callerActualLoadT;
    // No sub-task supplied: derive one from the attached catalog row's
    // published `suitableConstructTasks` so a scoped attachment still prices
    // its own construct suitability instead of silently skipping the gate.
    let derivedSubTask: ConstructSubTask | undefined;
    if (callerSubTask === undefined && constructAttachmentId !== undefined) {
      const ownedAttachment = state.machinery.machines.find(
        (candidate) =>
          candidate.machineId === constructAttachmentId ||
          candidate.equipmentId === constructAttachmentId,
      );
      const catalogAttachmentId =
        ownedAttachment?.equipmentId ?? constructAttachmentId;
      const attachmentRow = capacityCatalog?.equipment?.machines.find(
        (entry) => entry.id === catalogAttachmentId,
      );
      const derived = attachmentRow?.suitableConstructTasks?.[0];
      derivedSubTask =
        derived !== undefined &&
        (CONSTRUCT_SUB_TASKS as readonly string[]).includes(derived)
          ? (derived as ConstructSubTask)
          : undefined;
    }
    const resolvedSubTask = callerSubTask ?? derivedSubTask;
    if (
      requiredAttachmentId !== undefined &&
      !state.machinery.machines.some(
        (candidate) =>
          candidate.machineId === requiredAttachmentId ||
          candidate.equipmentId === requiredAttachmentId,
      )
    ) {
      return {
        state,
        code: 'UNKNOWN_MACHINE',
        data: {
          requiredAttachmentId,
          reason: 'required attachment is not owned by the farm',
          enablingTool: 'configure_machine',
        },
      };
    }
    constructEffect = {
      kind: 'construct_structure',
      structureId,
      // Published construction gain, never the caller's number: a single job
      // must not be able to restore a structure by more than 10 points. The
      // final value is re-priced from the worked acres once the zone scope is
      // resolved below.
      conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
      ...(requiredAttachmentId === undefined ? {} : { requiredAttachmentId }),
      ...(attachmentKind === undefined ? {} : { attachmentKind }),
      ...(resolvedSubTask === undefined ? {} : { subTask: resolvedSubTask }),
      ...(constructAttachmentId === undefined
        ? {}
        : { attachmentId: constructAttachmentId }),
    };
  }
  if (
    operation === 'construct' &&
    structureId.length === 0 &&
    assetId.length === 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'construct requires a structureId or assetId' },
    };
  }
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
  // A field reserved by a fish pond cannot carry a crop work order: refuse
  // before booking and name the pond read that explains why.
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
  // A failed access asset blocks field work; refuse the booking with the gate
  // code instead of accepting an order the scheduler can never dispatch. A
  // `construct` order bound to the failed infrastructure asset is the repair
  // path itself and stays bookable.
  if (constructEffect?.kind !== 'construct_infrastructure') {
    const infraGate = infrastructureFieldGate(state, fieldId);
    if (infraGate.blocked) {
      return {
        state,
        code: infraGate.code,
        data: {
          fieldId,
          ...infraGate.data,
          reason: `field blocked by ${infraGate.data.failedKinds.join(', ')} asset(s) ${infraGate.data.failedAssetIds.join(', ')} (${infraGate.data.scope})`,
        },
      };
    }
  }
  const pendingForageCut = state.workOrders.find(
    (candidate) =>
      candidate.fieldId === field.id &&
      candidate.operation === 'mow_forage' &&
      candidate.effectData?.kind === 'forage_field' &&
      candidate.status !== 'complete' &&
      candidate.status !== 'cancelled' &&
      candidate.status !== 'failed',
  );
  if (
    operation === 'harvest' &&
    field.cropStand !== undefined &&
    (pendingForageCut !== undefined ||
      forageFieldCutThisYear(
        state,
        field.id,
        field.cropStand.cropId,
        state.clock.yearIndex,
      ))
  ) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        fieldId,
        cropId: field.cropStand.cropId,
        reason:
          pendingForageCut === undefined
            ? 'this crop stand was already cut for forage this crop-year'
            : 'a forage cut is already scheduled for this field',
        enablingTool: 'manage_forage',
        ...(pendingForageCut === undefined
          ? {}
          : { workOrderId: pendingForageCut.id }),
      },
    };
  }
  // A pass below the crop's published stone ceiling has no stone to remove and
  // still tramples a young stand, so refuse it before an order is committed.
  if (operation === 'stone_pick') {
    const ceiling = stoneCeilingByCrop(representativeFieldStand(field)?.cropId);
    const stoneLoad = field.stoneLoad ?? 0;
    if (stoneLoad <= ceiling) {
      return {
        state,
        code: 'BELOW_STONE_CEILING',
        data: { fieldId, stoneLoad: field.stoneLoad ?? null, ceiling },
      };
    }
  }
  if (field.energyUse !== undefined) {
    return { state, code: 'FIELD_IS_ENERGY_SITE', data: { fieldId } };
  }
  if (
    operation === 'till' &&
    tillageSystemForbids(field, 'till') &&
    !hasDeepTillArguments(input)
  ) {
    return {
      state,
      code: 'TILLAGE_SYSTEM_CONFLICT',
      data: {
        fieldId,
        tillageSystem: field.tillageSystem ?? 'conventional',
        reason: tillageConflictReason(field, 'till'),
      },
    };
  }
  // Cultivation settings are state-derived work-order effects, not free-form
  // labels: an out-of-band depth or pass count is rejected before the order is
  // appended so no agent can claim a seedbed the engine will not settle.
  let tillEffect: WorkOrderEffectData | undefined;
  if (operation === 'till') {
    const tillPlan = planTillEffect(state, input, trafficOverride);
    if (!tillPlan.ok) return tillPlan.result;
    tillEffect = tillPlan.value;
  }
  const adviceCurrent = {
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  };
  const adviceSignalRef = stringArgAny(input, 'signalRef');
  const adviceSignal =
    adviceSignalRef.length > 0
      ? adviceSaleDecision(state, adviceSignalRef, adviceCurrent)
      : null;
  if (adviceSignal !== null && !adviceSignal.ok) {
    return {
      state,
      code: adviceSignal.code,
      data: {
        fieldId,
        signalRef: adviceSignalRef,
        reason: adviceSignal.reason,
        enablingTool: 'get_advice',
        ...(adviceSignal.pendingRequest === undefined
          ? {}
          : {
              sourceId: adviceSignal.pendingRequest.sourceId,
              topic: adviceSignal.pendingRequest.topic,
              requestedAt: adviceSignal.pendingRequest.requestedAt,
              dueAt: adviceSignal.pendingRequest.dueAt,
              pending: true,
            }),
      },
    };
  }
  const weatherSignal =
    adviceSignal?.ok === true &&
    (adviceSignal.signal.topic === 'storm' ||
      adviceSignal.signal.topic === 'heat' ||
      adviceSignal.signal.topic === 'cold' ||
      adviceSignal.signal.topic === 'frost')
      ? adviceSignal.signal
      : undefined;
  const adviceSignalView =
    weatherSignal === undefined
      ? undefined
      : {
          signalRef: weatherSignal.signalRef,
          topic: weatherSignal.topic,
          value: weatherSignal.observation.value,
          expiresAt: weatherSignal.expiresAt ?? {
            yearIndex: weatherSignal.expiresYearIndex,
            day: weatherSignal.expiresDay,
          },
          signalExpiry: weatherSignal.signalExpiry ?? {
            yearIndex: weatherSignal.expiresYearIndex,
            day: weatherSignal.expiresDay,
          },
          capBps: Math.min(
            ADVICE_SALE_PRICE_CAP_MAX_BPS,
            Math.max(0, weatherSignal.capBps ?? ADVICE_SALE_PRICE_CAP_BPS),
          ),
          accuracy:
            weatherSignal.accuracy ?? weatherSignal.observation.accuracy,
          standingEffect: 'advice-error-band' as const,
          advisoryOnly: false,
          heatRisk:
            weatherSignal.topic === 'heat' &&
            weatherSignal.observation.value >= ADVICE_HEAT_TRIGGER_C,
        };
  // Every fresh delivered weather signal is decision-usable, not only the
  // caller-supplied ref: a frost/heat/cold/storm read bought today gates work
  // even when the caller omits signalRef.
  const deliveredRefs = Object.keys(
    state.extendedSystems?.infoNetwork?.deliveredSignals ?? {},
  );
  const decisionRefs = Array.from(
    new Set([
      ...deliveredRefs,
      ...(adviceSignalRef.length > 0 ? [adviceSignalRef] : []),
    ]),
  );
  const weatherDecisionSignals = decisionRefs
    .map((ref) => adviceSaleDecision(state, ref, adviceCurrent))
    .flatMap((resolution) => (resolution.ok ? [resolution.signal] : []));
  // PW-H3: storm is a binary engine event. Gate on the persisted categorical
  // ground truth when the delivered signal carries it; otherwise on the rounded
  // observation (the grounded truth is exactly 0 or 1 and the noise is
  // fidelity-scaled). The noisy value stays in `adviceSignalView` for
  // disclosure only, never as the binary verdict.
  // PW-20: a `storm: true` signal describes the cached window of its observed
  // day, so it gates only on that same day instead of blocking for its full
  // three-day signal freshness.
  const stormSignal = weatherDecisionSignals.find((signal) => {
    if (signal.topic !== 'storm') return false;
    if (
      signal.observedAt.yearIndex !== state.clock.yearIndex ||
      signal.observedAt.day !== state.clock.day
    ) {
      return false;
    }
    const topicData =
      'topicData' in signal
        ? (signal.topicData as { storm?: unknown } | undefined)
        : undefined;
    return typeof topicData?.storm === 'boolean'
      ? topicData.storm
      : Math.round(signal.observation.value) >= 1;
  });
  if (stormSignal !== undefined) {
    return {
      state,
      code: 'LIGHTNING_WINDOW',
      data: {
        fieldId,
        signalRef: stormSignal.signalRef,
        sourceId: stormSignal.sourceId,
        day: stormSignal.observedAt.day,
        enablingTool: 'get_advice',
      },
    };
  }
  // PW-01: the heat read gates outdoor operations (harvest, spray, plant) at
  // or above the published trigger, so a hot forecast changes the work
  // decision instead of only a displayed index.
  if (
    operation === 'harvest' ||
    operation === 'spray' ||
    operation === 'plant'
  ) {
    const heatSignal = weatherDecisionSignals.find(
      (signal) =>
        signal.topic === 'heat' &&
        signal.observation.value >= ADVICE_HEAT_TRIGGER_C,
    );
    if (heatSignal !== undefined) {
      return {
        state,
        code: 'HEAT_RISK',
        data: {
          fieldId,
          operation,
          signalRef: heatSignal.signalRef,
          sourceId: heatSignal.sourceId,
          value: heatSignal.observation.value,
          thresholdC: ADVICE_HEAT_TRIGGER_C,
          enablingTool: 'get_advice',
        },
      };
    }
  }
  // PW-01: the cold read gates a frost-tender harvest when the reported minimum
  // is at or below the published cold threshold.
  if (operation === 'harvest') {
    const harvestCropId =
      field.cropStand?.cropId ?? field.perennialBlock?.cropId ?? '';
    if (isFrostTenderCrop(harvestCropId)) {
      const coldSignal = weatherDecisionSignals.find(
        (signal) =>
          signal.topic === 'cold' &&
          signal.observation.value <= ADVICE_COLD_TRIGGER_C,
      );
      if (coldSignal !== undefined) {
        return {
          state,
          code: 'COLD_RISK',
          data: {
            fieldId,
            cropId: harvestCropId,
            signalRef: coldSignal.signalRef,
            sourceId: coldSignal.sourceId,
            value: coldSignal.observation.value,
            thresholdC: ADVICE_COLD_TRIGGER_C,
            enablingTool: 'get_advice',
          },
        };
      }
    }
  }
  const bookingFloodActive = isEventActive(
    state.events,
    'flood',
    state.clock.ticks,
  );
  const bookingFieldWorkable = fieldWorkable(
    field,
    state.clock.day,
    bookingFloodActive,
  );
  if (trafficOverride && !bookingFieldWorkable) {
    const requestedMachineId = stringArgAny(input, 'machineId', 'machine_id');
    const equipped = (() => {
      if (requestedMachineId.length > 0) {
        const machine = state.machinery.machines.find(
          (candidate) =>
            candidate.machineId === requestedMachineId ||
            candidate.equipmentId === requestedMachineId,
        );
        return machine !== undefined && hasLowGroundPressureTyres(machine);
      }
      return state.machinery.machines.some((machine) =>
        hasLowGroundPressureTyres(machine),
      );
    })();
    if (!equipped) {
      return {
        state,
        code: 'PRECONDITION_FAILED',
        data: {
          fieldId,
          operation,
          code: 'TRAFFIC_OVERRIDE_NOT_EQUIPPED',
          reason:
            'trafficOverride requires a machine configured for low-ground-pressure tyres',
          enablingTool: 'configure_machine',
          argument: 'tyrePressureKpa',
          maxTyrePressureKpa: LOW_GROUND_PRESSURE_MAX_TYRE_KPA,
          ...(requestedMachineId.length > 0
            ? { machineId: requestedMachineId }
            : {}),
          ignoredArgs: ['trafficOverride'],
        },
      };
    }
  }
  const windowGate = workWindowGateForOrder(
    state,
    operation,
    trafficOverride || bookingFieldWorkable,
    {
      activeEvents: state.events,
      completedTick: state.clock.ticks,
      trafficEnablingTool: trafficabilityEnablingTool(field),
    },
  );
  if (windowGate.code !== 'OK') {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        fieldId,
        operation,
        code: WORK_WINDOW_CLOSED,
        reason: windowGate.code,
        day: windowGate.day,
        restartDelayHours: windowGate.restartDelayHours,
        enablingTool: windowGate.enablingTool,
      },
    };
  }
  if (operation === 'harvest') {
    // PW-H1: the frost verdict consumes the persisted, fidelity-scaled
    // delivered decision through `adviceSaleDecision`, never the raw forecast
    // point from a provisional active-advice-read scan. Every retained
    // delivered signal is checked (plus the caller's ref) so omitting a
    // signalRef cannot skip the gate; `frostHarvestGate` stays the sole verdict
    // authority and the gated value is the one disclosed in `adviceSignalView`.
    const frostDecision = decisionRefs
      .map((ref) => adviceSaleDecision(state, ref, adviceCurrent))
      .find(
        (resolution) =>
          resolution.ok &&
          resolution.signal.topic === 'frost' &&
          frostHarvestGate({
            cropId: field.cropStand?.cropId ?? '',
            // The delivered signal is a regional observation; layer the field's
            // own pocket/elevation offset so a cold pocket gates under the same
            // sky, and subtract the published error band so a weaker advisor
            // standing (wider band) gates conservatively.
            forecastMinC:
              resolution.signal.observation.value +
              frostPocketOffsetForProfile(fieldWeatherProfileForField(field)) -
              Math.max(0, resolution.signal.observation.errorBand),
            protectedBufferC: frostBufferC(field),
          }).gated,
      );
    if (frostDecision !== undefined && frostDecision.ok) {
      return {
        state,
        code: 'FROST_RISK',
        data: {
          fieldId,
          day: frostDecision.signal.observedAt.day,
          signalRef: frostDecision.signal.signalRef,
          sourceId: frostDecision.signal.sourceId,
          enablingTool: 'get_advice',
        },
      };
    }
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
  if (operation === 'irrigate_run' && effectData === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: 'irrigation requires irrigate_field with a depth (mm)',
        enablingTool: 'irrigate_field',
      },
    };
  }
  // A generic bale_forage order has no standing-windrow context and would
  // complete with fuel/wear but no lot. Require the forage_field plan that
  // only manage_forage supplies, so the enabling tool is mandatory.
  if (operation === 'bale_forage' && effectData?.kind !== 'forage_field') {
    return {
      state,
      code: 'ENABLING_TOOL_REQUIRED',
      data: {
        operation,
        enablingTool: 'manage_forage',
        reason: 'bale_forage requires a forage_field plan from manage_forage',
      },
    };
  }
  if (
    (operation === 'fertilize' &&
      effectData?.kind !== 'fertilize_soil' &&
      effectData?.kind !== 'lime_soil' &&
      effectData?.kind !== 'manure_soil') ||
    ((effectData?.kind === 'fertilize_soil' ||
      effectData?.kind === 'lime_soil' ||
      effectData?.kind === 'manure_soil') &&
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
  // REALISM (work-order coverage): zoneId/zones[] scope the order; legacy `acres` is
  // untouched when no zone keys are present.
  const zoneRequest = acresForZoneCreate(field, input);
  if (zoneRequest.error !== undefined) {
    return zoneScopeRefusal(state, zoneRequest.error);
  }
  const acres = zoneRequest.acres;
  if (constructEffect?.kind === 'construct_structure') {
    constructEffect = {
      ...constructEffect,
      conditionGain: structureConstructConditionGainPct(acres),
    };
  }
  if (acres <= 0 || acres > field.acres) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  // Coverage resolution and polygon inputs are zone-scoped. Reject invalid
  // values instead of silently coercing them to the default resolution.
  const cellMError = cellMValidationError(input);
  if (cellMError !== undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'cellM', reason: cellMError },
    };
  }
  const coveragePolygon = coveragePolygonFromInput(input);
  if (coveragePolygon.error !== undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'coveragePolygon', reason: coveragePolygon.error },
    };
  }
  const zoneScoped =
    zoneRequest.zoneId !== undefined || zoneRequest.zones !== undefined;
  if (
    !zoneScoped &&
    (input['cellM'] !== undefined ||
      input['cell_m'] !== undefined ||
      coveragePolygon.polygon !== undefined)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'cellM',
        reason: 'cellM and coveragePolygon require zoneId or zones',
      },
    };
  }
  // Deep-rip settings are a physical seam, not pricing: validate shank reach
  // and spacing before an order can claim a deep pass. Distinct argument names
  // keep this deep seam independent of the shallow seedbed `till_soil` plan.
  // Orders without deep arguments keep their prior (undifferentiated) relief.
  let deepTillEffect: WorkOrderEffectData | undefined;
  if (operation === 'till' && effectData === undefined) {
    const deepTillPlan = planDeepTillEffect(state, input, trafficOverride);
    if (!deepTillPlan.ok) return deepTillPlan.result;
    deepTillEffect = deepTillPlan.value;
  }
  // Published catalog capacity is authoritative: a bound implement's width,
  // speed and acres/hour govern the order instead of caller geometry. Legacy
  // callers with no catalog keep the 6 m / 6 kph / 0.8 default plan byte-for-byte.
  const {
    plan: plannedOperation,
    cellM,
    capacityRow,
    requestedWidth,
    requestedWidthRaw,
    requestedSpeed,
    requestedSpeedRaw,
  } = planOperationCapacity(
    state,
    operation,
    input,
    field,
    deepTillEffect ?? effectData,
    zoneRequest,
    capacityCatalog,
  );
  const seams = resolveOperationSeams(state, operation, input, effectData);
  if (!seams.ok) return seams.result;
  const {
    configuredAttachmentId,
    resolvedWeedTool,
    configuredHeaderId,
    reiAcknowledgedBy,
  } = seams.value;
  if (operation === 'weed') {
    // Booking-time weed-tool gate: fail closed before an order is queued so an
    // invalid hoe/large-weed pass is refused non-destructively rather than
    // damaging the stand at completion. Mirrors the completion-time
    // `weedToolDecision` and the activation gate.
    const bookingMachineId = stringArgAny(input, 'machineId', 'machine_id');
    const bookingAttachmentId =
      configuredAttachmentId ??
      stringArgAny(input, 'attachmentId', 'attachment_id');
    const bookingTool: 'hoe' | 'weeder' =
      resolvedWeedTool === 'hoe'
        ? 'hoe'
        : resolvedWeedTool === 'weeder'
          ? 'weeder'
          : weedToolForOrder(state, {
              ...(bookingMachineId.length === 0
                ? {}
                : { machineId: bookingMachineId }),
              ...(bookingAttachmentId.length === 0
                ? {}
                : { configuredAttachmentId: bookingAttachmentId }),
            });
    const bookingCropId = field.cropStand?.cropId ?? 'corn';
    const bookingStage = weedStageFromSeedbank(field.weedSeedbank ?? 0.15);
    const bookingDecision = weedToolDecision({
      tool: bookingTool,
      stage: bookingStage,
      cropId: bookingCropId,
    });
    if (!bookingDecision.allowed) {
      return {
        state,
        code: bookingDecision.code ?? 'WEED_TOOL_REJECTED',
        data: {
          fieldId,
          cropId: bookingCropId,
          weedStage: bookingStage,
          tool: bookingTool,
          reason: bookingDecision.detail,
          enablingTool: 'spray_field',
        },
      };
    }
    // Cash gate for a mechanical weed pass: the completion tick posts
    // `weedPassChargeCents`, so refuse a booking the farm cannot cover rather
    // than letting the charge drive cash negative. Hand weeding is paid in
    // operator hours, not per acre, so it is excluded here.
    if (configuredAttachmentId !== 'hand' && resolvedWeedTool !== 'hand') {
      const requiredCents = weedPassChargeCents(bookingTool, acres);
      const availableCreditCents = Math.max(
        0,
        state.finance.operatingLineCents - state.finance.debtCents,
      );
      if (requiredCents > state.finance.cashCents + availableCreditCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            fieldId,
            tool: bookingTool,
            requiredCents,
            cashCents: state.finance.cashCents,
            availableCreditCents,
            enablingTool: 'borrow_operating_line',
          },
        };
      }
    }
  }
  let plan = plannedOperation;
  if (configuredAttachmentId === 'hand') {
    const hoursPerAcre =
      operation === 'weed'
        ? HAND_WEED_HOURS_PER_ACRE
        : effectData?.kind === 'harvest_crop'
          ? flowerCutHoursForAcres(effectData.cropId, 1)
          : 1;
    plan = {
      ...plannedOperation,
      areaRateAcH: 1 / Math.max(0.01, hoursPerAcre),
    };
  }
  // Instruction audit trail (10 B10.1/B10.5): an explicit instruction wording
  // is scored and linked to the order so vague orders are traceable to
  // outcomes without parsing free text. Absent wording leaves legacy flows
  // untouched.
  const rawInstruction =
    typeof input['instructionText'] === 'string'
      ? input['instructionText'].trim()
      : typeof input['instruction'] === 'string'
        ? input['instruction'].trim()
        : '';
  if (
    rawInstruction.length >
    FOUNDATION_EFFECT_WHITELISTS.maxInstructionTextLength
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'instructionText',
        reason: `max ${FOUNDATION_EFFECT_WHITELISTS.maxInstructionTextLength} chars`,
      },
    };
  }
  const workOrderAllocation = allocateWorkOrderId(
    state.workOrders,
    state.workOrderIdSequence,
  );
  const enterpriseIdArg = stringArgAny(input, 'enterpriseId', 'enterprise_id');
  const domainArg = stringArgAny(input, 'domain');
  if (
    domainArg.length > 0 &&
    !(WORK_ORDER_DOMAINS as readonly string[]).includes(domainArg)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'domain',
        reason: `domain must be one of ${WORK_ORDER_DOMAINS.join(', ')}`,
      },
    };
  }
  // Enterprise fairness buckets must be a non-empty, whitespace-free key. An
  // empty or malformed id is rejected rather than silently collapsing into a
  // shared bucket; well-formed caller-chosen enterprise ids remain supported.
  if (
    enterpriseIdArg.length > 0 &&
    !/^[A-Za-z0-9_.:-]+$/.test(enterpriseIdArg)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'enterpriseId',
        reason:
          'enterpriseId must be non-empty and contain only letters, digits, _ . : -',
        enterpriseId: enterpriseIdArg,
      },
    };
  }
  const resolvedEnterpriseId =
    enterpriseIdArg.length > 0
      ? enterpriseIdArg
      : domainArg.length > 0
        ? undefined
        : (() => {
            const field = state.fields.find(
              (candidate) => candidate.id === fieldId,
            );
            return field?.protectedStructure !== undefined
              ? `greenhouse:${field.id}`
              : fieldId.length > 0
                ? fieldId
                : undefined;
          })();
  const priorityArg = input['priority'];
  if (
    priorityArg !== undefined &&
    (typeof priorityArg !== 'number' ||
      !Number.isSafeInteger(priorityArg) ||
      priorityArg < 0)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'priority',
        reason: 'priority must be a non-negative integer',
      },
    };
  }
  const dueDayArg = input['dueDay'] ?? input['due_day'];
  if (
    dueDayArg !== undefined &&
    dueDayArg !== null &&
    (typeof dueDayArg !== 'number' ||
      !Number.isSafeInteger(dueDayArg) ||
      dueDayArg < 1)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'dueDay',
        reason: 'dueDay must be a positive integer day or null',
      },
    };
  }
  const order = createWorkOrder({
    id: workOrderAllocation.id,
    operation:
      operation as import('../engine/scheduler/work-orders.ts').WorkOrderOperation,
    fieldId,
    acres,
    plan,
    createdTick: state.clock.ticks,
    ...(resolvedEnterpriseId === undefined
      ? {}
      : { enterpriseId: resolvedEnterpriseId }),
    ...(domainArg.length === 0 ? {} : { domain: domainArg as WorkOrderDomain }),
    ...(typeof priorityArg === 'number' ? { priority: priorityArg } : {}),
    ...(dueDayArg === undefined || dueDayArg === null
      ? {}
      : {
          dueDay: dueDayArg as number,
          dueYearIndex: state.clock.yearIndex,
        }),
    ...(effectData === undefined
      ? deepTillEffect !== undefined
        ? { effectData: deepTillEffect }
        : tillEffect !== undefined
          ? { effectData: tillEffect }
          : constructEffect === undefined
            ? {}
            : { effectData: constructEffect }
      : { effectData }),
    ...(trafficOverride ? { trafficOverride: true as const } : {}),
    ...(constructActualLoadT === undefined
      ? {}
      : { actualLoadT: constructActualLoadT }),
    ...(zoneRequest.zoneId === undefined ? {} : { zoneId: zoneRequest.zoneId }),
    ...(zoneRequest.zoneAcres === undefined
      ? {}
      : { zoneAcres: zoneRequest.zoneAcres }),
    ...(zoneRequest.zones === undefined ? {} : { zones: zoneRequest.zones }),
    ...(zoneRequest.zones === undefined ? {} : { cellM }),
    ...(coveragePolygon.polygon === undefined
      ? {}
      : { coveragePolygon: coveragePolygon.polygon }),
  });
  const withSeams = {
    ...order,
    ...(configuredAttachmentId === undefined ? {} : { configuredAttachmentId }),
    ...(configuredHeaderId === undefined ? {} : { configuredHeaderId }),
    ...(reiAcknowledgedBy === undefined ? {} : { reiAcknowledgedBy }),
    ...(sprayStandingMultiplier === undefined
      ? {}
      : { sprayStandingMultiplier }),
    ...(rawInstruction.length === 0
      ? {}
      : {
          instructionText: rawInstruction,
          instructionAuditId: nextAuditId(state),
        }),
  };
  const withAudit =
    rawInstruction.length === 0
      ? state
      : appendInstructionAudit(state, {
          id: withSeams.instructionAuditId ?? nextAuditId(state),
          instructionText: rawInstruction,
          workOrderId: order.id,
          issuedYearIndex: state.clock.yearIndex,
          issuedDay: state.clock.day,
          vagueFlag: scoreWorkInstruction(rawInstruction).quality === 'vague',
        });
  const ignoredArgs = [
    ...new Set([
      ...(ignoredConditionGain ? ['conditionGain'] : []),
      ...ignoredConstructArgs,
      ...(capacityRow !== undefined && input['implementWidthM'] !== undefined
        ? ['implementWidthM']
        : []),
      ...(capacityRow !== undefined && input['speedKmh'] !== undefined
        ? ['speedKmh']
        : []),
      ...(input['implementWidthM'] !== undefined &&
      requestedWidth !== requestedWidthRaw
        ? ['implementWidthM']
        : []),
      ...(input['speedKmh'] !== undefined &&
      requestedSpeed !== requestedSpeedRaw
        ? ['speedKmh']
        : []),
    ]),
  ];
  const previewFreezing = isFreezingSeason(
    state.clock.day,
    field.soil.temperatureC,
  );
  return {
    state: {
      ...withAudit,
      workOrderIdSequence: workOrderAllocation.sequence,
      workOrders: [...withAudit.workOrders, withSeams],
    },
    code: 'OK',
    data: {
      ...withSeams,
      wearPreview: {
        freezing: previewFreezing,
        baseWearFactor: previewFreezing ? COLD_WEAR_MULTIPLIER : 0.5,
        trafficOverride: trafficOverride === true,
        note: previewFreezing
          ? `cold-season work applies COLD_WEAR_MULTIPLIER ${COLD_WEAR_MULTIPLIER} (8x the warm 0.5 factor)`
          : null,
      },
      ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
      ...(zoneRequest.ignoredArgs === undefined
        ? {}
        : { ignoredZoneAcres: zoneRequest.ignoredArgs }),
      ...(resolvedWeedTool === undefined
        ? {}
        : { resolvedTool: resolvedWeedTool }),
      ...(adviceSignalView === undefined
        ? {}
        : { adviceSignal: adviceSignalView }),
      areaRateAcH: withSeams.areaRateAcH,
    },
  };
}

// @lat: [[precision-agronomy#Precision agronomy#Soil testing]]
/** Creates a fertilizer work order backed by delivered product inventory. */
export function createFertilizerWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const ignoredCallerArgs: Record<string, unknown> = {};
  for (const key of [
    'expiredStock',
    'expired_stock',
    'expired',
    'expiryDay',
    'expiry_day',
    'expiredOverride',
    'expired_override',
    'priceCents',
    'price_cents',
    'pricePerLb',
    'price_per_lb',
    'salePriceCents',
    'costCents',
    'grossCents',
  ]) {
    if (input[key] !== undefined) ignoredCallerArgs[key] = input[key];
  }
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return {
      state,
      code: 'UNKNOWN_FIELD',
      data: { message: 'unknown field', enablingTool: 'get_fields', fieldId },
    };
  }

  const windowGate = workWindowGateForOrder(
    state,
    'outdoor',
    input['trafficOverride'] === true ||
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
      code: 'PRECONDITION_FAILED',
      data: {
        fieldId,
        operation: 'fertilize',
        code: WORK_WINDOW_CLOSED,
        reason: windowGate.code,
        day: windowGate.day,
        restartDelayHours: windowGate.restartDelayHours,
        enablingTool: windowGate.enablingTool,
      },
    };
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

  const currentCropId = field.cropStand?.cropId;
  const history = field.fieldHistory ?? [];
  const latestHistory = history.at(-1);
  const lastCropId =
    latestHistory?.yearIndex === state.clock.yearIndex &&
    latestHistory.cropId === currentCropId
      ? history.at(-2)?.cropId
      : latestHistory?.cropId;
  const recommendationPreviousCrop =
    lastCropId === 'corn_early' ? 'corn' : lastCropId;
  const latestCompletedSoilTest = field.soilTests
    ?.filter((test) => soilTestResultAvailable(test, state.clock))
    .slice()
    .sort(
      (left, right) =>
        right.sampledAt.yearIndex * 365 +
        right.sampledAt.day -
        (left.sampledAt.yearIndex * 365 + left.sampledAt.day),
    )[0];
  const nitrateCreditDecision =
    latestCompletedSoilTest === undefined
      ? null
      : soilTestNitrateCreditForRecommendation(
          latestCompletedSoilTest,
          state.clock,
          field.acres,
        );
  const nitrateCreditLbNPerAcre =
    nitrateCreditDecision === null
      ? 0
      : Math.round(
          kilogramsPerHectareToPoundsPerAcre(
            nitrateCreditDecision.creditedKgHa,
          ) * 1000,
        ) / 1000;
  const creditRecommendationEligible =
    productId === 'fertilizer-n' &&
    (currentCropId === undefined ||
      currentCropId === 'corn' ||
      currentCropId === 'corn_early') &&
    (recommendationPreviousCrop === 'corn' ||
      recommendationPreviousCrop === 'soybean' ||
      recommendationPreviousCrop === 'alfalfa');
  const alfalfaStandQualityRaw =
    input['alfalfaStandQuality'] ?? input['alfalfa_stand_quality'];
  if (
    alfalfaStandQualityRaw !== undefined &&
    !isAlfalfaStandQuality(alfalfaStandQualityRaw)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'alfalfaStandQuality',
        reason:
          'alfalfa stand quality must be one of good, fair, second_year, unknown',
      },
    };
  }
  const alfalfaStandQuality = isAlfalfaStandQuality(alfalfaStandQualityRaw)
    ? alfalfaStandQualityRaw
    : undefined;
  const creditedNRecommendationInput =
    creditRecommendationEligible && recommendationPreviousCrop !== undefined
      ? {
          previousCropId: recommendationPreviousCrop,
          manureLbNPerAcre: recordedManureNitrogenCreditLbNPerAcre(
            state.extendedSystems?.compliance?.manureApplicationRecords ?? [],
            fieldId,
            state.clock.yearIndex,
          ),
          organicMatterPct: field.soil.organicMatterPct,
          soilNitrateLbNPerAcre: nitrateCreditLbNPerAcre,
          ...intercropNitrogenRecommendationInput(field, state.clock),
          ...(alfalfaStandQuality === undefined ? {} : { alfalfaStandQuality }),
        }
      : undefined;
  let creditedNRecommendation =
    creditedNRecommendationInput === undefined
      ? undefined
      : authoritativeCreditedNRecommendation(creditedNRecommendationInput);

  const requestedRate =
    input['rateLbPerAcre'] ?? input['rate_lb_ac'] ?? input['rateLbPerAc'];
  const hasRequestedRate =
    input['rateLbPerAcre'] !== undefined ||
    input['rate_lb_ac'] !== undefined ||
    input['rateLbPerAc'] !== undefined;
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
  const pendingGridTest = (field.soilTests ?? []).some(
    (test) =>
      test.samplingMode === 'precision_grid' &&
      !soilTestResultAvailable(test, state.clock),
  );
  const earlyZones = acresForZoneCreate(field, input);
  // A partial fertilizer pass without zones has no spatial seam: the legacy
  // whole-field path scales the rate by treated/field acres and mean-dilutes
  // the deposit across the whole field. Refuse it instead of silently
  // averaging; callers scope to a zone to apply half a field.
  if (
    (field.zones === undefined || field.zones.length === 0) &&
    earlyZones.acres < field.acres - 1e-6
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'acres',
        reason:
          'partial fertilizer acreage requires zoneId or zones[]; an unzoned partial pass would mean-dilute the whole field',
        acres: earlyZones.acres,
        fieldAcres: field.acres,
      },
    };
  }
  const targetZoneIds = earlyZones.zones?.map((zone) => zone.id) ?? [];
  const targetZoneId =
    targetZoneIds.length === 1 ? targetZoneIds[0] : undefined;
  const relevantPrescriptions = pendingGridTest
    ? []
    : (field.prescriptions ?? []).filter(
        (line) => line.productId === productId && line.status !== 'failed',
      );
  const zonePrescription =
    targetZoneId === undefined
      ? undefined
      : (() => {
          const candidates = relevantPrescriptions.filter(
            (line) => line.zoneId === targetZoneId,
          );
          if (candidates.length === 0) return undefined;
          const applied = candidates
            .filter((line) => line.status === 'applied')
            .sort(
              (left, right) =>
                (right.appliedYearIndex ?? -1) * 365 +
                (right.appliedDay ?? -1) -
                ((left.appliedYearIndex ?? -1) * 365 + (left.appliedDay ?? -1)),
            )[0];
          return (
            applied ?? candidates.find((line) => line.status === 'planned')
          );
        })();
  const prescriptionRate =
    zonePrescription !== undefined
      ? zonePrescription.ratePerAcre
      : prescriptionRatePerAcre({
          prescriptions: relevantPrescriptions,
          zones: field.managementZones,
          productId,
        });
  const prescriptionLinesUsed =
    zonePrescription !== undefined ? [zonePrescription] : relevantPrescriptions;
  const rateFromPrescription =
    typeof requestedRate !== 'number' &&
    prescriptionRate !== null &&
    prescriptionRate !== undefined;
  const rateValue =
    typeof requestedRate === 'number'
      ? requestedRate
      : prescriptionRate !== null && prescriptionRate !== undefined
        ? prescriptionRate
        : (creditedNRecommendation?.rateLbNPerAcre ?? null);
  const rateSource: 'manual' | 'prescription' | 'credited_recommendation' =
    typeof requestedRate === 'number'
      ? 'manual'
      : rateFromPrescription
        ? 'prescription'
        : 'credited_recommendation';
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
          'rate must be finite and positive, or a planned zone prescription or credited N recommendation must exist',
      },
    };
  }
  const prescriptionIds = rateFromPrescription
    ? prescriptionLinesUsed.map((line) => line.id)
    : [];
  // @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Recommendations]]
  const maxRateLbPerAcre = fertilizerMaxRateLbPerAcre(
    productId,
    field.cropStand?.cropId,
  );
  if (maxRateLbPerAcre !== undefined && rateValue > maxRateLbPerAcre + 1e-9) {
    return {
      state,
      code: 'RATE_ABOVE_MAX',
      data: {
        productId,
        fieldId,
        cropId: field.cropStand?.cropId ?? null,
        requestedRateLbPerAcre: rateValue,
        maximumRateLbPerAcre: maxRateLbPerAcre,
      },
    };
  }
  // P/K agronomic window: P and K must reach the root zone before grain fill,
  // so a flowering/mature stand is past the window.
  if (isPkPastApplicationWindow(productId, field.cropStand?.stage)) {
    return {
      state,
      code: 'PK_APPLICATION_WINDOW',
      data: {
        productId,
        fieldId,
        cropId: field.cropStand?.cropId ?? null,
        stage: field.cropStand?.stage,
        enablingTool: 'get_nutrient_status',
        reason:
          'P/K must be applied pre-plant or before flowering; the crop-stage window is closed',
      },
    };
  }

  // Split-N staging seam: tag the growth stage so settling can reward genuine
  // splits and discount same-stage doubles through leaching/availability.
  const growthStageRaw =
    input['growthStageAtApplication'] ??
    input['growth_stage'] ??
    input['growthStage'];
  let growthStageAtApplication: SplitNStage | undefined;
  if (growthStageRaw !== undefined) {
    if (!isSplitNStage(growthStageRaw)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: 'growth_stage',
          reason: 'growth stage must be pre_plant, side_dress or top_dress',
        },
      };
    }
    growthStageAtApplication = growthStageRaw;
  }
  // Top-dress cut-off gate: dressing past the crop-stage cut-off burns leaves
  // for a bonus that never arrives. A zone-targeted order defers to the
  // per-zone gate below (same thresholds, per-zone lines); every other order
  // keeps this field-level refusal untouched.
  const realismZoned =
    earlyZones.error === undefined && earlyZones.zones !== undefined;
  if (
    !realismZoned &&
    growthStageAtApplication !== undefined &&
    isTopDressPastCutoff(
      field.cropStand?.cropId,
      growthStageAtApplication,
      field.cropStand?.stage,
    )
  ) {
    return {
      state,
      code: 'TOP_DRESS_CUTOFF',
      data: {
        fieldId,
        cropId: field.cropStand?.cropId,
        stage: field.cropStand?.stage,
        reason: 'top-dress past the crop-stage cut-off is blocked',
      },
    };
  }
  // Duplicate-submission guard (P/K): an identical field/product/rate/stage
  // pass already booked this day is refused unless it was cancelled; two
  // intentional staged passes differ by their growth-stage tag and both pass.
  if (productId === 'fertilizer-p2o5' || productId === 'fertilizer-k2o') {
    const sameDayDuplicate = state.workOrders.some((order) => {
      if (order.fieldId !== fieldId || order.operation !== 'fertilize') {
        return false;
      }
      if (order.status === 'cancelled') return false;
      const effect = order.effectData;
      if (effect?.kind !== 'fertilize_soil') return false;
      if (effect.productId !== productId) return false;
      if (Math.abs(effect.rateLbPerAcre - rateValue) > 1e-9) return false;
      if (
        (effect.growthStageAtApplication ?? null) !==
        (growthStageAtApplication ?? null)
      ) {
        return false;
      }
      const stamp = clockAtTick(order.createdTick);
      return (
        stamp.yearIndex === state.clock.yearIndex &&
        stamp.day === state.clock.day
      );
    });
    if (sameDayDuplicate) {
      return {
        state,
        code: 'DUPLICATE_APPLICATION',
        data: {
          productId,
          fieldId,
          rateLbPerAcre: rateValue,
          growthStageAtApplication: growthStageAtApplication ?? null,
          enablingTool: 'get_fertilizer_applications',
          reason:
            'an identical P/K pass is already booked today; a second identical pass would consume stock twice',
        },
      };
    }
    const seasonalMaxLbPerAcre = fertilizerSeasonalMaxLbPerAcre(
      productId,
      field.cropStand?.cropId,
    );
    if (seasonalMaxLbPerAcre !== undefined) {
      const appliedThisYearLbPerAcre = state.workOrders
        .filter(
          (order) =>
            order.operation === 'fertilize' &&
            order.status !== 'cancelled' &&
            order.fieldId === fieldId &&
            order.effectData?.kind === 'fertilize_soil' &&
            order.effectData.productId === productId &&
            clockAtTick(order.lastProgressTick ?? order.createdTick)
              .yearIndex === state.clock.yearIndex,
        )
        .reduce((total, order) => {
          const effect = order.effectData;
          if (effect?.kind !== 'fertilize_soil') return total;
          return total + (order.acres * effect.rateLbPerAcre) / field.acres;
        }, 0);
      if (appliedThisYearLbPerAcre + rateValue > seasonalMaxLbPerAcre + 1e-9) {
        return {
          state,
          code: 'SEASONAL_RATE_ABOVE_MAX',
          data: {
            productId,
            fieldId,
            cropId: field.cropStand?.cropId ?? null,
            appliedThisYearLbPerAcre:
              Math.round(appliedThisYearLbPerAcre * 1000) / 1000,
            requestedRateLbPerAcre: rateValue,
            seasonalMaxLbPerAcre,
            enablingTool: 'get_nutrient_status',
            reason:
              'cumulative P/K rate for this crop year would exceed the published seasonal ceiling',
          },
        };
      }
    }
  }
  // @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Timing and retention]]
  const reservedLots = state.inventory.filter(
    (lot) => lot.productId === productId && lot.unit === 'lb',
  );
  const lotExpiryDay = fertilizerLotExpiryDay(reservedLots);
  // Only persisted lot markers block: `expiredStock` is a read-only caller key
  // echoed in `ignoredArgs`, never an expiry authority.
  const expiredFromLotMarker = reservedLots.some(
    (lot) =>
      lot.id.toUpperCase().includes('EXPIRED') ||
      (lot as { expired?: boolean }).expired === true,
  );
  const expiredCheck = isFertilizerProductExpired({
    ...(expiredFromLotMarker ? { expiredStock: true } : {}),
    ...(lotExpiryDay === undefined ? {} : { expiryDay: lotExpiryDay }),
    currentDay: state.clock.day,
  });
  if (expiredCheck.blocked) {
    return {
      state,
      code: 'EXPIRED_PRODUCT',
      data: {
        productId,
        reason: 'expired fertilizer must be disposed of legally, never applied',
      },
    };
  }
  // Spreader uniformity: the record carries the actual metered rate, and the
  // worn spreader cannot silently deliver the plan. A bound spreader machine
  // is the authority for its own condition, so a caller boolean cannot claim a
  // healthy spreader when the persisted machine is worn (F01).
  const spreaderIdRaw = stringArgAny(input, 'spreaderId', 'spreader_id');
  const attachmentRaw = stringArgAny(
    input,
    'attachmentId',
    'attachment_id',
    'implementId',
    'implement_id',
  );
  const boundMachineId = stringArgAny(input, 'machineId', 'machine_id');
  const boundPowerMachine =
    boundMachineId.length > 0
      ? state.machinery.machines.find(
          (candidate) => candidate.machineId === boundMachineId,
        )
      : undefined;
  const spreaderRef =
    spreaderIdRaw.length > 0
      ? spreaderIdRaw
      : attachmentRaw.length > 0
        ? attachmentRaw
        : (boundPowerMachine?.attachmentId ??
          boundPowerMachine?.configure?.attachmentId ??
          '');
  const spreaderMachine =
    spreaderRef.length > 0
      ? state.machinery.machines.find(
          (candidate) =>
            candidate.machineId === spreaderRef ||
            candidate.equipmentId === spreaderRef,
        )
      : undefined;
  const uniformityRaw = input['uniformityPct'] ?? input['uniformity_pct'];
  const wornRaw = input['wornSpreader'] ?? input['worn_spreader'];
  const calibrationRaw =
    input['calibrationDaysAgo'] ?? input['calibration_days_ago'];
  if (spreaderMachine !== undefined) {
    for (const key of [
      'uniformityPct',
      'uniformity_pct',
      'wornSpreader',
      'worn_spreader',
      'calibrationDaysAgo',
      'calibration_days_ago',
    ]) {
      if (input[key] !== undefined) ignoredCallerArgs[key] = input[key];
    }
  }
  const machineWorn =
    spreaderMachine === undefined ? undefined : spreaderMachine.condition < 70;
  const machineCalibrationOrdinal =
    spreaderMachine?.calibrationDays?.['spreader'] ??
    spreaderMachine?.calibrationDays?.['fertilize'];
  const machineCalibrationDaysAgo =
    typeof machineCalibrationOrdinal === 'number' &&
    Number.isFinite(machineCalibrationOrdinal)
      ? Math.max(
          0,
          state.clock.yearIndex * 365 +
            state.clock.day -
            machineCalibrationOrdinal,
        )
      : undefined;
  const spreaderOutcome = spreaderUniformityOutcome({
    plannedRateLbPerAcre: rateValue,
    ...(machineWorn === undefined
      ? typeof wornRaw === 'boolean'
        ? { wornSpreader: wornRaw }
        : {}
      : { wornSpreader: machineWorn }),
    ...(machineCalibrationDaysAgo === undefined
      ? typeof calibrationRaw === 'number'
        ? { calibrationDaysAgo: calibrationRaw }
        : {}
      : { calibrationDaysAgo: machineCalibrationDaysAgo }),
    ...(spreaderMachine === undefined && typeof uniformityRaw === 'number'
      ? { uniformityPct: uniformityRaw }
      : {}),
  });
  const incorporationRaw =
    input['incorporationPlanned'] ?? input['incorporation_planned'];
  const incorporationPlanned =
    typeof incorporationRaw === 'boolean' ? incorporationRaw : undefined;
  // Mixing-pad spill: an uncontained spill posts cleanup instead of washing
  // toward the wellhead.
  const spillRaw = input['spillKg'] ?? input['spill_kg'];
  const containedRaw = input['mixingPadContained'] ?? input['contained'];
  const wellheadRaw = input['nearWellhead'] ?? input['near_wellhead'];
  const spillOutcome = mixingPadSpillOutcome({
    spillKg: typeof spillRaw === 'number' ? spillRaw : 0,
    contained: typeof containedRaw === 'boolean' ? containedRaw : true,
    ...(typeof wellheadRaw === 'boolean' ? { nearWellhead: wellheadRaw } : {}),
  });
  const staging =
    productId === 'fertilizer-n'
      ? splitNStagingNotes(state, fieldId, growthStageAtApplication)
      : { warnings: [], splitNote: undefined };
  const stagingWarnings = staging.warnings;
  const splitNote = staging.splitNote;
  // Match the advice readout's credited rate for the persisted rotation.
  const cornWarnings: string[] = [];
  if (
    creditedNRecommendation !== undefined &&
    rateValue < creditedNRecommendation.rateLbNPerAcre
  ) {
    cornWarnings.push(
      `corn_underfed:rate_${rateValue}_below_credited_rate_${creditedNRecommendation.rateLbNPerAcre}`,
    );
  }
  // Small-grain N is catalog-referenced, not caller-determined: echo the
  // engine band when a manual rate differs so the over-application is visible
  // in the order result (burn still accrues through soil N at settlement).
  let smallGrainIgnoredArgs:
    | {
        readonly rateLbPerAc: number;
        readonly engineRateLbNPerAcre: number;
        readonly engineBandLbNPerAcre: {
          readonly min: number;
          readonly max: number;
        };
      }
    | undefined;
  if (typeof requestedRate === 'number' && currentCropId !== undefined) {
    const cropDefinition = context?.catalog?.crops.crops.find(
      (candidate) => candidate.id === currentCropId,
    );
    const guidance = smallGrainNitrogenRecommendation({
      cropId: currentCropId,
      nitrogenReferenceLbAc: cropDefinition?.nitrogen_reference_lb_ac,
    });
    if (
      guidance !== null &&
      requestedRate !== guidance.recommendedRateLbNPerAcre
    ) {
      smallGrainIgnoredArgs = {
        rateLbPerAc: requestedRate,
        engineRateLbNPerAcre: guidance.recommendedRateLbNPerAcre,
        engineBandLbNPerAcre: {
          min: guidance.minimumRateLbNPerAcre,
          max: guidance.maximumRateLbNPerAcre,
        },
      };
    }
  }

  const acresValue = input['acres'];
  if (acresValue !== undefined && typeof acresValue !== 'number') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'acres', reason: 'acres must be a number' },
    };
  }
  // REALISM (work-order coverage): zoneId/zones[] scope inventory reservation to zone acres.
  // Resolved once above for the §E zone-targeting probe; reused here verbatim.
  const fertilizerZones = earlyZones;
  if (fertilizerZones.error !== undefined) {
    return zoneScopeRefusal(state, fertilizerZones.error);
  }
  const acres = fertilizerZones.acres;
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
  // A zone-targeted top-dress is cut off per zone, not by the field roll-up —
  // a late zone blocks even when the field mean still looks eligible.
  // Whole-field orders keep the field-level check above untouched. (The
  // field-level refusal is deferred to this gate for zone-targeted orders.)
  if (realismZoned && growthStageAtApplication !== undefined) {
    const pastCutoffZones = (fertilizerZones.zones ?? []).flatMap((target) => {
      // Per-zone stands land with the D-track contract fold-in (RFC 0003);
      // until then the stage is the field stand while the crop scopes per
      // zone via zone.cropId (heterogeneous fields).
      const zone = field.zones?.find((candidate) => candidate.id === target.id);
      const cropId = zone?.cropId ?? field.cropStand?.cropId;
      const stage = field.cropStand?.stage;
      if (!isTopDressPastCutoff(cropId, growthStageAtApplication, stage)) {
        return [];
      }
      return [{ zoneId: target.id, cropId, stage }];
    });
    if (pastCutoffZones.length > 0) {
      return {
        state,
        code: 'TOP_DRESS_CUTOFF',
        data: {
          fieldId,
          cropId: field.cropStand?.cropId,
          stage: field.cropStand?.stage,
          zones: pastCutoffZones,
          reason: 'top-dress past the crop-stage cut-off is blocked per zone',
        },
      };
    }
  }
  const requestedQuantityLb = Math.round(rateValue * acres);
  if (!Number.isFinite(requestedQuantityLb) || requestedQuantityLb <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { rateLbPerAcre: rateValue, acres },
    };
  }

  const reservedQuantityLb = reservedInventoryQuantity(state, (effect) =>
    effect.kind === 'fertilize_soil' && effect.productId === productId
      ? effect.rateLbPerAcre
      : null,
  );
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
        enablingTool: 'order_input',
        recoveryHint:
          'Buy the shortfall with order_input; delivered inventory arrives on the morning after the order.',
      },
    };
  }

  const observedSpringPrecip = observedSpringPrecipMm({
    seed: context?.seed,
    state,
    applicationDay: state.clock.day,
  });
  if (
    observedSpringPrecip !== undefined &&
    input['springPrecipMm'] !== undefined
  ) {
    ignoredCallerArgs['springPrecipMm'] = input['springPrecipMm'];
  }
  const fallNitrogen = fallNitrogenOrderCheck({
    productId,
    rateLbPerAcre: rateValue,
    applicationDay: state.clock.day,
    soilTempC: field.soil.temperatureC,
    ...(typeof input['nitrogenForm'] === 'string'
      ? { form: input['nitrogenForm'] }
      : {}),
    ...(typeof input['inhibitorUsed'] === 'boolean'
      ? { inhibitorUsed: input['inhibitorUsed'] }
      : {}),
    ...(observedSpringPrecip === undefined
      ? typeof input['springPrecipMm'] === 'number'
        ? { springPrecipMm: input['springPrecipMm'] }
        : {}
      : { observedSpringPrecipMm: observedSpringPrecip }),
  });
  if (fallNitrogen !== null && !fallNitrogen.allowed) {
    return {
      state,
      code: fallNitrogen.code ?? 'FALL_N_GATED',
      data: { fieldId, productId, ...fallNitrogen },
    };
  }
  if (creditedNRecommendationInput !== undefined && fallNitrogen !== null) {
    creditedNRecommendation = authoritativeCreditedNRecommendation({
      ...creditedNRecommendationInput,
      fallPlan: fallNitrogenAssessmentFromState({
        applicationDay: state.clock.day,
        soilTempC: field.soil.temperatureC,
        form: fallNitrogen.form,
        rateLbNPerAcre: rateValue,
        inhibitorUsed: input['inhibitorUsed'] === true,
        springPrecipMm:
          observedSpringPrecip ??
          (typeof input['springPrecipMm'] === 'number'
            ? input['springPrecipMm']
            : 0),
      }).plan,
    });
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
      ...(growthStageAtApplication === undefined
        ? {}
        : { growthStageAtApplication }),
      ...(spreaderIdRaw.length === 0 ? {} : { spreaderId: spreaderIdRaw }),
      ...(incorporationPlanned === undefined ? {} : { incorporationPlanned }),
      // The metered uniformity rides on the effect so a worn spreader cannot
      // settle the full planned rate at completion.
      ...(spreaderOutcome.uniformityFactor === 1
        ? {}
        : { spreaderUniformityFactor: spreaderOutcome.uniformityFactor }),
      ...(productId !== 'fertilizer-n'
        ? {}
        : { nitrogenForm: fallNitrogen?.form ?? 'urea' }),
      ...(fallNitrogen === null
        ? {}
        : { nitrogenRetentionFactor: fallNitrogen.retentionFactor }),
    } as WorkOrderEffectData,
  );
  if (created.code !== 'OK') return created;
  const booked = maybeActivateCropWorkOrder(input, context, created, {
    requireRunnable: true,
  });
  if (booked.code !== 'OK' && booked.code !== 'QUEUED') return booked;
  // P/K over-application warning: project the soil pool after this pass and
  // flag when it enters the published burn band, so the over-application is
  // visible at booking before the burn lands at settlement.
  const pkBurnWarnings: string[] = [];
  if (productId === 'fertilizer-p2o5' || productId === 'fertilizer-k2o') {
    const appliedNutrients = fertilizerNutrientApplication(
      productId as Parameters<typeof fertilizerNutrientApplication>[0],
      rateValue,
    );
    const treatedFraction = Math.min(1, acres / field.acres);
    const projectedP =
      field.soil.phosphorusKgHa +
      (appliedNutrients.phosphorusKgHa ?? 0) * treatedFraction;
    const projectedK =
      field.soil.potassiumKgHa +
      (appliedNutrients.potassiumKgHa ?? 0) * treatedFraction;
    const cropForDemand = field.cropStand?.cropId;
    const demandP =
      cropForDemand === undefined
        ? 0
        : (cropPotentialNutrientUptakeKgHa(cropForDemand, 'phosphorus', 1) ??
          0);
    const demandK =
      cropForDemand === undefined
        ? 0
        : (cropPotentialNutrientUptakeKgHa(cropForDemand, 'potassium', 1) ?? 0);
    const burns = burnFactorsForSoil({
      soilNitrogenKgHa: 0,
      soilPhosphorusKgHa: projectedP,
      soilPotassiumKgHa: projectedK,
      totalNitrogen: 0,
      totalPhosphorus: demandP,
      totalPotassium: demandK,
    });
    if (productId === 'fertilizer-p2o5' && burns.phosphorusBurn < 1) {
      pkBurnWarnings.push(
        `phosphorus_over_application:projected_soil_${Math.round(projectedP * 100) / 100}kgHa_burn_${Math.round(burns.phosphorusBurn * 1000) / 1000}`,
      );
    }
    if (productId === 'fertilizer-k2o' && burns.potassiumBurn < 1) {
      pkBurnWarnings.push(
        `potassium_over_application:projected_soil_${Math.round(projectedK * 100) / 100}kgHa_burn_${Math.round(burns.potassiumBurn * 1000) / 1000}`,
      );
    }
  }
  const warnings = [
    ...spreaderOutcome.warnings,
    ...spillOutcome.warnings,
    ...stagingWarnings,
    ...cornWarnings,
    ...pkBurnWarnings,
    ...(fallNitrogen?.warnings ?? []),
  ];
  // An uncontained mixing-pad spill posts cleanup at mixing time: the pad is
  // where the spill happened, not the field. Any metered spill also joins
  // the waste-spill record like waste/oil/chemical spills, linked to this
  // order, and the audit note carries the metered actual-vs-planned gap.
  let spilledState = booked.state;
  // The nitrogen stabiliser is a bought input: a caller `inhibitorUsed` flag
  // does not earn the wet-spring retention credit for free, the booked acres
  // pay the published stabiliser charge.
  const inhibitorUsed = input['inhibitorUsed'] === true;
  const inhibitorCostCents =
    inhibitorUsed && fallNitrogen !== null
      ? Math.round(NITROGEN_INHIBITOR_CENTS_PER_ACRE * acres)
      : 0;
  if (inhibitorCostCents > 0) {
    spilledState = applyEffects(spilledState, [
      {
        type: 'post',
        memo: 'Nitrogen stabiliser (inhibitor) charge',
        entries: [
          {
            accountId: 'fertilizer',
            direction: 'debit',
            amountCents: inhibitorCostCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: inhibitorCostCents,
          },
        ],
      },
    ]);
  }
  if (spillOutcome.cleanupCostCents > 0) {
    spilledState = applyEffects(booked.state, [
      {
        type: 'post',
        memo: 'Fertilizer mixing-pad spill cleanup',
        entries: [
          {
            accountId: 'professional_fees',
            direction: 'debit',
            amountCents: spillOutcome.cleanupCostCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: spillOutcome.cleanupCostCents,
          },
        ],
      },
    ]);
  }
  const spillKg =
    typeof spillRaw === 'number' && spillRaw > 0 ? spillRaw : null;
  const recordedSpill = recordFertilizerSpill(spilledState, {
    spillKg,
    productId,
    fieldId,
    contained: spillOutcome.contained,
  });
  spilledState = recordedSpill.state;
  const spillRecord = recordedSpill.spill;
  const createdOrder = booked.state.workOrders.at(-1);
  const retention =
    createdOrder === undefined
      ? null
      : nitrogenRetentionBreakdownForOrder({
          state: spilledState,
          order: createdOrder,
          productId,
          ...(growthStageAtApplication === undefined
            ? {}
            : { growthStageAtApplication }),
          ...(incorporationPlanned === undefined
            ? {}
            : { incorporationPlanned }),
          ...(productId !== 'fertilizer-n'
            ? {}
            : { nitrogenForm: fallNitrogen?.form ?? 'urea' }),
          ...(fallNitrogen === null
            ? {}
            : { persistedRetentionFactor: fallNitrogen.retentionFactor }),
        });
  const effectiveNutrient = fertilizerNutrientApplication(
    productId as Parameters<typeof fertilizerNutrientApplication>[0],
    rateValue,
    1,
    retention?.retentionFactor ?? 1,
  );
  // Recorded audit note: what the spreader metered against the plan, plus
  // the spill when one was metered. Warnings stay as-is; this is the book.
  // REALISM (D): whole-field rate on heterogeneous zones books with a
  // MIXED_FIELD notice; per-zone E outcomes land at ZONE_COMPLETE. Standard untouched.
  const fertHetero =
    fertilizerZones.zones === undefined &&
    (field.zones as readonly { id: string }[] | undefined) !== undefined &&
    isHeterogeneousField(field.zones as never);
  const rateGapLbPerAcre =
    Math.round((spreaderOutcome.actualRateLbPerAcre - rateValue) * 1000) / 1000;
  const auditNote =
    spillKg === null && rateGapLbPerAcre === 0
      ? null
      : `spreader audit: planned ${rateValue} lb/ac, metered actual ${spreaderOutcome.actualRateLbPerAcre} lb/ac` +
        (spillKg === null
          ? ''
          : `; mixing-pad spill ${spillKg} kg ${spillOutcome.contained ? 'contained' : 'uncontained'}`);
  return {
    ...booked,
    state: spilledState,
    data: {
      ...asRecord(booked.data),
      rateSource,
      effectiveRateLbPerAcre: rateValue,
      effectiveNutrientKgHa: {
        nitrogenKgHa:
          Math.round((effectiveNutrient.nitrogenKgHa ?? 0) * 100) / 100,
        phosphorusKgHa:
          Math.round((effectiveNutrient.phosphorusKgHa ?? 0) * 100) / 100,
        potassiumKgHa:
          Math.round((effectiveNutrient.potassiumKgHa ?? 0) * 100) / 100,
      },
      ...(retention === null
        ? {}
        : {
            retentionFactors: {
              retentionFactor:
                Math.round(retention.retentionFactor * 1000) / 1000,
              splitNitrogenEfficacyFactor:
                Math.round(retention.splitNitrogenEfficacyFactor * 1000) / 1000,
              ureaIncorporationEfficacyFactor:
                Math.round(retention.ureaIncorporationEfficacyFactor * 1000) /
                1000,
              persistedRetentionFactor:
                Math.round(retention.persistedRetentionFactor * 1000) / 1000,
            },
          }),
      ...(creditedNRecommendation === undefined
        ? {}
        : { creditedNRecommendation }),
      ...(creditedNRecommendation?.details.fallAdjustedLbNPerAcre ===
        undefined ||
      creditedNRecommendation?.details.fallAdjustedLbNPerAcre === null
        ? {}
        : {
            fallAdjustedLbNPerAcre:
              creditedNRecommendation.details.fallAdjustedLbNPerAcre,
          }),
      ...(productId === 'fertilizer-n'
        ? {
            creditedRateLbNPerAcre:
              creditedNRecommendation?.rateLbNPerAcre ?? null,
            nitrateCreditLbNPerAcre,
          }
        : {}),
      ...(Object.keys(ignoredCallerArgs).length === 0 &&
      smallGrainIgnoredArgs === undefined
        ? {}
        : { ignoredArgs: { ...ignoredCallerArgs, ...smallGrainIgnoredArgs } }),
      ...(fallNitrogen === null ? {} : { fallNitrogen }),
      ...(nitrateCreditLbNPerAcre === 0
        ? {}
        : { decayedNitrateCreditLbPerAcre: nitrateCreditLbNPerAcre }),
      ...(prescriptionIds.length === 0 ? {} : { prescriptionIds }),
      ...(growthStageAtApplication === undefined
        ? {}
        : { growthStageAtApplication }),
      plannedRateLbPerAcre: rateValue,
      actualRateLbPerAcre: spreaderOutcome.actualRateLbPerAcre,
      uniformityFactor:
        Math.round(spreaderOutcome.uniformityFactor * 1000) / 1000,
      ...(spillOutcome.cleanupCostCents === 0
        ? {}
        : { spillCleanupCents: spillOutcome.cleanupCostCents }),
      ...(inhibitorCostCents === 0 ? {} : { inhibitorCostCents }),
      ...(spillRecord === null ? {} : { spill: spillRecord }),
      ...(auditNote === null ? {} : { auditNote }),
      ...(splitNote === undefined ? {} : { splitNote }),
      ...(warnings.length > 0 ? { warnings } : {}),
      ...(fertHetero
        ? {
            notices: [
              mixedFieldNotice(
                fieldId,
                'fertilize',
                (field.zones as never[]).map((z: never) => ({
                  zoneId: (z as { id: string }).id,
                  ok: true,
                })),
              ),
            ],
          }
        : {}),
    },
  };
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Spray tools and settlement]]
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
    return {
      state,
      code: 'UNKNOWN_FIELD',
      data: { message: 'unknown field', enablingTool: 'get_fields', fieldId },
    };
  }
  const setbackRefusal = waterSetbackSprayRefusal(state, field);
  if (setbackRefusal !== null) {
    return { state, ...setbackRefusal };
  }
  // A caller-supplied booking id must resolve to a live spraying booking for
  // this exact field before any inventory or work-order mutation. Otherwise a
  // typo or cross-field id only surfaces as a Night forfeiture after the
  // chemical was already applied (F4).
  const sprayBookingId = stringArgAny(input, 'bookingId', 'booking_id');
  if (sprayBookingId.length > 0) {
    const booking = state.scheduled.find(
      (item) =>
        item.id === sprayBookingId && item.kind === 'contractor_booking',
    );
    if (
      booking === undefined ||
      booking.productId !== 'spraying' ||
      booking.supplierId !== fieldId
    ) {
      return {
        state,
        code: 'UNKNOWN_BOOKING',
        data: { bookingId: sprayBookingId, fieldId },
      };
    }
    if (
      state.workOrders.some(
        (order) =>
          order.effectData?.kind === 'spray_field' &&
          order.effectData.bookingId === sprayBookingId,
      )
    ) {
      return {
        state,
        code: 'BOOKING_ALREADY_USED',
        data: { bookingId: sprayBookingId },
      };
    }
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
  const rateValue =
    input['rateLPerAcre'] ??
    input['rateLPerAc'] ??
    input['rate_l_ac'] ??
    input['rate'];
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
  const stageTagRaw =
    input['growthStageAtApplication'] ??
    input['growth_stage_at_application'] ??
    input['growthStage'];
  const currentGrowthStage = field.cropStand?.stage;
  if (
    stageTagRaw !== undefined &&
    (typeof stageTagRaw !== 'string' ||
      currentGrowthStage === undefined ||
      stageTagRaw.trim() !== currentGrowthStage)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'growthStageAtApplication',
        reason: "growth stage must match the field's current crop stand",
        actualStage: currentGrowthStage ?? null,
      },
    };
  }
  const growthStageAtApplication = currentGrowthStage;
  // Sprayer hygiene: resolve the unit that will actually apply the load from
  // the owned fleet. A spray-capable machine wins over its power unit, and a
  // caller id that names nothing owned is refused instead of being trusted
  // into the persisted effect. The resolved id is the one id used by
  // changeover, contamination, residue, cleanout, rinsate and lay-up.
  const callerMachineId = stringArgAny(input, 'machineId', 'machine_id');
  const callerImplementId = stringArgAny(input, 'implementId', 'implement_id');
  const callerUnitIds = [callerImplementId, callerMachineId].filter(
    (id) => id.length > 0,
  );
  const ownedUnit = (id: string) =>
    state.machinery.machines.find(
      (candidate) => candidate.machineId === id || candidate.equipmentId === id,
    );
  const unknownUnitId = callerUnitIds.find((id) => ownedUnit(id) === undefined);
  if (unknownUnitId !== undefined) {
    return {
      state,
      code: 'UNKNOWN_MACHINE',
      data: { machineId: unknownUnitId },
    };
  }
  const resolvedUnits = callerUnitIds
    .map((id) => ownedUnit(id))
    .filter(
      (machine): machine is FarmState['machinery']['machines'][number] =>
        machine !== undefined,
    );
  const undeliveredUnit = resolvedUnits.find(
    (machine) =>
      !machineDelivered(machine, state.clock.yearIndex, state.clock.day),
  );
  if (undeliveredUnit !== undefined) {
    return {
      state,
      code: 'MACHINE_NOT_DELIVERED',
      data: { machineId: undeliveredUnit.machineId },
    };
  }
  // A sprayer can be named directly or ride as the attachment of the power
  // unit the caller named. Resolving the attachment keeps the changeover gate
  // on the machine that actually applies the load even when the caller only
  // names the tractor.
  const isSprayerRow = (
    machine: FarmState['machinery']['machines'][number],
  ): boolean => {
    const row = context?.catalog?.equipment?.machines.find(
      (entry) => entry.id === machine.equipmentId,
    );
    return row !== undefined
      ? row.kind === 'sprayer'
      : machine.equipmentId?.includes('sprayer') === true;
  };
  const attachedSprayer = resolvedUnits
    .flatMap((machine) => [
      machine.attachmentId,
      machine.configure?.attachmentId,
    ])
    .map((attachmentId) =>
      attachmentId === undefined
        ? undefined
        : state.machinery.machines.find(
            (candidate) =>
              candidate.machineId === attachmentId ||
              candidate.equipmentId === attachmentId,
          ),
    )
    .find(
      (machine): machine is FarmState['machinery']['machines'][number] =>
        machine !== undefined && isSprayerRow(machine),
    );
  const resolvedSprayer =
    resolvedUnits.find(isSprayerRow) ?? attachedSprayer;
  const sprayerMachineId = resolvedSprayer?.machineId ?? '';
  const changeoverRefusal = sprayChangeoverRefusal(
    state,
    sprayerMachineId,
    productId,
  );
  const uncleanOverride =
    input['uncleanOverride'] === true || input['unclean_override'] === true;
  if (changeoverRefusal !== undefined && !uncleanOverride) {
    return {
      state,
      code: changeoverRefusal.code,
      data: {
        fieldId,
        productId,
        sprayerMachineId,
        enablingTool: changeoverRefusal.enablingTool,
      },
    };
  }
  // REALISM (work-order coverage): zoneId/zones[] scope spray to zone acres.
  const sprayZones = acresForZoneCreate(field, input);
  if (sprayZones.error !== undefined) {
    return zoneScopeRefusal(state, sprayZones.error);
  }
  const acres = sprayZones.acres;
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
  // A crop-protection pass needs a standing crop to protect. Spraying bare
  // ground would skip every stage gate and still book chemistry, so refuse
  // before any label check or inventory movement.
  const zoneStandMissing =
    sprayZones.zones !== undefined &&
    sprayZones.zones.some((zone) => {
      const persisted = field.zones?.find((entry) => entry.id === zone.id);
      return (persisted?.cropStand ?? field.cropStand) === undefined;
    });
  if (
    (sprayZones.zones === undefined && field.cropStand === undefined) ||
    zoneStandMissing
  ) {
    return {
      state,
      code: 'NO_CROP',
      data: { fieldId, enablingTool: 'plant_field' },
    };
  }
  const nozzleId =
    input['nozzleId'] !== undefined ? String(input['nozzleId']) : undefined;
  const pressurePsi =
    input['pressurePsi'] ?? input['pressure_psi'] ?? input['pressure'];
  const boomHeightM =
    input['boomHeightM'] ?? input['boom_height_m'] ?? input['boomHeight'];
  const waterVolumeLPerAc =
    input['waterVolumeLPerAc'] ??
    input['water_volume_l_ac'] ??
    input['waterVolume'] ??
    input['water_volume'];
  const rawTankMix =
    input['tankMixIds'] ??
    input['tank_mix_ids'] ??
    input['tankMix'] ??
    input['tank_mix'];
  const tankMixIds =
    rawTankMix === undefined
      ? undefined
      : Array.isArray(rawTankMix)
        ? rawTankMix.map((entry) => String(entry))
        : [String(rawTankMix)];
  const expiredStockOverride =
    input['expiredStockOverride'] === true ||
    input['expired_stock_override'] === true;
  // T10 spray ticket (all optional): blank tickets book and run untouched.
  const parsedTicket = extractSprayTicketFields(input);
  if (parsedTicket.error !== undefined) return { state, ...parsedTicket.error };
  // Reconcile the ticket buffer against the label setback and the field's
  // neighbour geometry before it can score as "complete" or shape settlement.
  const neighbourDistances = (state.neighbours ?? []).map(
    (neighbour) => neighbour.distanceKm * 1000,
  );
  const reconciledBuffer = reconcileSprayTicketBuffer({
    requestedM: parsedTicket.ticket.bufferM,
    productId,
    ...(neighbourDistances.length === 0
      ? {}
      : { maxNeighbourDistanceM: Math.max(...neighbourDistances) }),
  });
  const ticketParsed = {
    ticket: {
      ...parsedTicket.ticket,
      ...(reconciledBuffer.bufferM === undefined
        ? {}
        : { bufferM: reconciledBuffer.bufferM }),
    },
  };
  const ticketPolicy = strictPolicyFromInput(input, 'ticketPolicy');
  if (
    ticketPolicy === 'strict' ||
    requireSprayTicketCompleteEnabledFor(state.runConfig)
  ) {
    const ticketEffect = {
      kind: 'spray_field' as const,
      productId,
      rateLPerAcre: rateValue,
      ...sprayTicketEffectFields(ticketParsed.ticket),
    };
    const verdict = scoreSprayTicketInstruction({
      ...(typeof input['instructionText'] === 'string'
        ? { instructionText: input['instructionText'] }
        : {}),
      fieldId,
      effectData: ticketEffect,
      policy: 'strict',
    });
    if (verdict.code === 'INCOMPLETE_TICKET') {
      return {
        state,
        code: 'INCOMPLETE_TICKET',
        data: {
          fieldId,
          productId,
          missing: verdict.missing ?? [],
          enablingTool: verdict.enablingTool ?? 'spray_field',
          advice: verdict.advice ?? 'complete the spray ticket',
        },
      };
    }
  }
  for (const [label, value, min, max] of [
    ['pressurePsi', pressurePsi, 15, 120],
    ['boomHeightM', boomHeightM, 0.3, 1.5],
    ['waterVolumeLPerAc', waterVolumeLPerAc, 20, 400],
  ] as const) {
    if (
      value !== undefined &&
      (typeof value !== 'number' || !Number.isFinite(value))
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { field: label, reason: 'sprayer setup must be finite' },
      };
    }
    if (typeof value === 'number' && (value < min || value > max)) {
      return {
        state,
        code: 'SPRAYER_SETUP_OUT_OF_BOUNDS',
        data: { field: label, value, min, max },
      };
    }
  }
  if (tankMixIds !== undefined) {
    if (tankMixIds.length > 4) {
      return {
        state,
        code: 'TANK_MIX_TOO_LARGE',
        data: { tankMixIds, max: 4 },
      };
    }
    const conflict = firstTankMixConflict(productId, tankMixIds);
    if (conflict !== null) {
      return {
        state,
        code: 'TANK_MIX_INCOMPATIBLE',
        data: { productId, tankMixIds, conflict },
      };
    }
  }
  const requestedL = rateValue * acres;
  const matchingLots = state.inventory.filter(
    (lot) => lot.productId === productId && lot.unit === 'L',
  );
  const availableL = matchingLots.reduce(
    (total, lot) => total + lot.quantity,
    0,
  );
  const reservedL = reservedInventoryQuantity(state, (effect) =>
    effect.kind === 'spray_field' && effect.productId === productId
      ? effect.rateLPerAcre
      : null,
  );
  if (requestedL + reservedL > availableL + 1e-9) {
    // Nothing is booked when the shelf is short: a rejected status that names
    // the enabling purchase means an agent cannot mistake it for a queued
    // order waiting for resources.
    return {
      state,
      code: 'INVENTORY_SHORT',
      data: {
        productId,
        requestedL,
        reservedL,
        availableL,
        missingL: Math.round((requestedL + reservedL - availableL) * 100) / 100,
        reason: 'INSUFFICIENT_INVENTORY',
        workOrderStatus: 'rejected',
        enablingTool: 'order_input',
      },
    };
  }
  // Expiry is a clock fact: a delivered lot carries its label shelf life as an
  // absolute ordinal, and legacy `EXPIRED`-marked lots stay refused.
  const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const expiredLot = matchingLots.find((lot) =>
    cropProtectionLotExpired(lot, nowOrdinal),
  );
  if (expiredLot !== undefined && !expiredStockOverride) {
    return {
      state,
      code: 'EXPIRED_STOCK',
      data: {
        productId,
        lotId: expiredLot.id,
        reason: 'expired product stock requires supervisor override',
      },
    };
  }
  // Operator certification is enforced at activation (sprayer_applicator);
  // creation only reserves inventory so scouting can precede the hire.
  const operatorId = stringArgAny(
    input,
    'operatorId',
    'operator',
    'operator_id',
  );
  const operatorPending = operatorId.length === 0;
  const seed = typeof context?.seed === 'string' ? context.seed : 'farmbench';
  const legal = sprayLegalContextWithBuffer(input, state, field, productId);
  const labelViolationPayload = (
    blocks: readonly {
      readonly zoneId: string;
      readonly reason: import('./work-order-label-checks.ts').LabelViolationReason;
      readonly detail?: string;
    }[],
  ) => {
    const enablingTools = labelReasonEnablingTools(
      blocks.map((block) => block.reason),
    );
    return {
      productId,
      fieldId,
      blocks: blocks.map((block) => ({ ...block })),
      enablingTool: enablingTools[0] ?? 'get_field_status',
      enablingTools,
    };
  };
  // A zone-targeted spray refuses on legal-mirror cuts per zone
  // (PHI/REI/plant-back/setback). Off-label rates stay on the BOOK path
  // below (priced per zone at commit).
  if (sprayZones.zones !== undefined) {
    const zoneBlocks = checkZoneSprayBlocks({
      state,
      field,
      productId,
      rateLPerAcre: rateValue,
      targetZoneIds: sprayZones.zones.map((zone) => zone.id),
      seed,
      operatorId,
      operatorPending,
      legal,
    });
    if (zoneBlocks.blocks.length > 0) {
      return {
        state,
        code: 'LABEL_VIOLATION',
        data: labelViolationPayload(zoneBlocks.blocks),
      };
    }
  }
  // The same legal-mirror cuts refuse a standard whole-field spray. Legal
  // context is derived from state/caller once and applied to both paths.
  const standardBlocks = checkStandardSprayBlocks({
    state,
    field,
    productId,
    rateLPerAcre: rateValue,
    seed,
    operatorId,
    operatorPending,
    legal,
  });
  if (standardBlocks.blocks.length > 0) {
    return {
      state,
      code: 'LABEL_VIOLATION',
      data: labelViolationPayload(standardBlocks.blocks),
    };
  }
  // Zoned priced scan reads the zone plot counter when the target zone carries
  // a same-year stamp so the warning/violation agrees with the zone gate.
  const targetZoneIds = sprayZones.zones?.map((zone) => zone.id) ?? [field.id];
  const zonedApplied = targetZoneIds
    .map((zoneId) => {
      const plot = field.zoneSpray?.[zoneId];
      return plot !== undefined &&
        plot.sprayRateYearIndex === state.clock.yearIndex
        ? (plot.sprayRateByProduct?.[productId] ?? 0)
        : undefined;
    })
    .filter((value): value is number => value !== undefined);
  const annualAppliedLPerAcre =
    zonedApplied.length === 0 ? undefined : Math.max(...zonedApplied);
  // Non-legal label cuts are recorded, never blocking: every cut logs a
  // violation for the Night inspection lottery.
  const labelChecks = applySprayLabelChecks({
    state,
    field,
    productId,
    rateLPerAcre: rateValue,
    seed,
    operatorId,
    operatorPending,
    legal,
    ...(annualAppliedLPerAcre === undefined ? {} : { annualAppliedLPerAcre }),
    setup: {
      ...(nozzleId === undefined ? {} : { nozzleId }),
      ...(typeof pressurePsi !== 'number' ? {} : { pressurePsi }),
      ...(typeof boomHeightM !== 'number' ? {} : { boomHeightM }),
      ...(typeof waterVolumeLPerAc !== 'number' ? {} : { waterVolumeLPerAc }),
      ...(tankMixIds === undefined ? {} : { tankMixIds }),
      // The override is consent to apply expired stock, so it only means
      // something when an expired lot is actually on the shelf.
      ...(expiredLot === undefined ? {} : { expiredStockOverride: true }),
    },
  });
  const flagged = labelChecks.state;
  const warnings = labelChecks.warnings;
  // The Night settles the spray charge from the field's crop profile; refuse a
  // booking the farm cannot cover so the charge cannot drive cash negative.
  const sprayGuild = pestGuildForProduct(productId);
  const sprayCropId = field.cropStand?.cropId;
  // A provisional profile named by a recent scouting record (or already
  // stamped on the field) prices the booking, so a PVY/blackleg pass is
  // charged at its own published cost rather than late blight's.
  const scoutedProfileId =
    sprayGuild === undefined || sprayCropId === undefined
      ? undefined
      : (field.scoutingHistory ?? [])
          .map((entry) => entry.treatment?.profileId)
          .find(
            (profileId) =>
              profileId !== undefined &&
              persistedProfileIdForGuild(profileId, sprayGuild, sprayCropId) !==
                undefined,
          );
  const settledSprayProfileId =
    sprayGuild === undefined || sprayCropId === undefined
      ? undefined
      : (persistedProfileIdForGuild(
          field.cropQuality?.settledPestProfileId,
          sprayGuild,
          sprayCropId,
        ) ?? scoutedProfileId);
  const sprayProfile =
    sprayGuild === undefined || sprayCropId === undefined
      ? undefined
      : treatmentProfileForGuild({
          cropId: sprayCropId,
          guild: sprayGuild,
          ...(field.cropStand?.stage === undefined
            ? {}
            : { stage: field.cropStand.stage }),
          ...(settledSprayProfileId === undefined
            ? {}
            : { settledProfileId: settledSprayProfileId }),
        });
  if (sprayProfile !== undefined) {
    const requiredCents = pestTreatmentChargeCents(sprayProfile, acres);
    const availableCreditCents = Math.max(
      0,
      state.finance.operatingLineCents - state.finance.debtCents,
    );
    if (requiredCents > state.finance.cashCents + availableCreditCents) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: {
          fieldId,
          productId,
          requiredCents,
          cashCents: state.finance.cashCents,
          availableCreditCents,
          enablingTool: 'borrow_operating_line',
        },
      };
    }
  }
  // One booked unit value for the product on hand: completion prices an
  // over-application shortfall from the lots it actually consumed, and this
  // stamp is the fallback when it consumed none.
  const sprayLots = state.inventory.filter(
    (lot) =>
      lot.productId === productId && lot.unit === 'L' && lot.quantity > 0,
  );
  const sprayLotLitres = sprayLots.reduce((sum, lot) => sum + lot.quantity, 0);
  const sprayUnitValueCentsPerL =
    sprayLotLitres > 0
      ? Math.round(
          sprayLots.reduce((sum, lot) => sum + lot.valueCents, 0) /
            sprayLotLitres,
        )
      : undefined;
  const created = createOperationWorkOrder(
    flagged,
    'spray',
    { ...input, acres },
    {
      kind: 'spray_field',
      productId,
      rateLPerAcre: rateValue,
      ...(growthStageAtApplication === undefined
        ? {}
        : { growthStageAtApplication }),
      ...(() => {
        const bookingId = stringArgAny(input, 'bookingId', 'booking_id');
        return bookingId.length === 0 ? {} : { bookingId };
      })(),
      ...(nozzleId === undefined ? {} : { nozzleId }),
      ...(typeof pressurePsi !== 'number' ? {} : { pressurePsi }),
      ...(typeof boomHeightM !== 'number' ? {} : { boomHeightM }),
      ...(tankMixIds === undefined ? {} : { tankMixIds }),
      ...(typeof waterVolumeLPerAc !== 'number' ? {} : { waterVolumeLPerAc }),
      // Only a booking that actually consumed expired stock carries the
      // override, so completion never records a violation on in-date stock.
      ...(expiredLot === undefined ? {} : { expiredStockOverride: true }),
      ...(expiredLot === undefined
        ? {}
        : { expiredStockLotId: expiredLot.id.slice(0, 64) }),
      ...(uncleanOverride ? { uncleanOverride: true } : {}),
      ...(sprayerMachineId.length === 0
        ? {}
        : { sprayerMachineId: sprayerMachineId.slice(0, 64) }),
      ...(sprayUnitValueCentsPerL === undefined
        ? {}
        : { sprayUnitValueCentsPerL }),
      ...(legal.strict === true ? { strict: true } : {}),
      ...(legal.labelPolicy === undefined
        ? {}
        : { labelPolicy: legal.labelPolicy }),
      ...sprayTicketEffectFields(ticketParsed.ticket),
    } as WorkOrderEffectData,
    context?.catalog?.equipment
      ? { equipment: context.catalog.equipment }
      : undefined,
  );
  if (created.code !== 'OK' && created.code !== 'QUEUED') {
    // A refused booking must not commit the advisory label violations that
    // were computed on the speculative `flagged` state.
    return { ...created, state };
  }
  const policyCreated =
    ticketPolicy === 'strict' ? withStrictTicketPolicy(created) : created;
  const booked = maybeActivateCropWorkOrder(input, context, policyCreated, {
    requireRunnable: true,
  });
  if (booked.code !== 'OK' && booked.code !== 'QUEUED') {
    return { ...booked, state };
  }
  // REALISM (D): one rate across heterogeneous zones — notice on the booked
  // order, per-zone E deposit/damage at commit. Standard untouched.
  const sprayHetero =
    sprayZones.zones === undefined &&
    (field.zones as readonly { id: string }[] | undefined) !== undefined &&
    isHeterogeneousField(field.zones as never);
  const sprayLabel = CROP_PROTECTION_LABELS[productId];
  const lateApplication = !stageAllowed(
    growthStageAtApplication,
    CROP_STAGE_LADDER,
    sprayLabel?.stageCutoffStage,
  );
  const moaResistance = fieldMoaResistance(flagged.workOrders, fieldId);
  const weedSeedbank = field.weedSeedbank ?? 0.15;
  // Bind one live notice to the booked order so a single notice cannot cover
  // every spray on the field for its whole 30-day window.
  const bookedOrder = booked.state.workOrders.find(
    (order) => !state.workOrders.some((before) => before.id === order.id),
  );
  const boundState =
    bookedOrder === undefined
      ? booked.state
      : bindPollinatorNoticeToOrder(
          booked.state,
          fieldId,
          bookedOrder.id,
          state.clock,
        );
  return {
    ...booked,
    state: boundState,
    data: {
      ...asRecord(booked.data),
      ...(sprayZones.ignoredArgs === undefined
        ? {}
        : { ignoredZoneAcres: sprayZones.ignoredArgs }),
      ...(warnings.length > 0 ? { warnings } : {}),
      standingMultiplier: pricedSprayStandingMultiplier(state, fieldId),
      pollinatorNoticeActive: pollinatorNoticeActive(
        boundState,
        fieldId,
        state.clock,
        bookedOrder?.id,
      ),
      resistance: Math.round(moaResistance * 100) / 100,
      seedbankPct: Math.round(weedSeedbank * 1000) / 10,
      ...(growthStageAtApplication === undefined
        ? {}
        : { growthStage: growthStageAtApplication }),
      ...(lateApplication ? { lateApplication: true } : {}),
      ...(sprayHetero
        ? {
            notices: [
              mixedFieldNotice(
                fieldId,
                'spray',
                (field.zones as never[]).map((z: never) => ({
                  zoneId: (z as { id: string }).id,
                  ok: true,
                })),
              ),
            ],
          }
        : {}),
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
    return {
      state,
      code: 'UNKNOWN_FIELD',
      data: { message: 'unknown field', enablingTool: 'get_fields', fieldId },
    };
  }
  const mmValue = input['mm'] ?? input['depthMm'] ?? input['depth_mm'];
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
  // REALISM (work-order coverage): zoneId/zones[] scope irrigation to zone acres.
  const irrigateZones = acresForZoneCreate(field, input);
  if (irrigateZones.error !== undefined) {
    return zoneScopeRefusal(state, irrigateZones.error);
  }
  const acres = irrigateZones.acres;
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
  // Pivot uniformity + peak-window staging ride the effect seam so completion
  // can weight the pass and the walk-the-pivot check has something to find.
  const uniformityRaw = input['uniformityPct'] ?? input['uniformity_pct'];
  if (
    uniformityRaw !== undefined &&
    (typeof uniformityRaw !== 'number' ||
      !Number.isFinite(uniformityRaw) ||
      uniformityRaw < 0 ||
      uniformityRaw > 100)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'uniformity_pct',
        reason: 'uniformity must be within 0-100',
      },
    };
  }
  const irrigationStageRaw = input['growthStage'] ?? input['growth_stage'];
  if (
    irrigationStageRaw !== undefined &&
    typeof irrigationStageRaw !== 'string'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'growth_stage', reason: 'growth stage must be a string' },
    };
  }
  const created = createOperationWorkOrder(
    state,
    'irrigate_run',
    { ...input, acres },
    {
      kind: 'irrigate_field',
      mm: mmValue,
      ...(typeof uniformityRaw !== 'number'
        ? {}
        : { uniformityPct: uniformityRaw }),
      ...(typeof irrigationStageRaw !== 'string'
        ? {}
        : { growthStage: irrigationStageRaw }),
    },
  );
  if (created.code !== 'OK') return created;
  // Irrigation can post an electricity expense at completion, so the order
  // must be runnable before it is booked — never a charged `proposed` no-op.
  return maybeActivateCropWorkOrder(input, undefined, created, {
    requireRunnable: true,
  });
}

/** Creates an irrigation winterisation work order ahead of the hard-freeze deadline. */
export function createWinteriseIrrigationWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return {
      state,
      code: 'UNKNOWN_FIELD',
      data: { message: 'unknown field', enablingTool: 'get_fields', fieldId },
    };
  }
  // Nothing to winterise on dryland: no right on record and no tracked pivot.
  if (
    !hasIrrigationSystem({
      ...(state.water === undefined ? {} : { water: state.water }),
      fieldId,
      ...(field.pivotUniformityPct === undefined
        ? {}
        : { pivotUniformityPct: field.pivotUniformityPct }),
      ...(field.parcelFeatures === undefined
        ? {}
        : { parcelFeatures: field.parcelFeatures }),
    })
  ) {
    return {
      state,
      code: 'NO_IRRIGATION_SYSTEM',
      data: { fieldId, reason: 'field has no irrigation system to winterise' },
    };
  }
  // When the farm owns a pivot installed on this field, winterisation binds to
  // that asset: an undelivered or broken pivot cannot be winterised from afar.
  // A field with only a water right keeps the water-engineering path (F-04).
  const installedPivot = state.machinery.machines.find(
    (machine) =>
      machine.equipmentId === 'irrigation_pivot' &&
      machine.installedFieldId === fieldId,
  );
  if (installedPivot !== undefined) {
    if (
      !machineDelivered(installedPivot, state.clock.yearIndex, state.clock.day)
    ) {
      return {
        state,
        code: 'MACHINE_NOT_DELIVERED',
        data: {
          fieldId,
          machineId: installedPivot.machineId,
          availableDay: installedPivot.availableDay ?? null,
          availableYearIndex: installedPivot.availableYearIndex ?? null,
          enablingTool: 'get_machinery_status',
        },
      };
    }
    if (installedPivot.outOfService === true || installedPivot.condition <= 0) {
      return {
        state,
        code: 'MACHINE_OUT_OF_SERVICE',
        data: {
          fieldId,
          machineId: installedPivot.machineId,
          condition: installedPivot.condition,
          enablingTool: 'repair_machine',
        },
      };
    }
  }
  const created = createOperationWorkOrder(
    state,
    'winterise_irrigation',
    { ...input, fieldId, acres: field.acres },
    { kind: 'winterise_irrigation' },
  );
  if (created.code !== 'OK') return created;
  // Doing the work before the deadline stands the Night burst-pipe check
  // down; booking it late still counts once it completes.
  const status = winterisationStatus({
    ...(field.winterisedYearIndex === undefined
      ? {}
      : { winterisedYearIndex: field.winterisedYearIndex }),
    ...(field.winterisedDay === undefined
      ? {}
      : { winterisedDay: field.winterisedDay }),
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
  const view = {
    dueDay: status.dueDay,
    ...(status.overdue
      ? { warnings: ['winterisation_overdue:complete_before_the_next_freeze'] }
      : {}),
  };
  if (status.winterised) {
    return {
      state,
      code: 'ALREADY_CONTAINED',
      data: {
        ...view,
        fieldId,
        rejectionCode: 'ALREADY_WINTERISED',
        alreadyWinterised: true,
      },
    };
  }
  // A queued winterise order already owns this crop year's fee: charging and
  // creating a second order on a repeat call would double-post the service.
  const pendingWinterise = state.workOrders.some(
    (order) =>
      order.fieldId === fieldId &&
      order.operation === 'winterise_irrigation' &&
      !['complete', 'cancelled', 'failed'].includes(order.status),
  );
  if (pendingWinterise) {
    return {
      state,
      code: 'ALREADY_CONTAINED',
      data: {
        ...view,
        fieldId,
        rejectionCode: 'ALREADY_BOOKED',
        alreadyBooked: true,
      },
    };
  }
  if (state.finance.cashCents < WINTERISATION_COST_CENTS) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        fieldId,
        requiredCents: WINTERISATION_COST_CENTS,
        cashCents: state.finance.cashCents,
      },
    };
  }
  // One balanced utilities/cash posting for the priced close-out. It is booked
  // once per crop year because an already-winterised field returns above and
  // only after any machine activation accepts, so a refused capability never
  // strands a fee on a paused order.
  const postWinteriseFee = (base: FarmState): FarmState => {
    const ledger = postLedgerEntry(
      base.ledger,
      base.clock,
      `Winterise irrigation: ${fieldId}`,
      [
        {
          accountId: 'utilities',
          direction: 'debit',
          amountCents: WINTERISATION_COST_CENTS,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: WINTERISATION_COST_CENTS,
        },
      ],
    );
    return {
      ...base,
      ledger,
      finance: {
        ...base.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
  };
  const machineId = stringArgAny(input, 'machineId', 'machine_id');
  const operatorId = stringArgAny(
    input,
    'operatorId',
    'operator',
    'operator_id',
  );
  if (machineId.length > 0 && operatorId.length > 0) {
    const activated = maybeActivateCropWorkOrder(input, context, created, {
      requireRunnable: false,
    });
    if (activated.code !== 'OK' && activated.code !== 'QUEUED') {
      // Drop the unactivated proposal so a capability refusal leaves no
      // stranded order and no fee; the field was never winterised.
      const createdOrderId = created.state.workOrders.at(-1)?.id;
      const refusedState =
        createdOrderId === undefined
          ? activated.state
          : {
              ...activated.state,
              workOrders: activated.state.workOrders.filter(
                (order) => order.id !== createdOrderId,
              ),
            };
      return {
        ...activated,
        state: refusedState,
        data: {
          ...asRecord(activated.data),
          ...view,
          winterisationCostCents: 0,
        },
      };
    }
    return {
      ...activated,
      state: postWinteriseFee(activated.state),
      data: {
        ...asRecord(activated.data),
        ...view,
        winterisationCostCents: WINTERISATION_COST_CENTS,
      },
    };
  }
  const paidState = postWinteriseFee(created.state);
  const order = paidState.workOrders.at(-1);
  if (order === undefined) return { ...created, state: paidState };
  const completedOrder = completeRecordedWorkOrder(
    order,
    paidState.clock.ticks,
  );
  const workOrders = [...paidState.workOrders];
  workOrders[workOrders.length - 1] = completedOrder;
  const stamped = applyWinteriseCompletion(
    { ...paidState, workOrders },
    completedOrder,
    paidState.clock,
  );
  return {
    state: stamped,
    code: 'OK',
    data: {
      ...asRecord(created.data),
      ...view,
      status: 'complete',
      progressPct: 100,
      winterised: true,
      completed: true,
      winterisationCostCents: WINTERISATION_COST_CENTS,
    },
  };
}

/** Residue fate requested on a terminate order; absent leaves the default. */
function residueFateArg(
  input: Record<string, unknown>,
): ResidueFate | undefined {
  const raw = input['residueFate'] ?? input['residue_fate'];
  return raw === 'removed' || raw === 'returned' ? raw : undefined;
}

/** Creates a terminate-cover/crop work order that clears the field stand. */
export function createTerminateWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return {
      state,
      code: 'UNKNOWN_FIELD',
      data: { message: 'unknown field', enablingTool: 'get_fields', fieldId },
    };
  }
  // REALISM (D): zoned fields terminate per zone — whole-field verbs fan out
  // with a MIXED_FIELD notice (route-and-price), never refused. `standard`
  // (no `zones` key) keeps the legacy path untouched.
  const fieldZones = field.zones as
    | readonly { id: string; acres: number; cropStand?: unknown }[]
    | undefined;
  if (fieldZones !== undefined && fieldZones.length > 0) {
    return createZonedTerminateWorkOrder(
      state,
      input,
      field,
      fieldZones as never,
      context,
    );
  }
  if (field.cropStand === undefined) {
    return { state, code: 'NO_CROP', data: { fieldId } };
  }
  if (!terminationAllowedForStand(field.cropStand)) {
    return {
      state,
      code: NOT_A_COVER,
      data: {
        fieldId,
        cropId: field.cropStand.cropId,
        reason:
          'termination requires a failed stand, a hail-damaged stand at the replant threshold, a chilling-short vernalizing stand, or a bankable cover crop',
      },
    };
  }
  const residueFate = residueFateArg(input);
  return createOperationWorkOrder(
    state,
    'terminate_cover',
    { ...input, fieldId, acres: field.acres },
    {
      kind: 'terminate_crop',
      ...(residueFate === undefined ? {} : { residueFate }),
    },
  );
}

/**
 * Adds scheduling details to a crop-work proposal. Work that can charge an
 * agent (`requireRunnable`) is activated or queued, never left as a charged
 * `proposed` order; proposals that are deliberately held for later booking
 * (harvest/terminate) keep the legacy activation hint.
 */
function activateCropWorkOrderCore(
  args: unknown,
  context: ToolInvocationContext | undefined,
  proposed: ToolInvocationResult,
  options: { readonly requireRunnable?: boolean } = {},
): ToolInvocationResult {
  if (proposed.code !== 'OK') {
    return proposed;
  }
  const order = proposed.state.workOrders.at(-1);
  if (order === undefined) {
    throw new TypeError('crop work order proposal was not persisted');
  }
  const input = asRecord(args);
  const machineId = stringArgAny(input, 'machineId', 'machine_id');
  const callerOperatorId = stringArgAny(
    input,
    'operatorId',
    'operator',
    'operator_id',
  );
  // The certifying operator is a persisted fact: prefer a task assignment bound
  // to this order, then an operator already stamped on the order. A caller may
  // only supply the binding when no state authority exists; when one exists the
  // caller keys are echoed as ignored so nobody can claim owner certification.
  const assignmentWorkerId = proposed.state.taskAssignments?.find(
    (assignment) => assignment.workOrderId === order.id,
  )?.workerId;
  const persistedOperatorId = assignmentWorkerId ?? order.operatorId ?? '';
  const operatorId =
    persistedOperatorId.length > 0 ? persistedOperatorId : callerOperatorId;
  const ignoredOperatorArgs =
    persistedOperatorId.length > 0
      ? ['operatorId', 'operator', 'operator_id'].filter(
          (key) => input[key] !== undefined,
        )
      : [];
  if (machineId.length === 0 && operatorId.length === 0) {
    if (
      options.requireRunnable !== true ||
      order.configuredAttachmentId === 'hand'
    ) {
      return withActivationView(
        proposed,
        proposed.state,
        order.id,
        'activate_work_order',
      );
    }
    return bindRunnableCropWorkOrder(proposed.state, context, order);
  }
  if (
    (machineId.length === 0 && order.configuredAttachmentId !== 'hand') ||
    operatorId.length === 0
  ) {
    if (options.requireRunnable !== true) {
      return withActivationView(
        {
          state: proposed.state,
          code: 'VALIDATION_ERROR',
          data: {
            fields: ['machine_id', 'operator'],
            reason: 'both machine_id and operator are required to activate',
          },
        },
        proposed.state,
        order.id,
        'activate_work_order',
      );
    }
    return {
      state: {
        ...proposed.state,
        workOrders: proposed.state.workOrders.filter(
          (candidate) => candidate.id !== order.id,
        ),
      },
      code: 'VALIDATION_ERROR',
      data: {
        fields: [machineId.length === 0 ? 'machine_id' : 'operator'],
        reason: 'machine_id and operator must be supplied together',
      },
    };
  }
  const activated = activateOperationWorkOrder(
    proposed.state,
    {
      id: order.id,
      machineId,
      operatorId,
      ...(stringArgAny(input, 'attachmentId', 'attachment_id').length > 0
        ? {
            attachmentId: stringArgAny(
              input,
              'attachmentId',
              'attachment_id',
              'implementId',
              'implement_id',
            ),
          }
        : stringArgAny(input, 'implementId', 'implement_id').length > 0
          ? {
              attachmentId: stringArgAny(input, 'implementId', 'implement_id'),
            }
          : {}),
    },
    capacityResourcesForState(
      proposed.state,
      context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES,
      context?.catalog?.equipment,
    ),
    context?.catalog?.equipment
      ? { equipment: context.catalog.equipment }
      : undefined,
  );
  if (activated.code === 'OK' || activated.code === 'QUEUED') {
    return withActivationView(
      {
        ...activated,
        data: {
          ...asRecord(activated.data),
          ...(ignoredOperatorArgs.length === 0
            ? {}
            : { ignoredArgs: ignoredOperatorArgs }),
        },
      },
      activated.state,
      order.id,
    );
  }
  // Capability and power gates are compliance failures, not capacity pressure:
  // reject them outright with the configuring tool so no stand/cash is minted.
  if (
    activated.code === 'IMPLEMENT_INCOMPATIBLE' ||
    activated.code === 'NO_CAPABLE_EQUIPMENT' ||
    activated.code === 'CROP_SCOPE_MISMATCH' ||
    activated.code === 'UNCLEANED_CHANGEOVER' ||
    activated.code === 'SPRAYER_REQUIRED'
  ) {
    // A capability/power refusal means the order never became runnable: drop
    // the proposal so no stranded `proposed` order remains (it would keep
    // reserving inventory, e.g. lime tons, after the refusal was reported).
    const refusedState = {
      ...proposed.state,
      workOrders: proposed.state.workOrders.filter(
        (candidate) => candidate.id !== order.id,
      ),
    };
    // A missing machine is not a configuration bug: name the tool that can
    // actually close the gap (buy a machine on an empty fleet, hire a
    // contractor when the owned fleet has nothing capable).
    const refusalEnablingTool =
      activated.code === 'NO_CAPABLE_EQUIPMENT'
        ? (proposed.state.machinery?.machines ?? []).length === 0
          ? 'buy_machine'
          : 'hire_contractor'
        : 'configure_machine';
    const view = withActivationView(
      {
        state: refusedState,
        code: activated.code,
        data: {
          ...asRecord(activated.data),
          enablingTool: refusalEnablingTool,
        },
      },
      refusedState,
      order.id,
    );
    return activated.code === 'CROP_SCOPE_MISMATCH'
      ? {
          ...view,
          data: { ...asRecord(view.data), workOrderStatus: 'refused' },
        }
      : view;
  }
  // Pure capacity failures stay queued so the scheduler can bind a freed slot;
  // bad work is never performed just because it was booked. Name the real
  // prerequisite (laid-up machine, missing spreader, etc.) instead of always
  // blaming phase capacity (F06).
  const workOrders = [...proposed.state.workOrders];
  const index = workOrders.findIndex((candidate) => candidate.id === order.id);
  const activatedData = asRecord(activated.data);
  const capacityCodes = new Set([
    'MACHINE_BUSY',
    'OPERATOR_BUSY',
    'PHASE_CAPACITY',
  ]);
  const queuedReason = capacityCodes.has(activated.code)
    ? 'phase_capacity'
    : activated.code;
  if (index >= 0) workOrders[index] = queueWorkOrder(order, queuedReason);
  const state = { ...proposed.state, workOrders };
  return withActivationView(
    {
      state,
      code: 'QUEUED',
      data: {
        ...activatedData,
        queuedReason,
        pausedReason: queuedReason,
        enablingTool:
          typeof activatedData['enablingTool'] === 'string'
            ? activatedData['enablingTool']
            : 'activate_work_order',
      },
    },
    state,
    order.id,
  );
}

export function maybeActivateCropWorkOrder(
  args: unknown,
  context: ToolInvocationContext | undefined,
  proposed: ToolInvocationResult,
  options: { readonly requireRunnable?: boolean } = {},
): ToolInvocationResult {
  const result = activateCropWorkOrderCore(args, context, proposed, options);
  const order = proposed.state.workOrders.at(-1);
  if (order?.operation !== 'harvest') return result;
  const field = proposed.state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  if (field === undefined) return result;
  return {
    ...result,
    data: {
      ...asRecord(result.data),
      ...harvestCeilingAdvisory(order, field),
    },
  };
}

/** Split work-order builders live in their own modules; import them directly. */
