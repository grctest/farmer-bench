/** Computes net asset value from farm assets, debt, and opening balance records. */
import { assertSafeInteger } from '../../core/money.ts';
import { computeNav } from '../scoring.ts';
import type { FarmState } from './types.ts';

/** Computes operating NAV from the canonical score breakdown in 24 §5. */
export function openingNavCents(state: FarmState): number {
  return assertSafeInteger(computeNav(state).total, 'operating NAV');
}
