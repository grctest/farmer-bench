/** Activates and resumes work orders after binding machine and operator resources. */
import {
  type CapacityResources,
  DEFAULT_CAPACITY_RESOURCES,
} from '../engine/scheduler/capacity.ts';
import {
  activateWorkOrder,
  boundMachineIds,
  boundOperatorIds,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
} from '../engine/scheduler/work-orders.ts';
import type { FarmState } from '../engine/state/types.ts';
import { ownerWellbeingScore } from '../engine/wellbeing-system.ts';
import {
  asRecord,
  stringArgAny,
  type ToolInvocationResult,
} from './registry-types.ts';

/** Activates an operation's queued work order when its prerequisites are satisfied. */
export function activateOperationWorkOrder(
  state: FarmState,
  args: unknown,
  capacityResources: CapacityResources = DEFAULT_CAPACITY_RESOURCES,
  catalog?: {
    readonly equipment?: {
      readonly machines: readonly {
        readonly id: string;
        readonly capabilities: readonly string[];
      }[];
    };
  },
): ToolInvocationResult {
  const input = asRecord(args);
  const id = stringArgAny(input, 'id', 'orderId', 'order_id');
  const index = state.workOrders.findIndex((order) => order.id === id);
  const order = state.workOrders[index];
  if (order === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { id } };
  }

  const machineId =
    order.status === 'reserved'
      ? order.machineId
      : stringArgAny(input, 'machineId', 'machine_id');
  const operatorId =
    order.status === 'reserved'
      ? order.operatorId
      : stringArgAny(input, 'operatorId', 'operator', 'operator_id');
  if (machineId === null || machineId.length === 0) {
    return { state, code: 'VALIDATION_ERROR', data: { field: 'machineId' } };
  }
  if (operatorId === null || operatorId.length === 0) {
    return { state, code: 'NO_OPERATOR', data: { id } };
  }
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { machineId } };
  }
  if (machine.condition <= 0 || machine.outOfService === true) {
    return { state, code: 'MACHINE_OUT_OF_SERVICE', data: { machineId } };
  }
  const operatorExists =
    operatorId === 'W-owner' ||
    state.labour?.workers.some(
      (worker) => worker.id === operatorId && worker.employed,
    ) === true;
  if (!operatorExists) {
    return { state, code: 'NO_OPERATOR', data: { operatorId } };
  }
  if (operatorId === 'W-owner') {
    const wellbeing = state.m7?.wellbeing;
    if (wellbeing !== undefined) {
      const score = ownerWellbeingScore({
        fatigue: wellbeing.fatigue,
        sleepDebt: wellbeing.sleepDebt ?? 0,
        stress: wellbeing.stress,
        health: wellbeing.health ?? 100,
        consecutiveWorkDays: wellbeing.consecutiveWorkDays ?? 0,
      });
      if (wellbeing.fatigue >= 90 || score < 30) {
        return {
          state,
          code: 'OPERATOR_EXHAUSTED',
          data: { operatorId, fatigue: wellbeing.fatigue, wellbeing: score },
        };
      }
    }
  }
  // Fatigue + onboarding + certification enforcement (owner exempt from certs).
  if (operatorId !== 'W-owner') {
    const worker = state.labour?.workers.find((w) => w.id === operatorId);
    if (worker !== undefined) {
      if (worker.fatigue >= 90) {
        return {
          state,
          code: 'OPERATOR_EXHAUSTED',
          data: { operatorId, fatigue: worker.fatigue },
        };
      }
      if (order.operation === 'spray') {
        const certs = worker.certifications ?? [];
        if (!certs.includes('sprayer_applicator')) {
          return {
            state,
            code: 'NOT_CERTIFIED',
            data: { operatorId, required: 'sprayer_applicator' },
          };
        }
      }
      if (
        (order.operation === 'haul' ||
          order.operation === 'transport_machine') &&
        worker.skill < 0.5
      ) {
        return {
          state,
          code: 'INSUFFICIENT_SKILL',
          data: { operatorId, skill: worker.skill },
        };
      }
    }
  }
  // Equipment capability: fleet must cover the operation; bound machine should
  // be capable or a tractor power unit when an implement in the fleet covers it.
  if (catalog?.equipment !== undefined) {
    const fleetCaps = new Set<string>();
    for (const m of catalog.equipment.machines) {
      for (const cap of m.capabilities) fleetCaps.add(cap);
    }
    if (!fleetCaps.has(order.operation) && order.operation !== 'custom_hire') {
      return {
        state,
        code: 'NO_CAPABLE_EQUIPMENT',
        data: { operation: order.operation },
      };
    }
    const boundEquip = machine.equipmentId
      ? catalog.equipment.machines.find((m) => m.id === machine.equipmentId)
      : undefined;
    if (
      boundEquip !== undefined &&
      !boundEquip.capabilities.includes(order.operation) &&
      (order.operation === 'spray' || order.operation === 'harvest')
    ) {
      // Spray/harvest need a capable bound machine; other ops allow tractor+implement chains.
      const capableOwned = state.machinery.machines.some((owned) => {
        const eq = owned.equipmentId
          ? catalog.equipment?.machines.find((m) => m.id === owned.equipmentId)
          : undefined;
        return eq?.capabilities.includes(order.operation) === true;
      });
      if (!capableOwned) {
        return {
          state,
          code: 'NO_CAPABLE_EQUIPMENT',
          data: { operation: order.operation, machineId },
        };
      }
    }
  }
  const otherOrders = state.workOrders.filter(
    (candidate) => candidate.id !== id,
  );
  // Crew capacity derives from headcount: owner + employed workers.
  const employedCount = (state.labour?.workers ?? []).filter(
    (w) => w.employed,
  ).length;
  const effectiveCrew = Math.max(capacityResources.crew, 1 + employedCount);
  if (boundMachineIds(otherOrders).includes(machineId)) {
    return { state, code: 'MACHINE_BUSY', data: { machineId } };
  }
  if (boundOperatorIds(otherOrders).includes(operatorId)) {
    return { state, code: 'OPERATOR_BUSY', data: { operatorId } };
  }
  if (
    boundMachineIds(otherOrders).length >= capacityResources.machines ||
    boundOperatorIds(otherOrders).length >= effectiveCrew
  ) {
    const queued = queueWorkOrder(order, 'phase_capacity');
    const workOrders = [...state.workOrders];
    workOrders[index] = queued;
    return {
      state: { ...state, workOrders },
      code: 'OK',
      data: queued,
    };
  }

  try {
    const active =
      order.status === 'paused_weather' || order.status === 'paused_operator'
        ? resumeWorkOrder(order, operatorId, state.clock.ticks)
        : activateWorkOrder(
            order.status === 'reserved'
              ? order
              : reserveWorkOrder(order, machineId, operatorId),
            state.clock.ticks,
          );
    const workOrders = [...state.workOrders];
    workOrders[index] = active;
    return { state: { ...state, workOrders }, code: 'OK', data: active };
  } catch (error) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        id,
        reason: error instanceof Error ? error.message : 'invalid order state',
      },
    };
  }
}
