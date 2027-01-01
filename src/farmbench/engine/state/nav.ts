/** Computes net asset value from farm assets, debt, and opening balance records. */
import { assertSafeInteger } from '../../core/money.ts';
import {
  canonicalNavBreakdown,
  computeDetailedNav,
  type DetailedNavBreakdown,
  type FarmOutcome,
  isBankrupt,
  type NavBreakdown,
  type NavBucketBasis,
  navBasisLabels,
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
  /**
   * True when `cents` carries the pooled shared-arena occupancy adjustment.
   * The live NAV mark includes that bounded deduction, while the scored
   * opening basis deliberately keeps the run-open mark unadjusted, so a
   * reader can tell the two surfaces apart instead of assuming one is stale.
   */
  readonly occupancyAdjusted: boolean;
}

/** Both valuation bases plus the policy-selected total for one state.
 *
 * Purpose: the single read-only NAV publisher every public surface
 * (`get_nav_breakdown`, `get_insolvency_status`, `get_observation`, the
 * dispatcher snapshot) calls, so a state cannot publish three different
 * totals. The pooled-occupancy adjustment is applied exactly once per basis
 * to the live mark; `scoreFarmRun` keeps the run-open mark unadjusted and
 * charges the occupancy fee at settlement, so the live mark can sit slightly
 * below the scored opening basis while the arena is occupied.
 */
export interface NavSnapshot {
  readonly basis: NavBasis;
  readonly holding: NavBreakdown;
  readonly forced: NavBreakdown;
  readonly holdingCents: number;
  readonly forcedCents: number;
  readonly totalCents: number;
  /** Non-negative holding-minus-forced gap, clamped for integer cents. */
  readonly haircutGapCents: number;
}

/** Computes both NAV bases and the selected total for one state. */
export function navSnapshot(
  state: FarmState,
  openingState: FarmState = state,
  outcome?: FarmOutcome,
): NavSnapshot {
  const holding = canonicalNavBreakdown(state, 'holding', openingState);
  const forced = canonicalNavBreakdown(state, 'forced', openingState);
  const basis: NavBasis =
    outcome === undefined
      ? isBankrupt(state)
        ? 'forced'
        : 'holding'
      : outcome === 'completed'
        ? 'holding'
        : 'forced';
  const totalCents = basis === 'holding' ? holding.total : forced.total;
  const haircutGapCents = Math.max(0, holding.total - forced.total);
  return {
    basis,
    holding,
    forced,
    holdingCents: assertSafeInteger(holding.total, 'holding NAV'),
    forcedCents: assertSafeInteger(forced.total, 'forced NAV'),
    totalCents: assertSafeInteger(totalCents, 'selected NAV'),
    haircutGapCents: assertSafeInteger(haircutGapCents, 'haircut gap'),
  };
}

/** Computes operating NAV (holding mark, never the forced-settlement basis) from the canonical score breakdown in */
export function openingNavCents(state: FarmState): number {
  return navFor(state, 'holding').cents;
}

// @lat: [[state-model#State model#NAV views]]
/** Computes one NAV basis for a state, labeling the result with its basis and per-bucket bases. */
export function navFor(state: FarmState, basis: NavBasis): NavValue {
  const snapshot = navSnapshot(state);
  const breakdown = basis === 'holding' ? snapshot.holding : snapshot.forced;
  return {
    cents: assertSafeInteger(breakdown.total, 'operating NAV'),
    basis,
    bucketBases: navBasisLabels(breakdown),
    occupancyAdjusted: (breakdown.npcCapacityAdjustmentCents ?? 0) !== 0,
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
export function detailedNavSync(
  state: FarmState,
  openingState?: FarmState,
): DetailedNavBreakdown {
  return computeDetailedNav(state, openingState);
}
