/** Hire-contractor tool entry, split from the machinery registry barrel. */

import { uniqueNoticeId } from '../../../core/ids.ts';

export {
  bookedCrewDaysForWeek,
  contractorContext,
} from '../../../engine/contractor-capacity.ts';

import {
  cropProtectionLotExpired,
  duplicateSprayForField,
  sprayDriftDecision,
} from '../../../engine/application-constraints.ts';
import { contractorRate } from '../../../engine/commercial-helpers.ts';
import { driftComplaintRisk } from '../../../engine/community.ts';
import {
  accumulateContractorCrewMarker,
  BASE_RATE_CENTS,
  bookContractor,
  bookedCrewDaysForWeek,
  CONTRACTOR_CANCELLATION_PCT,
  CONTRACTOR_QUOTE_WEEKS,
  type ContractorService,
  cancellationPenaltyFromCostCents,
  contractorAdjustedRemainingPct,
  contractorAvailableCrewDays,
  contractorContext,
  contractorFeeMultiplier,
  contractorPriceRemainingPct,
  contractorServiceEnablingTool,
  contractorWeekQuote,
  nextWeekWithCapacityFor,
} from '../../../engine/contractor-capacity.ts';
import { contractorTileInstallEffect } from '../../../engine/coop-system.ts';
import { applyCropWorkOrderCompletion } from '../../../engine/crop-completion.ts';
import { harvestBinCapacityBlock } from '../../../engine/crop-completion-harvest.ts';
import {
  applyHaulWorkOrder,
  haulReceiptLotId,
  recordedHaulDistanceKmBasis,
} from '../../../engine/crop-haul.ts';
import {
  applyFieldOperationCompletion,
  applySprayWorkOrder,
  sprayDecisionWeather,
} from '../../../engine/crop-operations.ts';
import { representativeFieldStand } from '../../../engine/crop-zones.ts';
import { contractorHireCents } from '../../../engine/equipment-acquisition.ts';
import { isEventActive } from '../../../engine/events.ts';
import {
  baleForage,
  balingCuringWindowForState,
  forageFor,
  forageWindrowProjectionForField,
  isForageStorageId,
} from '../../../engine/forage.ts';
import { combineSettingsInBounds } from '../../../engine/harvest.ts';
import {
  CONSTRUCT_CONDITION_GAIN_PCT,
  failedInfrastructureKinds,
} from '../../../engine/infrastructure-assets.ts';
import { sprayPPEStocked } from '../../../engine/labour-compliance.ts';
import { externalLaborAllowed } from '../../../engine/labour-management.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../engine/ledger.ts';
import { headerCoversCrop } from '../../../engine/machinery.ts';
import {
  plantingSoilTempPredicate,
  plantingWindowGateForCrop,
} from '../../../engine/planting-soil-forecast.ts';
import { protectedSeasonExtensionDays } from '../../../engine/protected-cultivation.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getCounterpartyReputation,
} from '../../../engine/reputation.ts';
import { operatorQualifiedForOperation } from '../../../engine/scheduler/index.ts';
import {
  allocateWorkOrderId,
  type WorkOrderEffectData,
} from '../../../engine/scheduler/work-orders.ts';
import { soilTrafficabilityReason } from '../../../engine/soil.ts';
import { FOUNDATION_BOUNDS } from '../../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../../engine/state/types.ts';
import { fieldWorkable } from '../../../engine/tile-drainage.ts';
import {
  tillageConflictReason,
  tillageSystemForbids,
} from '../../../engine/tillage-policy.ts';
import {
  applyIrrigateCompletion,
  checkIrrigationFeasibility,
  droughtSeverityForState,
  fieldWaterSetbackCheck,
  LITRES_PER_ACRE_MM,
  LITRES_PER_ML,
  pipeBurstIrrigationGate,
} from '../../../engine/water-rights.ts';
import { publishedFieldWeatherForField } from '../../../engine/weather.ts';
import { harvestPathGateOutcome } from '../../harvest-gates.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../../registry-types.ts';
import { reservedInventoryQuantity } from '../../registry-work-orders.ts';
import {
  applicatorCertifiedFor,
  applySprayLabelChecks,
  checkStandardSprayBlocks,
  strictLabelPolicy,
  waterSetbackSprayRefusal,
} from '../../work-order-label-checks.ts';
import { sprayLegalContextWithBuffer } from '../../work-order-planning.ts';
import { workWindowBlock } from '../../work-window-gates.ts';
import { sprayThresholdBlock } from '../field-work-resistance.ts';

/**
 * Services whose hire records cost and crew-days only.
 * Purpose: flags bookings and responses that move no grain and need a separate
 * delivery tool. Owner: tools/registry/machinery.ts. Sync: keep in step with
 * the recorded-only branch of engine/coop-system.ts contractor booking effects.
 * Baling is settled into the forage seam (a real bale lot), so it is no longer
 * recorded-only.
 */
const RECORDED_ONLY_CONTRACTOR_SERVICES: ReadonlySet<string> = new Set([
  'hauling',
  'trucking',
]);

/**
 * Closed, hand-written provider schema for `hire_contractor`: every key the
 * handler reads, with its alias spelling. Purpose: the generated fallback
 * vocabulary omits handler-read keys such as `expiredStockOverride` and the
 * combine settings, so the closed schema must declare them (F9). Owner:
 * tools/registry/machinery/hire-contractor.ts. Sync: any new handler-read key
 * must be added here.
 */
const HIRE_CONTRACTOR_INPUT_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    service: { type: 'string' },
    operation: { type: 'string' },
    fieldId: { type: 'string' },
    field_id: { type: 'string' },
    acres: { type: 'number' },
    mm: { type: 'number' },
    depthMm: { type: 'number' },
    depth_mm: { type: 'number' },
    bookOnly: { type: 'boolean' },
    book_only: { type: 'boolean' },
    startDay: { type: 'number' },
    start_day: { type: 'number' },
    endDay: { type: 'number' },
    end_day: { type: 'number' },
    cancellationPct: { type: 'number' },
    cancellation_pct: { type: 'number' },
    rateCentsPerAcre: { type: 'number' },
    rate: { type: 'number' },
    rateLPerAcre: { type: 'number' },
    rateLPerAc: { type: 'number' },
    rate_l_ac: { type: 'number' },
    boundaryId: { type: 'string' },
    boundary_id: { type: 'string' },
    grade: { type: 'string' },
    cropId: { type: 'string' },
    crop_id: { type: 'string' },
    seedUnits: { type: 'number' },
    seed_units: { type: 'number' },
    seedUnit: { type: 'string' },
    seed_unit: { type: 'string' },
    seedLotId: { type: 'string' },
    seed_lot_id: { type: 'string' },
    productId: { type: 'string' },
    product_id: { type: 'string' },
    expiredStockOverride: { type: 'boolean' },
    expired_stock_override: { type: 'boolean' },
    trafficOverride: { type: 'boolean' },
    traffic_override: { type: 'boolean' },
    depthCm: { type: 'number' },
    depth_cm: { type: 'number' },
    workingDepthCm: { type: 'number' },
    passes: { type: 'number' },
    passCount: { type: 'number' },
    pass_count: { type: 'number' },
    frostOverride: { type: 'boolean' },
    frost_override: { type: 'boolean' },
    headerId: { type: 'string' },
    header_id: { type: 'string' },
    header: { type: 'string' },
    cylinderConcaveMm: { type: 'number' },
    cylinder_concave_mm: { type: 'number' },
    cylinderConcave: { type: 'number' },
    fanRpm: { type: 'number' },
    fan_rpm: { type: 'number' },
    fanSpeed: { type: 'number' },
    groundSpeedKph: { type: 'number' },
    ground_speed_kph: { type: 'number' },
    groundSpeed: { type: 'number' },
    rotorSpeedRpm: { type: 'number' },
    rotor_speed_rpm: { type: 'number' },
    rotorSpeed: { type: 'number' },
    sieveOpeningMm: { type: 'number' },
    sieve_opening_mm: { type: 'number' },
    dest: { type: 'string' },
    destination: { type: 'string' },
    lotId: { type: 'string' },
    lot_id: { type: 'string' },
    bushels: { type: 'number' },
    qty: { type: 'number' },
    quantity: { type: 'number' },
    strict: { type: 'boolean' },
    strictLabelMode: { type: 'boolean' },
    strict_label_mode: { type: 'boolean' },
    labelPolicy: { type: 'string', enum: ['standard', 'strict'] },
    label_policy: { type: 'string', enum: ['standard', 'strict'] },
  },
};

/**
 * Attaches an actionable refusal notice so contractor rejections surface in
 * compact observation. Purpose: an agent refused for a missing enabling tool
 * or an exhausted week sees the next call to make. Owner: machinery tool
 * registry. Sync: codes mirror `NOTICE_TOOL_BY_CODE` in observe-alerts.ts.
 */
function withContractorRefusalNotice(
  state: FarmState,
  code: string,
  message: string,
  enablingTool?: string,
): FarmState {
  const id = uniqueNoticeId(
    `NOTICE-CONTRACTOR-REFUSAL-${state.clock.yearIndex}-${state.clock.day}`,
    state.notices,
  );
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        id,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code,
        ...(enablingTool === undefined ? {} : { enablingTool }),
        message,
      },
    ],
  };
}

/**
 * Parses the shallow-tillage settings a contractor till hire may carry.
 * Purpose: the contractor till path must stamp the same prepared-seedbed seam
 * an owned `till` order gets, so the effect data is validated here and stashed
 * on the booking spec instead of being dropped. Owner: machinery tool
 * registry. Sync: same bounds as `planTillEffect` (0 < depthCm <= 20,
 * 1 <= passes <= 3).
 */
function tillSettingsFromInput(
  input: Record<string, unknown>,
):
  | { readonly ok: true; readonly depthCm: number; readonly passes: number }
  | { readonly ok: false; readonly data: Record<string, unknown> } {
  const depthRaw =
    input['depthCm'] ?? input['depth_cm'] ?? input['workingDepthCm'];
  const passesRaw =
    input['passes'] ?? input['passCount'] ?? input['pass_count'];
  const depthCm = depthRaw === undefined ? 10 : depthRaw;
  const passes = passesRaw === undefined ? 1 : passesRaw;
  if (
    typeof depthCm !== 'number' ||
    !Number.isFinite(depthCm) ||
    !(depthCm > 0 && depthCm <= 20)
  ) {
    return { ok: false, data: { field: 'depthCm', depthCm: depthRaw } };
  }
  if (
    typeof passes !== 'number' ||
    !Number.isInteger(passes) ||
    passes < 1 ||
    passes > 3
  ) {
    return { ok: false, data: { field: 'passes', passes: passesRaw } };
  }
  return { ok: true, depthCm, passes };
}

/** Combine header and bounded settings parsed from a contractor hire call. */
function combineSettingsFromInput(input: Record<string, unknown>): {
  readonly headerId: string;
  readonly cylinderConcaveMm?: number;
  readonly fanRpm?: number;
  readonly groundSpeedKph?: number;
  readonly rotorSpeedRpm?: number;
  readonly sieveOpeningMm?: number;
} {
  const numeric = (...keys: string[]): number | undefined => {
    for (const key of keys) {
      const value = input[key];
      if (typeof value === 'number' && Number.isFinite(value)) return value;
    }
    return undefined;
  };
  const cylinderConcaveMm = numeric(
    'cylinderConcaveMm',
    'cylinder_concave_mm',
    'cylinderConcave',
  );
  const fanRpm = numeric('fanRpm', 'fan_rpm', 'fanSpeed');
  const groundSpeedKph = numeric(
    'groundSpeedKph',
    'ground_speed_kph',
    'groundSpeed',
  );
  const rotorSpeedRpm = numeric(
    'rotorSpeedRpm',
    'rotor_speed_rpm',
    'rotorSpeed',
  );
  const sieveOpeningMm = numeric('sieveOpeningMm', 'sieve_opening_mm');
  return {
    headerId: stringArgAny(input, 'headerId', 'header_id', 'header'),
    ...(cylinderConcaveMm === undefined ? {} : { cylinderConcaveMm }),
    ...(fanRpm === undefined ? {} : { fanRpm }),
    ...(groundSpeedKph === undefined ? {} : { groundSpeedKph }),
    ...(rotorSpeedRpm === undefined ? {} : { rotorSpeedRpm }),
    ...(sieveOpeningMm === undefined ? {} : { sieveOpeningMm }),
  };
}

function tilingRatePerAcre(
  state: FarmState,
  seed: string,
  weekIndex: number,
  yearIndex: number,
): number {
  const quote = contractorWeekQuote(seed, 'tiling', weekIndex, yearIndex);
  const context = contractorContext(state, 'tiling', weekIndex, yearIndex);
  const remaining = Math.max(1, contractorPriceRemainingPct(quote, context));
  const base = contractorRate(BASE_RATE_CENTS.tiling, remaining);
  const multiplier = contractorFeeMultiplier(context.contractorScore ?? 50);
  return Math.max(1, Math.ceil((base * multiplier) / 10) * 10);
}

/**
 * Refuses a baling hire whose scheduled day precedes the field's projected
 * safe bale window. Fields with no live windrow stay advisory (the service is
 * recorded-only and does not cure hay), but a wet windrow cannot be booked
 * dry: the farmer must cure it through manage_forage first.
 */
function balingCuringBlock(
  state: FarmState,
  fieldId: string,
  seed: string,
  targetAbsoluteDay: number,
):
  | { code: 'CURING_WINDOW_NOT_MET'; data: Record<string, unknown> }
  | undefined {
  const projection = forageWindrowProjectionForField(state, fieldId, seed);
  if (projection === undefined) return undefined;
  const todayAbsoluteDay = state.clock.yearIndex * 365 + state.clock.day;
  const safeAbsoluteDay =
    projection.daysToBaleWindow === null
      ? null
      : todayAbsoluteDay + projection.daysToBaleWindow;
  if (safeAbsoluteDay !== null && targetAbsoluteDay >= safeAbsoluteDay) {
    return undefined;
  }
  return {
    code: 'CURING_WINDOW_NOT_MET',
    data: {
      fieldId,
      service: 'baling',
      status: projection.status,
      moisturePct: projection.moisturePct,
      qualityPct: projection.qualityPct,
      safeMoistureMinPct: projection.safeMoistureMinPct,
      safeMoistureMaxPct: projection.safeMoistureMaxPct,
      daysToBaleWindow: projection.daysToBaleWindow,
      rainRiskDays: projection.rainRiskDays,
      earliestSafeDay:
        safeAbsoluteDay === null
          ? null
          : safeAbsoluteDay - state.clock.yearIndex * 365,
      earliestSafeWeek:
        projection.daysToBaleWindow === null
          ? null
          : Math.floor((state.clock.day - 1 + projection.daysToBaleWindow) / 7),
      enablingTool: 'manage_forage',
      reason:
        projection.daysToBaleWindow === null
          ? 'windrow has no safe curing window in the forecast; cure through manage_forage before hiring baling'
          : `windrow needs ${projection.daysToBaleWindow} more curing day(s) to reach the safe bale band; cure through manage_forage before hiring baling`,
    },
  };
}

function balingCuringDisclosure(
  state: FarmState,
  fieldId: string,
  seed: string,
): Record<string, unknown> {
  const projection = forageWindrowProjectionForField(state, fieldId, seed);
  return {
    daysToBaleWindow: projection?.daysToBaleWindow ?? null,
    rainRiskDays: projection?.rainRiskDays ?? null,
    curingWindow: balingCuringWindowForState(state, seed),
  };
}

function nextAvailableWeekForService(
  state: FarmState,
  seed: string,
  service: string,
  fromWeek: number,
  crewDays: number,
  yearIndex: number,
  accept?: (weekIndex: number) => boolean,
): number | null {
  for (let offset = 0; offset < CONTRACTOR_QUOTE_WEEKS; offset += 1) {
    const week = fromWeek + offset;
    if (accept !== undefined && !accept(week)) continue;
    const quote = contractorWeekQuote(
      seed,
      service as ContractorService,
      week,
      yearIndex,
    );
    if (
      contractorAvailableCrewDays(
        quote,
        contractorContext(state, service, week),
      ) >= crewDays
    ) {
      return week;
    }
  }
  return null;
}

export const hireContractorToolEntry: OrderedToolDefinition = {
  order: 72,
  tool: {
    name: 'hire_contractor',
    domain: 'machinery',
    action: 'hire_contractor',
    phase: 'M/A/E',
    available: externalLaborAllowed,
    description:
      'Book regional contractor capacity (combine_harvest/potato_harvest/spraying/hauling/tiling/baling/trucking/till/plant/drill/irrigation/construct) for a field; rates are cents per acre (rateCentsPerAcre quotes and charges the same cents/acre unit). Capacity is checked against the contractor market and work is recorded as a completed contractor hire with real field effect for harvest/spray/till/tiling (tiling installs the tile system; the recorded order is a completed hire, not a tillage pass) and baling (a ready windrow is baled into a provenance lot and hay inventory with no owned baler; a curing or wet windrow is refused); an immediate spraying pass needs productId and a positive rateLPerAcre (the shared spray settlement consumes that product from inventory), otherwise it is rejected with enablingTool spray_field. Booked (startDay/bookOnly) spraying locks crew capacity only and writes no crop effect until spray_field is called. plant/drill immediate use is rejected — book a future window and call plant_field with the returned booking id and seed. `irrigation` is the immediate out-of-service fallback: pass mm (1..100) and it settles through the shared irrigation water-balance path (permit/well gate, burst gate, electricity) with no owned pivot required. `hauling` and `trucking` book crew-days and debit one locked cost (one distance basis per booking, never one per truck); pass lotId together with bushels and dest to also move that grain to the destination through the haul completion path (the owned-truck fallback when the truck is out of service), otherwise the hire is recorded-only and moves no grain — call the gated schedule_delivery/haul_load tools to deliver with the farm-owned truck. A service is required; a bare acres/rate call is rejected. Pass startDay (or bookOnly) to lock a future window with written spec terms (boundary, grade, dates, rate) under the documented 25% cancellation term instead of immediate use.',
    inputSchema: HIRE_CONTRACTOR_INPUT_SCHEMA,
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const service =
        stringArg(input, 'service') || stringArg(input, 'operation');
      let fieldId =
        stringArg(input, 'fieldId') || stringArg(input, 'field_id');
      // A bare acres/rate call cannot post an expense: every charge must
      // resolve a real field, a published service and a capacity-checked
      // state-derived quote. Keep this refusal ahead of the field checks.
      if (service.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'service',
            reason:
              'service is required; use hire_contractor with service:trucking',
          },
        };
      }
      const validServices = [
        'combine_harvest',
        'potato_harvest',
        'spraying',
        'hauling',
        'tiling',
        'baling',
        'trucking',
        'till',
        'plant',
        'drill',
        'irrigation',
        'construct',
      ];
      if (!validServices.includes(service)) {
        return {
          state,
          code: 'UNKNOWN_SERVICE',
          data: { service, validServices },
        };
      }
      const tillSettings =
        service === 'till' ? tillSettingsFromInput(input) : undefined;
      if (tillSettings !== undefined && !tillSettings.ok) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: tillSettings.data,
        };
      }
      // Construction is targeted at a structure, not a field. Keep the
      // structure gate ahead of the field lookup so a farm with no loader can
      // still recover a failed structure through the regional crew.
      let constructStructureId: string | undefined;
      if (service === 'construct') {
        constructStructureId = stringArgAny(
          input,
          'structureId',
          'structure_id',
        );
        const structure = state.structures.find(
          (candidate) => candidate.id === constructStructureId,
        );
        if (structure === undefined) {
          return {
            state,
            code: 'UNKNOWN_STRUCTURE',
            data: { structureId: constructStructureId },
          };
        }
        if (fieldId.length === 0) {
          fieldId =
            state.fields.find((item) => item.trafficable)?.id ??
            state.fields[0]?.id ??
            '';
        }
      }
      const bookOnly =
        input['bookOnly'] === true || input['book_only'] === true;
      const startDayRaw = input['startDay'] ?? input['start_day'];
      if (bookOnly && startDayRaw === undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'startDay',
            reason:
              'a bookOnly hire needs a future startDay; choose a future week',
          },
        };
      }
      if (!bookOnly && startDayRaw === undefined) {
        const immediateEnabling: Record<string, string> = {
          plant: 'plant_field',
          drill: 'plant_field',
        };
        const enablingTool = immediateEnabling[service];
        if (enablingTool !== undefined) {
          return {
            state: withContractorRefusalNotice(
              state,
              'ENABLING_TOOL_REQUIRED',
              `Immediate ${service} hire records no field effect; book a window and call ${enablingTool}.`,
              enablingTool,
            ),
            code: 'ENABLING_TOOL_REQUIRED',
            data: {
              service,
              enablingTool,
              reason:
                'immediate contractor use records no field effect; book a window and call the enabling tool',
            },
          };
        }
      }
      const field = state.fields.find((candidate) => candidate.id === fieldId);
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
      if (field.energyUse !== undefined) {
        return { state, code: 'FIELD_IS_ENERGY_SITE', data: { fieldId } };
      }
      if (
        (service === 'plant' || service === 'drill') &&
        field.enterpriseUse !== undefined
      ) {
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
      if (service === 'till' && tillageSystemForbids(field, 'till')) {
        return {
          state,
          code: 'TILLAGE_SYSTEM_CONFLICT',
          data: {
            fieldId,
            tillageSystem: field.tillageSystem ?? 'conventional',
            reason: tillageConflictReason(field, 'till'),
            enablingTool: 'set_tillage_system',
          },
        };
      }
      if (
        service === 'till' &&
        !fieldWorkable(
          field,
          state.clock.day,
          isEventActive(state.events, 'flood', state.clock.ticks),
        )
      ) {
        const reason = soilTrafficabilityReason(field.soil);
        return {
          state,
          code: 'FIELD_NOT_TRAFFICABLE',
          data: {
            fieldId,
            reason,
            enablingTool:
              reason === 'saturated'
                ? 'manage_water_ops action:outlet'
                : 'advance_one_day',
          },
        };
      }
      if (service === 'tiling') {
        if (field.drainage?.tileInstalled === true) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'field is already tiled' },
          };
        }
        if (field.soil.temperatureC <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'frozen ground cannot be trenched' },
          };
        }
        // Tiling is a real field operation: saturated ground that the `till`
        // service refuses is refused here too, so a paid hire cannot run an
        // untrafficable field.
        if (
          !fieldWorkable(
            field,
            state.clock.day,
            isEventActive(state.events, 'flood', state.clock.ticks),
          )
        ) {
          const reason = soilTrafficabilityReason(field.soil);
          return {
            state,
            code: 'FIELD_NOT_TRAFFICABLE',
            data: {
              fieldId,
              reason,
              enablingTool:
                reason === 'saturated'
                  ? 'manage_water_ops action:outlet'
                  : 'advance_one_day',
            },
          };
        }
      }
      // Contractor irrigation is the genuine out-of-service fallback: it runs
      // the same physical gates and the same `applyIrrigateCompletion` water
      // balance as `irrigate_field`, only without an owned pivot. Validate the
      // gates before booking capacity so a refusal strands no fee.
      let irrigationMm: number | undefined;
      let irrigationWater: FarmState['water'];
      const irrigationWarnings: string[] = [];
      if (service === 'irrigation') {
        if (bookOnly || startDayRaw !== undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'startDay',
              reason:
                'contractor irrigation is immediate only; omit startDay/bookOnly',
            },
          };
        }
        const mmRaw = input['mm'] ?? input['depthMm'] ?? input['depth_mm'];
        if (
          typeof mmRaw !== 'number' ||
          !Number.isFinite(mmRaw) ||
          mmRaw <= 0 ||
          mmRaw > 100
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
        irrigationMm = mmRaw;
        const burstGate = pipeBurstIrrigationGate(field, state.clock);
        if (burstGate.blocked) {
          return {
            state,
            code: burstGate.code,
            data: { ...burstGate.data },
          };
        }
        const failedAssets = failedInfrastructureKinds(state, field.id);
        if (failedAssets.includes('well') || failedAssets.includes('pump')) {
          return {
            state,
            code: 'IRRIGATION_ASSET_FAILED',
            data: {
              fieldId: field.id,
              failedAssets,
              enablingTool: 'repair_infrastructure_asset',
            },
          };
        }
        const features = context?.catalog?.parcels.parcels.find(
          (parcel) => parcel.id === field.parcelId,
        )?.features;
        const feasibility = checkIrrigationFeasibility({
          ...(state.water === undefined ? {} : { water: state.water }),
          field,
          mm: mmRaw,
          acres: field.acres,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          droughtSeverity: droughtSeverityForState(state),
          ...(features === undefined ? {} : { parcelFeatures: features }),
        });
        if (!feasibility.ok) {
          return { state, code: feasibility.code, data: feasibility.data };
        }
        irrigationWater = feasibility.water;
        const setback = fieldWaterSetbackCheck({
          ...(field.distanceToWaterM === undefined
            ? {}
            : { distanceToWaterM: field.distanceToWaterM }),
          ...(field.distanceToWellM === undefined
            ? {}
            : { distanceToWellM: field.distanceToWellM }),
          ...(field.distanceToHouseM === undefined
            ? {}
            : { distanceToHouseM: field.distanceToHouseM }),
          mm: mmRaw,
        });
        irrigationWarnings.push(
          ...(setback.breach ? ['setback_breach'] : []),
          ...setback.warnings,
        );
      }
      const acresValue = input['acres'];
      const requestedAcres =
        service === 'construct'
          ? 1
          : acresValue === undefined
            ? field.acres
            : acresValue;
      if (
        typeof requestedAcres !== 'number' ||
        !Number.isSafeInteger(requestedAcres) ||
        requestedAcres <= 0
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'acres', acres: requestedAcres },
        };
      }
      if (requestedAcres > field.acres) {
        return {
          state,
          code: 'CAPACITY_EXCEEDED',
          data: { acres: requestedAcres, fieldAcres: field.acres },
        };
      }
      // Whole-field services settle the field's authoritative acreage: a
      // caller-supplied smaller value cannot under-price the harvested area.
      // Recorded-only services (hauling/trucking) move no grain, so a
      // requested sub-area is honoured for pricing and persistence. Baling
      // settles the live windrow, so its cut acreage is the billing basis.
      const recordedOnlyService =
        RECORDED_ONLY_CONTRACTOR_SERVICES.has(service);
      const balingWindrow =
        service === 'baling'
          ? forageFor(state)?.fields.find(
              (item) => item.fieldId === fieldId && item.status !== 'baled',
            )
          : undefined;
      const acres =
        service === 'construct'
          ? 1
          : balingWindrow !== undefined
            ? (balingWindrow.cutAcres ?? field.acres)
            : recordedOnlyService
              ? requestedAcres
              : field.acres;
      const acresOverridden = acres !== requestedAcres;
      const seed =
        typeof context?.seed === 'string' ? context.seed : 'farmbench';
      // Spec'd future booking: locks a window with written terms instead of
      // burning capacity now. The booking holds no cash; cancelling it (or
      // leaving it unused) collects the documented 25% penalty via
      // cancel_contractor_booking.
      if (bookOnly || startDayRaw !== undefined) {
        const boundaryId = stringArgAny(input, 'boundaryId', 'boundary_id');
        if (boundaryId.length > 64) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'boundaryId', reason: 'max 64 chars' },
          };
        }
        const grade = stringArg(input, 'grade');
        if (grade.length > 64) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'grade', reason: 'max 64 chars' },
          };
        }
        const startDay =
          startDayRaw === undefined ? state.clock.day : startDayRaw;
        if (
          typeof startDay !== 'number' ||
          !Number.isSafeInteger(startDay) ||
          startDay < 1 ||
          startDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'startDay', reason: 'day must be 1..365' },
          };
        }
        if (startDay === state.clock.day) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'startDay',
              reason: 'same-day hire is rejected; choose a future week',
            },
          };
        }
        const endDayRaw = input['endDay'] ?? input['end_day'];
        const currentWeekAtBooking = Math.floor((state.clock.day - 1) / 7);
        // The default eight-day window clamps to the horizon so a booking in
        // the last bookable week does not overhang it by its own default.
        const horizonEndDayThisYear = Math.min(
          365,
          (currentWeekAtBooking + CONTRACTOR_QUOTE_WEEKS) * 7,
        );
        const defaultEndDay = Math.min(365, startDay + 7);
        const endDay =
          endDayRaw === undefined
            ? startDay >= state.clock.day && startDay <= horizonEndDayThisYear
              ? Math.min(defaultEndDay, horizonEndDayThisYear)
              : defaultEndDay
            : endDayRaw;
        if (
          typeof endDay !== 'number' ||
          !Number.isSafeInteger(endDay) ||
          endDay < startDay ||
          endDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'endDay',
              reason: 'end day must be within startDay..365',
            },
          };
        }
        const startWeek = Math.floor((startDay - 1) / 7);
        const bookingYearIndex =
          startDay < state.clock.day
            ? state.clock.yearIndex + 1
            : state.clock.yearIndex;
        // Overlap is compared on absolute days: a next-year booking must not
        // collide with this year's same calendar days.
        const bookingStart = bookingYearIndex * 365 + startDay;
        const bookingEnd = bookingYearIndex * 365 + endDay;
        if (service === 'baling') {
          const curingBlock = balingCuringBlock(
            state,
            fieldId,
            seed,
            bookingStart,
          );
          if (curingBlock !== undefined) {
            return { state, code: curingBlock.code, data: curingBlock.data };
          }
        }
        const overlappingBooking = state.scheduled.find((item) => {
          if (
            item.kind !== 'contractor_booking' ||
            item.productId !== service
          ) {
            return false;
          }
          const spec = item.contractorSpec as
            | {
                readonly fieldId?: string;
                readonly startDay?: number;
                readonly endDay?: number;
              }
            | undefined;
          if (spec === undefined || spec.fieldId !== fieldId) return false;
          const otherYear = item.dueYearIndex ?? state.clock.yearIndex;
          const otherStart = spec.startDay ?? item.dueDay ?? 1;
          const otherEnd = spec.endDay ?? otherStart;
          return (
            bookingStart <= otherYear * 365 + otherEnd &&
            bookingEnd >= otherYear * 365 + otherStart
          );
        });
        if (overlappingBooking !== undefined) {
          return {
            state,
            code: 'WINDOW_OVERLAP',
            data: {
              service,
              fieldId,
              startDay,
              endDay,
              conflictingBookingId: overlappingBooking.id,
            },
          };
        }
        const cancellationRaw =
          input['cancellationPct'] ?? input['cancellation_pct'];
        if (
          cancellationRaw !== undefined &&
          cancellationRaw !== CONTRACTOR_CANCELLATION_PCT
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'cancellationPct',
              reason: 'the published cancellation term is 25%',
              documentedCancellationPct: CONTRACTOR_CANCELLATION_PCT,
            },
          };
        }
        const existingBookings = state.scheduled.filter(
          (item) => item.kind === 'contractor_booking',
        );
        if (existingBookings.length >= FOUNDATION_BOUNDS.maxContractorTerms) {
          return {
            state,
            code: 'BOOKING_LIMIT_EXCEEDED',
            data: { max: FOUNDATION_BOUNDS.maxContractorTerms },
          };
        }
        const crewDays = Math.max(1, Math.ceil(acres / 10));
        const currentWeek = Math.floor((state.clock.day - 1) / 7);
        // The booking scan reaches the published nine-week horizon on
        // absolute weeks, so a late-season booking for early next year is
        // still nearly a year out.
        const absoluteWeek = bookingYearIndex * 52 + startWeek;
        const currentAbsoluteWeek = state.clock.yearIndex * 52 + currentWeek;
        if (absoluteWeek > currentAbsoluteWeek + (CONTRACTOR_QUOTE_WEEKS - 1)) {
          const horizonQuotes = Array.from(
            { length: CONTRACTOR_QUOTE_WEEKS },
            (_unused, offset) =>
              contractorWeekQuote(
                seed,
                service as ContractorService,
                currentWeek + offset,
                state.clock.yearIndex,
              ),
          );
          const horizonAccept =
            service === 'plant' || service === 'drill'
              ? plantingSoilTempPredicate(state, {
                  fieldId,
                  ...(stringArgAny(input, 'cropId', 'crop_id').length > 0
                    ? { cropId: stringArgAny(input, 'cropId', 'crop_id') }
                    : {}),
                  seed,
                  ...(context?.catalog?.climate === undefined
                    ? {}
                    : { climateCatalog: context.catalog.climate }),
                })
              : undefined;
          const hintOffset = horizonQuotes.findIndex(
            (_quote, offset) =>
              (horizonAccept === undefined ||
                horizonAccept(currentWeek + offset)) &&
              nextWeekWithCapacityFor(
                horizonQuotes.slice(offset, offset + 1),
                0,
                crewDays,
                contractorContext(state, service, currentWeek + offset),
              ) !== null,
          );
          const horizonWindowGate = plantingWindowGateForCrop(
            stringArgAny(input, 'cropId', 'crop_id') || undefined,
          );
          return {
            state: withContractorRefusalNotice(
              state,
              'CONTRACTOR_UNAVAILABLE',
              `Contractor ${service} week ${startWeek} is beyond the nine-week booking horizon; inspect get_contractor_market.`,
            ),
            code: 'CONTRACTOR_UNAVAILABLE',
            data: {
              service,
              weekIndex: startWeek,
              requestedWeek: startWeek,
              // Exclusive end of the nine bookable weeks (current..+8).
              horizonEndWeek: currentWeek + CONTRACTOR_QUOTE_WEEKS,
              ...(service === 'plant' || service === 'drill'
                ? {
                    minSoilTempC: horizonWindowGate.minSoilTempC,
                    finalPlantingRunDay: horizonWindowGate.finalPlantingRunDay,
                  }
                : {}),
              nextAvailableWeek:
                hintOffset < 0 ? null : currentWeek + hintOffset,
              reason: 'booking window exceeds the nine-week booking horizon',
            },
          };
        }
        const rateRaw = input['rateCentsPerAcre'] ?? input['rate'];
        const offeredRateCents =
          service === 'tiling'
            ? tilingRatePerAcre(state, seed, startWeek, bookingYearIndex)
            : typeof rateRaw === 'number'
              ? rateRaw
              : undefined;
        // A window spanning several weeks must have capacity in every week it
        // occupies, not only the first: the scheduled row spreads its
        // crew-days across the whole window.
        const endWeek = Math.floor((endDay - 1) / 7);
        // The whole window must stay inside the same horizon the start week
        // is bounded by; otherwise a startDay in range silently books crew-days
        // weeks beyond the published quote surface.
        const endAbsoluteWeek = bookingYearIndex * 52 + endWeek;
        if (
          endAbsoluteWeek >
          currentAbsoluteWeek + (CONTRACTOR_QUOTE_WEEKS - 1)
        ) {
          return {
            state: withContractorRefusalNotice(
              state,
              'CONTRACTOR_UNAVAILABLE',
              `Contractor ${service} window ends in week ${endWeek}, beyond the nine-week booking horizon; inspect get_contractor_market.`,
            ),
            code: 'CONTRACTOR_UNAVAILABLE',
            data: {
              service,
              weekIndex: endWeek,
              requestedWeek: startWeek,
              endWeek,
              // Exclusive end of the nine bookable weeks (current..+8).
              horizonEndWeek: currentWeek + CONTRACTOR_QUOTE_WEEKS,
              reason:
                'booking window end exceeds the nine-week booking horizon',
            },
          };
        }
        const weekCount = endWeek - startWeek + 1;
        const perWeekCrewDays = Math.floor(crewDays / weekCount);
        const remainderCrewDays = crewDays % weekCount;
        // The start week must absorb only its own share of a multi-week window;
        // booking with the whole window total here would refuse a window the
        // per-week loop above already proved fits.
        const startWeekCrewDays =
          perWeekCrewDays + (remainderCrewDays > 0 ? 1 : 0);
        for (let offset = 0; offset < weekCount; offset += 1) {
          const week = startWeek + offset;
          const neededCrewDays =
            perWeekCrewDays + (offset < remainderCrewDays ? 1 : 0);
          if (neededCrewDays <= 0) continue;
          const weekQuote = contractorWeekQuote(
            seed,
            service as ContractorService,
            week,
            bookingYearIndex,
          );
          const weekAvailable = contractorAvailableCrewDays(
            weekQuote,
            contractorContext(state, service, week, bookingYearIndex),
          );
          if (weekAvailable < neededCrewDays) {
            const singleWeek = weekCount === 1;
            return {
              state: withContractorRefusalNotice(
                state,
                'CONTRACTOR_UNAVAILABLE',
                `Contractor ${service} week ${week} has ${weekAvailable} crew-day(s) free but the ${singleWeek ? 'booking' : 'window'} needs ${neededCrewDays}; inspect get_contractor_market.`,
              ),
              code: 'CONTRACTOR_UNAVAILABLE',
              data: {
                service,
                weekIndex: week,
                requestedWeek: startWeek,
                neededCrewDays,
                availableCrewDays: weekAvailable,
                reason: singleWeek
                  ? `Contractor ${service} week ${week} has ${weekAvailable} crew-day(s) free but the booking needs ${neededCrewDays}`
                  : 'multi-week booking window exceeds capacity in a later week',
              },
            };
          }
        }
        if (
          service !== 'tiling' &&
          rateRaw !== undefined &&
          (typeof rateRaw !== 'number' ||
            !Number.isSafeInteger(rateRaw) ||
            rateRaw < 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'rateCentsPerAcre',
              reason: 'offered rate must be a whole cent at or above the quote',
            },
          };
        }
        const future = bookContractor({
          seed,
          service: service as ContractorService,
          weekIndex: startWeek,
          crewDays: Math.max(1, startWeekCrewDays),
          ...(offeredRateCents === undefined ? {} : { offeredRateCents }),
          yearIndex: bookingYearIndex,
          bookedCrewDaysForWeek: (week) =>
            bookedCrewDaysForWeek(state, service, week, bookingYearIndex),
          ...contractorContext(state, service, startWeek, bookingYearIndex),
        });
        if (!future.ok) {
          return {
            state: withContractorRefusalNotice(
              state,
              'CONTRACTOR_UNAVAILABLE',
              `No contractor capacity for ${service} in week ${startWeek}; inspect get_contractor_market.`,
            ),
            code: 'CONTRACTOR_UNAVAILABLE',
            data: {
              service,
              weekIndex: startWeek,
              remainingCapacityPct: future.remainingCapacityPct,
              nextAvailableWeek: nextAvailableWeekForService(
                state,
                seed,
                service,
                startWeek,
                Math.max(1, startWeekCrewDays),
                bookingYearIndex,
                service === 'plant' || service === 'drill'
                  ? plantingSoilTempPredicate(state, {
                      fieldId,
                      ...(stringArgAny(input, 'cropId', 'crop_id').length > 0
                        ? { cropId: stringArgAny(input, 'cropId', 'crop_id') }
                        : {}),
                      seed,
                      ...(context?.catalog?.climate === undefined
                        ? {}
                        : { climateCatalog: context.catalog.climate }),
                    })
                  : undefined,
              ),
              ...(service === 'plant' || service === 'drill'
                ? {
                    minSoilTempC: plantingWindowGateForCrop(
                      stringArgAny(input, 'cropId', 'crop_id') || undefined,
                    ).minSoilTempC,
                    finalPlantingRunDay: plantingWindowGateForCrop(
                      stringArgAny(input, 'cropId', 'crop_id') || undefined,
                    ).finalPlantingRunDay,
                  }
                : {}),
            },
          };
        }
        const quotedRatePerAcre =
          service === 'tiling'
            ? tilingRatePerAcre(state, seed, startWeek, bookingYearIndex)
            : future.booking.rateCents;
        // Every service, including tiling, enforces a whole-cent offer at or
        // above the state-derived quote and echoes an over-market offer.
        const offeredRate = rateRaw === undefined ? undefined : rateRaw;
        if (
          offeredRate !== undefined &&
          (typeof offeredRate !== 'number' ||
            !Number.isSafeInteger(offeredRate) ||
            offeredRate < quotedRatePerAcre)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'rateCentsPerAcre',
              reason: 'offered rate must be a whole cent at or above the quote',
              quotedRatePerAcre,
            },
          };
        }
        // Price from the state-derived quote, never from the caller's offer:
        // a higher offer cannot buy capacity or raise the locked cost.
        const ratePerAcre = quotedRatePerAcre;
        const ignoredArgs =
          offeredRate !== undefined && offeredRate > quotedRatePerAcre
            ? {
                rateCentsPerAcre: offeredRate,
                reason:
                  'over-market offer ignored; charged the published quote',
              }
            : undefined;
        const lockedCostCents = contractorHireCents(acres, ratePerAcre);
        const dueYearIndex = bookingYearIndex;
        // Bookings are year- and field-scoped: a pruned or settled row from a
        // previous season (or another field) must never be re-minted by the
        // same sequence number. The high-water also scans persisted notices and
        // deferral counters, because a settled row leaves `scheduled` but its
        // id-keyed guards remain: re-minting that id would make the settlement
        // notice skip the new booking forever.
        const bookingPrefix = `CONTRACTOR-${service}-${bookingYearIndex}-${fieldId}-${startDay}-`;
        let bookingHighWater = 0;
        const recordBookingSequence = (candidate: string): void => {
          const at = candidate.indexOf(bookingPrefix);
          if (at < 0) return;
          const match = /^(\d+)(?:-|$)/.exec(
            candidate.slice(at + bookingPrefix.length),
          );
          if (match === null) return;
          const sequence = Number(match[1]);
          if (Number.isSafeInteger(sequence) && sequence > bookingHighWater) {
            bookingHighWater = sequence;
          }
        };
        for (const item of state.scheduled) recordBookingSequence(item.id);
        for (const notice of state.notices) recordBookingSequence(notice.id);
        for (const key of Object.keys(state.programsState?.funds ?? {})) {
          recordBookingSequence(key);
        }
        const bookingId = `${bookingPrefix}${bookingHighWater + 1}`;
        const startQuote = contractorWeekQuote(
          seed,
          service as ContractorService,
          startWeek,
          bookingYearIndex,
        );
        const recordedOnly = recordedOnlyService;
        // Written crop/seed intent is optional at hire time; when supplied it
        // is persisted verbatim so the enabling plant can be checked against
        // the same terms the agent booked. Owner: machinery tool registry.
        const specCropId = stringArgAny(input, 'cropId', 'crop_id');
        const specSeedUnitsRaw = input['seedUnits'] ?? input['seed_units'];
        const specSeedUnits =
          typeof specSeedUnitsRaw === 'number' &&
          Number.isFinite(specSeedUnitsRaw)
            ? specSeedUnitsRaw
            : undefined;
        const specSeedUnit = stringArgAny(input, 'seedUnit', 'seed_unit');
        const specSeedLotId = stringArgAny(input, 'seedLotId', 'seed_lot_id');
        const specCombine =
          service === 'combine_harvest'
            ? combineSettingsFromInput(input)
            : undefined;
        if (
          specCombine !== undefined &&
          !combineSettingsInBounds(specCombine)
        ) {
          return {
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
          };
        }
        const specTrafficOverride =
          input['trafficOverride'] === true ? true : undefined;
        const specFrostOverride =
          input['frostOverride'] === true || input['frost_override'] === true
            ? true
            : undefined;
        const bookingItem = {
          id: bookingId,
          dueDay: startDay,
          dueYearIndex,
          kind: 'contractor_booking',
          amountCents: lockedCostCents,
          productId: service,
          quantity: crewDays,
          unit: 'crew-days',
          supplierId: fieldId,
          effectKind: recordedOnly ? 'recorded_only' : 'field_effect',
          acres,
          weekIndex: startWeek,
          ratePerAcreCents: ratePerAcre,
          contractorSpec: {
            service,
            fieldId,
            weekIndex: startWeek,
            crewDays,
            acres,
            startDay,
            endDay,
            ratePerAcreCents: ratePerAcre,
            ...(boundaryId.length === 0 ? {} : { boundaryId }),
            ...(grade.length === 0 ? {} : { grade }),
            ...(specCropId.length === 0 ? {} : { cropId: specCropId }),
            ...(specSeedUnits === undefined
              ? {}
              : { seedUnits: specSeedUnits }),
            ...(specSeedUnit.length === 0 ? {} : { seedUnit: specSeedUnit }),
            ...(specSeedLotId.length === 0 ? {} : { seedLotId: specSeedLotId }),
            ...(specCombine === undefined || specCombine.headerId.length === 0
              ? {}
              : { headerId: specCombine.headerId }),
            ...(specCombine?.cylinderConcaveMm === undefined
              ? {}
              : { cylinderConcaveMm: specCombine.cylinderConcaveMm }),
            ...(specCombine?.fanRpm === undefined
              ? {}
              : { fanRpm: specCombine.fanRpm }),
            ...(specCombine?.groundSpeedKph === undefined
              ? {}
              : { groundSpeedKph: specCombine.groundSpeedKph }),
            ...(specCombine?.rotorSpeedRpm === undefined
              ? {}
              : { rotorSpeedRpm: specCombine.rotorSpeedRpm }),
            ...(specCombine?.sieveOpeningMm === undefined
              ? {}
              : { sieveOpeningMm: specCombine.sieveOpeningMm }),
            ...(specTrafficOverride === undefined
              ? {}
              : { trafficOverride: specTrafficOverride }),
            ...(specFrostOverride === undefined
              ? {}
              : { frostOverride: specFrostOverride }),
            ...(service === 'till' &&
            tillSettings !== undefined &&
            tillSettings.ok
              ? { depthCm: tillSettings.depthCm, passes: tillSettings.passes }
              : {}),
            ...(service === 'baling'
              ? {
                  storageId:
                    stringArgAny(input, 'storageId', 'storage_id') || 'barn',
                }
              : {}),
            ...(constructStructureId === undefined
              ? {}
              : { structureId: constructStructureId }),
          },
        } as const;
        const nextState: FarmState = {
          ...state,
          scheduled: [...state.scheduled, bookingItem],
        };
        const postBookingContext = contractorContext(
          nextState,
          service,
          startWeek,
          bookingYearIndex,
        );
        return {
          state: nextState,
          code: 'OK',
          data: {
            booked: true,
            bookingId,
            service,
            fieldId,
            acres,
            ...(acresOverridden ? { acresRequested: requestedAcres } : {}),
            ...(ignoredArgs === undefined ? {} : { ignoredArgs }),
            ...(boundaryId.length === 0 ? {} : { boundaryId }),
            ...(grade.length === 0 ? {} : { grade }),
            startDay,
            endDay,
            dueYearIndex,
            crewDays,
            recordedOnly,
            ...(recordedOnly
              ? {
                  nextEnablingTool:
                    contractorServiceEnablingTool(service) ?? 'haul_load',
                }
              : {}),
            quotedRatePerAcre,
            ratePerAcre,
            lockedCostCents,
            weekIndex: startWeek,
            ...(service === 'baling'
              ? balingCuringDisclosure(state, fieldId, seed)
              : {}),
            remainingCapacityPct: contractorAdjustedRemainingPct(
              startQuote,
              postBookingContext,
            ),
            availableCrewDaysAfter: contractorAvailableCrewDays(
              startQuote,
              postBookingContext,
            ),
            cancellationPct: CONTRACTOR_CANCELLATION_PCT,
            cancellationPenaltyCents:
              cancellationPenaltyFromCostCents(lockedCostCents),
          },
        };
      }
      const weekIndex = Math.floor((state.clock.day - 1) / 7);
      if (service === 'baling') {
        const curingBlock = balingCuringBlock(
          state,
          fieldId,
          seed,
          state.clock.yearIndex * 365 + state.clock.day,
        );
        if (curingBlock !== undefined) {
          return { state, code: curingBlock.code, data: curingBlock.data };
        }
      }
      const crewDays = Math.max(1, Math.ceil(acres / 10));
      const booking = bookContractor({
        seed,
        service: service as ContractorService,
        weekIndex,
        crewDays,
        yearIndex: state.clock.yearIndex,
        bookedCrewDaysForWeek: (week) =>
          bookedCrewDaysForWeek(state, service, week),
        ...contractorContext(state, service, weekIndex),
      });
      if (!booking.ok) {
        return {
          state: withContractorRefusalNotice(
            state,
            'CONTRACTOR_UNAVAILABLE',
            `No contractor capacity for ${service} in week ${weekIndex}; inspect get_contractor_market.`,
          ),
          code: 'CONTRACTOR_UNAVAILABLE',
          data: {
            service,
            weekIndex,
            remainingCapacityPct: booking.remainingCapacityPct,
            nextAvailableWeek: nextAvailableWeekForService(
              state,
              seed,
              service,
              weekIndex,
              crewDays,
              state.clock.yearIndex,
            ),
          },
        };
      }
      const ratePerAcre =
        service === 'tiling'
          ? tilingRatePerAcre(state, seed, weekIndex, state.clock.yearIndex)
          : booking.booking.rateCents;
      // Caller-declared rates never price an immediate booking. A whole-cent
      // offer below the published quote is refused before any cash is derived;
      // a higher offer is echoed as discarded rather than charged.
      const offeredImmediateRate = input['rateCentsPerAcre'] ?? input['rate'];
      if (
        offeredImmediateRate !== undefined &&
        (typeof offeredImmediateRate !== 'number' ||
          !Number.isSafeInteger(offeredImmediateRate) ||
          offeredImmediateRate < ratePerAcre)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'rateCentsPerAcre',
            reason: 'offered rate must be a whole cent at or above the quote',
            quotedRatePerAcre: ratePerAcre,
          },
        };
      }
      const ignoredImmediateRate =
        typeof offeredImmediateRate === 'number' &&
        offeredImmediateRate !== ratePerAcre
          ? { rateCentsPerAcre: offeredImmediateRate }
          : undefined;
      const costCents = contractorHireCents(acres, ratePerAcre);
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
      const opMap: Record<string, string> = {
        combine_harvest: 'harvest',
        potato_harvest: 'harvest',
        spraying: 'spray',
        hauling: 'haul',
        // Tiling installs subsurface tile; it is not a tillage pass, so the
        // recorded hire is a custom_hire order with a tile_install effect.
        tiling: 'custom_hire',
        baling: 'bale_straw',
        trucking: 'haul',
        till: 'till',
        plant: 'plant',
        drill: 'plant',
        irrigation: 'irrigate_run',
        construct: 'construct',
      };
      const operation = opMap[service] ?? 'haul';
      const contractorHaul = service === 'hauling' || service === 'trucking';
      // Recorded-only hauling/trucking never moves grain, so a grain lot is
      // optional intent, not a requirement. When supplied it is echoed for
      // context and never mutates inventory or elevator tickets.
      const haulLotId = contractorHaul
        ? stringArgAny(input, 'lotId', 'lot_id')
        : '';
      const haulBushelsRaw =
        input['bushels'] ?? input['qty'] ?? input['quantity'];
      const haulBushels =
        typeof haulBushelsRaw === 'number' &&
        Number.isFinite(haulBushelsRaw) &&
        haulBushelsRaw > 0
          ? haulBushelsRaw
          : 0;
      const haulDestRequested = stringArgAny(input, 'dest', 'destination');
      const haulDest = haulDestRequested || 'elevator';
      const haulLot =
        haulLotId.length === 0
          ? undefined
          : state.inventory.find((lot) => lot.id === haulLotId);
      if (contractorHaul && haulLotId.length > 0 && haulLot === undefined) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId: haulLotId } };
      }
      if (
        contractorHaul &&
        haulLotId.length > 0 &&
        (haulBushels <= 0 || (haulLot?.quantity ?? 0) < haulBushels - 1e-9)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'bushels',
            reason: 'bushels must be positive and covered by the named lot',
          },
        };
      }
      if (
        operation === 'harvest' &&
        (field.cropStand === undefined || field.cropStand.stage !== 'mature')
      ) {
        const zonedStands = (field.zones ?? []).filter(
          (zone) => zone.cropStand !== undefined,
        );
        // A zone-managed field has no whole-field stand: the contractor path
        // would settle the wrong authority, so refuse honestly and point at
        // the tool that owns per-zone harvest commits instead of deferring a
        // zoned booking until it forfeits.
        if (field.cropStand === undefined && zonedStands.length > 0) {
          return {
            state: withContractorRefusalNotice(
              state,
              'ZONED_HARVEST_USE_HARVEST_FIELD',
              'This field is managed in zones; harvest it with harvest_field so every zone settles through the zone commit path.',
              'harvest_field',
            ),
            code: 'ZONED_HARVEST_USE_HARVEST_FIELD',
            data: {
              fieldId: field.id,
              zoneIds: zonedStands.map((zone) => zone.id),
              enablingTool: 'harvest_field',
              reason:
                'zoned stands are not harvestable through the contractor path',
            },
          };
        }
        return {
          state,
          code: 'CROP_NOT_MATURE',
          data: {
            fieldId: field.id,
            stage: field.cropStand?.stage ?? null,
            enablingTool: 'advance_one_day',
            nextCheckDay: state.clock.day + 1,
          },
        };
      }
      // Real field effect for harvest/spray via contractor equipment.
      let next: typeof state = state;
      let effectNote = 'recorded';
      if (operation === 'harvest' && context?.catalog?.crops === undefined) {
        // Without the crops catalog the harvest branch can never run; refuse
        // before booking capacity, charging, or awarding standing (CCH-M12).
        return {
          state,
          code: 'ENABLING_TOOL_REQUIRED',
          data: {
            service,
            reason: 'crops catalog is required to settle a contractor harvest',
            enablingTool: 'harvest_field',
          },
        };
      }
      // Monotonic id sequence consumed by the synthetic immediate-harvest
      // order, persisted below so a second harvest cannot reuse its id.
      let syntheticSequence: number | undefined;
      let tileInstalled = false;
      let tileRelief = 0;
      let contractorBaleLotId: string | undefined;
      if (
        operation === 'harvest' &&
        field.cropStand !== undefined &&
        field.cropStand.stage === 'mature'
      ) {
        const crops = context?.catalog?.crops;
        if (crops !== undefined) {
          const cropId = field.cropStand.cropId;
          // A grain combine cannot lift a root crop. Hire the dedicated root
          // lifter service (potato_harvest) or lift with the owned harvester
          // instead of silently pricing the pass at the combine rate.
          if (
            service === 'combine_harvest' &&
            (cropId === 'potato' || cropId === 'sugar_beet')
          ) {
            return {
              state,
              code: 'IMPLEMENT_INCOMPATIBLE',
              data: {
                fieldId,
                cropId,
                service,
                reason: `${service} cannot lift root crop ${cropId}; a root lifter is required`,
                enablingTool: 'harvest_field',
                ...(cropId === 'potato'
                  ? {
                      alsoConsider: 'hire_contractor',
                      service: 'potato_harvest',
                    }
                  : {}),
              },
            };
          }
          if (service === 'potato_harvest' && cropId !== 'potato') {
            return {
              state,
              code: 'IMPLEMENT_INCOMPATIBLE',
              data: {
                fieldId,
                cropId,
                service,
                reason: 'potato_harvest lifts only a potato stand',
                enablingTool: 'harvest_field',
              },
            };
          }
          const equipmentRows = context?.catalog?.equipment?.machines ?? [];
          const requestedHeaderId = stringArgAny(
            input,
            'headerId',
            'header_id',
            'header',
          );
          // A contractor brings its own combine and header. An explicitly
          // named header must cover the standing crop; otherwise fall back to
          // a published scoped header so contractor work is header-accounted
          // rather than crop-agnostic.
          const headerRow =
            requestedHeaderId.length > 0
              ? equipmentRows.find((row) => row.id === requestedHeaderId)
              : equipmentRows.find(
                  (row) =>
                    (row.kind === 'header' ||
                      row.kind === 'specialist' ||
                      row.kind === 'mower') &&
                    row.capabilities.includes('harvest') &&
                    headerCoversCrop(row.crop_scope ?? [], cropId),
                );
          if (requestedHeaderId.length > 0 && headerRow === undefined) {
            return {
              state,
              code: 'IMPLEMENT_INCOMPATIBLE',
              data: {
                fieldId,
                headerId: requestedHeaderId,
                reason: 'unknown header',
              },
            };
          }
          if (
            headerRow !== undefined &&
            !headerCoversCrop(headerRow.crop_scope ?? [], cropId)
          ) {
            return {
              state,
              code: 'IMPLEMENT_INCOMPATIBLE',
              data: {
                fieldId,
                headerId: headerRow.id,
                cropId,
                detail: `${headerRow.id} crop scope [${(headerRow.crop_scope ?? []).join(', ')}] excludes ${cropId}`,
                enablingTool: 'configure_machine',
              },
            };
          }
          const numericSetting = (...keys: string[]): number | undefined => {
            for (const key of keys) {
              const value = input[key];
              if (typeof value === 'number' && Number.isFinite(value)) {
                return value;
              }
            }
            return undefined;
          };
          const cylinderConcaveMm = numericSetting(
            'cylinderConcaveMm',
            'cylinder_concave_mm',
            'cylinderConcave',
          );
          const fanRpm = numericSetting('fanRpm', 'fan_rpm', 'fanSpeed');
          const groundSpeedKph = numericSetting(
            'groundSpeedKph',
            'ground_speed_kph',
            'groundSpeed',
          );
          const rotorSpeedRpm = numericSetting(
            'rotorSpeedRpm',
            'rotor_speed_rpm',
            'rotorSpeed',
          );
          const sieveOpeningMm = numericSetting(
            'sieveOpeningMm',
            'sieve_opening_mm',
          );
          // The farm's own harvest_field gates apply to a paid contractor pass
          // too: trafficability, the catalog dated window, frost risk and hand
          // labour. Same helper, same refusal codes as the owner-operated path.
          const cropRow = crops.crops.find((row) => row.id === cropId);
          const gate = harvestPathGateOutcome({
            state,
            field,
            cropId,
            ...(cropRow === undefined ? {} : { crop: cropRow }),
            ...(typeof context?.seed === 'string'
              ? { seed: context.seed }
              : {}),
            trafficOverride: input['trafficOverride'] === true,
            frostOverride:
              input['frostOverride'] === true ||
              input['frost_override'] === true,
            seasonExtensionDays: protectedSeasonExtensionDays(field),
          });
          if (gate.kind === 'blocked') {
            return { state, code: gate.code, data: gate.data };
          }
          if (gate.handLabour !== null && !gate.handLabourCovered) {
            return {
              state: withContractorRefusalNotice(
                state,
                'HAND_HARVEST_CREW_REQUIRED',
                'This crop needs a hand-harvest crew; book one with manage_harvest before hiring a combine.',
                'manage_harvest',
              ),
              code: 'HAND_HARVEST_CREW_REQUIRED',
              data: {
                fieldId,
                cropId,
                handHarvestLabour: gate.handLabour,
                reason: 'HAND_HARVEST_CREW_REQUIRED',
                enablingTool: 'manage_harvest',
              },
            };
          }
          if (cropRow !== undefined) {
            const binBlock = harvestBinCapacityBlock({
              state: next,
              field,
              crop: cropRow,
            });
            if (binBlock !== null) {
              return {
                state,
                code: 'BIN_FULL',
                data: {
                  fieldId,
                  cropId,
                  expectedLotBushels: Math.ceil(binBlock.expectedLotBushels),
                  availableBinBushels: binBlock.availableBinBushels,
                  enablingTool: 'sell_spot',
                  alsoConsider: 'build_structure',
                  message: `Harvest on ${field.id} needs ${Math.ceil(binBlock.expectedLotBushels)} bu but no bin capacity remains; use sell_spot to free space or build_structure to add a bin; no charge posted`,
                },
              };
            }
          }
          const effectData: WorkOrderEffectData = {
            kind: 'harvest_crop',
            cropId,
            contractorCombine: true,
            ...(headerRow === undefined ? {} : { headerId: headerRow.id }),
            ...(cylinderConcaveMm === undefined ? {} : { cylinderConcaveMm }),
            ...(fanRpm === undefined ? {} : { fanRpm }),
            ...(groundSpeedKph === undefined ? {} : { groundSpeedKph }),
            ...(rotorSpeedRpm === undefined ? {} : { rotorSpeedRpm }),
            ...(sieveOpeningMm === undefined ? {} : { sieveOpeningMm }),
            ...(gate.frost.gated
              ? {
                  frostOverride: true,
                  frostQualityRisk: gate.frost.qualityRisk,
                }
              : {}),
          };
          const harvestAllocation = allocateWorkOrderId(
            state.workOrders,
            state.workOrderIdSequence,
          );
          syntheticSequence = harvestAllocation.sequence;
          const syntheticOrder = {
            id: `${harvestAllocation.id}-H`,
            operation: 'harvest' as const,
            fieldId: field.id,
            acres: field.acres,
            machineId: 'CONTRACTOR',
            operatorId: 'CONTRACTOR',
            priority: 0,
            createdTick: state.clock.ticks,
            dueDay: null,
            status: 'complete' as const,
            progressPct: 100,
            totalDistanceKm: 0,
            remainingDistanceKm: 0,
            areaRateAcH: 0,
            startedTick: state.clock.ticks,
            lastProgressTick: state.clock.ticks,
            pausedReason: null,
            pausedDay: null,
            pausedYearIndex: null,
            effectData,
          };
          next = applyCropWorkOrderCompletion(
            next,
            syntheticOrder,
            crops,
            next.clock,
            context?.catalog?.grainHandling,
            typeof context?.seed === 'string' ? context.seed : undefined,
          );
          effectNote = 'harvested';
        }
      } else if (operation === 'spray') {
        // Immediate contractor spraying must clear the same gates as the
        // booked spray_field path (F1): field work-window, threshold scouting,
        // duplicate-pass and the strict drift hold, before any chemical moves.
        const sprayWindowBlock = workWindowBlock(
          state,
          fieldId,
          'spray',
          input['trafficOverride'] === true,
        );
        if (sprayWindowBlock !== null) {
          return {
            state,
            code: sprayWindowBlock.code,
            data: sprayWindowBlock.data,
          };
        }
        // Contractor spray is a real crop-protection pass, not a booking
        // stub: it needs a product and a positive application rate so the
        // shared spray settlement can consume inventory and write field
        // state. Without them the enabling spray_field tool stays required.
        const productId = stringArgAny(input, 'productId', 'product_id');
        const rateRaw =
          input['rateLPerAcre'] ??
          input['rateLPerAc'] ??
          input['rate_l_ac'] ??
          input['rate'];
        if (
          productId.length === 0 ||
          typeof rateRaw !== 'number' ||
          !Number.isFinite(rateRaw) ||
          rateRaw <= 0
        ) {
          return {
            state,
            code: 'ENABLING_TOOL_REQUIRED',
            data: {
              service,
              enablingTool: 'spray_field',
              reason:
                'contractor spraying needs a productId and a positive rateLPerAcre to apply a crop-protection effect',
            },
          };
        }
        const sprayEffectData = {
          kind: 'spray_field' as const,
          productId,
          rateLPerAcre: rateRaw,
        };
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
        const immediateThreshold = sprayThresholdBlock(
          state,
          fieldId,
          productId,
        );
        if (immediateThreshold !== null) {
          return {
            state,
            code: immediateThreshold.code,
            data: immediateThreshold.data,
          };
        }
        if (
          duplicateSprayForField(
            state.workOrders,
            fieldId,
            productId,
            state.clock.yearIndex * 365 + state.clock.day,
          )
        ) {
          return {
            state,
            code: 'DUPLICATE_SPRAY',
            data: {
              fieldId,
              productId,
              enablingTool: 'spray_field',
              reason:
                'an identical pass on this field is already live or completed inside the duplicate window',
            },
          };
        }
        const immediatePolicyRaw =
          input['labelPolicy'] ?? input['label_policy'];
        const immediateLabelPolicy =
          immediatePolicyRaw === 'strict' || immediatePolicyRaw === 'standard'
            ? immediatePolicyRaw
            : undefined;
        const immediateStrict =
          strictLabelPolicy(
            state,
            immediateLabelPolicy === undefined
              ? undefined
              : { labelPolicy: immediateLabelPolicy },
          ) ||
          input['strict'] === true ||
          input['strictLabelMode'] === true ||
          input['strict_label_mode'] === true;
        const immediateSeed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const immediateWeather = sprayDecisionWeather(
          field,
          immediateSeed,
          state.clock.day,
          {
            ...(state.climate === undefined ? {} : { climate: state.climate }),
            yearIndex: state.clock.yearIndex,
          },
        );
        const immediateDrift = sprayDriftDecision({
          risk: driftComplaintRisk(
            state,
            {
              windMs: immediateWeather.windMs,
              windDirectionDeg: immediateWeather.windDirectionDeg,
            },
            representativeFieldStand(field)?.cropId,
            0,
            publishedFieldWeatherForField(field).locationM,
          ),
        });
        if (!immediateDrift.proceed && immediateStrict) {
          return {
            state,
            code: 'LABEL_VIOLATION',
            data: {
              fieldId,
              code: immediateDrift.code,
              blocks: [
                {
                  zoneId: fieldId,
                  reason: 'DRIFT_OFF_TARGET',
                  detail: immediateDrift.detail,
                },
              ],
              driftRisk: immediateDrift.risk,
              tolerance: immediateDrift.tolerance,
              enablingTool: 'get_drift_risk',
              enablingTools: ['get_drift_risk', 'get_crop_protection_label'],
            },
          };
        }
        const requestedL = rateRaw * acres;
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
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: {
              productId,
              requestedL,
              reservedL,
              availableL,
              missingL:
                Math.round((requestedL + reservedL - availableL) * 100) / 100,
              enablingTool: 'order_input',
            },
          };
        }
        const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
        const expiredLot = matchingLots.find((lot) =>
          cropProtectionLotExpired(lot, nowOrdinal),
        );
        const expiredStockOverride =
          input['expiredStockOverride'] === true ||
          input['expired_stock_override'] === true;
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
        const spraySeed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        // Contractor-applied spray still needs a real, persisted certified
        // applicator who is also qualified to run the operation. A caller
        // cannot attest one; an empty id fails closed for restricted-use
        // products through the shared label checker.
        const certifiedContractorOperator =
          state.labour?.workers.find(
            (worker) =>
              applicatorCertifiedFor(state, worker.id) &&
              operatorQualifiedForOperation(state, worker.id, 'spray'),
          )?.id ?? '';
        const legal = sprayLegalContextWithBuffer(
          input,
          state,
          field,
          productId,
        );
        const setbackRefusal = waterSetbackSprayRefusal(state, field);
        if (setbackRefusal !== null) {
          return { state, ...setbackRefusal };
        }
        const standardBlocks = checkStandardSprayBlocks({
          state,
          field,
          productId,
          rateLPerAcre: rateRaw,
          seed: spraySeed,
          operatorId: certifiedContractorOperator,
          legal,
        });
        if (standardBlocks.blocks.length > 0) {
          return {
            state,
            code: 'LABEL_VIOLATION',
            data: {
              productId,
              fieldId: field.id,
              blocks: standardBlocks.blocks.map((block) => ({ ...block })),
            },
          };
        }
        if (!sprayPPEStocked(state)) {
          return {
            state,
            code: 'PPE_REQUIRED',
            data: {
              fieldId: field.id,
              operation: 'spray',
              requiredPpe: 'applicator_respirator',
              enablingTool: 'buy_ppe',
            },
          };
        }
        next = applySprayLabelChecks({
          state: next,
          field,
          productId,
          rateLPerAcre: rateRaw,
          seed: spraySeed,
          operatorId: certifiedContractorOperator,
          legal,
        }).state;
        const sprayAllocation = allocateWorkOrderId(
          state.workOrders,
          state.workOrderIdSequence,
        );
        syntheticSequence = sprayAllocation.sequence;
        const syntheticSpray = {
          id: `${sprayAllocation.id}-S`,
          operation: 'spray' as const,
          fieldId: field.id,
          acres,
          machineId: 'CONTRACTOR',
          operatorId:
            certifiedContractorOperator === ''
              ? 'CONTRACTOR'
              : certifiedContractorOperator,
          priority: 0,
          createdTick: state.clock.ticks,
          dueDay: null,
          status: 'complete' as const,
          progressPct: 100,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 0,
          startedTick: state.clock.ticks,
          lastProgressTick: state.clock.ticks,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
          effectData: sprayEffectData,
        };
        next = applySprayWorkOrder(
          next,
          syntheticSpray,
          sprayEffectData,
          next.clock,
          typeof context?.seed === 'string' ? context.seed : undefined,
        );
        effectNote = 'spray_applied';
      } else if (service === 'baling') {
        // Baling settles the live windrow through the forage authority: a
        // contractor bale costs its locked crew rate and mints the same
        // provenance lot + hay inventory row an owned baler would.
        if (balingWindrow === undefined) {
          return {
            state,
            code: 'PREREQUISITE',
            data: {
              fieldId,
              service,
              enablingTool: 'manage_forage',
              reason: 'no live windrow to bale; mow the forage first',
            },
          };
        }
        const storageIdRaw =
          stringArgAny(input, 'storageId', 'storage_id') || 'barn';
        if (!isForageStorageId(storageIdRaw)) {
          return {
            state,
            code: 'UNKNOWN_PRODUCT',
            data: { fieldId, storageId: storageIdRaw },
          };
        }
        const baled = baleForage(
          next,
          fieldId,
          acres,
          storageIdRaw,
          next.clock,
          seed,
          1,
        );
        if (!baled.ok) {
          return {
            state,
            code: baled.code,
            data: {
              fieldId,
              service,
              enablingTool: 'manage_forage',
              ...(baled.data === undefined ? {} : baled.data),
            },
          };
        }
        next = baled.state;
        contractorBaleLotId = baled.data.id;
        effectNote = 'baled';
      } else if (service === 'tiling') {
        const installed = contractorTileInstallEffect(next, field.id, acres, {
          paidRateCentsPerAcre: ratePerAcre,
        });
        if (installed === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'field is already tiled or frozen' },
          };
        }
        next = installed.state;
        tileInstalled = true;
        tileRelief = installed.relief;
        effectNote = 'tile_installed';
      } else if (service === 'construct') {
        // Regional crew restores the structure through the same construction
        // authority the owned loader uses; no machine is bound.
        const constructAllocation = allocateWorkOrderId(
          state.workOrders,
          state.workOrderIdSequence,
        );
        syntheticSequence = constructAllocation.sequence;
        const syntheticConstruct = {
          id: `${constructAllocation.id}-K`,
          operation: 'construct' as const,
          fieldId: field.id,
          acres,
          machineId: 'CONTRACTOR',
          operatorId: 'CONTRACTOR',
          priority: 0,
          createdTick: state.clock.ticks,
          dueDay: null,
          status: 'complete' as const,
          progressPct: 100,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 0,
          startedTick: state.clock.ticks,
          lastProgressTick: state.clock.ticks,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
          effectData: {
            kind: 'construct_structure' as const,
            structureId: constructStructureId ?? '',
            conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
          },
        };
        next = applyFieldOperationCompletion(
          next,
          syntheticConstruct,
          next.clock,
        );
        effectNote = 'constructed';
      } else if (operation === 'till') {
        // Real tillage effect through the existing till work path (no
        // second contractor model): residue, compaction relief, plough
        // flag and failed-stand clearing ride applyFieldOperationCompletion.
        // The same outdoor work-window gate the farm's own till order uses
        // applies here, so a paid pass cannot run in smoke or lightning.
        const tillWindowBlock = workWindowBlock(
          state,
          fieldId,
          'till',
          input['trafficOverride'] === true,
        );
        if (tillWindowBlock !== null) {
          return {
            state,
            code: tillWindowBlock.code,
            data: tillWindowBlock.data,
          };
        }
        // The till_soil effect data is what stamps the prepared-seedbed
        // seam (`seedbedPrepared`/`seedbedQuality`) that planting consumes.
        const tillAllocation = allocateWorkOrderId(
          state.workOrders,
          state.workOrderIdSequence,
        );
        syntheticSequence = tillAllocation.sequence;
        const syntheticTill = {
          id: `${tillAllocation.id}-T`,
          operation: 'till' as const,
          fieldId: field.id,
          acres,
          machineId: 'CONTRACTOR',
          operatorId: 'CONTRACTOR',
          priority: 0,
          createdTick: state.clock.ticks,
          dueDay: null,
          status: 'complete' as const,
          progressPct: 100,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 0,
          startedTick: state.clock.ticks,
          lastProgressTick: state.clock.ticks,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
          effectData: {
            kind: 'till_soil' as const,
            depthCm: tillSettings?.ok ? tillSettings.depthCm : 10,
            passes: tillSettings?.ok ? tillSettings.passes : 1,
            ...(input['trafficOverride'] === true
              ? { trafficOverride: true as const }
              : {}),
          },
        };
        next = applyFieldOperationCompletion(next, syntheticTill, next.clock);
        effectNote = 'tilled';
      } else if (service === 'irrigation' && irrigationMm !== undefined) {
        next =
          irrigationWater === undefined
            ? next
            : { ...next, water: irrigationWater };
        effectNote = 'irrigated';
      }
      const ledger = postLedgerEntry(
        next.ledger,
        next.clock,
        `Contractor ${service} ${field.id}`,
        [
          {
            accountId: tileInstalled ? 'structures' : 'contractor_expense',
            direction: 'debit',
            amountCents: costCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: costCents },
        ],
      );
      // Crew-days substitute for owned kit: a contractor job must not wear
      // or fuel an owned machine, and the locked rate already prices fuel.
      const chargedLedger = ledger;
      const workOrderAllocation = allocateWorkOrderId(
        next.workOrders,
        next.workOrderIdSequence,
      );
      const orderId = `${workOrderAllocation.id}-C`;
      const irrigationEffectData =
        service === 'irrigation' && irrigationMm !== undefined
          ? { kind: 'irrigate_field' as const, mm: irrigationMm }
          : undefined;
      const contractorOrder = {
        id: orderId,
        operation: operation as never,
        fieldId: field.id,
        acres,
        machineId: null,
        operatorId: null,
        priority: 0,
        createdTick: next.clock.ticks,
        dueDay: null,
        status: 'complete' as const,
        progressPct: 100,
        totalDistanceKm: 0,
        remainingDistanceKm: 0,
        areaRateAcH: 0,
        startedTick: next.clock.ticks,
        lastProgressTick: next.clock.ticks,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        ...(operation === 'harvest' && effectNote === 'harvested'
          ? {
              effectData: {
                kind: 'harvest_crop' as const,
                cropId: field.cropStand?.cropId ?? '',
              },
            }
          : {}),
        // A tiling hire records a tile-specific effect marker instead of a
        // bare custom_hire/till order, so agronomy consumers cannot mistake
        // it for a tillage pass.
        ...(service === 'tiling' && tileInstalled
          ? {
              effectData: {
                kind: 'tile_install' as const,
                ratePerAcreCents: ratePerAcre,
              },
            }
          : {}),
        ...(service === 'construct' && constructStructureId !== undefined
          ? {
              effectData: {
                kind: 'construct_structure' as const,
                structureId: constructStructureId,
                conditionGain: CONSTRUCT_CONDITION_GAIN_PCT,
              },
            }
          : {}),
        ...(irrigationEffectData === undefined
          ? {}
          : { effectData: irrigationEffectData }),
      };
      const hiredState = adjustReputation(
        {
          ...next,
          workOrderIdSequence:
            syntheticSequence ?? workOrderAllocation.sequence,
          programsState: {
            applications: next.programsState?.applications ?? [],
            funds: accumulateContractorCrewMarker(
              next.programsState?.funds ?? {},
              {
                yearIndex: state.clock.yearIndex,
                weekIndex,
                service,
                crewDays,
              },
            ),
          },
          finance: {
            ...next.finance,
            cashCents: accountBalanceCents(chargedLedger, 'cash'),
          },
          ledger: chargedLedger,
          workOrders: [...next.workOrders, contractorOrder],
        },
        COUNTERPARTY.contractor,
        2,
        'contractor job honoured',
      );
      const haulEffectData =
        contractorHaul &&
        haulLot !== undefined &&
        haulBushels > 0 &&
        haulDestRequested.length > 0
          ? {
              kind: 'haul_grain' as const,
              lotId: haulLotId,
              bushels: haulBushels,
              dest: haulDest,
            }
          : undefined;
      const irrigatedState =
        irrigationEffectData === undefined
          ? hiredState
          : applyIrrigateCompletion(
              hiredState,
              contractorOrder,
              irrigationEffectData,
              hiredState.clock,
            );
      const deliveredState =
        haulEffectData === undefined
          ? irrigatedState
          : applyHaulWorkOrder(
              hiredState,
              contractorOrder,
              haulEffectData,
              hiredState.clock,
            );
      const haulDelivered = haulEffectData !== undefined;
      const irrigationEvent =
        service === 'irrigation'
          ? (deliveredState.water?.irrigationEvents ?? []).find(
              (event) => event.id === `IRR-${orderId}`,
            )
          : undefined;
      const irrigationAppliedMm =
        irrigationEvent === undefined || acres <= 0
          ? 0
          : Math.round(
              ((irrigationEvent.volumeMl * LITRES_PER_ML) /
                (acres * LITRES_PER_ACRE_MM)) *
                100,
            ) / 100;
      return {
        state: deliveredState,
        code: 'OK',
        data: {
          service,
          fieldId: field.id,
          acres,
          ...(acresOverridden ? { acresRequested: requestedAcres } : {}),
          costCents,
          ratePerAcre,
          weekIndex,
          reputationDelta: 2,
          contractorReputationScore: getCounterpartyReputation(
            deliveredState,
            COUNTERPARTY.contractor,
          ).score,
          ...(ignoredImmediateRate === undefined
            ? {}
            : { ignoredArgs: ignoredImmediateRate }),
          recordedOnly:
            RECORDED_ONLY_CONTRACTOR_SERVICES.has(service) && !haulDelivered,
          ...(RECORDED_ONLY_CONTRACTOR_SERVICES.has(service) && !haulDelivered
            ? {
                nextEnablingTool:
                  contractorServiceEnablingTool(service) ?? 'haul_load',
              }
            : {}),
          ...(haulDelivered
            ? {
                haulDelivered: true,
                receiptLotId: haulReceiptLotId(orderId),
                deliveredBushels: haulBushels,
              }
            : {}),
          ...(contractorHaul && haulLotId.length > 0
            ? {
                recordedLotId: haulLotId,
                recordedBushels: haulBushels,
                dest: haulDest,
                distanceKmBasis: recordedHaulDistanceKmBasis(haulDest),
                distanceChargeCount: 1,
              }
            : {}),
          effect: haulDelivered ? 'haul_delivered' : effectNote,
          ...(service === 'irrigation'
            ? {
                irrigationApplied: irrigationEvent !== undefined,
                appliedMm: irrigationAppliedMm,
                ...(irrigationEvent === undefined
                  ? {}
                  : {
                      irrigationEventId: irrigationEvent.id,
                      volumeMl: irrigationEvent.volumeMl,
                      electricityCents: irrigationEvent.costCents,
                    }),
                ...(irrigationWarnings.length === 0
                  ? {}
                  : { warnings: irrigationWarnings }),
              }
            : {}),
          ...(contractorBaleLotId === undefined
            ? {}
            : { baleLotId: contractorBaleLotId }),
          ...(tileInstalled
            ? { tileInstalled: true, tileWaterloggingRelief: tileRelief }
            : {}),
          fuelCents: 0,
          wearHours: 0,
          machineId: null,
          ...(service === 'baling'
            ? balingCuringDisclosure(state, fieldId, seed)
            : {}),
          booking: {
            crewDays,
            quotedRateCents: booking.booking.quotedRateCents,
          },
        },
      };
    },
  },
};
