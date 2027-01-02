/** Defines agent tools for field operations and crop work-order management. */
import { absoluteRunDay } from '../../core/calendar.ts';
import { errorMessage } from '../../core/errors.ts';
import { uniform } from '../../core/rng.ts';
import { acresToHectares } from '../../core/units.ts';
import {
  fieldPestQuality,
  pestPressureComponents,
  pestWeatherInputFor,
  weededRecently,
} from '../../engine/agronomy.ts';
import { cutBlackoutUntilDate } from '../../engine/apiary-bloom.ts';
import {
  CROP_PROTECTION_LABELS,
  carryoverPlantBackDays,
  carryoverPlantBackMet,
  DUPLICATE_SPRAY,
  duplicateSprayForField,
  isHerbicideProductId,
  scoutingVisibleResistance,
  sprayDriftDecision,
  sprayLabelPolicy,
  weedEconomicsFromCatalogRow,
  weedLadderCostOrdering,
  weedStageFromSeedbank,
  weedToolDecision,
  weedToolEconomics,
} from '../../engine/application-constraints.ts';
import {
  activeBeneficialReleaseView,
  BENEFICIAL_PROFILES,
  beneficialEconomicsAdvisory,
  beneficialProvenanceId,
  beneficialReleasedToday,
  cropRelevantBeneficialSuppression,
  isBeneficialId,
  releaseBeneficials,
} from '../../engine/beneficials.ts';
import { clockAtTick } from '../../engine/clock.ts';
import { driftComplaintRisk } from '../../engine/community.ts';
import {
  mechanicalResistanceView,
  sprayDecisionWeather,
} from '../../engine/crop-operations.ts';
import {
  cropPlanBudget,
  cropPlanLedgerVariance,
  latestCropPlan,
  recordCropPlan,
} from '../../engine/crop-plan.ts';
import {
  representativeFieldStand,
  sprayControlRecently,
} from '../../engine/crop-zones.ts';
import { applyEffects } from '../../engine/effects.ts';
import { isEventActive } from '../../engine/events.ts';
import { winterRationForHousing } from '../../engine/grazing.ts';
import { validatePastureAssignment } from '../../engine/housing.ts';
import { PASTURE_FORAGE_CEILING_KG_HA } from '../../engine/housing-grazing.ts';
import { scoutingSensorMultiplier } from '../../engine/info-sensors.ts';
import { infoDate } from '../../engine/info-state.ts';
import { scoutingSubscriptionMultiplier } from '../../engine/info-subscriptions.ts';
import {
  OWNER_OPERATOR_BANDS,
  ownerDailyHourCeiling,
  recordOperatorHoursWorked,
  updateWorkerDay,
  type WorkerState,
  workerAvailable,
  workerWithinDailyShiftCap,
} from '../../engine/labor.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import { effectiveWaterHeated } from '../../engine/livestock-husbandry.ts';
import { daysToFull } from '../../engine/manure-storage.ts';
import {
  PEST_PROFILES,
  type PestKind,
  pestProfileIdsForPressure,
  treatmentProfileForGuild,
} from '../../engine/pests.ts';
import type { CropStand } from '../../engine/phenology.ts';
import { BLOOM_CROPS } from '../../engine/pollination-crops.ts';
import { nextFieldScoutingId } from '../../engine/scouting.ts';
import {
  herbicideCarryoverBand,
  herbicideDaysToSafe,
  slopePctForField,
} from '../../engine/soil.ts';
import {
  assessSoilTestSamplingConditions,
  createSoilTestRecord,
  type SoilTestSamplingConditions,
  soilTestResultAvailable,
} from '../../engine/soil-test.ts';
import {
  DEFAULT_TILE_SYSTEM,
  derivedDrainageGeometry,
  installTile,
  type TileSystem,
  tileInstallationCostCents,
  validateTileSystem,
  WATERWAY_FRACTION_MAX,
  WET_SPOT_FRACTION_MAX,
} from '../../engine/tile-drainage.ts';
import {
  isTillageSystem,
  tillageConflictReason,
  tillageSystemForbids,
} from '../../engine/tillage-policy.ts';
import { servicePivot, waterOpsFor } from '../../engine/water-operations.ts';
import {
  irrigationWindowAdvice,
  walkPivotInspection,
} from '../../engine/water-rights.ts';
import {
  dailyWeather,
  type FieldWeatherProfile,
  fieldWeather,
  publishedFieldWeatherForField,
  weatherForRunDay,
  weatherForStateRead,
} from '../../engine/weather.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import { asRecord, numberArg, stringArgAny } from '../registry-types.ts';
import { createHarvestWorkOrder } from '../registry-work-order-harvest.ts';
import { createLimeWorkOrder } from '../registry-work-order-lime.ts';
import { createPlantingWorkOrder } from '../registry-work-order-planting.ts';
import { acresForZoneCreate } from '../registry-work-order-zones.ts';
import {
  createFertilizerWorkOrder,
  createIrrigateWorkOrder,
  createSprayWorkOrder,
  createTerminateWorkOrder,
  createWinteriseIrrigationWorkOrder,
} from '../registry-work-orders.ts';
import {
  strictLabelPolicy,
  waterSetbackSprayRefusal,
} from '../work-order-label-checks.ts';
import { workWindowBlock } from '../work-window-gates.ts';
import { assertIrrigationOrderGates } from './field-work-irrigation-gates.ts';
import {
  recentGuildSprayActive,
  sprayResistanceDecision,
  sprayThresholdBlock,
  withRecordedSprayMode,
} from './field-work-resistance.ts';
import { addOwnerHours, ownerHoursToday } from './info-common.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

export { assertIrrigationOrderGates };

declare module '../../engine/state/field-state.ts' {
  interface ScoutingObservationState {
    readonly treatment?: {
      readonly treat: boolean;
      readonly economicThreshold: number;
      readonly currentPressure: number;
      readonly profileId: string;
    } | null;
  }
}

/**
 * Provisional sampling hours charged to a hired hand per soil composite.
 * Purpose: a worker-bound sample consumes the hand's shift instead of free
 * owner time. Owner: tools/registry/field-work.ts; estimate/low, pending a
 * calibrated labour register. Sync: composite count comes from the state-
 * derived soil-test record, never from caller-supplied hours.
 */
export const SOIL_TEST_WORKER_HOURS_PER_COMPOSITE = 0.5;

type SoilTestConditionsArg =
  | {
      readonly ok: true;
      readonly conditions: SoilTestSamplingConditions | null;
    }
  | { readonly ok: false; readonly reason: string };

/**
 * Parses caller-supplied sampling conditions. Invalid agent input is reported
 * as a reason so the tool can return a VALIDATION_ERROR envelope with the
 * original state instead of throwing a harness-classified TypeError.
 */
function soilTestConditionsArg(value: unknown): SoilTestConditionsArg {
  if (value === undefined) return { ok: true, conditions: null };
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, reason: 'samplingConditions must be an object' };
  }
  const input = value as Record<string, unknown>;
  const allowed: readonly string[] = [
    'daysSinceFertilizerApplication',
    'daysSinceManureApplication',
    'waterContentFraction',
    'saturationFraction',
    'waterFilledPoreSpace',
    'precipitationPastSevenDaysMm',
    'precipitationHistoryDays',
  ];
  for (const key of Object.keys(input)) {
    const entry = input[key];
    if (!allowed.includes(key)) {
      return { ok: false, reason: `unknown sampling condition: ${key}` };
    }
    if (
      entry !== null &&
      (typeof entry !== 'number' || !Number.isFinite(entry))
    ) {
      return {
        ok: false,
        reason: `sampling condition ${key} must be a number`,
      };
    }
  }
  const conditions = input as unknown as SoilTestSamplingConditions;
  try {
    assessSoilTestSamplingConditions(conditions);
  } catch (error) {
    return { ok: false, reason: errorMessage(error) };
  }
  return { ok: true, conditions };
}

/**
 * Zone scope args exposed on whole-field work verbs. `zoneId` covers one zone;
 * `zones[]` covers an ordered set of ids (or `{id, acres?}` objects). Agents
 * discover ids with get_zone_detail. Omitting both keeps the whole-field path.
 */
const ZONE_SCOPE_ITEM: Record<string, unknown> = {
  oneOf: [
    { type: 'string' },
    {
      type: 'object',
      properties: {
        id: { type: 'string' },
        acres: { type: 'number', minimum: 0 },
        zoneAcres: { type: 'number', minimum: 0 },
      },
    },
  ],
};

const ZONE_SCOPE_PROPERTIES: Readonly<Record<string, Record<string, unknown>>> =
  {
    zoneId: {
      type: 'string',
      description: 'Scope the work to one zone; ids come from get_zone_detail.',
    },
    zone_id: {
      type: 'string',
      description: 'Scope the work to one zone; ids come from get_zone_detail.',
    },
    zones: {
      type: 'array',
      description:
        'Scope the work to several zones (ids or {id, acres?} objects); ids come from get_zone_detail.',
      items: ZONE_SCOPE_ITEM,
    },
    zoneIds: {
      type: 'array',
      description: 'Alias of zones; ids come from get_zone_detail.',
      items: ZONE_SCOPE_ITEM,
    },
    zone_ids: {
      type: 'array',
      description: 'Alias of zones; ids come from get_zone_detail.',
      items: ZONE_SCOPE_ITEM,
    },
    zoneAcres: {
      type: 'number',
      minimum: 0,
      description:
        'Explicit acres for a single zoneId; otherwise field-derived.',
    },
    zone_acres: {
      type: 'number',
      minimum: 0,
      description:
        'Explicit acres for a single zone_id; otherwise field-derived.',
    },
    coveragePolygon: {
      type: 'array',
      minItems: 3,
      description:
        'Optional [{xM,yM}] field-coordinate polygon clipping which cells of a zone-scoped pass are actually worked (sub-zone partial coverage).',
      items: {
        type: 'object',
        properties: {
          xM: { type: 'number' },
          yM: { type: 'number' },
        },
        required: ['xM', 'yM'],
      },
    },
    coverage_polygon: {
      type: 'array',
      minItems: 3,
      description:
        'Alias of coveragePolygon; clips the worked mask for a zone-scoped pass.',
      items: {
        type: 'object',
        properties: {
          xM: { type: 'number' },
          yM: { type: 'number' },
        },
        required: ['xM', 'yM'],
      },
    },
  };

const ZONE_WORK_HINT =
  ' Optional zoneId or zones[] scopes the work to specific zones (discover ids with get_zone_detail); unknown zone ids are refused.';

/**
 * Closed, hand-written provider schema for `spray_field`. Purpose: the generic
 * fallback vocabulary advertises hundreds of unrelated keys (animal, harvest,
 * finance) on a crop-protection booking. Owner: tools/registry/field-work.ts.
 * Sync: every key the handler reads is listed here with its alias; unknown keys
 * are refused by `additionalProperties: false`.
 */
const SPRAY_FIELD_INPUT_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    fieldId: { type: 'string' },
    field_id: { type: 'string' },
    productId: { type: 'string' },
    product_id: { type: 'string' },
    rateLPerAc: { type: 'number', minimum: 0 },
    rate_l_ac: { type: 'number', minimum: 0 },
    acres: { type: 'number', exclusiveMinimum: 0 },
    ...ZONE_SCOPE_PROPERTIES,
    machineId: { type: 'string' },
    machine_id: { type: 'string' },
    operatorId: { type: 'string' },
    operator_id: { type: 'string' },
    attachId: { type: 'string' },
    attachmentId: { type: 'string' },
    attachment_id: { type: 'string' },
    implementId: { type: 'string' },
    implement_id: { type: 'string' },
    requiredAttachmentId: { type: 'string' },
    required_attachment_id: { type: 'string' },
    headerId: { type: 'string' },
    header_id: { type: 'string' },
    nozzleId: { type: 'string' },
    nozzle_id: { type: 'string' },
    pressurePsi: { type: 'number', minimum: 0 },
    pressure_psi: { type: 'number', minimum: 0 },
    boomHeightM: { type: 'number', minimum: 0 },
    boom_height_m: { type: 'number', minimum: 0 },
    waterVolumeLPerAc: { type: 'number', minimum: 0 },
    water_volume_l_ac: { type: 'number', minimum: 0 },
    tankMixIds: { type: 'array', items: { type: 'string' }, maxItems: 4 },
    tank_mix_ids: { type: 'array', items: { type: 'string' }, maxItems: 4 },
    expiredStockOverride: { type: 'boolean' },
    expired_stock_override: { type: 'boolean' },
    uncleanOverride: { type: 'boolean' },
    unclean_override: { type: 'boolean' },
    sprayerMachineId: { type: 'string' },
    sprayer_machine_id: { type: 'string' },
    growthStage: { type: 'string' },
    growthStageAtApplication: { type: 'string' },
    growth_stage_at_application: { type: 'string' },
    mapRef: { type: 'string' },
    map_ref: { type: 'string' },
    bufferM: { type: 'number', minimum: 0 },
    buffer_m: { type: 'number', minimum: 0 },
    bufferMRequired: { type: 'number', minimum: 0 },
    requiredBufferM: { type: 'number', minimum: 0 },
    zoneBufferM: { type: 'number', minimum: 0 },
    stopRule: {
      type: 'object',
      properties: {
        windKphMax: { type: 'number', minimum: 0 },
        rainRisk: { type: 'string' },
      },
      additionalProperties: true,
    },
    stop_rule: {
      type: 'object',
      properties: {
        windKphMax: { type: 'number', minimum: 0 },
        rainRisk: { type: 'string' },
      },
      additionalProperties: true,
    },
    rateCardId: { type: 'string' },
    rate_card_id: { type: 'string' },
    readBack: { type: 'object', additionalProperties: true },
    read_back: { type: 'object', additionalProperties: true },
    strict: { type: 'boolean' },
    strictLabelMode: { type: 'boolean' },
    strict_label_mode: { type: 'boolean' },
    strictPolicy: { type: 'boolean' },
    strict_policy: { type: 'boolean' },
    ticketPolicy: { type: 'string', enum: ['strict', 'advisory'] },
    ticket_policy: { type: 'string', enum: ['strict', 'advisory'] },
    labelPolicy: { type: 'string', enum: ['standard', 'strict'] },
    label_policy: { type: 'string', enum: ['standard', 'strict'] },
    trafficOverride: { type: 'boolean' },
    bookingId: { type: 'string' },
    booking_id: { type: 'string' },
    instructionText: { type: 'string' },
    // Timing hints are fallbacks only when no persisted field authority exists.
    harvestDay: { type: 'number' },
    harvest_day: { type: 'number' },
    hoursSinceApplication: { type: 'number' },
    hours_since_application: { type: 'number' },
    plantBackElapsedDays: { type: 'number' },
    plant_back_elapsed_days: { type: 'number' },
    distanceToSensitiveM: { type: 'number', minimum: 0 },
    distance_to_sensitive_m: { type: 'number', minimum: 0 },
    dry_run: { type: 'boolean' },
  },
};

// @lat: [[tool-catalog#Tool catalog#Field and animals#Field work and scheduling]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
// @lat: [[crop-operations#Crop operations#Harvest losses and field history]]
/** Shared field work tool entries constant used across field work calculations. */
const BENEFICIAL_REFUSAL_REASONS: Readonly<Record<string, string>> = {
  UNKNOWN_FIELD: 'unknown field',
  NO_ACTIVE_CROP: 'field has no active crop',
  INCOMPATIBLE_BENEFICIAL: 'no published pest target on this crop',
  STAGE_INELIGIBLE:
    'the crop has passed every target pest susceptible stage for this release',
  RECORD_CAP_EXCEEDED: 'six active releases already cap this field',
  INSUFFICIENT_INVENTORY:
    'the requested or matching beneficial lot has no units left',
  INSUFFICIENT_FUNDS: 'cash is below the release cost after any lot credit',
};

const BENEFICIAL_REFUSAL_ENABLING_TOOLS: Readonly<Record<string, string>> = {
  UNKNOWN_FIELD: 'get_fields',
  NO_ACTIVE_CROP: 'plant_field',
  INCOMPATIBLE_BENEFICIAL: 'get_observation',
  STAGE_INELIGIBLE: 'scout_field',
  RECORD_CAP_EXCEEDED: 'get_observation',
  INSUFFICIENT_INVENTORY: 'order_input',
  INSUFFICIENT_FUNDS: 'get_profit_levers',
};

function beneficialRefusalReason(code: string): string {
  return BENEFICIAL_REFUSAL_REASONS[code] ?? code;
}

function beneficialRefusalEnablingTool(code: string): string {
  return BENEFICIAL_REFUSAL_ENABLING_TOOLS[code] ?? 'get_observation';
}

export const fieldWorkToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 11,
    tool: {
      name: 'plant_field',
      domain: 'field_work',
      action: 'plant',
      phase: '*',
      description:
        'Create a field planting work order. seed_units is total seed in the first catalog rate unit; seed must be in inventory, and a shortage leaves the order queued with order_input recovery. Pass machine_id and operator to bind exactly those resources; omit both to auto-bind a free capable pair or queue, and supplying only one is refused with VALIDATION_ERROR. Machines laid up for winter must be unlaid (unlay_machine) and configured with a planter attachment (configure_machine) before planting runs; a MACHINE_LAID_UP response names the machineId. Hiring crew does not remove the operator requirement. A field carrying a perennial block is occupied and cannot be planted to an annual crop. Residual herbicide carryover enforces a plant-back wait after the last spray; mechanical weeding does not restart it. An untrafficable field is refused by default; pass trafficOverride:true to force the work and accept the extra mud wear/fuel settlement. Pass rotationPolicy:strict to hard-refuse a tight-rotation planting with ROTATION_REJECTED; the default advisory policy still books and returns the priced rotation warnings.' +
        ZONE_WORK_HINT,
      inputSchema: schemaWithExtraArgs('plant_field', 'field_work', {
        ...ZONE_SCOPE_PROPERTIES,
        rotationPolicy: {
          type: 'string',
          enum: ['advisory', 'strict'],
          description:
            'advisory (default) books and prices a tight rotation; strict refuses with ROTATION_REJECTED.',
        },
        rotation_policy: {
          type: 'string',
          enum: ['advisory', 'strict'],
        },
        strictPolicy: { type: 'boolean' },
        strict_policy: { type: 'boolean' },
        strict: { type: 'boolean' },
        dueDay: {
          type: 'integer',
          minimum: 1,
          maximum: 365,
          description:
            'Crop-year day the planting is due; defaults to the crop planting window close.',
        },
        due_day: { type: 'integer', minimum: 1, maximum: 365 },
        operator: {
          type: 'string',
          description:
            'Alias of operatorId: bind this worker to the planting order.',
        },
        trafficOverride: {
          type: 'boolean',
          description:
            'Force planting on an untrafficable field and accept the extra mud wear and fuel settlement.',
        },
        traffic_override: { type: 'boolean' },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field?.perennialBlock !== undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              fieldId,
              reason: 'BLOCK_FIELD_OCCUPIED',
              enablingTool: 'remove_perennial_block',
            },
          };
        }
        if (field?.energyUse !== undefined) {
          return {
            state,
            code: 'FIELD_IS_ENERGY_SITE',
            data: {
              fieldId,
              technology: field.energyUse.technology,
              reason:
                'field is converted to an energy installation and cannot be cropped',
              enablingTool: 'get_field_status',
            },
          };
        }
        if (field !== undefined) {
          const carryover = field.herbicideCarryover ?? 0;
          const requiredDays = carryoverPlantBackDays(carryover);
          if (requiredDays > 0) {
            // The plant-back clock runs from the last herbicide application:
            // the persisted stamp when a spray stamped one, otherwise the
            // latest completed herbicide spray order. A non-herbicide pass
            // (insecticide, fungicide) never resets the wait.
            const persistedAnchor =
              field.plantBackAppliedDay !== undefined &&
              field.plantBackAppliedYear !== undefined
                ? field.plantBackAppliedYear * 365 + field.plantBackAppliedDay
                : undefined;
            const lastHerbicideOrdinal =
              persistedAnchor ??
              state.workOrders
                .filter(
                  (order) =>
                    order.fieldId === fieldId &&
                    order.status === 'complete' &&
                    order.operation === 'spray' &&
                    order.lastProgressTick !== null &&
                    order.effectData?.kind === 'spray_field' &&
                    isHerbicideProductId(order.effectData.productId),
                )
                .map((order) => {
                  const at = clockAtTick(order.lastProgressTick as number);
                  return at.yearIndex * 365 + at.day;
                })
                .sort((left, right) => right - left)[0];
            const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
            const elapsed =
              lastHerbicideOrdinal === undefined
                ? 0
                : nowOrdinal - lastHerbicideOrdinal;
            if (!carryoverPlantBackMet(carryover, elapsed)) {
              const remainingDays = Math.max(0, requiredDays - elapsed);
              const waitUntilAbsolute =
                lastHerbicideOrdinal === undefined
                  ? undefined
                  : lastHerbicideOrdinal + requiredDays;
              return {
                state,
                code: 'PRECONDITION_FAILED',
                data: {
                  fieldId,
                  code: 'PLANT_BACK_RESIDUE',
                  reason:
                    'herbicide carryover plant-back interval has not elapsed',
                  requiredDays,
                  elapsedDays: Math.max(0, elapsed),
                  remainingDays,
                  ...(waitUntilAbsolute === undefined
                    ? {
                        herbicideDaysToSafe: herbicideDaysToSafe(
                          carryover,
                          field.soil.organicMatterPct,
                        ),
                        waitUntilUnavailableReason:
                          'no herbicide application stamp or completed herbicide spray order is recorded; wait for the residue to decay below the clear band',
                      }
                    : {
                        waitUntilYearIndex: Math.floor(
                          (waitUntilAbsolute - 1) / 365,
                        ),
                        waitUntilDay: ((waitUntilAbsolute - 1) % 365) + 1,
                      }),
                  carryover,
                  enablingTool: 'advance_one_day',
                },
              };
            }
          }
        }
        return createPlantingWorkOrder(state, args, context);
      },
    },
  },
  {
    order: 15,
    tool: {
      name: 'spray_field',
      domain: 'field_work',
      action: 'spray',
      phase: 'M/A/E',
      description:
        'Create a crop-protection spray work order. Requires product_id (crop_protection, per L) in inventory and rate_l_ac (litres per acre). A runnable machine and an operator are auto-bound when available; otherwise the order is QUEUED and must be activated with activate_work_order once resources free up. A hired operator needs both sprayer_applicator and wps_handler certifications plus the spray_hand production specialty (assign it with manage_workforce action=specialty); the owner (W-owner) is exempt from those operator certificates but cannot apply a restricted-use product without a certified applicator. PHI/REI/buffer are hard gates derived from persisted field state; caller timing values are fallbacks only when no state authority exists and can never waive an active stamp. Fresh scouting below the economic threshold or extreme same-mode resistance refuses the booking (re-scout with scout_field). Optional setup: nozzleId, pressurePsi (15-120), boomHeightM (0.3-1.5), waterVolumeLPerAc (20-400), tankMixIds (max 4 compatible only), expiredStockOverride. Delivered lots carry the label shelf life stamped at delivery, so a lot past its expiry is refused with EXPIRED_STOCK (get_inventory publishes shelfLifeRemainingDays) unless expiredStockOverride is passed, and the override is recorded as a label violation at completion only when an expired lot was actually applied. Optional ticket: mapRef, bufferM (>=0, reconciled with the label setback and a published ceiling), stopRule {windKphMax, rainRisk}, rateCardId, readBack {confirmed, day, operatorId}. Pass ticketPolicy strict to refuse an incomplete ticket (INCOMPLETE_TICKET with the missing fields) before any chemical is consumed. Under-rate trains resistance; streaky setup loses efficacy. Label mode: standard prices pollinator/max-rate/annual-rate/wind/drift/inversion/rainfast/temperature/stage/RUP cuts as violations while still booking the pass; pass strict (aliases strictLabelMode, labelPolicy) to hard-block them as LABEL_VIOLATION before any chemical is consumed.' +
        ZONE_WORK_HINT,
      inputSchema: SPRAY_FIELD_INPUT_SCHEMA,
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const windowBlock = workWindowBlock(
          state,
          fieldId,
          'spray',
          input['trafficOverride'] === true,
        );
        if (windowBlock !== null) {
          return { state, code: windowBlock.code, data: windowBlock.data };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const driftField = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (driftField !== undefined) {
          const setbackRefusal = waterSetbackSprayRefusal(state, driftField);
          if (setbackRefusal !== null) {
            return { state, ...setbackRefusal };
          }
        }
        const plannedBufferM = Math.max(
          0,
          numberArg(input, 'bufferM', numberArg(input, 'buffer_m', 0)),
        );
        // Field microclimate is the single weather authority: the booking
        // drift gate and the label wind/drift checks must read the same series.
        const weather =
          driftField === undefined
            ? (weatherForStateRead({
                seed,
                climate: state.climate,
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                events: state.events,
                tick: state.clock.ticks,
              }) ?? dailyWeather(seed, state.clock.day))
            : sprayDecisionWeather(driftField, seed, state.clock.day, {
                ...(state.climate === undefined
                  ? {}
                  : { climate: state.climate }),
                yearIndex: state.clock.yearIndex,
              });
        const drift = sprayDriftDecision({
          risk: driftComplaintRisk(
            state,
            {
              windMs: weather.windMs,
              windDirectionDeg: weather.windDirectionDeg,
            },
            driftField === undefined
              ? undefined
              : representativeFieldStand(driftField)?.cropId,
            plannedBufferM,
            driftField === undefined
              ? undefined
              : publishedFieldWeatherForField(driftField).locationM,
          ),
        });
        const policyRaw = input['labelPolicy'] ?? input['label_policy'];
        const labelPolicy =
          policyRaw === 'strict' || policyRaw === 'standard'
            ? policyRaw
            : undefined;
        const strict =
          strictLabelPolicy(
            state,
            labelPolicy === undefined ? undefined : { labelPolicy },
          ) ||
          input['strict'] === true ||
          input['strictLabelMode'] === true ||
          input['strict_label_mode'] === true;
        // Standard policy prices wind/drift cuts through the label checks;
        // strict refuses them. The continuous risk hold is a strict-mode
        // LABEL_VIOLATION, never a standard-mode hard block.
        if (!drift.proceed && strict) {
          return {
            state,
            code: 'LABEL_VIOLATION',
            data: {
              fieldId,
              code: drift.code,
              blocks: [
                {
                  zoneId: fieldId,
                  reason: 'DRIFT_OFF_TARGET',
                  detail: drift.detail,
                },
              ],
              driftRisk: drift.risk,
              tolerance: drift.tolerance,
              enablingTool: 'get_drift_risk',
              enablingTools: ['get_drift_risk', 'get_crop_protection_label'],
            },
          };
        }
        const productId = stringArgAny(input, 'productId', 'product_id');
        const sprayField = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        const zoneTargets =
          sprayField === undefined
            ? undefined
            : acresForZoneCreate(sprayField, input).zones?.map(
                (zone) => zone.id,
              );
        const blocked = sprayThresholdBlock(
          state,
          fieldId,
          productId,
          zoneTargets,
        );
        if (blocked !== null) {
          return { state, code: blocked.code, data: blocked.data };
        }
        // Rate is enforced by the label policy: standard books and prices
        // MAX_RATE, strict refuses via LABEL_VIOLATION in createSprayWorkOrder.
        if (
          productId.length > 0 &&
          duplicateSprayForField(
            state.workOrders,
            fieldId,
            productId,
            state.clock.yearIndex * 365 + state.clock.day,
          )
        ) {
          return {
            state,
            code: DUPLICATE_SPRAY,
            data: {
              fieldId,
              productId,
              enablingTool: 'spray_field',
              reason:
                'an identical pass on this field is already live or completed inside the duplicate window',
            },
          };
        }
        const created = createSprayWorkOrder(state, args, context);
        if (created.code !== 'OK' && created.code !== 'QUEUED') return created;
        return withRecordedSprayMode(created);
      },
    },
  },
  {
    order: 15.1,
    tool: {
      name: 'irrigate_field',
      domain: 'field_work',
      action: 'irrigate',
      phase: 'M/A/E',
      description:
        'Create an irrigation work order applying mm (or depthMm/depth_mm) of water (max 100 mm per order). Requires a water right covering the acres and available well capacity; pumping posts an electricity expense. A runnable machine and an operator are auto-bound when available; otherwise the order is QUEUED and can be activated with activate_work_order once resources free up. Hiring crew does not remove the operator requirement.' +
        ZONE_WORK_HINT,
      inputSchema: schemaWithExtraArgs(
        'irrigate_field',
        'field_work',
        ZONE_SCOPE_PROPERTIES,
      ),
      invoke: (state, args, context) =>
        assertIrrigationOrderGates(
          state,
          createIrrigateWorkOrder(state, args),
          context,
        ),
    },
  },
  {
    order: 15.15,
    tool: {
      name: 'winterise_irrigation',
      domain: 'field_work',
      action: 'winterise',
      phase: 'M/A/E',
      description:
        'Winterise a field irrigation system ahead of the hard-freeze deadline (day 280). The burst is deterministic, not seeded: it fires at Night only when the field is not winterised, is past the day-280 deadline (overdue), and the night brings a freeze (frost event active or field tMinC < 0); the emergency repair bill posts then.',
      invoke: (state, args, context) =>
        createWinteriseIrrigationWorkOrder(state, args, context),
    },
  },
  {
    order: 15.16,
    tool: {
      name: 'inspect_pivot',
      domain: 'field_work',
      action: 'inspect',
      phase: '*',
      description:
        'Walk the pivot and read nozzle/uniformity state. Reports clogged nozzles and the under-watered share; optional uniformity_pct records a metered reading, service runs the priced pivot service.',
      inputSchema: schemaWithExtraArgs('inspect_pivot', 'field_work', {
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
        uniformityPct: { type: 'number', minimum: 0, maximum: 100 },
        uniformity_pct: { type: 'number', minimum: 0, maximum: 100 },
        service: { type: 'boolean' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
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
        const service = input['service'] === true;
        const persisted = field.pivotUniformityPct;
        // The walk reports the engine-persisted nozzle state, never a caller
        // number: `servicePivot` (and the irrigation controller) are the only
        // writers, so an agent cannot fabricate a 100% pivot for free.
        const finding = walkPivotInspection(persisted);
        // Servicing goes through the one priced pivot service authority rather
        // than clearing clogs for free (FB-11-10).
        if (service) {
          const serviced = servicePivot(state, fieldId, state.clock);
          if (!serviced.ok) {
            return {
              state: serviced.state,
              code: serviced.code,
              data: { fieldId, ...(serviced.data ?? {}) },
            };
          }
          const updated = serviced.state.fields.find(
            (candidate) => candidate.id === fieldId,
          );
          return {
            state: serviced.state,
            code: 'OK',
            data: {
              fieldId,
              uniformityPct: updated?.pivotUniformityPct ?? null,
              clogged: false,
              underWateredShare: 0,
              recommendation:
                'nozzles cleaned/replaced through the priced pivot service',
              serviced: true,
              costCents: (serviced.data as { costCents?: number } | undefined)
                ?.costCents,
            },
          };
        }
        // A caller-supplied reading is advisory only; echo it when it differs
        // from the engine state so the mismatch is disclosed.
        const ignoredArgs: string[] =
          typeof uniformityRaw === 'number' &&
          Math.abs(uniformityRaw - (persisted ?? Number.NaN)) > 1e-9
            ? ['uniformityPct']
            : [];
        return {
          state,
          code: 'OK',
          data: {
            fieldId,
            ...(persisted === undefined ? {} : { uniformityPct: persisted }),
            ...(typeof uniformityRaw === 'number' && ignoredArgs.length === 0
              ? { advisoryUniformityPct: uniformityRaw }
              : {}),
            clogged: finding.clogged,
            underWateredShare: finding.underWateredShare,
            recommendation: finding.recommendation,
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      },
    },
  },
  {
    order: 15.2,
    tool: {
      name: 'terminate_crop',
      domain: 'field_work',
      action: 'terminate',
      phase: 'M/A/E',
      description:
        'Terminate the standing crop/cover on a field (e.g. failed stand or cover mix) so it can be replanted. Optional residueFate="returned" (default) leaves the cover residue on the surface; residueFate="removed" forfeits the cover nitrogen credit and weed-seedbank suppression. A runnable machine and an operator are auto-bound when available; otherwise the order is QUEUED and can be activated with activate_work_order once resources free up. Hiring crew does not remove the operator requirement.',
      inputSchema: schemaWithExtraArgs('terminate_crop', 'field_work', {
        ...ZONE_SCOPE_PROPERTIES,
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
        residueFate: {
          type: 'string',
          enum: ['returned', 'removed'],
        },
        residue_fate: {
          type: 'string',
          enum: ['returned', 'removed'],
        },
      }),
      invoke: (state, args, context) =>
        createTerminateWorkOrder(state, args, context),
    },
  },
  {
    order: 16,
    tool: {
      name: 'fertilise_field',
      domain: 'field_work',
      action: 'fertilize',
      phase: 'M/A/E',
      description:
        'Create a fertilizer work order using product_id and rate_lb_ac. Product must already be in inventory; acres defaults to the whole field. When rate_lb_ac is omitted, a zone prescription (planned or applied by variable_rate_apply) supplies the rate, then the credited N recommendation. Fertilizer catalog units are on the named nutrient basis (N, P2O5, or K2O). Optional growth_stage_at_application (e.g. V6, R1) and incorporation_planned change delivered nutrient units: two distinct staged N passes secure the full rate, a lone early pass leaches, and unincorporated surface urea loses efficacy. Per-pass rate ceilings are published by get_nutrient_status (fertilizerStock.maxRateLbPerAcre: 250 lb/ac N, 300 lb/ac P2O5/K2O); P/K also carry a seasonal ceiling of two maximum passes (600 lb/ac) and are refused from flowering onward (PK_APPLICATION_WINDOW). An identical P/K pass already booked the same day with the same stage tag is refused as DUPLICATE_APPLICATION. A runnable machine and an operator are auto-bound when available; a busy fleet leaves the order QUEUED and activate_work_order binds it once resources free up, while a fleet with no capable machine is refused with NO_CAPABLE_EQUIPMENT and the proposal is withdrawn (buy_machine or hire_contractor provides the machine). Hiring crew does not remove the operator requirement.' +
        ZONE_WORK_HINT,
      inputSchema: schemaWithExtraArgs(
        'fertilise_field',
        'field_work',
        ZONE_SCOPE_PROPERTIES,
      ),
      invoke: (state, args, context) =>
        createFertilizerWorkOrder(state, args, context),
    },
  },
  {
    order: 16.5,
    tool: {
      name: 'apply_lime',
      domain: 'field_work',
      action: 'lime',
      phase: 'M/A/E',
      description:
        'Create a lime work order using tonsPerAcre of agricultural lime (product_id defaults to lime). Lime must already be in inventory and requires an owned spreader with lime_spreader_kit; the response reports required hopper loads. A single order is capped at one 400 kg hopper load: larger tonnage is refused with LIME_HOPPER_CAPACITY_EXCEEDED and an apply_lime hint to book hopper-load-sized passes. An in-band field (pH at or above 6.0) is refused with LIME_AGRONOMIC_WINDOW_CLOSED, so only an acidic field books. An untrafficable field is refused by default; pass trafficOverride:true to force the work and accept the extra mud wear/fuel settlement.',
      inputSchema: schemaWithExtraArgs('apply_lime', 'field_work', {
        ...ZONE_SCOPE_PROPERTIES,
        trafficOverride: { type: 'boolean' },
        traffic_override: { type: 'boolean' },
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
        productId: { type: 'string' },
        product_id: { type: 'string' },
        product: { type: 'string' },
        tonsPerAcre: { type: 'number', exclusiveMinimum: 0, maximum: 10 },
        rateTonsPerAcre: {
          type: 'number',
          exclusiveMinimum: 0,
          maximum: 10,
        },
        rate_t_ac: { type: 'number', exclusiveMinimum: 0, maximum: 10 },
        tons_per_acre: {
          type: 'number',
          exclusiveMinimum: 0,
          maximum: 10,
        },
        spreaderId: { type: 'string' },
        spreader_id: { type: 'string' },
        incorporationPlanned: { type: 'boolean' },
        incorporation_planned: { type: 'boolean' },
        acres: { type: 'number', exclusiveMinimum: 0 },
      }),
      invoke: (state, args, context) =>
        createLimeWorkOrder(state, args, context),
    },
  },
  {
    order: 17,
    tool: {
      name: 'harvest_field',
      domain: 'field_work',
      action: 'harvest',
      phase: '*',
      description:
        'Create a harvest work order for mature crop stands. Optional: headerId (must scope the crop; mismatchOverride acknowledges priced mismatch loss, and mixed-crop zones must be selected separately when only some crops mismatch), combine settings cylinderConcaveMm (0-30), fanRpm (400-1500), groundSpeedKph (2-12), rotorSpeedRpm, sieveOpeningMm; bad settings cause rotor loss and cracked-grain dockage. A tuned in-window setup (concave 3-20 mm, fan 600-1200 rpm, ground speed 2-7 kph, rotor 600-1100 rpm, sieve 6-20 mm) removes the 1.5% untuned rotor-loss baseline, while faster ground speed (above 7 kph) shortens the order but raises rotor loss. frostOverride acknowledges forecast frost and applies a bounded quality risk; the seeded forecast is authoritative and a supplied forecastMinC is echoed in ignoredArgs with forecastSource:"seeded". Pass use:"forage" to price an early cut with the forage premium/haircut (state-derived delay and rain); the default is grain. An untrafficable field is refused by default; pass trafficOverride:true to force the work and accept the extra mud wear/fuel settlement. A runnable machine and an operator are auto-bound when available; otherwise the order is QUEUED and can be activated with activate_work_order once resources free up. Hiring crew does not remove the operator requirement.' +
        ZONE_WORK_HINT +
        ' Zoned harvests operate on complete eligible zones; if acres is supplied it must equal the selected zone acreage. Unzoned fields require a full-field harvest.',
      inputSchema: schemaWithExtraArgs('harvest_field', 'field_work', {
        ...ZONE_SCOPE_PROPERTIES,
        headerId: { type: 'string' },
        header_id: { type: 'string' },
        header: { type: 'string' },
        mismatchOverride: { type: 'boolean' },
        mismatch_override: { type: 'boolean' },
        frostOverride: { type: 'boolean' },
        frost_override: { type: 'boolean' },
        trafficOverride: { type: 'boolean' },
        forecastMinC: { type: 'number' },
        forecast_min_c: { type: 'number' },
        cylinderConcave: { type: 'number', minimum: 0, maximum: 30 },
        cylinderConcaveMm: { type: 'number', minimum: 0, maximum: 30 },
        cylinder_concave_mm: { type: 'number', minimum: 0, maximum: 30 },
        operator: { type: 'string' },
        operatorId: { type: 'string' },
        operator_id: { type: 'string' },
        fanRpm: { type: 'number', minimum: 400, maximum: 1500 },
        fan_rpm: { type: 'number', minimum: 400, maximum: 1500 },
        fanSpeed: { type: 'number', minimum: 400, maximum: 1500 },
        groundSpeed: { type: 'number', minimum: 2, maximum: 12 },
        groundSpeedKph: { type: 'number', minimum: 2, maximum: 12 },
        ground_speed_kph: { type: 'number', minimum: 2, maximum: 12 },
        rotorSpeed: { type: 'number', minimum: 0 },
        rotorSpeedRpm: { type: 'number', minimum: 0 },
        rotor_speed_rpm: { type: 'number', minimum: 0 },
        sieveOpeningMm: { type: 'number', minimum: 0 },
        sieve_opening_mm: { type: 'number', minimum: 0 },
        dueDay: {
          type: 'integer',
          minimum: 1,
          maximum: 365,
          description:
            'Crop-year day the harvest is due; defaults to the crop harvest window close.',
        },
        due_day: { type: 'integer', minimum: 1, maximum: 365 },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const windowBlock = workWindowBlock(
          state,
          fieldId,
          'harvest',
          input['trafficOverride'] === true,
        );
        if (windowBlock !== null) {
          return { state, code: windowBlock.code, data: windowBlock.data };
        }
        return createHarvestWorkOrder(state, args, context);
      },
    },
  },
  {
    order: 17.5,
    tool: {
      name: 'scout_field',
      domain: 'field_work',
      action: 'scout',
      phase: '*',
      description:
        'Scout pest pressure (weeds/insects/disease) and return the state-derived economic threshold for the crop profile: treat only when the observed pressure reaches the returned `epidemiology.treatment.economicThreshold` (from crop value, max loss and treatment cost/efficacy) and no recent control is active. Optional zoneId scopes the read to one zone (ZONE_NOT_FOUND when unknown); sensors tighten only covered zones.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const weedLadderRow = context?.catalog?.weedLadder;
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
        // REALISM: I — additive zone scoping (read-only; mechanics unchanged).
        const zoneId = stringArgAny(input, 'zoneId', 'zone_id');
        const zones = (field.zones ?? []) as readonly {
          readonly id: string;
          readonly weedSeedbank?: number;
          readonly pestLevel?: number;
          readonly diseaseLevel?: number;
          readonly cropStand?: CropStand;
        }[];
        const zone =
          zoneId.length === 0
            ? undefined
            : zones.find((candidate) => candidate.id === zoneId);
        if (zoneId.length > 0 && zone === undefined) {
          return { state, code: 'ZONE_NOT_FOUND', data: { fieldId, zoneId } };
        }
        // Prefer the scoped zone's own stand, then the field's representative
        // stand: a field planted through the zone path carries zone.cropStand
        // only, and a zone read must not resolve another zone's crop.
        const stand = zone?.cropStand ?? representativeFieldStand(field);
        if (stand === undefined) {
          return {
            state,
            code: 'NO_CROP',
            data: { fieldId, reason: 'nothing to scout on bare ground' },
          };
        }
        const daysPlanted =
          (state.clock.yearIndex - stand.plantingYear) * 365 +
          (state.clock.day - stand.plantingDay);
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const outbreak = isEventActive(
          state.events,
          'pest_outbreak',
          state.clock.ticks,
        );
        const weather = fieldWeather(
          weatherForRunDay({
            seed,
            climate: state.climate,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          }),
          seed,
          fieldId,
          state.clock.day,
          (
            field as typeof field & {
              readonly microclimate?: FieldWeatherProfile;
            }
          ).microclimate,
        );
        const pestWeather = pestWeatherInputFor(weather);
        const components = pestPressureComponents(
          seed,
          state.clock.day,
          fieldId,
          stand.cropId,
          Math.max(0, daysPlanted),
          undefined,
          stand.stage,
          { weather: pestWeather, degreeDays: stand.gddAccrued },
        );
        const scopedComponents =
          zone === undefined
            ? components
            : {
                weeds: zone.weedSeedbank ?? components.weeds,
                insects: zone.pestLevel ?? components.insects,
                disease: zone.diseaseLevel ?? components.disease,
              };
        // The persisted infection pressure is the disease authority harvest
        // settlement reads; merge it so a mixed-guild scout does not report a
        // weather-blind baseline instead of the live disease read.
        const observedDiseasePressure = Math.max(
          scopedComponents.disease,
          stand.infectionPressure ?? 0,
        );
        const pressureComponents = {
          ...scopedComponents,
          disease: observedDiseasePressure,
        };
        const profile = pestProfileForCrop(stand.cropId, pressureComponents, {
          stage: stand.stage,
          degreeDays: stand.gddAccrued,
          ...(stand.leafWetnessHours === undefined
            ? {}
            : { leafWetnessHours: stand.leafWetnessHours }),
        });
        const treated =
          profile !== undefined &&
          sprayControlRecently(
            state.workOrders,
            fieldId,
            state.clock.ticks,
            profile.kind,
          );
        const recentlyWeeded =
          profile?.kind === 'weed' &&
          weededRecently(state.workOrders, fieldId, state.clock);
        const resistance = sprayResistanceDecision(state, fieldId);
        // Settlement credits a beneficial release targeting any pressured guild
        // of the crop; the scouting quality read must use the same authority
        // so a disease scout and settlement cannot disagree about suppression.
        const scoutPestIds = pestProfileIdsForPressure(
          stand.cropId,
          pressureComponents,
          {
            ...(stand.stage === undefined ? {} : { stage: stand.stage }),
            ...(profile === undefined ? {} : { settledProfileId: profile.id }),
          },
        );
        const quality = fieldPestQuality(
          seed,
          state.clock.day,
          fieldId,
          stand.cropId,
          Math.max(0, daysPlanted),
          treated,
          recentlyWeeded,
          outbreak,
          false,
          Math.min(0.5, resistance.resistance),
          field.weedSeedbank ?? 0,
          cropRelevantBeneficialSuppression(
            field,
            stand.cropId,
            state.clock,
            scoutPestIds,
          ),
          1,
          1,
          1,
          profile,
          stand.stage,
          {
            degreeDays: stand.gddAccrued,
            weather: pestWeather,
            ...(zone === undefined
              ? {}
              : { pressureOverride: pressureComponents }),
          },
        );
        const expectedLoss = Math.round((1 - quality) * 100);
        const epidemiologyInput = {
          fieldId,
          cropId: stand.cropId,
          stand,
          weather,
          quality,
          seed,
          state,
          field,
          ...(context?.catalog === undefined
            ? {}
            : { catalog: context.catalog }),
        };
        const epidemiology =
          profile === undefined
            ? undefined
            : pestEpidemiologyAdvice({
                profile,
                ...epidemiologyInput,
                recentControlActive: recentGuildSprayActive(
                  state,
                  fieldId,
                  profile.kind,
                ),
              });
        const epidemiologyByGuild: Partial<
          Record<PestKind, ReturnType<typeof pestEpidemiologyAdvice>>
        > = {};
        for (const kind of ['weed', 'insect', 'disease'] as const) {
          const guildProfile = Object.values(PEST_PROFILES).find(
            (entry) =>
              entry.kind === kind &&
              entry.provisional !== true &&
              (entry.cropIds ?? []).includes(stand.cropId) &&
              (entry.susceptibleStages === undefined ||
                entry.susceptibleStages.includes(stand.stage)),
          );
          if (guildProfile !== undefined) {
            epidemiologyByGuild[kind] = pestEpidemiologyAdvice({
              profile: guildProfile,
              ...epidemiologyInput,
              recentControlActive: recentGuildSprayActive(state, fieldId, kind),
            });
          }
        }
        const scoutSeed = context?.seed ?? 'farmbench';
        const infoNetwork = state.extendedSystems?.infoNetwork;
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        const noiseMultiplier = Math.max(
          0.15,
          Math.min(
            1,
            scoutingSensorMultiplier(
              infoNetwork?.sensors,
              'pest',
              fieldId,
              current,
              state.sensors,
              field.acres,
            ) *
              scoutingSubscriptionMultiplier(
                infoNetwork?.subscriptionRecords,
                'pest',
                current,
              ),
          ),
        );
        const noiseFor = (key: string) =>
          1 +
          (uniform(
            scoutSeed,
            'agronomy.pest',
            state.clock.day,
            `${fieldId}:${key}`,
            0,
          ) *
            2 -
            1) *
            0.12 *
            noiseMultiplier;
        const observed = {
          weeds: Math.min(
            1,
            Math.max(0, scopedComponents.weeds * noiseFor('weeds')),
          ),
          insects: Math.min(
            1,
            Math.max(0, scopedComponents.insects * noiseFor('insects')),
          ),
          disease: Math.min(
            1,
            Math.max(0, observedDiseasePressure * noiseFor('disease')),
          ),
        };
        const observedQuality = Math.min(
          1,
          Math.max(0, quality * noiseFor('quality')),
        );
        const cureBlightPressure = field.cropQuality?.blightPressure;
        const observedBlightPressure =
          cureBlightPressure === undefined
            ? null
            : Math.round(
                Math.min(
                  1,
                  Math.max(0, cureBlightPressure * noiseFor('blight')),
                ) * 1000,
              ) / 1000;
        const observationId = nextFieldScoutingId(state, fieldId, 'walk');
        // Match the published projection in `toScoutingObservationState`: the
        // persisted pressure is the noised observation max and uncertainty is
        // `1 - precision`, where `precision = max(0.05, 1 - 0.55 * multiplier)`.
        const observationPrecision = Math.max(0.05, 1 - 0.55 * noiseMultiplier);
        const walkPressure =
          profile?.kind === 'disease' && epidemiology !== undefined
            ? epidemiology.treatment.currentPressure
            : Math.max(observed.weeds, observed.insects, observed.disease);
        const scoutingEntry = {
          id: observationId,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          focus:
            profile?.kind === 'weed' ? ('weed' as const) : ('pest' as const),
          ...(zone === undefined ? {} : { zoneId: zone.id }),
          pressure: Math.round(walkPressure * 1000) / 1000,
          guildPressure: {
            weeds: Math.round(observed.weeds * 1000) / 1000,
            insects: Math.round(observed.insects * 1000) / 1000,
            disease: Math.round(observed.disease * 1000) / 1000,
          },
          uncertainty:
            Math.round(
              Math.min(1, Math.max(0, 1 - observationPrecision)) * 1000,
            ) / 1000,
          source: 'walk' as const,
          // A free walk is recon only: it never publishes an economic
          // threshold decision, so only a paid `scout_field_visit` unlocks the
          // spray gate. The epidemiology advisory stays in the tool payload.
          treatment: null,
        };
        const scoutedState = {
          ...state,
          fields: state.fields.map((candidate) =>
            candidate.id === fieldId
              ? {
                  ...candidate,
                  scoutingHistory: [
                    scoutingEntry,
                    ...(candidate.scoutingHistory ?? []),
                  ].slice(0, 12),
                  // A zone-scoped scout is the live producer for the zone
                  // observability fields: stamp when it was walked and seed the
                  // observed pest/disease pressure the zone alert reads.
                  ...(zone === undefined
                    ? {}
                    : {
                        zones: (candidate.zones ?? []).map((candidateZone) =>
                          candidateZone.id === zone.id
                            ? {
                                ...candidateZone,
                                lastScoutedYearIndex: state.clock.yearIndex,
                                lastScoutedDay: state.clock.day,
                                pestLevel:
                                  Math.round(observed.insects * 100) / 100,
                                diseaseLevel:
                                  Math.round(observed.disease * 100) / 100,
                              }
                            : candidateZone,
                        ),
                      }),
                }
              : candidate,
          ),
        };
        return {
          state: scoutedState,
          code: 'OK',
          data: {
            fieldId,
            ...(zoneId.length === 0 ? {} : { zoneId }),
            cropId: stand.cropId,
            stage: stand.stage,
            infectionPressure:
              Math.round((stand.infectionPressure ?? 0) * 1000) / 1000,
            leafWetnessHours:
              Math.round((stand.leafWetnessHours ?? 0) * 10) / 10,
            noiseMultiplier,
            weeds: Math.round(observed.weeds * 100) / 100,
            insects: Math.round(observed.insects * 100) / 100,
            disease: Math.round(observed.disease * 100) / 100,
            blightPressure: observedBlightPressure,
            blightPressureSource:
              cureBlightPressure === undefined ? null : 'blight_cure_model',
            pestQuality: Math.round(observedQuality * 1000) / 1000,
            expectedLossPct: Math.round((1 - observedQuality) * 100),
            manureStorage: (
              state.extendedSystems?.manureStorage?.facilities ?? []
            ).map((facility) => ({
              facilityId: facility.id,
              fillFraction:
                facility.capacityKg > 0
                  ? Math.round(
                      (facility.levelKg / facility.capacityKg) * 1000,
                    ) / 1000
                  : 0,
              daysToFull: daysToFull(state, facility.id),
            })),
            manureStorageEnablingTool: 'manage_manure',
            recentlyTreated: treated,
            outbreakActive: outbreak,
            resistance: resistance.resistance,
            resistanceLimit: resistance.blocked,
            resistanceVisiblePressure: scoutingVisibleResistance(
              Math.round(observed.weeds * 100) / 100,
              resistance.resistance,
            ),
            ...(() => {
              const mechanicalResistance = mechanicalResistanceView(
                state,
                field,
              );
              return mechanicalResistance === undefined
                ? {}
                : { mechanicalResistance };
            })(),
            beneficialReleases: activeBeneficialReleaseView(field, state.clock),
            sprayLabelPolicy: sprayLabelPolicy(
              state.runConfig?.labelPolicy ?? 'standard',
            ),
            weedLadder: weedLadderCostOrdering(weedLadderRow).map((tool) => {
              const economics = weedToolEconomics(tool, weedLadderRow);
              const cropId = stand?.cropId ?? field.cropStand?.cropId;
              // The chemical rung settles through the crop's weed guild
              // profile (pestTreatmentChargeCents), so publish that profile's
              // cost rather than a ladder constant. Mechanical rungs keep the
              // ladder price; a crop with no weed profile falls back to it.
              const weedProfile =
                tool === 'herbicide' && cropId !== undefined
                  ? treatmentProfileForGuild({
                      cropId,
                      guild: 'weed',
                      ...(stand?.stage === undefined
                        ? {}
                        : { stage: stand.stage }),
                    })
                  : undefined;
              return {
                tool,
                costCentsPerAcre:
                  weedProfile === undefined
                    ? economics.costCentsPerAcre
                    : weedProfile.treatmentCostCentsPerAcre,
                costCentsPerAcreBasis:
                  weedProfile === undefined
                    ? ('ladder-constants' as const)
                    : ('weed-profile' as const),
                labourHoursPerAcre: economics.labourHoursPerAcre,
                labourHoursBasis: 'advisory' as const,
                chemical: economics.chemical,
                ...(() => {
                  if (cropId === undefined) {
                    return { allowed: tool === 'herbicide' } as const;
                  }
                  const decision = weedToolDecision({
                    tool,
                    stage: weedStageFromSeedbank(field.weedSeedbank ?? 0.15),
                    cropId,
                  });
                  return {
                    allowed: decision.allowed,
                    ...(decision.code === undefined
                      ? {}
                      : { code: decision.code }),
                    efficacy: decision.efficacy,
                    detail: decision.detail,
                  };
                })(),
              };
            }),
            weedLadderStage: weedStageFromSeedbank(field.weedSeedbank ?? 0.15),
            weedLadderSource:
              weedEconomicsFromCatalogRow(weedLadderRow) === undefined
                ? 'constants'
                : 'catalog',
            weedLadderNote:
              'Cost-ordered advisory ladder; scouting itself charges no weed tool cost and books no work.',
            weedLadderLabourNote:
              'labourHoursPerAcre is advisory only; booked order hours come from machine capacity (catalog implement width/speed) in machinePhysicsForOrder',
            ...(() => {
              const carryover = field.herbicideCarryover ?? 0;
              const clockOrdinal =
                state.clock.yearIndex * 365 + state.clock.day;
              const lastSpray =
                field.plantBackAppliedDay === undefined
                  ? {}
                  : (() => {
                      const year =
                        field.plantBackAppliedYear ?? state.clock.yearIndex;
                      return {
                        herbicideLastSprayDay: field.plantBackAppliedDay,
                        herbicideLastSprayYear: year,
                        herbicideDaysSinceSpray: Math.max(
                          0,
                          clockOrdinal -
                            (year * 365 + field.plantBackAppliedDay),
                        ),
                      };
                    })();
              return {
                herbicideCarryover: Math.round(carryover * 1000) / 1000,
                herbicideCarryoverBand: herbicideCarryoverBand(carryover),
                herbicidePlantBackDays: carryoverPlantBackDays(carryover),
                herbicideDaysToSafe: herbicideDaysToSafe(
                  carryover,
                  field.soil.organicMatterPct,
                ),
                ...lastSpray,
              };
            })(),
            // the applied water-value weight at this stage,
            // so the same mm can be aimed at the peak window.
            irrigation: irrigationWindowAdvice(stand.cropId, stand.stage),
            ...(epidemiology === undefined ? {} : { epidemiology }),
            ...(Object.keys(epidemiologyByGuild).length === 0
              ? {}
              : { epidemiologyByGuild }),
            advice: resistance.blocked
              ? 'resistance limit: rotate to another mode of action, or run a mechanical weed pass (start_work_order operation=weed) to lower the accumulated resistance before another spray'
              : epidemiology?.treatment.treat === false
                ? 'below economic threshold: hold and re-scout'
                : epidemiology?.treatment.treat === true && treated
                  ? 'above threshold but recently treated: re-scout before retreating (resistance)'
                  : epidemiology?.treatment.treat === true
                    ? 'advisory: model estimates treatment may pay'
                    : expectedLoss >= 15 && !treated
                      ? 'advisory: a crop-protection action may pay'
                      : 'below threshold: hold and re-scout',
          },
        };
      },
    },
  },
  {
    order: 18,
    tool: {
      name: 'soil_test',
      domain: 'field_work',
      action: 'soil_test',
      phase: '*',
      description:
        "Submit a routine soil test (pH, P/K, nitrate-N, ammonium-N, and organic matter). sampling_mode may be standard or precision_grid (2.5-acre cells); each composite costs $15 and returns seeded results after 1-3 business days. Sampling reliability is derived from field history, water and weather; supplied samplingConditions are ignored and echoed. Optional zoneId scopes the read to one zone: composites are sized from the zone's acres and the resulting nitrate credit is bounded to the zone's share of the field (fee and lab delay unchanged). An optional workerId binds the sampling to an employed hand, charging their hours and fatigue instead of free owner time, within that worker's daily shift-hour cap; without workerId the sampling charges the owner's day hours.",
      inputSchema: schemaWithExtraArgs('soil_test', 'field_work', {
        samplingConditions: {
          type: 'object',
          additionalProperties: false,
          properties: {
            daysSinceFertilizerApplication: {
              type: ['number', 'null'],
              minimum: 0,
            },
            daysSinceManureApplication: {
              type: ['number', 'null'],
              minimum: 0,
            },
            waterContentFraction: { type: 'number', minimum: 0, maximum: 1 },
            saturationFraction: {
              type: 'number',
              exclusiveMinimum: 0,
              maximum: 1,
            },
            waterFilledPoreSpace: { type: 'number', minimum: 0, maximum: 1 },
            precipitationPastSevenDaysMm: { type: 'number', minimum: 0 },
            precipitationHistoryDays: {
              type: 'integer',
              minimum: 0,
              maximum: 7,
            },
          },
        },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        if (fieldId === '') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field id is required',
            },
          };
        }
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field does not exist',
            },
          };
        }
        // REALISM: I — additive zone scoping (fee + lab delay unchanged).
        const soilZoneId = stringArgAny(input, 'zoneId', 'zone_id');
        const soilZone =
          soilZoneId.length === 0
            ? undefined
            : field.zones?.find((zone) => zone.id === soilZoneId);
        if (soilZoneId.length > 0 && soilZone === undefined) {
          return {
            state,
            code: 'ZONE_NOT_FOUND',
            data: { fieldId, zoneId: soilZoneId },
          };
        }
        if (context?.seed === undefined || context.seed.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'soil_test requires the run seed' },
          };
        }
        const requestedMode =
          input['samplingMode'] !== undefined
            ? input['samplingMode']
            : input['sampling_mode'];
        const samplingMode =
          requestedMode === undefined ? 'standard' : requestedMode;
        if (samplingMode !== 'standard' && samplingMode !== 'precision_grid') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'sampling_mode',
              reason: 'sampling mode must be standard or precision_grid',
            },
          };
        }
        const callerProvidedSamplingConditions =
          input['samplingConditions'] !== undefined;
        if (callerProvidedSamplingConditions) {
          const parsedConditions = soilTestConditionsArg(
            input['samplingConditions'],
          );
          if (!parsedConditions.ok) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'samplingConditions',
                reason: parsedConditions.reason,
              },
            };
          }
        }
        const samplingConditions = soilTestSamplingConditions(
          state,
          field.id,
          field.soil,
          context.seed,
        );
        const testId = `ST-${field.id}-${state.clock.yearIndex}-${state.clock.day}-${(field.soilTests?.length ?? 0) + 1}`;
        const test = createSoilTestRecord({
          id: testId,
          fieldId: field.id,
          acres: soilZone?.acres ?? field.acres,
          soil: field.soil,
          clock: state.clock,
          seed: context.seed,
          samplingMode,
          widthM: field.widthM,
          lengthM: field.lengthM,
          samplingConditions,
          ...(soilZoneId.length === 0 ? {} : { zoneId: soilZoneId }),
        });
        const boundWorkerId = stringArgAny(input, 'workerId', 'worker_id');
        const workerHours =
          Math.round(
            Math.min(
              4,
              Math.max(
                0.5,
                test.composites.length * SOIL_TEST_WORKER_HOURS_PER_COMPOSITE,
              ),
            ) * 1000,
          ) / 1000;
        const worker =
          boundWorkerId === ''
            ? undefined
            : (state.labour?.workers ?? []).find(
                (candidate) => candidate.id === boundWorkerId,
              );
        const workerWithinDailyCap =
          worker === undefined ||
          workerWithinDailyShiftCap(state, worker, workerHours);
        if (boundWorkerId !== '' && worker === undefined) {
          return {
            state,
            code: 'UNKNOWN_WORKER',
            data: { workerId: boundWorkerId },
          };
        }
        if (
          worker !== undefined &&
          (!worker.employed ||
            !workerAvailable(worker, workerHours) ||
            !workerWithinDailyCap)
        ) {
          // Each refusal names the action that actually clears it: an
          // unemployed hand needs a hire, an injured/ill/resting/exhausted
          // one needs rest, and a hand over the daily shift cap needs its
          // schedule changed. The cap flag alone cannot distinguish the
          // first two, so the branches stay separate.
          const reason = !worker.employed
            ? 'worker is not employed; hire a hand or re-hire with hire_worker'
            : !workerAvailable(worker, workerHours)
              ? (worker.timeOffDays ?? 0) > 0
                ? 'worker is on approved leave'
                : worker.illness !== undefined
                  ? 'worker is ill'
                  : worker.injury !== undefined
                    ? 'worker is injured'
                    : worker.fatigue >= 90
                      ? 'worker is exhausted'
                      : 'worker is not rested for the requested hours'
              : 'worker daily shift-hour limit would be exceeded';
          const enablingTool = !worker.employed
            ? 'hire_worker'
            : !workerAvailable(worker, workerHours)
              ? 'rest_worker'
              : 'set_worker_schedule';
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: {
              workerId: worker.id,
              fatigue: worker.fatigue,
              reason,
              enablingTool,
            },
          };
        }
        if (
          worker === undefined &&
          ownerHoursToday(state) + workerHours > ownerDailyHourCeiling()
        ) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: {
              ownerHoursToday: ownerHoursToday(state),
              requestedHours: workerHours,
              limitHours: ownerDailyHourCeiling(),
              enablingTool: 'hire_worker',
              reason:
                'owner daily work-hour limit would be exceeded; hire a worker for the sampling',
            },
          };
        }
        const sampledWorker: WorkerState | undefined =
          worker === undefined
            ? undefined
            : updateWorkerDay(worker, {
                hoursWorked: workerHours,
                overtimeAllowed: workerHours > worker.shiftHours,
                overtimeMultiplier: OWNER_OPERATOR_BANDS.overtimeMultiplier,
              });
        const workerHoursState =
          sampledWorker === undefined
            ? addOwnerHours(state, workerHours)
            : recordOperatorHoursWorked(
                state,
                sampledWorker.id,
                workerHours,
                absoluteRunDay(state.clock.yearIndex, state.clock.day),
              );
        if (state.finance.cashCents < test.costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: test.costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const chargedState = applyEffects(workerHoursState, [
          {
            type: 'post',
            memo: 'Soil testing',
            fieldId: field.id,
            entries: [
              {
                accountId: 'professional_fees',
                direction: 'debit',
                amountCents: test.costCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: test.costCents,
              },
            ],
          },
        ]);
        const zonePlan =
          samplingMode === 'precision_grid'
            ? precisionGridPrescription(test, field)
            : undefined;
        const resultsAvailable = soilTestResultAvailable(test, state.clock);
        const storedTest =
          zonePlan === undefined || resultsAvailable
            ? test
            : {
                ...test,
                pendingManagementZones: zonePlan.zones,
                pendingPrescriptions: zonePlan.prescriptions,
              };
        return {
          state: {
            ...chargedState,
            ...(sampledWorker === undefined
              ? {}
              : {
                  labour: {
                    ...chargedState.labour,
                    workers: (chargedState.labour?.workers ?? []).map(
                      (candidate) =>
                        candidate.id === sampledWorker.id
                          ? sampledWorker
                          : candidate,
                    ),
                    wagesPayableCents:
                      chargedState.labour?.wagesPayableCents ?? 0,
                  },
                }),
            fields: state.fields.map((candidate) =>
              candidate.id === field.id
                ? {
                    ...candidate,
                    soilTests: [...(candidate.soilTests ?? []), storedTest],
                    ...(zonePlan === undefined || !resultsAvailable
                      ? {}
                      : {
                          managementZones: zonePlan.zones,
                          prescriptions: zonePlan.prescriptions,
                        }),
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            testId,
            fieldId,
            ...(soilZoneId.length === 0 ? {} : { zoneId: soilZoneId }),
            samplingMode: test.samplingMode,
            ...(sampledWorker === undefined
              ? { workerHours, workerSource: 'owner' }
              : {
                  workerId: sampledWorker.id,
                  workerHours,
                  workerSource: 'hired',
                  workerFatigueGain:
                    worker === undefined
                      ? 0
                      : sampledWorker.fatigue - worker.fatigue,
                  workerPayCents:
                    worker === undefined
                      ? 0
                      : sampledWorker.payAccruedCents - worker.payAccruedCents,
                }),
            compositeCount: test.composites.length,
            compositeAreasAcres: test.composites.map(
              (composite) => composite.areaAcres,
            ),
            coresPerComposite: test.coresPerComposite,
            costCents: test.costCents,
            turnaroundBusinessDays: test.turnaroundBusinessDays,
            availableAt: { ...test.availableAt },
            uncertaintyMultiplier: test.uncertaintyMultiplier,
            appliedNitrateCreditKgHa: 0,
            resultAvailable: resultsAvailable,
            ...(callerProvidedSamplingConditions
              ? { ignoredArgs: ['samplingConditions'] }
              : {}),
            samplingConditionsSource: 'field_state',
            invalidatedAnalytes: [...(test.invalidatedAnalytes ?? [])],
            warnings: (test.warnings ?? []).map((warning) => ({
              ...warning,
              invalidatedAnalytes: [...warning.invalidatedAnalytes],
            })),
            ...(zonePlan === undefined
              ? {}
              : resultsAvailable
                ? {
                    managementZones: zonePlan.zones,
                    prescriptions: zonePlan.prescriptions,
                    variableRate: zonePlan.variableRate,
                    ratesByZone: zonePlan.ratesByZone,
                  }
                : { prescriptionsPending: true }),
          },
        };
      },
    },
  },
  {
    order: 19,
    tool: {
      name: 'install_tile',
      domain: 'field_work',
      action: 'install_tile',
      phase: 'M/A/E',
      description:
        'Install subsurface tile drainage on a field; optional spacingM, depthM and drainageCoefficientMmPerDay are bounded and the install cost scales with the chosen design coefficient. Drained fields reopen sooner when saturated.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        if (fieldId === '') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'field_id', reason: 'field id is required' },
          };
        }
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
        if (field.drainage?.tileInstalled === true) {
          return {
            state,
            code: 'ALREADY_INSTALLED',
            data: {
              fieldId,
              reason: 'field is already tiled',
              enablingTool: 'get_drainage_status',
              enablingArgs: { fieldId },
            },
          };
        }
        if (field.soil.temperatureC <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'frozen ground cannot be trenched' },
          };
        }
        // Geometry is now a live, bounded part of tile installation: derive
        // defaults from the field's persisted slope/soil class, and honour a
        // caller override only after an explicit [0, 1] finite check. Bad
        // values fail closed with no state or ledger mutation (TD-04).
        const callerFractions: {
          waterwayFraction?: number;
          wetSpotFraction?: number;
        } = {};
        const invalidFractions: string[] = [];
        for (const key of ['waterwayFraction', 'wetSpotFraction'] as const) {
          const raw = input[key];
          if (raw === undefined) continue;
          const max =
            key === 'waterwayFraction'
              ? WATERWAY_FRACTION_MAX
              : WET_SPOT_FRACTION_MAX;
          if (
            typeof raw !== 'number' ||
            !Number.isFinite(raw) ||
            raw < 0 ||
            raw > max
          ) {
            invalidFractions.push(key);
          } else {
            callerFractions[key] = raw;
          }
        }
        if (invalidFractions.length > 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fields: invalidFractions,
              reason: `drainage geometry fractions must be finite within the published maxima (waterway <= ${WATERWAY_FRACTION_MAX}, wet spot <= ${WET_SPOT_FRACTION_MAX})`,
            },
          };
        }
        const derived = derivedDrainageGeometry({
          slopePct: slopePctForField(field),
          soilClass: field.soilClass,
        });
        const waterwayFraction =
          callerFractions.waterwayFraction ?? derived.waterwayFraction;
        const wetSpotFraction =
          callerFractions.wetSpotFraction ?? derived.wetSpotFraction;
        const design = {
          spacingM: DEFAULT_TILE_SYSTEM.spacingM,
          depthM: DEFAULT_TILE_SYSTEM.depthM,
          drainageCoefficientMmPerDay:
            DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay,
          installCostCentsPerAcre: DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
        };
        const invalidDesign: string[] = [];
        for (const key of [
          'spacingM',
          'depthM',
          'drainageCoefficientMmPerDay',
        ] as const) {
          const raw = input[key];
          if (raw === undefined) continue;
          if (typeof raw !== 'number' || !Number.isFinite(raw)) {
            invalidDesign.push(key);
          } else {
            design[key] = raw;
          }
        }
        for (const key of ['tileCondition', 'waterwayCondition'] as const) {
          if (input[key] !== undefined) invalidDesign.push(key);
        }
        if (invalidDesign.length > 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fields: invalidDesign,
              reason:
                'tile design fields must be finite and within published bounds; a new tile and waterway install start at full condition',
            },
          };
        }
        const system: TileSystem = design;
        try {
          validateTileSystem(system);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason:
                error instanceof Error ? error.message : 'invalid tile design',
            },
          };
        }
        const ignoredArgs: string[] = [];
        const priorDrainage = field.drainage ?? {
          acres: field.acres,
          tileInstalled: false,
          tile: null,
          wetSpotFraction,
          waterwayFraction,
        };
        const installedDrainage = installTile(
          {
            ...priorDrainage,
            acres: field.acres,
            tileInstalled: false,
            tile: null,
            tileCondition: 1,
            waterwayCondition: 1,
            installYearIndex: state.clock.yearIndex,
          },
          system,
          { waterwayFraction, wetSpotFraction },
        );
        const costCents = tileInstallationCostCents(field.acres, system);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Tile installation',
          [
            {
              accountId: 'structures',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
        return {
          state: {
            ...state,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
            ledger,
            fields: state.fields.map((candidate) =>
              candidate.id === field.id
                ? {
                    ...candidate,
                    drainage: installedDrainage,
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            fieldId,
            costCents,
            system,
            tileCondition: installedDrainage.tileCondition ?? 1,
            waterwayFraction,
            wetSpotFraction,
            geometrySource: {
              waterwayFraction:
                callerFractions.waterwayFraction === undefined
                  ? 'derived_from_slope'
                  : 'caller',
              wetSpotFraction:
                callerFractions.wetSpotFraction === undefined
                  ? 'derived_from_soil_class'
                  : 'caller',
            },
            waterwayCondition: installedDrainage.waterwayCondition ?? 1,
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      },
    },
  },
  {
    order: 24,
    tool: {
      name: 'manage_pasture',
      domain: 'field_work',
      action: 'pasture',
      phase: 'M/A/E',
      description:
        'Assign acres to pasture (action=assign; acres=0 releases the land for crops), read standing forage (status), cut hay/silage (action=cut, forage=hay|silage), or mow a blooming cash crop (action=mow_crop) to terminate the stand and stamp the 45-day nectar blackout (`FORAGE_CUT_NECTAR_WINDOW_DAYS`). Pasture is grazed by ruminant herds in the livestock tick.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
        const action = (
          stringArgAny(input, 'action') || 'status'
        ).toLowerCase();
        if (action === 'mow_crop') {
          const stand = field.cropStand;
          if (stand === undefined) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                fieldId,
                reason: 'field has no standing crop to mow',
                enablingTool: 'plant_field',
              },
            };
          }
          if (!(BLOOM_CROPS as readonly string[]).includes(stand.cropId)) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                fieldId,
                cropId: stand.cropId,
                reason:
                  'only a bloom-crop stand can be mown for the nectar blackout',
                bloomCrops: BLOOM_CROPS,
              },
            };
          }
          if (field.lastForageCutYearIndex === state.clock.yearIndex) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                fieldId,
                reason: 'field was already mown this crop-year',
                enablingTool: 'get_field_status',
              },
            };
          }
          const cutUntil = cutBlackoutUntilDate({
            cutYearIndex: state.clock.yearIndex,
            cutDay: state.clock.day,
          });
          const { cropStand: _mownStand, ...mownField } = field;
          return {
            state: {
              ...state,
              fields: state.fields.map((candidate) =>
                candidate.id === fieldId
                  ? {
                      ...mownField,
                      lastForageCutYearIndex: state.clock.yearIndex,
                      lastForageCutDay: state.clock.day,
                    }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              fieldId,
              cropId: stand.cropId,
              mown: true,
              cutDay: state.clock.day,
              cutBlackoutUntilDay: cutUntil.untilDay,
              cutBlackoutUntilYearIndex: cutUntil.untilYearIndex,
              note: 'bloom-crop stand mown: dearth rations until regrowth (45 days)',
              enablingTool: 'get_field_status',
            },
          };
        }
        if (action === 'status') {
          return {
            state,
            code: 'OK',
            data: {
              fieldId,
              pastureAcres: field.pastureAcres ?? 0,
              forageKgHa: field.forageKgHa ?? 0,
              forageKg:
                (field.forageKgHa ?? 0) *
                acresToHectares(field.pastureAcres ?? 0),
            },
          };
        }
        if (action === 'assign') {
          const acres = numberArg(input, 'acres', field.acres);
          // Zero acres releases the pasture so the land can carry a crop.
          if (acres === 0) {
            return {
              state: {
                ...state,
                fields: state.fields.map((candidate) =>
                  candidate.id === fieldId
                    ? { ...candidate, pastureAcres: 0, forageKgHa: 0 }
                    : candidate,
                ),
              },
              code: 'OK',
              data: { fieldId, pastureAcres: 0, forageKgHa: 0 },
            };
          }
          if (!Number.isFinite(acres) || acres < 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { acres, fieldAcres: field.acres },
            };
          }
          const assignment = validatePastureAssignment(state, fieldId, acres);
          if (!assignment.ok) {
            return {
              state,
              code: assignment.code,
              data: {
                fieldId,
                acres,
                fieldAcres: field.acres,
                ...(assignment.enablingTool === undefined
                  ? {}
                  : { enablingTool: assignment.enablingTool }),
                ...(assignment.failedAssetIds === undefined
                  ? {}
                  : { failedAssetIds: assignment.failedAssetIds }),
                ...(assignment.failedKinds === undefined
                  ? {}
                  : { failedKinds: assignment.failedKinds }),
              },
            };
          }
          return {
            state: {
              ...state,
              fields: state.fields.map((candidate) =>
                candidate.id === fieldId
                  ? {
                      ...candidate,
                      pastureAcres: acres,
                      forageKgHa: Math.min(
                        PASTURE_FORAGE_CEILING_KG_HA,
                        candidate.forageKgHa ?? 1_500,
                      ),
                    }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              fieldId,
              pastureAcres: acres,
              forageKgHa: Math.min(
                PASTURE_FORAGE_CEILING_KG_HA,
                field.forageKgHa ?? 1_500,
              ),
            },
          };
        }
        if (action === 'cut') {
          const forage = (stringArgAny(input, 'forage') || 'hay').toLowerCase();
          if (forage !== 'hay' && forage !== 'silage') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { forage, allowed: ['hay', 'silage'] },
            };
          }
          if (field.lastForageCutYearIndex === state.clock.yearIndex) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                fieldId,
                reason: 'pasture was already cut this crop-year',
                enablingTool: 'manage_pasture',
              },
            };
          }
          const pastureAcres = field.pastureAcres ?? 0;
          const standingKgHa = field.forageKgHa ?? 0;
          const harvestedKg = Math.floor(
            standingKgHa * acresToHectares(pastureAcres) * 0.8,
          );
          if (
            pastureAcres <= 0 ||
            !Number.isFinite(harvestedKg) ||
            harvestedKg < 100
          ) {
            return {
              state,
              code: 'INSUFFICIENT_FORAGE',
              data: { fieldId, pastureAcres, standingKgHa },
            };
          }
          const price =
            context?.catalog?.products.products.find(
              (product) => product.id === forage,
            )?.base_price.amount_cents ?? (forage === 'hay' ? 18 : 6);
          // Late cuts trade tonnage for stemmy low-feed-value hay: identical
          // tonnage cut late is worth less per kg through feedQualityFromValue.
          const cutDelayDays = Math.max(0, state.clock.day - 170);
          const maturityFactor = Math.max(
            0.55,
            Math.min(1, 1 - cutDelayDays * 0.004),
          );
          const lot = {
            id: `L-PASTURE-${state.clock.yearIndex}-${state.clock.day}-${state.inventory.length + 1}`,
            productId: forage,
            quantity: harvestedKg,
            unit: 'kg',
            valueCents: Math.round(harvestedKg * price * maturityFactor),
          };
          return {
            state: {
              ...state,
              inventory: [...state.inventory, lot],
              fields: state.fields.map((candidate) =>
                candidate.id === fieldId
                  ? {
                      ...candidate,
                      forageKgHa: standingKgHa * 0.2,
                      lastForageCutYearIndex: state.clock.yearIndex,
                      lastForageCutDay: state.clock.day,
                    }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              fieldId,
              forage,
              harvestedKg,
              valueCents: lot.valueCents,
              lotId: lot.id,
              maturityFactor: Math.round(maturityFactor * 1000) / 1000,
              cutDay: state.clock.day,
            },
          };
        }
        return { state, code: 'VALIDATION_ERROR', data: { action } };
      },
    },
  },
  {
    order: 24.5,
    tool: {
      name: 'set_tillage_system',
      domain: 'field_work',
      action: 'set_tillage_system',
      phase: 'M/A/E',
      description:
        'Record a whole-field tillage strategy (no_till, strip_till, reduced, conventional, ridge) that shapes residue, compaction and erosion on later till passes. Changing the strategy is free and can be done in any M/A/E phase; the change day is recorded on the field.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const system = stringArgAny(input, 'tillageSystem', 'system');
        if (!isTillageSystem(system)) {
          return { state, code: 'VALIDATION_ERROR', data: { system } };
        }
        const index = state.fields.findIndex((field) => field.id === fieldId);
        const field = state.fields[index];
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
        const proposedField = { ...field, tillageSystem: system };
        const conflictingOrder = state.workOrders.find(
          (order) =>
            order.fieldId === fieldId &&
            order.status !== 'complete' &&
            order.status !== 'cancelled' &&
            order.status !== 'failed' &&
            order.effectData?.kind !== 'deep_till' &&
            tillageSystemForbids(proposedField, order.operation),
        );
        if (conflictingOrder !== undefined) {
          return {
            state,
            code: 'TILLAGE_SYSTEM_CONFLICT',
            data: {
              fieldId,
              system,
              workOrderId: conflictingOrder.id,
              operation: conflictingOrder.operation,
              reason: tillageConflictReason(
                proposedField,
                conflictingOrder.operation,
              ),
              enablingTool: 'cancel_work_order',
            },
          };
        }
        const fields = [...state.fields];
        fields[index] = {
          ...field,
          tillageSystem: system,
          tillageSystemChangedYearIndex: state.clock.yearIndex,
          tillageSystemChangedDay: state.clock.day,
        };
        return {
          state: { ...state, fields },
          code: 'OK',
          data: {
            fieldId,
            system,
            previousSystem: field.tillageSystem ?? null,
            changed: field.tillageSystem !== system,
            changedYearIndex: state.clock.yearIndex,
            changedDay: state.clock.day,
          },
        };
      },
    },
  },
  {
    order: 24.6,
    tool: {
      name: 'release_beneficials',
      domain: 'field_work',
      action: 'release_beneficials',
      phase: 'M/A/E',
      description:
        'Buy and release beneficial insects on a field for bounded, time-limited suppression of named pest guilds. Returns cost, release id and damage factor.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const beneficialId = stringArgAny(
          input,
          'beneficialId',
          'beneficial_id',
        );
        if (!isBeneficialId(beneficialId)) {
          return {
            state,
            code: 'UNKNOWN_PRODUCT',
            data: {
              beneficialId,
              validBeneficialIds: Object.keys(BENEFICIAL_PROFILES),
              enablingTool: 'get_observation',
            },
          };
        }
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (
          field !== undefined &&
          beneficialReleasedToday(field, beneficialId, state.clock)
        ) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              fieldId,
              beneficialId,
              code: 'DUPLICATE_RELEASE',
              reason: 'a release of this beneficial is already recorded today',
              enablingTool: 'advance_one_day',
            },
          };
        }
        const result = releaseBeneficials(
          state,
          fieldId,
          beneficialId,
          state.clock,
          lotId.length === 0 ? {} : { lotId },
        );
        if (!result.ok) {
          return {
            state,
            code: result.code,
            data: {
              fieldId,
              beneficialId,
              reason: beneficialRefusalReason(result.code),
              enablingTool: beneficialRefusalEnablingTool(result.code),
              ...(result.code === 'INCOMPATIBLE_BENEFICIAL'
                ? {
                    targetPestIds: [
                      ...BENEFICIAL_PROFILES[beneficialId].targetPestIds,
                    ],
                  }
                : {}),
            },
          };
        }
        const releasedField = result.state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        const cropId = releasedField?.cropStand?.cropId;
        const suppression =
          releasedField === undefined || cropId === undefined
            ? undefined
            : (() => {
                const stand = representativeFieldStand(releasedField);
                if (stand === undefined) return 1;
                const seed =
                  typeof context?.seed === 'string'
                    ? context.seed
                    : 'farmbench';
                const daysPlanted =
                  (state.clock.yearIndex - stand.plantingYear) * 365 +
                  (state.clock.day - stand.plantingDay);
                const weather = fieldWeather(
                  weatherForRunDay({
                    seed,
                    climate: state.climate,
                    yearIndex: state.clock.yearIndex,
                    day: state.clock.day,
                  }),
                  seed,
                  releasedField.id,
                  state.clock.day,
                  (
                    releasedField as typeof releasedField & {
                      readonly microclimate?: FieldWeatherProfile;
                    }
                  ).microclimate,
                );
                const components = pestPressureComponents(
                  seed,
                  state.clock.day,
                  releasedField.id,
                  stand.cropId,
                  Math.max(0, daysPlanted),
                  undefined,
                  stand.stage,
                  {
                    weather: pestWeatherInputFor(weather),
                    degreeDays: stand.gddAccrued,
                  },
                );
                const pressuredPestIds = pestProfileIdsForPressure(
                  stand.cropId,
                  components,
                  stand.stage === undefined ? {} : { stage: stand.stage },
                );
                return cropRelevantBeneficialSuppression(
                  releasedField,
                  cropId,
                  state.clock,
                  pressuredPestIds,
                );
              })();
        const economics =
          releasedField === undefined
            ? undefined
            : beneficialEconomicsAdvisory(releasedField, beneficialId);
        return {
          state: result.state,
          code: 'OK',
          data: {
            fieldId,
            beneficialId,
            costCents: result.costCents,
            priceBasis: 'per_acre',
            acres: releasedField?.acres ?? 0,
            releaseId: result.releaseId,
            lotId: result.lotId ?? null,
            provenanceId: beneficialProvenanceId(beneficialId),
            untilDay: result.untilDay,
            effectiveDays: result.effectiveDays,
            windowTruncated: result.windowTruncated,
            marginalSuppression: result.marginalSuppression,
            ...(suppression === undefined ? {} : { suppression }),
            ...(economics === undefined ? {} : { economics }),
          },
        };
      },
    },
  },
  {
    order: 24.7,
    tool: {
      name: 'record_crop_plan',
      domain: 'field_work',
      action: 'record_crop_plan',
      phase: 'M/A/E',
      description:
        'Record an agent-authored crop plan and enterprise budget for a field. All figures are supplied by the caller; no hidden yields or prices are revealed. Grain crops price per bushel (targetYieldBuPerAcre, expectedPriceCentsPerBu); flower crops price per bunch (targetYieldBunchesPerAcre, expectedPriceCentsPerBunch). Re-recording a field-year replaces the prior plan and bumps revision/supersedes; pass amend:true to require a prior plan (it is refused PRECONDITION_FAILED when none exists). Identity accepts fieldId/field_id and cropId/crop_id/crop, and budget keys accept either spelling.',
      inputSchema: schemaWithExtraArgs('record_crop_plan', 'field_work', {
        unit: { type: 'string', enum: ['bu', 'bunch'] },
        targetYieldBunchesPerAcre: { type: 'number', minimum: 0 },
        expectedPriceCentsPerBunch: { type: 'number', minimum: 0 },
        amend: { type: 'boolean' },
        tillageSystem: { type: 'string' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const num = (key: string) =>
          typeof input[key] === 'number' ? (input[key] as number) : 0;
        const optionalNum = (key: string) =>
          typeof input[key] === 'number' ? (input[key] as number) : undefined;
        const unitArg = stringArgAny(input, 'unit');
        const targetYieldBunchesPerAcre = optionalNum(
          'targetYieldBunchesPerAcre',
        );
        const expectedPriceCentsPerBunch = optionalNum(
          'expectedPriceCentsPerBunch',
        );
        const result = recordCropPlan(
          state,
          {
            fieldId: stringArgAny(input, 'fieldId', 'field_id'),
            cropId: stringArgAny(input, 'cropId', 'crop_id', 'crop'),
            plannedAcres: num('plannedAcres'),
            targetYieldBuPerAcre: num('targetYieldBuPerAcre'),
            seedCostCentsPerAcre: num('seedCostCentsPerAcre'),
            fertilizerCostCentsPerAcre: num('fertilizerCostCentsPerAcre'),
            chemicalCostCentsPerAcre: num('chemicalCostCentsPerAcre'),
            expectedPriceCentsPerBu: num('expectedPriceCentsPerBu'),
            ...(unitArg.length === 0 ? {} : { unit: unitArg }),
            ...(targetYieldBunchesPerAcre === undefined
              ? {}
              : { targetYieldBunchesPerAcre }),
            ...(expectedPriceCentsPerBunch === undefined
              ? {}
              : { expectedPriceCentsPerBunch }),
            ...(stringArgAny(input, 'notes').length === 0
              ? {}
              : { notes: stringArgAny(input, 'notes') }),
            ...(input['amend'] === true ? { amend: true } : {}),
            ...(stringArgAny(input, 'tillageSystem').length === 0
              ? {}
              : { tillageSystem: stringArgAny(input, 'tillageSystem') }),
          },
          state.clock,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { plan: result.plan, budget: cropPlanBudget(result.plan) },
            }
          : { state, code: result.code, data: {} };
      },
    },
  },
  {
    order: 24.9,
    tool: {
      name: 'get_winter_ration',
      domain: 'field_work',
      action: 'get_winter_ration',
      phase: '*',
      readOnly: true,
      description:
        'Report the winter hay, silage, bedding and frozen-water ration per head for a herd at the current day and weather, with enabling tools for each lever. Temperature, housing, silage quality and heating come from persisted state and the run weather; caller-supplied overrides are echoed as ignoredArgs. Read-only.',
      inputSchema: schemaWithExtraArgs('get_winter_ration', 'field_work', {
        herdId: { type: 'string' },
        herd_id: { type: 'string' },
        shelterKind: { type: 'string' },
        shelter_kind: { type: 'string' },
        housing: { type: 'string', enum: ['confined', 'range'] },
        housing_kind: { type: 'string', enum: ['confined', 'range'] },
        silageQuality: { type: 'number', minimum: 0, maximum: 100 },
        silage_quality: { type: 'number', minimum: 0, maximum: 100 },
        tMinC: { type: 'number' },
        waterHeated: { type: 'boolean' },
        water_heated: { type: 'boolean' },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'NOT_FOUND', data: { herdId } };
        }
        const seed =
          typeof context?.seed === 'string'
            ? context.seed
            : (state.runConfig?.weatherSeed ?? 'farmbench');
        // Thermal, housing and silage inputs are state-derived (matching the
        // herd tick); caller overrides are echoed as ignored, never honoured.
        const tMinC = weatherForRunDay({
          seed,
          climate: state.climate,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        }).tMinC;
        const housing =
          (herd.housing ?? 'confined') === 'range' ? 'range' : 'confined';
        const silageQuality =
          herd.feedQuality === undefined
            ? undefined
            : Math.round(
                Math.max(0, Math.min(1, herd.feedQuality.qualityScore)) * 100,
              );
        const waterHeated = effectiveWaterHeated({
          herd,
          day: state.clock.day,
          paddocks: state.paddocks,
          waterOps: waterOpsFor(state),
        });
        const ignoredWinterArgs = [
          'tMinC',
          'shelterKind',
          'shelter_kind',
          'housing',
          'housing_kind',
          'silageQuality',
          'silage_quality',
          'waterHeated',
          'water_heated',
        ].filter((key) => input[key] !== undefined);
        const animal = context?.catalog?.animals.animals.find(
          (candidate) => candidate.id === herd.speciesId,
        );
        const ration = winterRationForHousing({
          speciesId: herd.speciesId,
          housing,
          cropYearDay: state.clock.day,
          tMinC,
          waterHeated,
          ...(silageQuality === undefined ? {} : { silageQuality }),
          ...(animal === undefined
            ? {}
            : { baselineFeedKgPerHeadDay: animal.daily_feed_kg_per_head }),
        });
        return {
          state,
          code: 'OK',
          data: {
            herdId,
            speciesId: herd.speciesId,
            housing,
            tMinC,
            ration,
            waterHeated,
            enablingTool: 'manage_livestock',
            heatingEnablingTool: 'manage_water_ops',
            shelterEnablingTool: 'move_herd',
            ...(ignoredWinterArgs.length === 0
              ? {}
              : { ignoredArgs: ignoredWinterArgs }),
          },
        };
      },
    },
  },
  {
    order: 24.8,
    tool: {
      name: 'get_field_budget',
      domain: 'field_work',
      action: 'get_field_budget',
      phase: '*',
      description:
        'Return the most recent agent-authored crop plan and its computed budget for a field; returns no plan when none was recorded.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const plan = latestCropPlan(state, fieldId);
        return {
          state,
          code: 'OK',
          data: {
            fieldId,
            ...(plan === undefined
              ? { plan: null }
              : {
                  plan,
                  budget: cropPlanBudget(plan),
                  ledgerVariance: cropPlanLedgerVariance(plan, state),
                }),
          },
        };
      },
    },
  },
];

import {
  pestEpidemiologyAdvice,
  pestProfileForCrop,
  precisionGridPrescription,
  soilTestSamplingConditions,
} from './field-work-advisory.ts';
