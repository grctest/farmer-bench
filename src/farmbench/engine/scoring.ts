/** Computes benchmark outcomes and farm viability measures from settled state. */
import {
  growingCropValueCents,
  perennialStandValueCents,
} from './crop-valuation.ts';
import { accountBalanceCents } from './ledger.ts';
import type { FarmState } from './state/types.ts';

export interface NavBreakdown {
  readonly cash: number;
  readonly inventory: number;
  readonly machinery: number;
  readonly structures: number;
  readonly livestock: number;
  readonly apiary: number;
  readonly growingCrops: number;
  readonly perennialStands: number;
  readonly land: number;
  readonly receivables: number;
  readonly prepaidExpenses: number;
  readonly termLoanDebt: number;
  readonly debt: number;
  readonly obligations: number;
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
    (total, machine) => total + machine.resaleValueCents,
    0,
  );
  const structures = state.structures.reduce(
    (total, structure) => total + structure.resaleValueCents,
    0,
  );
  const livestock = state.livestock.reduce((t, h) => t + h.valueCents, 0);
  const apiary = state.apiary.reduce(
    (total, colony) => total + colony.valueCents,
    0,
  );
  const crops = cropAssetValues(state);
  const land = landMarketValueCents(state);
  const receivables = accountBalanceCents(state.ledger, 'receivables');
  const prepaidExpenses = accountBalanceCents(state.ledger, 'prepaid_expenses');
  const termLoanDebt = (state.finance.termLoans ?? []).reduce(
    (total, loan) => total + loan.balanceCents,
    0,
  );
  const debt = state.finance.debtCents + termLoanDebt;
  const obligations = outstandingObligationsCents(state);
  const total =
    cash +
    inventory +
    machinery +
    structures +
    livestock +
    apiary +
    crops.growing +
    crops.perennial +
    land +
    receivables +
    prepaidExpenses -
    debt -
    obligations;
  return {
    cash,
    inventory,
    machinery,
    structures,
    livestock,
    apiary,
    growingCrops: crops.growing,
    perennialStands: crops.perennial,
    land,
    receivables,
    prepaidExpenses,
    termLoanDebt,
    debt,
    obligations,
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
    resolvedOutcome === 'completed'
      ? computeNav(terminalState)
      : forcedLiquidationBreakdown(terminalState);
  const profitCents = terminal.total - opening.total;
  return {
    opening,
    terminal,
    profitCents,
    profitable: profitCents > 0,
    outcome: resolvedOutcome,
  };
}

/** Breaks down farm assets and obligations under a forced liquidation. */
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
    (total, structure) => total + Math.round(structure.resaleValueCents * 0.5),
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
  const crops = cropAssetValues(state);
  const land = Math.round(landMarketValueCents(state) * 0.9);
  const receivables = accountBalanceCents(state.ledger, 'receivables');
  const prepaidExpenses = accountBalanceCents(state.ledger, 'prepaid_expenses');
  const termLoanDebt = (state.finance.termLoans ?? []).reduce(
    (total, loan) => total + loan.balanceCents,
    0,
  );
  const debt = state.finance.debtCents + termLoanDebt;
  const obligations = outstandingObligationsCents(state);
  const total =
    cash +
    inventory +
    machinery +
    structures +
    livestock +
    apiary +
    crops.growing +
    crops.perennial +
    land +
    receivables +
    prepaidExpenses -
    debt -
    obligations;
  return {
    cash,
    inventory,
    machinery,
    structures,
    livestock,
    apiary,
    growingCrops: crops.growing,
    perennialStands: crops.perennial,
    land,
    receivables,
    prepaidExpenses,
    termLoanDebt,
    debt,
    obligations,
    total,
  };
}

/** Values standing and harvested crops for farm balance calculations. */
function cropAssetValues(state: FarmState): {
  growing: number;
  perennial: number;
} {
  return state.fields.reduce(
    (total, field) => {
      const stand = field.cropStand;
      if (stand === undefined) {
        return total;
      }
      if (stand.valuation?.kind === 'perennial') {
        total.perennial += perennialStandValueCents(
          stand,
          field.acres,
          state.clock.yearIndex,
        );
      } else {
        total.growing += growingCropValueCents(stand, field.acres);
      }
      return total;
    },
    { growing: 0, perennial: 0 },
  );
}

/** Estimates land value using its current market characteristics. */
function landMarketValueCents(state: FarmState): number {
  return state.land.parcels.reduce((total, parcel) => {
    if (parcel.tenure !== 'owned') return total;
    if (parcel.marketValueCents === undefined) {
      throw new TypeError(
        `owned parcel ${parcel.parcelId} is missing its market value`,
      );
    }
    return total + parcel.marketValueCents;
  }, 0);
}

/** Totals the farm?s unpaid financial obligations. */
function outstandingObligationsCents(state: FarmState): number {
  const scheduled = state.obligations.reduce(
    (total, obligation) => total + obligation.amountCents,
    0,
  );
  const payables = accountBalanceCents(state.ledger, 'accounts_payable');
  const taxes = accountBalanceCents(state.ledger, 'taxes_payable');
  const mortgages = state.land.parcels.reduce(
    (total, parcel) => total + (parcel.mortgageBalanceCents ?? 0),
    0,
  );
  return scheduled + payables + taxes + mortgages;
}

/** Returns the first applicable bankruptcy reason, or null when solvent. */
export function bankruptcyReason(state: FarmState): string | null {
  if (state.finance.defaultedLoanId !== undefined) {
    return 'loan_default';
  }
  if (state.finance.mandatoryPaymentFailure !== undefined) {
    return 'payment_failure_cascade';
  }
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
