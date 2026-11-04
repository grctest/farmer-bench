import type { FarmState } from './state/types.ts';

export interface NavBreakdown {
  readonly cash: number;
  readonly inventory: number;
  readonly machinery: number;
  readonly structures: number;
  readonly livestock: number;
  readonly total: number;
}

/** Computes a simplified NAV from the current state (24 §5, simplified). */
export function computeNav(state: FarmState): NavBreakdown {
  const cash = state.finance.cashCents;
  const inventory = state.inventory.reduce((t, l) => t + l.valueCents, 0);
  const machinery = state.machinery.machines.reduce(
    (t, m) => t + Math.round(m.resaleValueCents * (m.condition / 100) * 0.9),
    0,
  );
  const structures = state.structures.reduce(
    (t, s) => t + Math.round(s.resaleValueCents * (s.condition / 100) * 0.6),
    0,
  );
  const livestock = state.livestock.reduce((t, h) => t + h.valueCents, 0);
  const total =
    cash +
    inventory +
    machinery +
    structures +
    livestock -
    state.finance.debtCents;
  return { cash, inventory, machinery, structures, livestock, total };
}

/** Checks bankruptcy: NAV below threshold or negative cash with no credit. */
export function isBankrupt(state: FarmState): boolean {
  const nav = computeNav(state);
  return (
    nav.total < 0 ||
    (state.finance.cashCents < 0 &&
      state.finance.debtCents >= state.finance.operatingLineCents)
  );
}
