/** Night lifecycle openers: community fallout, financial lifecycles, disposal compounding.
 *
 * Purpose: the first three Night transforms, kept in closure order. Each is a
 * strict one-liner over its domain helper so the finance composer reads as the
 * ordered Night ledger it is.
 * Owner: engine/finance/. Sync: call order in ../finance-system.ts must match
 * the original closure order (community, lifecycles).
 */
import {
  applyCommunityComplaintEvents,
  resetFoodBankIntake,
} from '../community.ts';
import { advanceFinancialLifecycles } from '../financial-lifecycle.ts';
import { advanceDisposalCompounding } from '../livestock-husbandry.ts';
import type { FarmState } from '../state/types.ts';
import type { FinanceNightContext } from './night-context.ts';

// @lat: [[finance-night#Night finance internals#Lifecycle and structure wear]]
/** Applies community complaint events falling due on this Night. */
export function communityComplaintsNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  const withComplaints = applyCommunityComplaintEvents(state, ctx.clock);
  return {
    ...withComplaints,
    extendedSystems: {
      ...withComplaints.extendedSystems,
      foodBank: resetFoodBankIntake(withComplaints, ctx.clock),
    },
  };
}

/** Advances scheduled financial lifecycles (interest legs, maturities, expiries). */
export function financialLifecyclesNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  return advanceFinancialLifecycles(state, ctx.clock, {
    ...(ctx.ecosystemPrograms === undefined
      ? {}
      : { ecosystemPrograms: ctx.ecosystemPrograms }),
  }).state;
}

/** Advances T7 disposal compounding for this Night (realism-gated inside). */
export function disposalCompoundingNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  return advanceDisposalCompounding(state, ctx.clock, ctx.seed);
}
