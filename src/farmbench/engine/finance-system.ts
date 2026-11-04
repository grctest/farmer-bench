import { applyEffects } from './effects.ts';
import type { TickSystem } from './tick.ts';

/** Finance system: nightly household draw posting. */
export function createFinanceSystem(): TickSystem {
  return {
    name: 'finance',
    run: (state) => {
      if (state.clock.phase !== 'night') {
        return state;
      }
      const householdCents = Math.round(
        state.finance.householdDrawCentsPerMonth / 30,
      );
      if (householdCents <= 0) {
        return state;
      }
      return applyEffects(state, [
        {
          type: 'post',
          memo: 'Nightly household draw',
          entries: [
            {
              accountId: 'utilities',
              direction: 'debit',
              amountCents: householdCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: householdCents,
            },
          ],
        },
      ]);
    },
  };
}
