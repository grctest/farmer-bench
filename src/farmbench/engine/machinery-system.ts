import {
  applyMachineWear,
  breakdownHazard,
  rollBreakdown,
} from './machinery.ts';
import { cancelWorkOrder, pauseWorkOrder } from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';
import type { TickSystem } from './tick.ts';

export function createMachinerySystem(): TickSystem {
  return {
    name: 'machinery',
    run: (state, context) => {
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const machineIds = new Set(
        state.machinery.machines.map((m) => m.machineId),
      );
      const broken = new Set<string>();
      const nextMachines = state.machinery.machines.map((machine) => {
        const active = state.workOrders.some(
          (order) =>
            order.machineId === machine.machineId && order.status === 'active',
        );
        if (!active) return machine;
        const probability = breakdownHazard(machine, 1);
        if (
          rollBreakdown(
            seed,
            state.clock.day,
            state.clock.phase,
            machine.machineId,
            probability,
          )
        ) {
          broken.add(machine.machineId);
          return applyMachineWear(machine, { hours: 1, wearFactor: 2 });
        }
        return applyMachineWear(machine, { hours: 1, wearFactor: 0.5 });
      });

      const nextWorkOrders = state.workOrders.map((order) => {
        if (
          order.machineId !== null &&
          broken.has(order.machineId) &&
          (order.status === 'active' || order.status === 'reserved')
        ) {
          return pauseWorkOrder(
            order,
            'operator',
            'machine breakdown',
            state.clock.day,
          );
        }
        return order;
      });

      let next = {
        ...state,
        machinery: { machines: nextMachines },
        workOrders: nextWorkOrders,
      };
      if (state.clock.phase === 'night' && (state.safety?.incidents ?? 0) > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-SAFETY-${state.clock.day}`,
              day: state.clock.day,
              phase: state.clock.phase,
              code: 'SAFETY_INCIDENT',
              message: 'Safety incidents require review',
            },
          ],
        };
      }
      const m7 = next.m7;
      if (m7?.calibration !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-CALIBRATION-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
              code: 'CALIBRATION_STATUS',
              message: 'Calibration status updated',
            },
          ],
        };
      }
      if (m7?.equipmentAcquisition !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-EQUIPMENT-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
              code: 'EQUIPMENT_ACQUISITION',
              message: 'Equipment acquisition updated',
            },
          ],
        };
      }
      return next;
    },
  };
}
