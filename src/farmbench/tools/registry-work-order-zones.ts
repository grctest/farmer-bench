/**
 * Zone request parsing and planning for work-order creates: accepts
 * `zoneId | zones[] | acres`. Zone acres resolve from persisted `field.zones`
 * or `field.managementZones` geometry; a differing explicit acreage is echoed
 * as ignored. Sums over `field.acres` are rejected with CAPACITY_EXCEEDED and
 * unknown ids report UNKNOWN_ZONE.
 */
import { compareCodeUnits } from '../core/canonical.ts';
import { applyCropWorkOrderCompletion } from '../engine/crop-completion.ts';
import { machineDelivered, machineGrounded } from '../engine/machinery.ts';
import {
  type FieldGeometry,
  type OperationPhysics,
  type OperationPlan,
  planMultiZoneOperation,
  planOperation,
} from '../engine/physics.ts';
import {
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
} from '../engine/scheduler/capacity.ts';
import {
  boundMachineIds,
  boundOperatorIds,
  defaultCoverageCellM,
  queueWorkOrder,
  type WorkOrderState,
} from '../engine/scheduler/work-orders.ts';
import type { FieldPolygon } from '../engine/spatial/coverage.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  asRecord,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';
import { activateOperationWorkOrder } from './registry-work-order-activation.ts';

// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
/** Structured zone acres like exchanged between registry work order zones callers. */
export interface ZoneAcresLike {
  readonly id: string;
  readonly acres: number;
}

/** Structured zone field like exchanged between registry work order zones callers. */
export interface ZoneFieldLike {
  readonly acres: number;
  readonly zones?: readonly ZoneAcresLike[];
  readonly managementZones?: readonly ZoneAcresLike[];
}

/** Structured resolved zone request exchanged between registry work order zones callers. */
export interface ResolvedZoneRequest {
  readonly acres: number;
  readonly zoneId?: string;
  readonly zoneAcres?: number;
  readonly zones?: readonly ZoneAcresLike[];
  /** Caller-supplied zone acreage discarded in favour of persisted geometry. */
  readonly ignoredArgs?: Readonly<Record<string, number>>;
  readonly error?: { readonly code: string; readonly data: unknown };
}

/** Resolve zone request. */
export function resolveZoneRequest(
  field: ZoneFieldLike,
  input: Record<string, unknown>,
  fallbackAcres: number,
): ResolvedZoneRequest {
  const lookupAcres = (id: string): number | null => {
    const fromZones = field.zones?.find((zone) => zone.id === id)?.acres;
    if (typeof fromZones === 'number') return fromZones;
    const fromMgmt = field.managementZones?.find(
      (zone) => zone.id === id,
    )?.acres;
    if (typeof fromMgmt === 'number') return fromMgmt;
    return null;
  };
  const rawZones = input['zones'] ?? input['zoneIds'] ?? input['zone_ids'];
  const rawZoneId = stringArgAny(input, 'zoneId', 'zone_id');
  if (rawZones !== undefined && rawZones !== null) {
    if (!Array.isArray(rawZones) || rawZones.length === 0) {
      return {
        acres: fallbackAcres,
        error: {
          code: 'VALIDATION_ERROR',
          data: { field: 'zones', reason: 'zones must be a non-empty array' },
        },
      };
    }
    const zones: { id: string; acres: number }[] = [];
    const ignoredArgs: Record<string, number> = {};
    for (const entry of rawZones) {
      if (typeof entry === 'string') {
        const acres = lookupAcres(entry);
        if (acres === null) {
          return {
            acres: fallbackAcres,
            error: {
              code: 'UNKNOWN_ZONE',
              data: { zoneId: entry },
            },
          };
        }
        zones.push({ id: entry, acres });
      } else if (entry !== null && typeof entry === 'object') {
        const record = entry as Record<string, unknown>;
        const id = typeof record['id'] === 'string' ? record['id'] : '';
        const explicit =
          typeof record['acres'] === 'number'
            ? record['acres']
            : typeof record['zoneAcres'] === 'number'
              ? (record['zoneAcres'] as number)
              : null;
        const persisted = id.length > 0 ? lookupAcres(id) : null;
        if (explicit !== null && persisted !== null && explicit !== persisted) {
          ignoredArgs[id] = explicit;
        }
        const acres = persisted ?? explicit;
        if (
          id.length === 0 ||
          acres === null ||
          !Number.isFinite(acres) ||
          acres <= 0
        ) {
          return {
            acres: fallbackAcres,
            error: {
              code: 'VALIDATION_ERROR',
              data: {
                field: 'zones',
                reason: 'each zone needs an id and positive acres',
              },
            },
          };
        }
        zones.push({ id, acres });
      } else {
        return {
          acres: fallbackAcres,
          error: {
            code: 'VALIDATION_ERROR',
            data: {
              field: 'zones',
              reason: 'each zone needs an id and positive acres',
            },
          },
        };
      }
    }
    const total = zones.reduce((sum, zone) => sum + zone.acres, 0);
    if (total - field.acres > 1e-9) {
      return {
        acres: total,
        error: {
          code: 'CAPACITY_EXCEEDED',
          data: { acres: total, fieldAcres: field.acres },
        },
      };
    }
    const only: { id: string; acres: number } | undefined =
      zones.length === 1 ? zones[0] : undefined;
    return {
      acres: total,
      zones,
      ...(only === undefined ? {} : { zoneId: only.id, zoneAcres: only.acres }),
      ...(Object.keys(ignoredArgs).length === 0 ? {} : { ignoredArgs }),
    };
  }
  if (rawZoneId.length > 0) {
    const explicitRaw = input['zoneAcres'] ?? input['zone_acres'];
    const explicit =
      typeof explicitRaw === 'number' &&
      Number.isFinite(explicitRaw) &&
      explicitRaw > 0
        ? explicitRaw
        : null;
    const lookedUp = lookupAcres(rawZoneId);
    if (lookedUp === null && explicit === null) {
      return {
        acres: fallbackAcres,
        error: {
          code: 'UNKNOWN_ZONE',
          data: { zoneId: rawZoneId, fieldAcres: field.acres },
        },
      };
    }
    const acres = lookedUp ?? explicit ?? fallbackAcres;
    if (!Number.isFinite(acres) || acres <= 0 || acres - field.acres > 1e-9) {
      return {
        acres,
        error: {
          code:
            acres - field.acres > 1e-9 ? 'CAPACITY_EXCEEDED' : 'UNKNOWN_ZONE',
          data: { zoneId: rawZoneId, acres, fieldAcres: field.acres },
        },
      };
    }
    return {
      acres,
      zoneId: rawZoneId,
      zoneAcres: acres,
      zones: [{ id: rawZoneId, acres }],
      ...(explicit === null || lookedUp === null || explicit === lookedUp
        ? {}
        : { ignoredArgs: { [rawZoneId]: explicit } }),
    };
  }
  return { acres: fallbackAcres };
}

/** Finite-number fallback for the legacy `acres` input beside zone keys. */
export function numericFallback(raw: unknown, fallback: number): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
}

/**
 * Resolves order acres from zone keys with the legacy `acres` fallback.
 * Returns the error result when zone validation fails.
 */
export function acresForZoneCreate(
  field: ZoneFieldLike,
  input: Record<string, unknown>,
): ResolvedZoneRequest {
  return resolveZoneRequest(
    field,
    input,
    numericFallback(input['acres'], field.acres),
  );
}

/** Structured zone plan result exchanged between registry work order zones callers. */
export interface ZonePlanResult {
  readonly plan: OperationPlan;
  readonly cellM: 1 | 5 | 10;
}

/**
 * Builds the dispatch plan for a resolved zone request. Legacy orders keep
 * the whole-field plan bit-identically; zoned orders cover summed zone
 * geometry at the same implement rate, so 1-zone plans match legacy exactly.
 */
export function planForZoneRequest(
  fieldGeometry: FieldGeometry,
  request: ResolvedZoneRequest,
  implement: OperationPhysics,
  input: Record<string, unknown>,
  fieldCellM?: 1 | 5 | 10,
): ZonePlanResult {
  const basePlan = planOperation(fieldGeometry, implement);
  const plan =
    request.zones === undefined
      ? basePlan
      : (() => {
          const multi = planMultiZoneOperation(
            fieldGeometry,
            request.zones.map((zone) => zone.acres),
            implement,
          );
          return {
            ...basePlan,
            distanceKm: multi.distanceKm,
            timeHours: multi.timeHours,
          };
        })();
  const cellMRaw = input['cellM'] ?? input['cell_m'];
  const explicit = validateCellM(cellMRaw, 'planForZoneRequest');
  // An explicit resolution is honored verbatim (above the cell cap it falls
  // back to permille bands with the `cell-cap` note). Only an omitted value is
  // defaulted to the field's grid-resolution truth, coarsening as far as needed.
  const cellM: 1 | 5 | 10 =
    explicit ?? defaultCoverageCellM(request.acres, fieldCellM ?? 1);
  return { plan, cellM };
}

/** Returns the published cellM when valid (or undefined when omitted). */
function validateCellM(raw: unknown, caller: string): 1 | 5 | 10 | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (raw === 1 || raw === 5 || raw === 10) return raw;
  throw new RangeError(
    `${caller}: cellM must be 1, 5 or 10 (received ${String(raw)})`,
  );
}

/** Validation error for a caller-supplied coverage resolution, if any. */
export function cellMValidationError(
  input: Record<string, unknown>,
): string | undefined {
  const raw = input['cellM'] ?? input['cell_m'];
  if (raw === undefined || raw === null) return undefined;
  if (raw === 1 || raw === 5 || raw === 10) return undefined;
  return 'cellM must be 1, 5 or 10';
}

/** Parses and validates an optional coverage polygon from create input. */
export function coveragePolygonFromInput(input: Record<string, unknown>): {
  readonly polygon?: FieldPolygon;
  readonly error?: string;
} {
  const raw = input['coveragePolygon'] ?? input['coverage_polygon'];
  if (raw === undefined || raw === null) return {};
  if (!Array.isArray(raw) || raw.length < 3) {
    return {
      error: 'coveragePolygon must be an array of at least 3 {xM, yM} points',
    };
  }
  const points: { xM: number; yM: number }[] = [];
  for (const entry of raw) {
    if (entry === null || typeof entry !== 'object') {
      return { error: 'each coveragePolygon point must be {xM, yM}' };
    }
    const record = entry as Record<string, unknown>;
    const x = record['xM'] ?? record['x_m'] ?? record['x'];
    const y = record['yM'] ?? record['y_m'] ?? record['y'];
    if (
      typeof x !== 'number' ||
      !Number.isFinite(x) ||
      typeof y !== 'number' ||
      !Number.isFinite(y)
    ) {
      return { error: 'each coveragePolygon point must be {xM, yM}' };
    }
    points.push({ xM: x, yM: y });
  }
  return { polygon: { points } };
}

/**
 * Binds a free machine and operator to a work-order proposal when the caller
 * supplied none. A fully-booked fleet/crew queues the order for the scheduler
 * instead of leaving a charged `proposed` order that never runs; a genuinely
 * absent fleet rejects before any input is consumed.
 */
export function bindRunnableCropWorkOrder(
  state: FarmState,
  context: ToolInvocationContext | undefined,
  order: WorkOrderState,
): ToolInvocationResult {
  const resources = capacityResourcesForState(
    state,
    context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES,
    context?.catalog?.equipment,
  );
  const catalog = context?.catalog?.equipment
    ? { equipment: context.catalog.equipment }
    : undefined;
  const others = state.workOrders.filter(
    (candidate) => candidate.id !== order.id,
  );
  const boundMachines = new Set(boundMachineIds(others));
  const boundOperators = new Set(boundOperatorIds(others));
  const machineIds = state.machinery.machines
    .filter(
      (machine) =>
        machine.condition > 0 &&
        !machine.outOfService &&
        !machineGrounded(machine) &&
        machineDelivered(machine, state.clock.yearIndex, state.clock.day),
    )
    .map((machine) => machine.machineId)
    .sort(compareCodeUnits);
  const operatorIds = [
    'W-owner',
    ...(state.labour?.workers ?? [])
      .filter((worker) => worker.employed)
      .map((worker) => worker.id)
      .sort(compareCodeUnits),
  ].filter((candidate) => !boundOperators.has(candidate));
  const freeMachines = machineIds.filter(
    (candidate) => !boundMachines.has(candidate),
  );
  const view = (
    result: ToolInvocationResult,
    enablingTool?: string,
  ): ToolInvocationResult => {
    const current = result.state.workOrders.find(
      (candidate) => candidate.id === order.id,
    );
    return {
      ...result,
      data: {
        ...asRecord(result.data),
        workOrderId: order.id,
        workOrderStatus: current?.status ?? 'unknown',
        ...(enablingTool === undefined ? {} : { enablingTool }),
      },
    };
  };

  // BDL-009: harvest binding follows the scoped implement, not sorted machine
  // ids. Prefer an owned header/lifter covering the crop and bind a capable
  // power unit to it, so lift wear and hours land on the implement regardless
  // of purchase order. Both ids are returned by the activation view.
  if (
    order.operation === 'harvest' &&
    order.effectData?.kind === 'harvest_crop' &&
    context?.catalog !== undefined
  ) {
    const rows = context.catalog.equipment.machines;
    const cropId = order.effectData.cropId;
    const harvestImplements = freeMachines
      .map((machineId) =>
        state.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        ),
      )
      .map((owned) => ({
        owned,
        entry:
          owned === undefined
            ? undefined
            : rows.find(
                (row) => row.id === (owned.equipmentId ?? owned.machineId),
              ),
      }))
      .filter(
        (candidate) =>
          candidate.owned !== undefined &&
          candidate.entry !== undefined &&
          candidate.entry.capabilities.includes('harvest') &&
          (candidate.entry.kind === 'header' ||
            candidate.entry.kind === 'specialist') &&
          (
            (candidate.entry.crop_scope as readonly string[] | undefined) ?? []
          ).includes(cropId),
      );
    for (const { owned, entry } of harvestImplements) {
      if (owned === undefined || entry === undefined) continue;
      const powerIds =
        entry.mount === 'tractor'
          ? freeMachines.filter((machineId) => machineId !== owned.machineId)
          : [owned.machineId];
      for (const powerId of powerIds) {
        const powerUnit = state.machinery.machines.find(
          (candidate) => candidate.machineId === powerId,
        );
        const powerHp =
          powerUnit === undefined
            ? null
            : (rows.find((row) => row.id === powerUnit.equipmentId)?.power_hp ??
              null);
        const requiredHp = entry.required_power_hp;
        if (
          requiredHp !== null &&
          requiredHp !== undefined &&
          (powerHp === null || powerHp < requiredHp)
        ) {
          continue;
        }
        for (const candidateOperator of operatorIds) {
          const activated = activateOperationWorkOrder(
            state,
            {
              id: order.id,
              machineId: powerId,
              operatorId: candidateOperator,
              ...(entry.mount === 'tractor'
                ? { attachmentId: owned.machineId }
                : {}),
            },
            resources,
            catalog,
            context?.seed,
          );
          if (activated.code === 'OK' || activated.code === 'QUEUED') {
            return view(activated);
          }
        }
      }
    }
  }

  // A booked contractor plant/drill window is a real execution seam: the
  // contractor brings the planter and operator, so an order bound to a live
  // booking completes without any owned machine (F-01).
  if (
    order.operation === 'plant' &&
    order.effectData?.kind === 'plant_crop' &&
    typeof order.effectData.bookingId === 'string' &&
    order.effectData.bookingId.length > 0 &&
    context?.catalog !== undefined
  ) {
    const bookingId = order.effectData.bookingId;
    const booking = state.scheduled.find(
      (item) =>
        item.id === bookingId &&
        item.kind === 'contractor_booking' &&
        (item.productId === 'plant' || item.productId === 'drill') &&
        item.supplierId === order.fieldId,
    );
    if (booking !== undefined) {
      const bookingYear = booking.dueYearIndex ?? state.clock.yearIndex;
      const from = bookingYear * 365 + booking.dueDay;
      const to =
        bookingYear * 365 +
        Math.min(365, booking.contractorSpec?.endDay ?? booking.dueDay + 7);
      const now = state.clock.yearIndex * 365 + state.clock.day;
      if (now >= from && now <= to) {
        const completionFields = {
          status: 'complete' as const,
          progressPct: 100,
          startedTick: state.clock.ticks,
          lastProgressTick: state.clock.ticks,
          ...(order.coverage === undefined
            ? {}
            : {
                coverage: { ...order.coverage, doneAcres: order.acres },
              }),
          ...(order.zoneProgress === undefined
            ? {}
            : {
                zoneProgress: Object.fromEntries(
                  Object.keys(order.zoneProgress).map((zoneId) => [
                    zoneId,
                    100,
                  ]),
                ),
              }),
        };
        const completedOrder: WorkOrderState = {
          ...order,
          ...completionFields,
          machineId: 'CONTRACTOR',
          operatorId: 'CONTRACTOR',
        };
        try {
          const applied = applyCropWorkOrderCompletion(
            state,
            completedOrder,
            context.catalog.crops,
            state.clock,
            context.catalog.grainHandling,
            typeof context.seed === 'string' ? context.seed : undefined,
          );
          const persistedOrders = applied.workOrders.map((candidate) =>
            candidate.id === order.id
              ? {
                  ...candidate,
                  ...completionFields,
                  machineId: 'CONTRACTOR',
                  operatorId: 'CONTRACTOR',
                }
              : candidate,
          );
          return view(
            {
              state: { ...applied, workOrders: persistedOrders },
              code: 'OK',
              data: { contractorBookingId: bookingId, status: 'complete' },
            },
            'plant_field',
          );
        } catch {
          return view(
            {
              state,
              code: 'NO_CAPABLE_EQUIPMENT',
              data: {
                id: order.id,
                operation: 'plant',
                bookingId,
                reason:
                  'contractor planting could not be applied to this field',
              },
            },
            'plant_field',
          );
        }
      }
    }
  }

  // A booked contractor spraying window is a real execution seam: the
  // contractor brings the spray crew, so an order bound to a live spraying
  // booking completes without any owned sprayer or certified operator (F0).
  if (
    order.operation === 'spray' &&
    order.effectData?.kind === 'spray_field' &&
    typeof order.effectData.bookingId === 'string' &&
    order.effectData.bookingId.length > 0 &&
    context?.catalog !== undefined
  ) {
    const bookingId = order.effectData.bookingId;
    const booking = state.scheduled.find(
      (item) =>
        item.id === bookingId &&
        item.kind === 'contractor_booking' &&
        item.productId === 'spraying' &&
        item.supplierId === order.fieldId,
    );
    if (booking !== undefined) {
      const bookingYear = booking.dueYearIndex ?? state.clock.yearIndex;
      const from = bookingYear * 365 + booking.dueDay;
      const to =
        bookingYear * 365 +
        Math.min(365, booking.contractorSpec?.endDay ?? booking.dueDay + 7);
      const now = state.clock.yearIndex * 365 + state.clock.day;
      if (now >= from && now <= to) {
        const completionFields = {
          status: 'complete' as const,
          progressPct: 100,
          startedTick: state.clock.ticks,
          lastProgressTick: state.clock.ticks,
          ...(order.coverage === undefined
            ? {}
            : {
                coverage: { ...order.coverage, doneAcres: order.acres },
              }),
          ...(order.zoneProgress === undefined
            ? {}
            : {
                zoneProgress: Object.fromEntries(
                  Object.keys(order.zoneProgress).map((zoneId) => [
                    zoneId,
                    100,
                  ]),
                ),
              }),
        };
        const completedOrder: WorkOrderState = {
          ...order,
          ...completionFields,
          machineId: 'CONTRACTOR',
          operatorId: 'CONTRACTOR',
        };
        try {
          const applied = applyCropWorkOrderCompletion(
            state,
            completedOrder,
            context.catalog.crops,
            state.clock,
            context.catalog.grainHandling,
            typeof context.seed === 'string' ? context.seed : undefined,
          );
          const persistedOrders = applied.workOrders.map((candidate) =>
            candidate.id === order.id
              ? {
                  ...candidate,
                  ...completionFields,
                  machineId: 'CONTRACTOR',
                  operatorId: 'CONTRACTOR',
                }
              : candidate,
          );
          return view(
            {
              state: { ...applied, workOrders: persistedOrders },
              code: 'OK',
              data: { contractorBookingId: bookingId, status: 'complete' },
            },
            'spray_field',
          );
        } catch {
          return view(
            {
              state,
              code: 'NO_CAPABLE_EQUIPMENT',
              data: {
                id: order.id,
                operation: 'spray',
                bookingId,
                reason:
                  'contractor spraying could not be applied to this field',
              },
            },
            'spray_field',
          );
        }
      }
    }
  }

  if (order.operation === 'plant' && context?.catalog !== undefined) {
    const rows = context.catalog.equipment.machines;
    const planterCandidates = freeMachines
      .map((machineId) =>
        state.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        ),
      )
      .map((owned) => ({
        owned,
        entry:
          owned === undefined
            ? undefined
            : rows.find(
                (row) => row.id === (owned.equipmentId ?? owned.machineId),
              ),
      }))
      .filter(
        (candidate) =>
          candidate.owned !== undefined &&
          candidate.entry !== undefined &&
          candidate.entry.mount === 'tractor' &&
          candidate.entry.capabilities.includes('plant'),
      );
    if (planterCandidates.length === 0) {
      return view(
        {
          state,
          code: 'NO_CAPABLE_EQUIPMENT',
          data: {
            id: order.id,
            operation: 'plant',
            reason: 'no plant-capable attachment is available',
            enablingTool: 'configure_machine',
          },
        },
        'configure_machine',
      );
    }
    for (const { owned, entry } of planterCandidates) {
      if (owned === undefined || entry === undefined) continue;
      const requiredHp = entry.required_power_hp;
      for (const candidateMachine of freeMachines) {
        if (candidateMachine === owned.machineId) continue;
        const powerUnit = state.machinery.machines.find(
          (candidate) => candidate.machineId === candidateMachine,
        );
        const powerRow =
          powerUnit === undefined
            ? undefined
            : rows.find((row) => row.id === powerUnit.equipmentId);
        const powerHp = powerRow?.power_hp ?? null;
        if (
          requiredHp !== null &&
          requiredHp !== undefined &&
          (powerHp === null || powerHp < requiredHp)
        ) {
          continue;
        }
        for (const candidateOperator of operatorIds) {
          const activated = activateOperationWorkOrder(
            state,
            {
              id: order.id,
              machineId: candidateMachine,
              operatorId: candidateOperator,
              attachmentId: owned.machineId,
            },
            resources,
            catalog,
            context?.seed,
          );
          if (activated.code === 'OK' || activated.code === 'QUEUED') {
            return view(activated);
          }
        }
      }
    }
    // A planter exists but no pairing is free right now: queue instead of
    // falling through to a bare-tractor activation with no implement.
    const queued = queueWorkOrder(order, 'phase_capacity');
    const workOrders = [...state.workOrders];
    const index = workOrders.findIndex(
      (candidate) => candidate.id === order.id,
    );
    if (index >= 0) workOrders[index] = queued;
    return view(
      {
        state: { ...state, workOrders },
        code: 'QUEUED',
        data: { ...queued, queuedReason: 'phase_capacity' },
      },
      'activate_work_order',
    );
  }

  if (order.operation === 'fertilize' && context?.catalog !== undefined) {
    const rows = context.catalog.equipment.machines;
    // A lime order names its kitted spreader on the effect; binding prefers
    // that unit so a non-kitted spreader in the same fleet cannot shadow it.
    const limeSpreaderId =
      order.effectData?.kind === 'lime_soil'
        ? order.effectData.spreaderId
        : undefined;
    const spreaderCandidates = freeMachines
      .map((machineId) =>
        state.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        ),
      )
      .map((owned) => ({
        owned,
        entry:
          owned === undefined
            ? undefined
            : rows.find(
                (row) => row.id === (owned.equipmentId ?? owned.machineId),
              ),
      }))
      .filter(
        (candidate) =>
          candidate.owned !== undefined &&
          candidate.entry !== undefined &&
          candidate.entry.capabilities.includes('fertilize') &&
          (limeSpreaderId === undefined ||
            candidate.owned.machineId === limeSpreaderId ||
            candidate.owned.equipmentId === limeSpreaderId),
      );
    if (spreaderCandidates.length === 0) {
      // No durable spreader is owned: queue the order but tell the agent how
      // to make it runnable instead of leaving a bare-tractor dead end.
      const queued = queueWorkOrder(order, 'no_capable_equipment');
      const workOrders = [...state.workOrders];
      const index = workOrders.findIndex(
        (candidate) => candidate.id === order.id,
      );
      if (index >= 0) workOrders[index] = queued;
      return view(
        {
          state: { ...state, workOrders },
          code: 'QUEUED',
          data: {
            ...queued,
            queuedReason: 'no_capable_equipment',
            noCapableEquipment: true,
            enablingTool: 'buy_machine',
            enablingArgs: {
              equipmentId: 'lime_capable_spreader',
              capability: 'fertilize',
            },
            reason:
              'no fertilize-capable spreader is owned; buy a spreader then activate the order',
          },
        },
        'buy_machine',
      );
    }
    let limeActivationFailure: ToolInvocationResult | undefined;
    for (const { owned, entry } of spreaderCandidates) {
      if (owned === undefined || entry === undefined) continue;
      const requiredHp = entry.required_power_hp;
      const powerCandidates =
        entry.mount === 'tractor'
          ? freeMachines.filter((machineId) => machineId !== owned.machineId)
          : [owned.machineId];
      for (const candidateMachine of powerCandidates) {
        const powerUnit = state.machinery.machines.find(
          (candidate) => candidate.machineId === candidateMachine,
        );
        const powerRow =
          powerUnit === undefined
            ? undefined
            : rows.find((row) => row.id === powerUnit.equipmentId);
        const powerHp = powerRow?.power_hp ?? null;
        if (
          requiredHp !== null &&
          requiredHp !== undefined &&
          (powerHp === null || powerHp < requiredHp)
        ) {
          continue;
        }
        for (const candidateOperator of operatorIds) {
          const activated = activateOperationWorkOrder(
            state,
            {
              id: order.id,
              machineId: candidateMachine,
              operatorId: candidateOperator,
              ...(entry.mount === 'tractor'
                ? { attachmentId: owned.machineId }
                : {}),
            },
            resources,
            catalog,
            context?.seed,
          );
          if (activated.code === 'OK' || activated.code === 'QUEUED') {
            return view(activated);
          }
          if (
            activated.code === 'IMPLEMENT_INCOMPATIBLE' ||
            activated.code === 'NO_CAPABLE_EQUIPMENT'
          ) {
            limeActivationFailure ??= activated;
          }
        }
      }
    }
    if (limeActivationFailure !== undefined) {
      return view(
        {
          ...limeActivationFailure,
          data: {
            ...asRecord(limeActivationFailure.data),
            enablingTool: 'configure_machine',
          },
        },
        'configure_machine',
      );
    }
    // A spreader is owned but no spreader/power-unit pairing can run the
    // order: this is a capability refusal, never a silent capacity wait.
    return view(
      {
        state,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          id: order.id,
          operation: 'fertilize',
          reason:
            'no lime spreader and power-unit pairing can run this order: a kitted lime-capable spreader needs a 75 hp+ power unit',
          enablingTool: 'configure_machine',
        },
      },
      'configure_machine',
    );
  }

  if (order.operation === 'spray' && context?.catalog !== undefined) {
    const rows = context.catalog.equipment.machines;
    const implementCandidates = freeMachines
      .map((machineId) =>
        state.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        ),
      )
      .map((owned) => ({
        owned,
        entry:
          owned === undefined
            ? undefined
            : rows.find(
                (row) => row.id === (owned.equipmentId ?? owned.machineId),
              ),
      }))
      .filter(
        (candidate) =>
          candidate.owned !== undefined &&
          candidate.entry !== undefined &&
          candidate.entry.mount === 'tractor' &&
          candidate.entry.capabilities.includes('spray'),
      );
    for (const { owned, entry } of implementCandidates) {
      if (owned === undefined || entry === undefined) continue;
      const requiredHp = entry.required_power_hp;
      for (const candidateMachine of freeMachines) {
        if (candidateMachine === owned.machineId) continue;
        const powerUnit = state.machinery.machines.find(
          (candidate) => candidate.machineId === candidateMachine,
        );
        const powerRow =
          powerUnit === undefined
            ? undefined
            : rows.find((row) => row.id === powerUnit.equipmentId);
        const powerHp = powerRow?.power_hp ?? null;
        if (
          requiredHp !== null &&
          requiredHp !== undefined &&
          (powerHp === null || powerHp < requiredHp)
        ) {
          continue;
        }
        for (const candidateOperator of operatorIds) {
          const activated = activateOperationWorkOrder(
            state,
            {
              id: order.id,
              machineId: candidateMachine,
              operatorId: candidateOperator,
              attachmentId: owned.machineId,
            },
            resources,
            catalog,
            context?.seed,
          );
          if (activated.code === 'OK' || activated.code === 'QUEUED') {
            return view(activated);
          }
          if (
            activated.code === 'UNCLEANED_CHANGEOVER' ||
            activated.code === 'SPRAYER_REQUIRED'
          ) {
            return view(
              activated,
              activated.code === 'UNCLEANED_CHANGEOVER'
                ? 'manage_sprayer clean'
                : 'configure_machine',
            );
          }
        }
      }
    }
  }

  for (const candidateMachine of freeMachines) {
    for (const candidateOperator of operatorIds) {
      const activated = activateOperationWorkOrder(
        state,
        {
          id: order.id,
          machineId: candidateMachine,
          operatorId: candidateOperator,
        },
        resources,
        catalog,
        context?.seed,
      );
      if (activated.code === 'OK' || activated.code === 'QUEUED') {
        return view(activated);
      }
    }
  }

  // A busy fleet or fully-booked crew is not a refusal: the order joins the
  // scheduler's deterministic queue and binds when a slot frees.
  if (machineIds.length > 0) {
    const queued = queueWorkOrder(order, 'phase_capacity');
    const workOrders = [...state.workOrders];
    const index = workOrders.findIndex(
      (candidate) => candidate.id === order.id,
    );
    if (index >= 0) workOrders[index] = queued;
    return view(
      {
        state: { ...state, workOrders },
        code: 'QUEUED',
        data: { ...queued, queuedReason: 'phase_capacity' },
      },
      'activate_work_order',
    );
  }

  return view(
    {
      state,
      code: 'NO_CAPABLE_EQUIPMENT',
      data: {
        id: order.id,
        reason: 'no delivered, serviceable machine can perform this work',
      },
    },
    'activate_work_order',
  );
}
