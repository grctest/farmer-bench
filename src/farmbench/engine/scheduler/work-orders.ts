/** Defines work-order lifecycle state and operations for queueing and execution. */

import type { FertilizerProductId } from '../fertilizer.ts';
import type { OperationPlan } from '../physics.ts';
import type {
  GrowthStageAtApplication,
  VerifyCheckKind,
} from '../state/foundation-seams.ts';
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
  'winterise_irrigation',
  'verify_field',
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
      readonly planterDepthIn?: number;
      readonly targetPopulationPerAcre?: number;
      readonly replant?: boolean;
      readonly varietyId?: string;
      readonly varietyYieldFactor?: number;
      readonly varietyGddTarget?: number;
      /** Foundation seams (02/09): lot identity, plate/meter, down-force, tender, physics. */
      readonly seedLotId?: string;
      readonly seedPlateId?: string;
      readonly meterSetting?: string;
      readonly downForcePsi?: number;
      readonly tenderCleanoutVerified?: boolean;
      readonly contractId?: string;
      readonly finalPlantingOverride?: boolean;
      readonly implementWeightKg?: number;
      readonly tyrePressureKpa?: number;
      readonly trafficLaneId?: string;
    }
  | {
      readonly kind: 'fertilize_soil';
      readonly productId: FertilizerProductId;
      readonly rateLbPerAcre: number;
      readonly prescriptionIds?: readonly string[];
      /** Foundation seam (03): split-N staging + spreader/incorporation. */
      readonly growthStageAtApplication?: GrowthStageAtApplication;
      readonly spreaderId?: string;
      readonly incorporationPlanned?: boolean;
    }
  | {
      readonly kind: 'harvest_crop';
      readonly cropId: string;
      /** Foundation seams (06/09): header + bounded combine settings. */
      readonly headerId?: string;
      readonly cylinderConcaveMm?: number;
      readonly fanRpm?: number;
      readonly groundSpeedKph?: number;
      readonly rotorSpeedRpm?: number;
      readonly sieveOpeningMm?: number;
      readonly maturityAtCut?: number;
      /** Foundation seam (06): rock-trap engagement; damage stays in Chunk C. */
      readonly rockTrapEngaged?: boolean;
      /** Frost-harvest gate (08 §1.2): explicit override + bounded quality risk. */
      readonly frostOverride?: boolean;
      readonly frostQualityRisk?: number;
    }
  | {
      readonly kind: 'spray_field';
      readonly productId: string;
      readonly rateLPerAcre: number;
      /** Foundation seam (04): setup, tank mixes, expired-stock override. */
      readonly nozzleId?: string;
      readonly pressurePsi?: number;
      readonly boomHeightM?: number;
      readonly tankMixIds?: readonly string[];
      readonly waterVolumeLPerAc?: number;
      readonly expiredStockOverride?: boolean;
    }
  | {
      readonly kind: 'irrigate_field';
      readonly mm: number;
      /** Foundation seam (05): peak-window weighting + uniformity. */
      readonly growthStage?: string;
      readonly uniformityPct?: number;
    }
  | { readonly kind: 'terminate_crop' }
  | {
      readonly kind: 'haul_grain';
      readonly lotId: string;
      readonly bushels: number;
      readonly dest: string;
      /** Foundation seam (09/10): CDL + road discipline. */
      readonly cdlExemptMiles?: number;
      readonly roadRestrictedOverride?: boolean;
    }
  | {
      readonly kind: 'lime_soil';
      readonly tonsPerAcre: number;
      /** Foundation seam (01): lime-capable spreader + incorporation flag. */
      readonly spreaderId?: string;
      readonly incorporationPlanned?: boolean;
    }
  | {
      readonly kind: 'repair_tile';
      readonly repairCostCents: number;
      /** Foundation seam (01/05/09): blowout repair tooling + parts. */
      readonly toolingId?: string;
      readonly partsStatus?: string;
    }
  | { readonly kind: 'winterise_irrigation' }
  | {
      readonly kind: 'verify_field';
      readonly checkKind: VerifyCheckKind;
    };

/** Validation lists for foundation effect-data seams (chunks own the checks). */
export const FOUNDATION_EFFECT_WHITELISTS = {
  growthStages: ['pre_plant', 'side_dress', 'top_dress'] as const,
  verifyChecks: [
    'dig_check',
    'coverage_check',
    'loss_check',
    'stand_count',
    'spray_card',
    'feed_audit',
    'bin_probe',
    'calibration_check',
  ] as const,
  qualityGrades: ['standard', 'feed', 'malt', 'food'] as const,
  maxTankMixIds: 4,
  maxInstructionTextLength: 500,
} as const;

export interface WorkOrderState {
  readonly id: string;
  readonly operation: WorkOrderOperation;
  readonly fieldId: string;
  readonly acres: number;
  readonly machineId: string | null;
  readonly operatorId: string | null;
  /** Foundation seam (10): instruction wording + audit link, traceable without parsing. */
  readonly instructionText?: string;
  readonly instructionAuditId?: string;
  /** Foundation seam (09): bound attachment/header at activation time. */
  readonly configuredAttachmentId?: string;
  readonly configuredHeaderId?: string;
  /** Foundation seam (04): REI acknowledgement for entry inside the REI window. */
  readonly reiAcknowledgedBy?: string;
  readonly priority: number;
  readonly createdTick: number;
  /** Absolute crop-year day the order is due; absent when undated. */
  readonly dueDay: number | null;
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
  readonly dueDay?: number | null;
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
  if (
    input.dueDay !== undefined &&
    input.dueDay !== null &&
    (!Number.isSafeInteger(input.dueDay) || input.dueDay < 1)
  ) {
    throw new RangeError('work order due day must be a positive day or null');
  }
  return {
    id: input.id,
    operation: input.operation,
    fieldId: input.fieldId,
    acres: input.acres,
    machineId: input.machineId ?? null,
    operatorId: input.operatorId ?? null,
    priority: input.priority ?? 0,
    dueDay: input.dueDay ?? null,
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

/** Orders eligible work deterministically: priority, due day, creation tick, then id. */
export function sortWorkOrders(
  orders: readonly WorkOrderState[],
): WorkOrderState[] {
  return [...orders].sort((left, right) => {
    if (left.priority !== right.priority) {
      return right.priority - left.priority;
    }
    const leftDue = left.dueDay ?? Number.POSITIVE_INFINITY;
    const rightDue = right.dueDay ?? Number.POSITIVE_INFINITY;
    if (leftDue !== rightDue) {
      return leftDue - rightDue;
    }
    if (left.createdTick !== right.createdTick) {
      return left.createdTick - right.createdTick;
    }
    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  });
}

const TERMINAL_ORDER_STATUSES: ReadonlySet<WorkOrderStatus> = new Set([
  'complete',
  'cancelled',
  'failed',
]);

/** True when a dated order is past due and still unfinished. */
export function isOverdue(order: WorkOrderState, currentDay: number): boolean {
  if (!Number.isSafeInteger(currentDay) || currentDay < 1) {
    throw new RangeError('current day must be a positive safe integer');
  }
  return (
    order.dueDay !== null &&
    currentDay > order.dueDay &&
    !TERMINAL_ORDER_STATUSES.has(order.status)
  );
}

/**
 * Preempts lower-priority active orders holding the incoming order's
 * machine: preempted orders pause with the machine released for immediate
 * reassignment and are marked stale, so resuming them follows the same
 * free-machine path as hold expiry. Operator pauses never auto-resume.
 */
export function preemptForHigherPriority(
  orders: readonly WorkOrderState[],
  incoming: Pick<WorkOrderState, 'id' | 'priority' | 'machineId'>,
  currentDay: number,
): { readonly orders: WorkOrderState[]; readonly preemptedIds: string[] } {
  if (!Number.isSafeInteger(currentDay) || currentDay < 1) {
    throw new RangeError('current day must be a positive safe integer');
  }
  if (incoming.machineId === null) {
    return { orders: [...orders], preemptedIds: [] };
  }
  const preemptedIds: string[] = [];
  const next = orders.map((order) => {
    if (
      order.status !== 'active' ||
      order.machineId === null ||
      order.machineId !== incoming.machineId ||
      order.priority >= incoming.priority ||
      order.id === incoming.id
    ) {
      return order;
    }
    preemptedIds.push(order.id);
    return {
      ...order,
      status: 'paused_operator' as const,
      pausedReason: `preempted by higher-priority order ${incoming.id}`,
      pausedDay: currentDay,
      machineId: null,
      operatorId: null,
      stale: true,
    };
  });
  return { orders: next, preemptedIds };
}

/** Ticks a queued order has waited since creation (fairness queue age). */
export function queueWaitTicks(
  order: WorkOrderState,
  currentTick: number,
): number {
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError('current tick must be a non-negative integer');
  }
  return Math.max(0, currentTick - order.createdTick);
}

/** Longest-waiting queued order for fairness rotation, if any. */
export function longestWaitingQueued(
  orders: readonly WorkOrderState[],
  currentTick: number,
): WorkOrderState | null {
  let longest: WorkOrderState | null = null;
  let longestWait = -1;
  for (const order of orders) {
    if (order.status !== 'queued') continue;
    const wait = queueWaitTicks(order, currentTick);
    if (
      wait > longestWait ||
      (wait === longestWait && longest !== null && order.id < longest.id)
    ) {
      longest = order;
      longestWait = wait;
    }
  }
  return longest;
}

/**
 * Selects the next queued order for live dispatch.
 *
 * Strict priority still wins, but within the highest-priority class the
 * longest-waiting order rotates first so equal-priority work cannot starve
 * behind newer orders with earlier due dates.
 */
export function selectNextQueuedOrder(
  orders: readonly WorkOrderState[],
  currentTick: number,
): WorkOrderState | null {
  const queued = orders.filter((order) => order.status === 'queued');
  if (queued.length === 0) return null;
  const head = sortWorkOrders(queued)[0];
  if (head === undefined) return null;
  const topPriority = queued.filter(
    (order) => order.priority === head.priority,
  );
  return longestWaitingQueued(topPriority, currentTick) ?? head;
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
