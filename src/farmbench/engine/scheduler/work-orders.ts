/** Defines work-order lifecycle state and operations for queueing and execution. */

import type { FertilizerProductId } from '../fertilizer.ts';
import type { OperationPlan } from '../physics.ts';
import type { ResumeConditions } from './carry-over.ts';

export const WORK_ORDER_OPERATIONS = [
  'till',
  'plant',
  'fertilize',
  'spray',
  'weed',
  'terminate_cover',
  'irrigate_run',
  'harvest',
  'unload_grain',
  'roll',
  'mulch',
  'stone_pick',
  'bale_straw',
  'haul',
  'transport_machine',
  'construct',
  'custom_hire',
] as const;

export type WorkOrderOperation = (typeof WORK_ORDER_OPERATIONS)[number];

export const WORK_ORDER_STATUSES = [
  'proposed',
  'reserved',
  'queued',
  'active',
  'paused_weather',
  'paused_operator',
  'complete',
  'cancelled',
  'failed',
] as const;

export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];

export type WorkOrderEffectData =
  | {
      readonly kind: 'plant_crop';
      readonly cropId: string;
      readonly seedUnits: number;
      readonly seedUnit: string;
      readonly populationFactor: number;
    }
  | {
      readonly kind: 'fertilize_soil';
      readonly productId: FertilizerProductId;
      readonly rateLbPerAcre: number;
    }
  | { readonly kind: 'harvest_crop'; readonly cropId: string };

export interface WorkOrderState {
  readonly id: string;
  readonly operation: WorkOrderOperation;
  readonly fieldId: string;
  readonly acres: number;
  readonly machineId: string | null;
  readonly operatorId: string | null;
  readonly priority: number;
  readonly createdTick: number;
  readonly status: WorkOrderStatus;
  readonly progressPct: number;
  readonly totalDistanceKm: number;
  readonly remainingDistanceKm: number;
  readonly areaRateAcH: number;
  readonly startedTick: number | null;
  readonly lastProgressTick: number | null;
  readonly lastProgressHours?: number;
  readonly pausedReason: string | null;
  readonly pausedDay: number | null;
  /** Published resume gates; absent when the order carries none (09 §2 rule 5). */
  readonly resumeConditions?: ResumeConditions;
  /** Set once the machine hold expired and the binding was released. */
  readonly stale?: boolean;
  readonly effectData?: WorkOrderEffectData;
}

export interface CreateWorkOrderInput {
  readonly id: string;
  readonly operation: WorkOrderOperation;
  readonly fieldId: string;
  readonly acres: number;
  readonly plan: OperationPlan;
  readonly priority?: number;
  readonly createdTick: number;
  readonly machineId?: string | null;
  readonly operatorId?: string | null;
  readonly effectData?: WorkOrderEffectData;
}

const ALLOWED: Readonly<Record<WorkOrderStatus, readonly WorkOrderStatus[]>> = {
  proposed: ['reserved', 'queued', 'cancelled'],
  reserved: ['active', 'queued', 'cancelled'],
  queued: ['reserved', 'active', 'cancelled'],
  active: [
    'queued',
    'paused_weather',
    'paused_operator',
    'complete',
    'cancelled',
    'failed',
  ],
  paused_weather: ['active', 'cancelled', 'failed'],
  paused_operator: ['active', 'cancelled', 'failed'],
  complete: [],
  cancelled: [],
  failed: [],
};

/** Creates a proposed work order with the dispatch geometry frozen. */
export function createWorkOrder(input: CreateWorkOrderInput): WorkOrderState {
  if (input.acres <= 0) {
    throw new RangeError('work order acres must be positive');
  }
  if (!Number.isSafeInteger(input.createdTick) || input.createdTick < 0) {
    throw new RangeError('work order creation tick must be non-negative');
  }
  return {
    id: input.id,
    operation: input.operation,
    fieldId: input.fieldId,
    acres: input.acres,
    machineId: input.machineId ?? null,
    operatorId: input.operatorId ?? null,
    priority: input.priority ?? 0,
    createdTick: input.createdTick,
    status: 'proposed',
    progressPct: 0,
    totalDistanceKm: input.plan.distanceKm,
    remainingDistanceKm: input.plan.distanceKm,
    areaRateAcH: input.plan.areaRateAcH,
    startedTick: null,
    lastProgressTick: null,
    lastProgressHours: 0,
    pausedReason: null,
    pausedDay: null,
    ...(input.effectData === undefined ? {} : { effectData: input.effectData }),
  };
}

/** Binds a machine and operator and moves a proposed order to reserved. */
export function reserveWorkOrder(
  order: WorkOrderState,
  machineId: string,
  operatorId: string,
): WorkOrderState {
  assertTransition(order, 'reserved');
  return {
    ...order,
    machineId,
    operatorId,
    status: 'reserved',
  };
}

/** Starts a reserved or resumed order. */
export function activateWorkOrder(
  order: WorkOrderState,
  tick: number,
): WorkOrderState {
  assertTransition(order, 'active');
  if (order.machineId === null || order.operatorId === null) {
    throw new TypeError('active work order requires a machine and operator');
  }
  return {
    ...order,
    status: 'active',
    startedTick: order.startedTick ?? tick,
    lastProgressTick: tick,
    lastProgressHours: 0,
    pausedReason: null,
    pausedDay: null,
  };
}

/** Places an accepted order in the deterministic queue. */
export function queueWorkOrder(
  order: WorkOrderState,
  reason: string,
): WorkOrderState {
  assertTransition(order, 'queued');
  return {
    ...order,
    status: 'queued',
    machineId: null,
    operatorId: null,
    pausedReason: reason,
  };
}

/** Pauses an active order; weather pauses release the operator. */
export function pauseWorkOrder(
  order: WorkOrderState,
  kind: 'weather' | 'operator',
  reason: string,
  day: number,
): WorkOrderState {
  const status = kind === 'weather' ? 'paused_weather' : 'paused_operator';
  assertTransition(order, status);
  return {
    ...order,
    status,
    operatorId: kind === 'weather' ? null : order.operatorId,
    pausedReason: reason,
    pausedDay: day,
  };
}

/** Resumes a paused order with the assigned operator. */
export function resumeWorkOrder(
  order: WorkOrderState,
  operatorId: string,
  tick: number,
): WorkOrderState {
  if (order.status !== 'paused_weather' && order.status !== 'paused_operator') {
    throw new TypeError(`cannot resume a ${order.status} work order`);
  }
  if (order.machineId === null) {
    throw new TypeError('cannot resume a work order without a machine');
  }
  return {
    ...order,
    status: 'active',
    operatorId,
    lastProgressTick: tick,
    lastProgressHours: 0,
    pausedReason: null,
    pausedDay: null,
  };
}

/** Cancels an order and releases both bindings. */
export function cancelWorkOrder(
  order: WorkOrderState,
  reason: string,
): WorkOrderState {
  assertTransition(order, 'cancelled');
  return {
    ...order,
    status: 'cancelled',
    machineId: null,
    operatorId: null,
    pausedReason: reason,
  };
}

/** Marks an order failed and releases both bindings. */
export function failWorkOrder(
  order: WorkOrderState,
  reason: string,
): WorkOrderState {
  assertTransition(order, 'failed');
  return {
    ...order,
    status: 'failed',
    machineId: null,
    operatorId: null,
    pausedReason: reason,
  };
}

/** Advances an active order by field hours and completes it at 100%. */
export function advanceWorkOrder(
  order: WorkOrderState,
  hours: number,
  tick: number,
): WorkOrderState {
  if (order.status !== 'active') {
    throw new TypeError(`cannot advance a ${order.status} work order`);
  }
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('work order hours must be non-negative');
  }
  const workedAcres = Math.min(
    order.acres * (1 - order.progressPct / 100),
    hours * order.areaRateAcH,
  );
  const progressPct = Math.min(
    100,
    order.progressPct + (workedAcres / order.acres) * 100,
  );
  const remainingDistanceKm = order.totalDistanceKm * (1 - progressPct / 100);
  const next: WorkOrderState = {
    ...order,
    progressPct,
    remainingDistanceKm,
    lastProgressTick: tick,
    lastProgressHours: hours,
  };
  return progressPct >= 100 ? completeWorkOrder(next) : next;
}

/** Completes a fully progressed order and releases both bindings. */
export function completeWorkOrder(order: WorkOrderState): WorkOrderState {
  if (order.progressPct < 100) {
    throw new TypeError('cannot complete a work order below 100%');
  }
  if (order.status === 'complete') return order;
  assertTransition(order, 'complete');
  return {
    ...order,
    status: 'complete',
    machineId: null,
    operatorId: null,
  };
}

/** Orders eligible work deterministically: priority, creation tick, then id. */
export function sortWorkOrders(
  orders: readonly WorkOrderState[],
): WorkOrderState[] {
  return [...orders].sort((left, right) => {
    if (left.priority !== right.priority) {
      return right.priority - left.priority;
    }
    if (left.createdTick !== right.createdTick) {
      return left.createdTick - right.createdTick;
    }
    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  });
}

/** Returns IDs of machines committed by active, reserved, or paused orders. */
export function boundMachineIds(orders: readonly WorkOrderState[]): string[] {
  return orders
    .filter(
      (order) =>
        order.machineId !== null &&
        (order.status === 'reserved' ||
          order.status === 'active' ||
          order.status === 'paused_weather' ||
          order.status === 'paused_operator'),
    )
    .map((order) => order.machineId as string);
}

/** Returns IDs of operators committed by active, reserved, or agent-paused orders. */
export function boundOperatorIds(orders: readonly WorkOrderState[]): string[] {
  return orders
    .filter(
      (order) =>
        order.operatorId !== null &&
        (order.status === 'reserved' ||
          order.status === 'active' ||
          order.status === 'paused_operator'),
    )
    .map((order) => order.operatorId as string);
}

/** Rejects work-order status changes that are not permitted by the lifecycle. */
function assertTransition(order: WorkOrderState, next: WorkOrderStatus): void {
  if (!ALLOWED[order.status].includes(next)) {
    throw new TypeError(
      `invalid work order transition: ${order.status} -> ${next}`,
    );
  }
}
