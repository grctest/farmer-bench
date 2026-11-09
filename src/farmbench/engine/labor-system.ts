/** Advances worker availability and settles labor pay during each simulation tick. */
import { settleWorkerPay, updateWorkerDay } from './labor.ts';
import type { TickSystem } from './tick.ts';

/** Creates the daily workforce system that updates hours and settles night wages. */
export function createLaborSystem(): TickSystem {
  return {
    name: 'labor',
    run: (state, context) => {
      if (state.labour === undefined) {
        return state;
      }
      const clock = context.completedClock;
      const isNight = clock.phase === 'night';
      let wagesPayable = state.labour.wagesPayableCents;
      // Fatigue couples to real field hours: each active/paused order bound to
      // the operator counts ~2h per phase tick (provisional).
      const hoursByOperator = new Map<string, number>();
      for (const order of state.workOrders) {
        if (
          (order.status === 'active' ||
            order.status === 'paused_weather' ||
            order.status === 'paused_operator') &&
          order.operatorId !== null &&
          order.operatorId !== 'CONTRACTOR'
        ) {
          hoursByOperator.set(
            order.operatorId,
            (hoursByOperator.get(order.operatorId) ?? 0) + 2,
          );
        }
      }
      const workers = state.labour.workers.map((worker) => {
        const hoursWorked = isNight ? 0 : (hoursByOperator.get(worker.id) ?? 1);
        const updated = updateWorkerDay(worker, {
          hoursWorked,
          overtimeAllowed: hoursWorked > worker.shiftHours,
          overtimeMultiplier: 1.5,
        });
        if (!isNight) {
          return updated;
        }
        const settled = settleWorkerPay(updated);
        wagesPayable += settled.amountCents;
        return settled.worker;
      });

      let next = {
        ...state,
        labour: {
          workers,
          wagesPayableCents: wagesPayable,
        },
      };
      const m7 = next.m7;
      if (m7?.labourManagement !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-LABOUR-MGMT-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'LABOUR_MANAGEMENT',
              message: 'Labour management updated',
            },
          ],
        };
      }
      if (m7?.wellbeing !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-WELLBEING-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'WELLBEING_STATUS',
              message: 'Wellbeing status updated',
            },
          ],
        };
      }
      if (m7?.household !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-HOUSEHOLD-LABOUR-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'HOUSEHOLD_LABOUR',
              message: 'Household labour status updated',
            },
          ],
        };
      }
      return next;
    },
  };
}
