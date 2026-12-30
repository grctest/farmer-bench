/**
 * Zone request parsing and planning for work-order creates: accepts
 * `zoneId | zones[] | acres`. Zone acres resolve from persisted `field.zones`
 * or `field.managementZones` geometry; a differing explicit acreage is echoed
 * as ignored. Sums over `field.acres` are rejected with CAPACITY_EXCEEDED and
 * unknown ids report UNKNOWN_ZONE.
 */
import { compareCodeUnits } from '../core/canonical.ts';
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
  queueWorkOrder,
  type WorkOrderState,
} from '../engine/scheduler/work-orders.ts';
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
  const cellM: 1 | 5 | 10 =
    cellMRaw === 1 || cellMRaw === 5 || cellMRaw === 10 ? cellMRaw : 10;
  return { plan, cellM };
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
  }

  if (order.operation === 'fertilize' && context?.catalog !== undefined) {
    const rows = context.catalog.equipment.machines;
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
          candidate.entry.capabilities.includes('fertilize'),
      );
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
        }
      }
    }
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
