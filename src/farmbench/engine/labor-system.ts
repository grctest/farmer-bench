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
      const workers = state.labour.workers.map((worker) => {
        const updated = updateWorkerDay(worker, {
          hoursWorked: isNight ? 0 : 1,
          overtimeAllowed: false,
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
