/** Computes net asset value from farm assets, debt, and opening balance records. */
import { assertSafeInteger } from '../../core/money.ts';
import {
  computeDetailedNav,
  computeNav,
  type DetailedNavBreakdown,
  type FarmOutcome,
  forcedLiquidationBreakdown,
  type NavBreakdown,
  type NavBucketBasis,
  navBasisLabels,
  npcCapacityNavAdjustmentCents,
  scoreFarmRun,
} from '../scoring.ts';
import type { FarmState } from './types.ts';

/** Named NAV basis variant used across nav callers. */
export type NavBasis = 'holding' | 'forced';

/** Structured NAV value exchanged between nav callers. */
export interface NavValue {
  readonly cents: number;
  readonly basis: NavBasis;
  /** Per-bucket valuation basis behind cents (B020): basis, resale or par. */
  readonly bucketBases: Readonly<Record<string, NavBucketBasis>>;
}

/** Computes operating NAV (holding mark, never the forced-settlement basis) from the canonical score breakdown in */
export function openingNavCents(state: FarmState): number {
  return navFor(state, 'holding').cents;
}

// @lat: [[state-model#State model#NAV views]]
/** Computes one NAV basis for a state, labeling the result with its basis and per-bucket bases. */
export function navFor(state: FarmState, basis: NavBasis): NavValue {
  const raw =
    basis === 'holding' ? computeNav(state) : forcedLiquidationBreakdown(state);
  const adjustment = npcCapacityNavAdjustmentCents(state, raw.total);
  const breakdown: NavBreakdown =
    adjustment === 0
      ? raw
      : {
          ...raw,
          npcCapacityAdjustmentCents: adjustment,
          total: raw.total + adjustment,
        };
  return {
    cents: assertSafeInteger(breakdown.total, 'operating NAV'),
    basis,
    bucketBases: navBasisLabels(breakdown),
  };
}

/** Structured nav valuation exchanged between nav callers. */
export interface NavValuation {
  readonly openingCents: number;
  readonly terminalCents: number;
  readonly terminalBasis: NavBasis;
  readonly profitCents: number;
  readonly profitable: boolean;
  readonly outcome: FarmOutcome;
}

/** Scores opening and terminal NAV with identical components and bankruptcy rules. */
export function assessNavAcrossStates(
  openingState: FarmState,
  terminalState: FarmState,
  outcome: FarmOutcome = 'completed',
): NavValuation {
  const score = scoreFarmRun(openingState, terminalState, outcome);
  return {
    openingCents: assertSafeInteger(score.opening.total, 'opening NAV'),
    terminalCents: assertSafeInteger(score.terminal.total, 'terminal NAV'),
    terminalBasis: score.outcome === 'completed' ? 'holding' : 'forced',
    profitCents: assertSafeInteger(score.profitCents, 'NAV profit'),
    profitable: score.profitable,
    outcome: score.outcome,
  };
}

/** Reports terminal NAV from one state, honouring an explicit forced outcome. */
export function terminalNavCents(
  state: FarmState,
  outcome: FarmOutcome = 'completed',
): number {
  return assessNavAcrossStates(state, state, outcome).terminalCents;
}

export type { DetailedNavBreakdown };
/** Computes the detailed per-zone/lot/head NAV breakdown with reconciled totals.
 *
 * Delegates to computeDetailedNav (scoring.ts), whose zone/lot/head readers
 * live in zone-observability.ts.
 */
export function detailedNavSync(state: FarmState): DetailedNavBreakdown {
  return computeDetailedNav(state);
}
