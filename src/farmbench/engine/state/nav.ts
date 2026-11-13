/** Computes net asset value from farm assets, debt, and opening balance records. */
import { assertSafeInteger } from '../../core/money.ts';
import {
  computeDetailedNav,
  computeNav,
  type DetailedNavBreakdown,
  type FarmOutcome,
  scoreFarmRun,
} from '../scoring.ts';
import type { FarmState } from './types.ts';

/** Computes operating NAV (holding mark, never the forced-settlement basis) from the canonical score breakdown in */
export function openingNavCents(state: FarmState): number {
  return assertSafeInteger(computeNav(state).total, 'operating NAV');
}

/** Structured nav valuation exchanged between nav callers. */
export interface NavValuation {
  readonly openingCents: number;
  readonly terminalCents: number;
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
