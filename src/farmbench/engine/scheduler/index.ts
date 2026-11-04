import { applyEffects, type Effect } from '../effects.ts';
import {
  advanceWorkOrder,
  cancelWorkOrder,
  pauseWorkOrder,
  sortWorkOrders,
  type WorkOrderState,
} from '../scheduler/work-orders.ts';
import { assertStateInvariants } from '../state/invariants.ts';
import type { FarmState } from '../state/types.ts';
import type { SimClock } from '../clock.ts';

export interface SchedulerResult {
  readonly state: FarmState;
  readonly effects: readonly Effect[];
  readonly progressed: readonly {
    readonly order: WorkOrderState;
    readonly hours: number;
  }[];
  readonly completedMachineIds: readonly string[];
}

/** Advances active work orders against available field hours and pauses on trafficability. */
export function runScheduler(
  state: FarmState,
  fieldHours: number,
  completedClock: SimClock = state.clock,
): SchedulerResult {
  const effects: Effect[] = [];
  const orders = [...state.workOrders];
  const byId = new Map(orders.map((order) => [order.id, order]));
  const active = sortWorkOrders(
    orders.filter((order) => order.status === 'active'),
  );
  const paused: string[] = [];
  const progressed: { order: WorkOrderState; hours: number }[] = [];
  const completedMachineIds: string[] = [];

  for (const order of active) {
    const field = state.fields.find(
      (candidate) => candidate.id === order.fieldId,
    );
    if (field === undefined || !field.trafficable) {
      const pausedOrder = pauseWorkOrder(
        order,
        'weather',
        field === undefined ? 'unknown field' : 'field not trafficable',
        completedClock.day,
      );
      byId.set(order.id, pausedOrder);
      paused.push(order.id);
      continue;
    }

    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === order.machineId,
    );
    if (machine !== undefined && machine.condition <= 0) {
      const pausedOrder = pauseWorkOrder(
        order,
        'operator',
        'machine breakdown',
        completedClock.day,
      );
      byId.set(order.id, pausedOrder);
      paused.push(order.id);
      continue;
    }
    const hours = Math.min(
      fieldHours,
      machine === undefined ? fieldHours : fieldHours,
    );
    const advanced = advanceWorkOrder(order, hours, completedClock.ticks);
    byId.set(order.id, advanced);
    progressed.push({ order: advanced, hours });
    if (advanced.status === 'complete' && order.machineId !== null) {
      completedMachineIds.push(order.machineId);
    }

    if (advanced.status === 'complete') {
      effects.push({
        type: 'emit',
        code: 'WORK_ORDER_COMPLETE',
        message: `${order.id} complete`,
      });
    }
  }

  const nextOrders = orders.map((order) => byId.get(order.id) ?? order);
  let next: FarmState = { ...state, workOrders: nextOrders };

  if (effects.length > 0) {
    next = applyEffects(next, effects);
  }
  assertStateInvariants(next);
  return { state: next, effects, progressed, completedMachineIds };
}

/** Posts fuel and wear for a completed or progressed work order. */
export function postWorkOrderCosts(
  state: FarmState,
  order: WorkOrderState,
  fuelLitresValue: number,
  wearHoursValue: number,
  postingClock: SimClock = state.clock,
): FarmState {
  const fuelCents = Math.max(1, Math.round(fuelLitresValue * 100));
  const wearCents = Math.max(0, Math.round(wearHoursValue * 100));
  const total = fuelCents + wearCents;
  const entries: {
    accountId: string;
    direction: 'debit' | 'credit';
    amountCents: number;
  }[] = [{ accountId: 'fuel', direction: 'debit', amountCents: fuelCents }];
  if (wearCents > 0) {
    entries.push({
      accountId: 'repairs',
      direction: 'debit' as const,
      amountCents: wearCents,
    });
  }
  entries.push({
    accountId: 'cash',
    direction: 'credit' as const,
    amountCents: total,
  });
  return applyEffects(state, [
    { type: 'post', memo: `${order.id} costs`, entries },
  ], postingClock);
}

import type { TickSystem } from '../tick.ts';
import { type CapacityResources, phaseCapacity } from './capacity.ts';

export interface SchedulerSystemOptions {
  readonly resources: CapacityResources;
}

/** Builds a tick system that advances work orders and posts completion fuel costs. */
export function createSchedulerSystem(
  options: SchedulerSystemOptions,
): TickSystem {
  return {
    name: 'scheduler',
    run: (state, context) => {
      const completedClock = context.completedClock;
      let working = state;
      if (
        completedClock.phase === 'night' &&
        state.pausedOrderCarryover?.enabled !== false
      ) {
        working = {
          ...state,
          workOrders: state.workOrders.map((order) => {
            if (
              order.status === 'paused_operator' &&
              order.pausedDay !== null &&
              completedClock.day - order.pausedDay >= 21
            ) {
              return cancelWorkOrder(order, 'stale_paused_order');
            }
            return order;
          }),
        };
      }
      const capacity = phaseCapacity(completedClock, options.resources);
      const result = runScheduler(
        working,
        capacity.fieldHours,
        completedClock,
      );
      let next = result.state;
      for (const progressed of result.progressed) {
        const order = progressed.order;
        const fuelLitresValue = progressed.hours * 12;
        const wear = progressed.hours;
        next = postWorkOrderCosts(
          next,
          order,
          fuelLitresValue,
          wear,
          completedClock,
        );
      }
      for (const machineId of result.completedMachineIds) {
        const machine = next.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        );
        if (machine !== undefined) {
          const wearPoints = Math.min(5, Math.max(1, 1));
          const newCondition = Math.max(0, machine.condition - wearPoints);
          next = {
            ...next,
            machinery: {
              machines: next.machinery.machines.map((m) =>
                m.machineId === machineId
                  ? { ...m, condition: newCondition }
                  : m,
              ),
            },
          };
        }
      }
      return next;
    },
  };
}
