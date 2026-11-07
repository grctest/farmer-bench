/** Applies recurring machinery wear, maintenance, and operating costs during ticks. */
import { applyEffects } from './effects.ts';
import {
  applyMachineWear,
  breakdownHazard,
  machineMaintenanceCostCents,
  repairMachine,
  rollBreakdown,
} from './machinery.ts';
import { pauseWorkOrder } from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';
import type { TickSystem } from './tick.ts';

/** Creates the system that applies machine wear and breakdowns to active work. */
export function createMachinerySystem(): TickSystem {
  return {
    name: 'machinery',
    run: (state, context) => {
      const clock = context.completedClock;
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const broken = new Set<string>();
      const nextMachines = state.machinery.machines.map((machine) => {
        const operatingOrder = state.workOrders.find(
          (order) =>
            order.machineId === machine.machineId &&
            order.status === 'active' &&
            order.lastProgressTick === clock.ticks,
        );
        const hours = operatingOrder?.lastProgressHours ?? 0;
        if (hours <= 0 || machine.outOfService === true) return machine;
        const probability = breakdownHazard(machine, hours);
        if (
          rollBreakdown(
            seed,
            clock.day,
            clock.phase,
            machine.machineId,
            probability,
            clock.yearIndex,
          )
        ) {
          broken.add(machine.machineId);
          return {
            ...applyMachineWear(machine, { hours, wearFactor: 2 }),
            outOfService: true,
          };
        }
        return applyMachineWear(machine, { hours, wearFactor: 0.5 });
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
            clock.day,
          );
        }
        return order;
      });

      let next = {
        ...state,
        machinery: { machines: nextMachines },
        workOrders: nextWorkOrders,
      };
      if (next.clock.phase === 'night') {
        next = runScheduledMaintenance(next);
      }
      if (clock.phase === 'night' && (state.safety?.incidents ?? 0) > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-SAFETY-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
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
              id: `NOTICE-CALIBRATION-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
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
              id: `NOTICE-EQUIPMENT-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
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

function runScheduledMaintenance(state: FarmState): FarmState {
  let next = state;
  const scheduledMachineIds = next.machinery.machines
    .filter((machine) => machine.maintenanceScheduled === true)
    .map((machine) => machine.machineId);

  for (const machineId of scheduledMachineIds) {
    const machine = next.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    if (machine === undefined) continue;

    const costCents = machineMaintenanceCostCents(machine);
    if (costCents > next.finance.cashCents) {
      next = {
        ...next,
        machinery: {
          machines: next.machinery.machines.map((candidate) =>
            candidate.machineId === machineId
              ? { ...candidate, maintenanceScheduled: false }
              : candidate,
          ),
        },
        notices: [
          ...next.notices,
          {
            id: `NOTICE-MAINTENANCE-DEFERRED-${next.clock.yearIndex}-${next.clock.day}-${machineId}`,
            day: next.clock.day,
            phase: next.clock.phase,
            code: 'MAINTENANCE_DEFERRED',
            message: `Maintenance for ${machineId} could not run because cash was insufficient`,
          },
        ],
      };
      continue;
    }

    const serviced = {
      ...repairMachine(machine, 100 - machine.condition, 0).machine,
      outOfService: false,
      lastServiceEngineHours: machine.engineHours ?? 0,
      maintenanceScheduled: false,
    };
    const posted = applyEffects(next, [
      {
        type: 'post',
        memo: `Scheduled equipment maintenance ${machineId}`,
        entries: [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: costCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: costCents,
          },
        ],
      },
    ]);
    next = {
      ...posted,
      machinery: {
        machines: posted.machinery.machines.map((candidate) =>
          candidate.machineId === machineId ? serviced : candidate,
        ),
      },
      notices: [
        ...posted.notices,
        {
          id: `NOTICE-MAINTENANCE-COMPLETED-${posted.clock.yearIndex}-${posted.clock.day}-${machineId}`,
          day: posted.clock.day,
          phase: posted.clock.phase,
          code: 'MAINTENANCE_COMPLETED',
          message: `Scheduled maintenance completed for ${machineId}`,
        },
      ],
    };
  }
  return next;
}
