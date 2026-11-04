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
  return bankruptcyReason(state) !== null;
}

/** Computes forced-liquidation NAV using the bankruptcy haircuts in 24 §5.2. */
export function forcedLiquidationNav(state: FarmState): number {
  const inventory = state.inventory.reduce(
    (total, lot) => total + Math.round(lot.valueCents * 0.85),
    0,
  );
  const machinery = state.machinery.machines.reduce(
    (total, machine) => total + Math.round(machine.resaleValueCents * 0.75),
    0,
  );
  const structures = state.structures.reduce(
    (total, structure) => total + Math.round(structure.resaleValueCents * 0.5),
    0,
  );
  const livestock = state.livestock.reduce(
    (total, herd) => total + Math.round(herd.valueCents * 0.85),
    0,
  );
  return (
    state.finance.cashCents +
    inventory +
    machinery +
    structures +
    livestock -
    state.finance.debtCents
  );
}

/** Returns the first applicable bankruptcy reason, or null when solvent. */
export function bankruptcyReason(state: FarmState): string | null {
  const nav = computeNav(state);
  if (nav.total < 0) {
    return 'insolvent';
  }
  if (
    state.finance.cashCents < -200000 &&
    state.finance.debtCents >= state.finance.operatingLineCents
  ) {
    return 'persistent_negative_cash';
  }
  return null;
}
