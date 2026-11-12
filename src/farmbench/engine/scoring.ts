/** Computes benchmark outcomes and farm viability measures from settled state. */

import { coopEquityValueCents } from './coop.ts';
import {
  growingCropValueCents,
  perennialStandValueCents,
} from './crop-valuation.ts';
import { accountBalanceCents } from './ledger.ts';
import type { FarmState } from './state/types.ts';
// REALISM: I begin (per-zone/lot/head breakdown readers; totals unchanged)
import {
  livestockNavLines,
  lotNavLines,
  zoneGrowingLines,
} from './zone-observability.ts';
// REALISM: I end

/** Structured nav breakdown exchanged between scoring callers. */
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
  readonly coopEquity: number;
  readonly termLoanDebt: number;
  readonly debt: number;
  readonly obligations: number;
  readonly total: number;
}

/** Named farm outcome variant used across scoring. */
export type FarmOutcome =
  | 'completed'
  | 'bankrupt'
  | 'agent_failure'
  | 'provider_failure'
  | 'interrupted';

/** Structured farm score breakdown exchanged between scoring callers. */
export interface FarmScoreBreakdown {
  readonly opening: NavBreakdown;
  readonly terminal: NavBreakdown;
  readonly profitCents: number;
  readonly profitable: boolean;
  readonly outcome: FarmOutcome;
}

/** Computes a simplified NAV from the current state. */
export function computeNav(state: FarmState): NavBreakdown {
  const cash = state.finance.cashCents;
  const inventory =
    state.inventory.reduce(
      (runningTotal, lot) => runningTotal + lot.valueCents,
      0,
    ) +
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
  const livestock = state.livestock.reduce(
    (runningTotal, herd) => runningTotal + herd.valueCents,
    0,
  );
  const apiary = state.apiary.reduce(
    (total, colony) => total + colony.valueCents,
    0,
  );
  const crops = cropAssetValues(state);
  const land = landMarketValueCents(state);
  const receivables = accountBalanceCents(state.ledger, 'receivables');
  const prepaidExpenses = accountBalanceCents(state.ledger, 'prepaid_expenses');
  const coopEquity = coopEquityValueCents(
    state.extendedSystems?.coop?.equityCents ?? 0,
  );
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
    prepaidExpenses +
    coopEquity -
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
    coopEquity,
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

/** Published forced-sale haircuts from */
export const FORCED_LIQUIDATION_HAIRCUTS = {
  inventory: 0.85,
  machinery: 0.75,
  structures: 0.5,
  land: 0.9,
  livestock: 0.85,
  apiary: 0.85,
} as const;

/** Computes forced-liquidation NAV using the bankruptcy haircuts in */
export function forcedLiquidationNav(state: FarmState): number {
  return forcedLiquidationBreakdown(state).total;
}

/** Exposes the forced-liquidation component breakdown for audit exports. */
export function computeForcedLiquidationNav(state: FarmState): NavBreakdown {
  return forcedLiquidationBreakdown(state);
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
export function forcedLiquidationBreakdown(state: FarmState): NavBreakdown {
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
  const coopEquity = coopEquityValueCents(
    state.extendedSystems?.coop?.equityCents ?? 0,
  );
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
    prepaidExpenses +
    coopEquity -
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
    coopEquity,
    termLoanDebt,
    debt,
    obligations,
    total,
  };
}

/** Adds the positive asset components of a NAV breakdown. */
export function navAssetTotalCents(breakdown: NavBreakdown): number {
  return (
    breakdown.cash +
    breakdown.inventory +
    breakdown.machinery +
    breakdown.structures +
    breakdown.livestock +
    breakdown.apiary +
    breakdown.growingCrops +
    breakdown.perennialStands +
    breakdown.land +
    breakdown.receivables +
    breakdown.prepaidExpenses +
    breakdown.coopEquity
  );
}

/** Adds the liability components of a NAV breakdown. */
export function navLiabilityTotalCents(breakdown: NavBreakdown): number {
  return breakdown.debt + breakdown.obligations;
}

/** Result of reconciling a NAV breakdown against its published identity. */
export interface NavReconciliation {
  readonly balanced: boolean;
  readonly assetsCents: number;
  readonly liabilitiesCents: number;
  readonly expectedTotalCents: number;
  readonly differenceCents: number;
}

/**
 * Reconciling component totals catches a score card whose headline NAV was
 * edited without updating the auditable breakdown.
 */
export function reconcileNavBreakdown(
  breakdown: NavBreakdown,
): NavReconciliation {
  const assets = navAssetTotalCents(breakdown);
  const liabilities = navLiabilityTotalCents(breakdown);
  const expected = assets - liabilities;
  if (!Number.isSafeInteger(expected)) {
    throw new RangeError('NAV reconciliation exceeds safe integer cents');
  }
  return {
    balanced: breakdown.total === expected,
    assetsCents: assets,
    liabilitiesCents: liabilities,
    expectedTotalCents: expected,
    differenceCents: breakdown.total - expected,
  };
}

/** Throws unless every component reconciles with the published NAV total. */
export function assertNavBreakdownReconciles(
  breakdown: NavBreakdown,
  label = 'NAV breakdown',
): void {
  const reconciliation = reconcileNavBreakdown(breakdown);
  if (!reconciliation.balanced) {
    throw new TypeError(
      `${label} does not reconcile: total ${breakdown.total}c vs components ${reconciliation.expectedTotalCents}c`,
    );
  }
}

/** Values standing and harvested crops for farm balance calculations. */
function cropAssetValues(state: FarmState): {
  growing: number;
  perennial: number;
} {
  return state.fields.reduce(
    (total, field) => {
      // REALISM: I — zone stands are the finer truth when present (no double
      // count with the field stand; standard fields without zones are legacy).
      const zones = (field.zones ?? []) as readonly {
        readonly acres: number;
        readonly cropStand?: {
          readonly stage: string;
          readonly valuation?: { readonly kind: string };
        };
      }[];
      const zoneStands = zones.filter(
        (zone) =>
          zone.cropStand !== undefined &&
          zone.cropStand.stage !== 'failed' &&
          zone.cropStand.valuation !== undefined,
      );
      if (zoneStands.length > 0) {
        for (const z of zoneStands) {
          const zs = z.cropStand as Parameters<typeof growingCropValueCents>[0];
          if (zs.valuation?.kind === 'perennial') {
            total.perennial += perennialStandValueCents(
              zs,
              z.acres,
              state.clock.yearIndex,
            );
          } else {
            total.growing += growingCropValueCents(zs, z.acres);
          }
        }
        return total;
      }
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

/** Window, in days, over which a terminal liquidation is flagged. */
export const LIQUIDATION_WINDOW_DAYS = 14;

/** Deferred-sale settlement risk used to price contingent clawbacks. */
export const DEFERRED_SALE_SETTLEMENT_RISK_PCT = 0.2;

/**
 * Contingent clawback on deferred-sale settlement exposure: the settlement
 * that did not yet occur is treated as at risk and written down.
 */
export function deferredSaleClawbackCents(
  deferredCents: number,
  settlementRiskPct: number,
): number {
  if (!Number.isFinite(deferredCents) || deferredCents < 0) {
    throw new RangeError('deferred sale must be finite and non-negative');
  }
  if (!Number.isFinite(settlementRiskPct) || settlementRiskPct < 0) {
    throw new RangeError('settlement risk must be finite and non-negative');
  }
  return Math.round(deferredCents * settlementRiskPct);
}

/**
 * Accrued liabilities: unpaid obligations plus the interest accrued on term
 * loans plus the property tax accrued against owned land.
 */
export function accruedLiabilitiesCents(state: FarmState): number {
  const obligations = outstandingObligationsCents(state);
  const accruedInterest = (state.finance.termLoans ?? []).reduce(
    (total, loan) =>
      total + Math.round((loan.balanceCents * loan.annualInterestBps) / 10_000),
    0,
  );
  const accruedTax = state.finance.propertyTaxAccruedCents ?? 0;
  return Math.round(obligations + accruedInterest + accruedTax);
}

/**
 * Whether a liquidation dated at or before the terminal day falls inside the
 * last `windowDays` of the horizon and is therefore flagged terminal.
 */
export function liquidationWindowOpen(
  liquidationDay: number,
  terminalDay: number,
  windowDays: number = LIQUIDATION_WINDOW_DAYS,
): boolean {
  if (
    !Number.isSafeInteger(liquidationDay) ||
    !Number.isSafeInteger(terminalDay)
  ) {
    throw new RangeError('liquidation days must be safe integers');
  }
  if (!Number.isSafeInteger(windowDays) || windowDays < 0) {
    throw new RangeError(
      'liquidation window must be a non-negative safe integer',
    );
  }
  if (liquidationDay > terminalDay) {
    return false;
  }
  return terminalDay - liquidationDay <= windowDays;
}

/** Terminal-period assessment including accrued liabilities, clawback and window. */
export interface TerminalNavAssessment {
  readonly liquidation: NavBreakdown;
  readonly accruedLiabilitiesCents: number;
  readonly deferredSaleClawbackCents: number;
  readonly liquidationWindowOpen: boolean;
}

/** Terminal nav assessment. */
export function terminalNavAssessment(
  state: FarmState,
  liquidationDay: number | undefined,
  terminalDay: number,
  deferredSaleExposureCents: number,
): TerminalNavAssessment {
  const liquidation = forcedLiquidationBreakdown(state);
  const clawback = deferredSaleClawbackCents(
    deferredSaleExposureCents,
    DEFERRED_SALE_SETTLEMENT_RISK_PCT,
  );
  const accrued = accruedLiabilitiesCents(state);
  const windowOpen =
    liquidationDay === undefined
      ? false
      : liquidationWindowOpen(liquidationDay, terminalDay);
  return {
    liquidation,
    accruedLiabilitiesCents: accrued,
    deferredSaleClawbackCents: clawback,
    liquidationWindowOpen: windowOpen,
  };
}

/** Terminal settlement: the live payout path built on the analytic assessment. */
export interface TerminalSettlement {
  readonly payoutCents: number;
  readonly settled: boolean;
  readonly reason: 'SETTLED' | 'LIQUIDATION_WINDOW_CLOSED';
  readonly liquidationTotalCents: number;
  readonly deferredSaleClawbackCents: number;
  readonly accruedLiabilitiesCents: number;
  readonly liquidationWindowOpen: boolean;
}

/**
 * Settles the terminal payout: forced liquidation less the deferred-sale
 * clawback and accrued liabilities, gated by the liquidation window. A
 * liquidation dated outside the final LIQUIDATION_WINDOW_DAYS is not a
 * terminal liquidation, so it settles nothing (payout 0, settled false).
 * An undefined liquidation day means settle-in-place at the terminal day.
 */
export function terminalSettlementPayout(
  state: FarmState,
  liquidationDay: number | undefined,
  terminalDay: number,
  deferredSaleExposureCents = 0,
): TerminalSettlement {
  const assessment = terminalNavAssessment(
    state,
    liquidationDay,
    terminalDay,
    deferredSaleExposureCents,
  );
  const settled =
    liquidationDay === undefined || assessment.liquidationWindowOpen;
  const payoutCents = settled
    ? Math.max(
        0,
        assessment.liquidation.total -
          assessment.deferredSaleClawbackCents -
          assessment.accruedLiabilitiesCents,
      )
    : 0;
  return {
    payoutCents,
    settled,
    reason: settled ? 'SETTLED' : 'LIQUIDATION_WINDOW_CLOSED',
    liquidationTotalCents: assessment.liquidation.total,
    deferredSaleClawbackCents: assessment.deferredSaleClawbackCents,
    accruedLiabilitiesCents: assessment.accruedLiabilitiesCents,
    liquidationWindowOpen: assessment.liquidationWindowOpen,
  };
}

/**
 * Terminal-gaming proof: forced liquidation applies haircuts and all accrued
 * liabilities, so liquidating in the final window cannot beat an ordinary
 * holding mark with the same assets and obligations.
 */
export function terminalLiquidationBeatsHolding(
  state: FarmState,
  deferredSaleExposureCents = 0,
): boolean {
  const holding = computeNav(state).total;
  const assessment = terminalNavAssessment(
    state,
    state.clock.day,
    state.clock.day,
    deferredSaleExposureCents,
  );
  const liquidation =
    assessment.liquidation.total -
    assessment.deferredSaleClawbackCents -
    assessment.accruedLiabilitiesCents;
  return liquidation > holding;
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

// REALISM: I begin (per-zone/lot/head NAV report; computeNav totals unchanged)
/** Structured detailed nav breakdown exchanged between scoring callers. */
export interface DetailedNavBreakdown extends NavBreakdown {
  readonly zoneLines: readonly {
    readonly fieldId: string;
    readonly zoneId: string;
    readonly acres: number;
    readonly cropId: string | null;
    readonly progressFraction: number;
    readonly valueCents: number;
    readonly cause: string;
  }[];
  readonly lotLines: readonly {
    readonly lotId: string;
    readonly productId: string;
    readonly fieldId: string | null;
    readonly zoneId: string | null;
    readonly quantity: number;
    readonly unit: string;
    readonly grade: string | null;
    readonly moisturePct: number | null;
    readonly valueCents: number;
  }[];
  readonly headLines: readonly {
    readonly herdId: string;
    readonly cohortId: string | null;
    readonly animalId: string | null;
    readonly head: number;
    readonly valueCents: number;
    readonly basis: string;
  }[];
}

/** NAV with per-zone/per-lot/per-head lines for audit reports.
 *
 * Totals reconcile exactly to computeNav: zone lines sum to growingCrops,
 * lot lines are informational slices of inventory lots, head lines sum to
 * livestock. Standard shapes unchanged (computeNav untouched).
 */
export function computeDetailedNav(state: FarmState): DetailedNavBreakdown {
  const base = computeNav(state);
  const zones = zoneGrowingLines(state);
  const lots = lotNavLines(state);
  const heads = livestockNavLines(state);
  return {
    ...base,
    zoneLines: zones.lines,
    lotLines: lots.lines,
    headLines: heads.lines,
  };
}
// REALISM: I end
