import type { FarmState } from './state/types.ts';

export interface NavBreakdown {
  readonly cash: number;
  readonly inventory: number;
  readonly machinery: number;
  readonly structures: number;
  readonly livestock: number;
  readonly apiary: number;
  readonly debt: number;
  readonly total: number;
}

export type FarmOutcome =
  | 'completed'
  | 'bankrupt'
  | 'agent_failure'
  | 'provider_failure'
  | 'interrupted';

export interface FarmScoreBreakdown {
  readonly opening: NavBreakdown;
  readonly terminal: NavBreakdown;
  readonly profitCents: number;
  readonly profitable: boolean;
  readonly outcome: FarmOutcome;
}

/** Computes a simplified NAV from the current state (24 §5, simplified). */
export function computeNav(state: FarmState): NavBreakdown {
  const cash = state.finance.cashCents;
  const inventory =
    state.inventory.reduce((t, l) => t + l.valueCents, 0) +
    state.livestock.reduce(
      (total, herd) => total + (herd.feedReserveValueCents ?? 0),
      0,
    );
  const machinery = state.machinery.machines.reduce(
    (t, m) => t + Math.round(m.resaleValueCents * (m.condition / 100) * 0.9),
    0,
  );
  const structures = state.structures.reduce(
    (t, s) => t + Math.round(s.resaleValueCents * (s.condition / 100) * 0.6),
    0,
  );
  const livestock = state.livestock.reduce((t, h) => t + h.valueCents, 0);
  const apiary = state.apiary.reduce(
    (total, colony) => total + colony.valueCents,
    0,
  );
  const debt = state.finance.debtCents;
  const total =
    cash + inventory + machinery + structures + livestock + apiary - debt;
  return {
    cash,
    inventory,
    machinery,
    structures,
    livestock,
    apiary,
    debt,
    total,
  };
}

/** Checks bankruptcy: NAV below threshold or negative cash with no credit. */
export function isBankrupt(state: FarmState): boolean {
  return bankruptcyReason(state) !== null;
}

/** Computes forced-liquidation NAV using the bankruptcy haircuts in 24 §5.2. */
export function forcedLiquidationNav(state: FarmState): number {
  return forcedLiquidationBreakdown(state).total;
}

/** Scores a run using the same NAV components at opening and termination. */
export function scoreFarmRun(
  openingState: FarmState,
  terminalState: FarmState,
  outcome?: FarmOutcome,
): FarmScoreBreakdown {
  const resolvedOutcome =
    outcome ??
    (bankruptcyReason(terminalState) === null ? 'completed' : 'bankrupt');
  const opening = computeNav(openingState);
  const terminal =
    resolvedOutcome === 'bankrupt'
      ? forcedLiquidationBreakdown(terminalState)
      : computeNav(terminalState);
  const profitCents = terminal.total - opening.total;
  return {
    opening,
    terminal,
    profitCents,
    profitable: profitCents > 0,
    outcome: resolvedOutcome,
  };
}

function forcedLiquidationBreakdown(state: FarmState): NavBreakdown {
  const cash = state.finance.cashCents;
  const inventory =
    state.inventory.reduce(
      (total, lot) => total + Math.round(lot.valueCents * 0.85),
      0,
    ) +
    state.livestock.reduce(
      (total, herd) =>
        total + Math.round((herd.feedReserveValueCents ?? 0) * 0.85),
      0,
    );
  const machinery = state.machinery.machines.reduce(
    (total, machine) => total + Math.round(machine.resaleValueCents * 0.75),
    0,
  );
  const structures = state.structures.reduce(
    (total, structure) =>
      total +
      Math.round(
        structure.resaleValueCents * (structure.condition / 100) * 0.5,
      ),
    0,
  );
  const livestock = state.livestock.reduce(
    (total, herd) => total + Math.round(herd.valueCents * 0.85),
    0,
  );
  const apiary = state.apiary.reduce(
    (total, colony) => total + Math.round(colony.valueCents * 0.85),
    0,
  );
  const debt = state.finance.debtCents;
  const total =
    cash + inventory + machinery + structures + livestock + apiary - debt;
  return {
    cash,
    inventory,
    machinery,
    structures,
    livestock,
    apiary,
    debt,
    total,
  };
}

/** Returns the first applicable bankruptcy reason, or null when solvent. */
export function bankruptcyReason(state: FarmState): string | null {
  if ((state.finance.insolventDays ?? 0) >= 3) {
    return 'insolvent';
  }
  if (
    state.finance.cashCents < -200000 &&
    state.finance.debtCents >= state.finance.operatingLineCents &&
    (state.finance.negativeCashDays ?? 0) >= 5
  ) {
    return 'persistent_negative_cash';
  }
  return null;
}
