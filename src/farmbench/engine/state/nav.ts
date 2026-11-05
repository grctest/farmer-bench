import { assertSafeInteger } from '../../core/money.ts';
import type { FarmState } from './types.ts';

/** Computes opening NAV from the canonical balance sheet in 24 §4. */
export function openingNavCents(state: FarmState): number {
  const inventory = state.inventory.reduce(
    (total, lot) => total + lot.valueCents,
    0,
  );
  const machinery = state.machinery.machines.reduce(
    (total, machine) => total + machine.resaleValueCents,
    0,
  );
  const structures = state.structures.reduce(
    (total, structure) => total + structure.resaleValueCents,
    0,
  );
  const livestock = state.livestock.reduce(
    (total, herd) =>
      total + herd.valueCents + (herd.feedReserveValueCents ?? 0),
    0,
  );
  const apiary = state.apiary.reduce(
    (total, colony) => total + colony.valueCents,
    0,
  );
  const termLoanDebt = (state.finance.termLoans ?? []).reduce(
    (total, loan) => total + loan.balanceCents,
    0,
  );
  return assertSafeInteger(
    state.finance.cashCents +
      inventory +
      machinery +
      structures +
      livestock +
      apiary -
      state.finance.debtCents -
      termLoanDebt,
    'opening NAV',
  );
}
