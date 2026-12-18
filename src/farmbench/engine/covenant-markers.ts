/**
 * Covenant marker keys shared by credit, lender and the state invariants.
 *
 * This is a dependency-free leaf (the only import is a type) so marker
 * constants can be read during module initialization without observing a
 * partially initialized import cycle.
 */

import type { FarmState } from './state/types.ts';

/** Prefix marking an open covenant breach in programsState.applications. */
export const COVENANT_BREACH_PREFIX = 'covenant_breach_open:';

/** Prefix marking a recorded covenant waiver in programsState.applications. */
export const COVENANT_WAIVER_PREFIX = 'covenant_waiver:';

/** Prefix marking the lender cure deadline in programsState.applications. */
export const LENDER_CURE_BY_PREFIX = 'lender_cure_by:';

/** Prefix marking a recorded covenant default in programsState.applications. */
export const COVENANT_DEFAULT_PREFIX = 'covenant_default:';

/** Funds key watched by the published `capex_cap` covenant. */
export const COVENANT_CAPEX_FUNDS_KEY = 'capex_cents';

/** Application marker watched by the published `no_new_debt` covenant. */
export const COVENANT_NEW_DEBT_MARKER = 'new_debt_without_consent';

// @lat: [[tool-plumbing#Tool plumbing#Structure sale and build tools#sell_structure sale path]]
/** Application marker watched by the `no_collateral_sale_without_consent` covenant. */
export const COVENANT_COLLATERAL_SALE_MARKER =
  'collateral_sold_without_consent';

/** Year-and-cause key for one covenant input marker. */
export function covenantMarkerKey(marker: string, yearIndex: number): string {
  return `${marker}:${yearIndex}`;
}

/** True when a covenant input marker is recorded for a crop year. */
export function hasCovenantMarker(
  applications: readonly string[],
  marker: string,
  yearIndex: number,
): boolean {
  return applications.includes(covenantMarkerKey(marker, yearIndex));
}

/** Removes one covenant input marker for every recorded crop year. */
export function withoutCovenantMarker(
  state: FarmState,
  marker: string,
): FarmState {
  const applications = state.programsState?.applications ?? [];
  const kept = applications.filter(
    (entry) => entry !== marker && !entry.startsWith(`${marker}:`),
  );
  if (kept.length === applications.length) return state;
  return {
    ...state,
    programsState: {
      applications: kept,
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** Adds a covenant input marker for the current crop year without disturbing unrelated programs state. */
export function withCovenantMarker(
  state: FarmState,
  marker: string,
): FarmState {
  const applications = state.programsState?.applications ?? [];
  const key = covenantMarkerKey(marker, state.clock.yearIndex);
  if (applications.includes(key)) return state;
  return {
    ...state,
    programsState: {
      applications: [...applications, key],
      funds: state.programsState?.funds ?? {},
    },
  };
}
