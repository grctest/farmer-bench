/** Night lifecycle openers: community fallout, financial lifecycles, disposal
 * compounding. Call order must match the closure order (community, then
 * lifecycles); each is a strict one-liner over its domain helper. */
import {
  applyCommunityComplaintEvents,
  applyOverdueEquipmentLoanEvents,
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
  const withLoanSweep = applyOverdueEquipmentLoanEvents(
    withComplaints,
    ctx.clock,
  );
  return {
    ...withLoanSweep,
    extendedSystems: {
      ...withLoanSweep.extendedSystems,
      foodBank: resetFoodBankIntake(withLoanSweep, ctx.clock),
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
    ...(ctx.landAuctions === undefined
      ? {}
      : { landAuctions: ctx.landAuctions }),
  }).state;
}

/**
 * Advances T7 disposal compounding for this Night. Runs by default in every
 * ruleset; `extendedSystems.enableDisposalCompounding === false` is the only
 * opt-out.
 */
export function disposalCompoundingNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  return advanceDisposalCompounding(state, ctx.clock, ctx.seed);
}
