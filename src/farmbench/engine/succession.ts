/** Succession planning, automatic key-person triggers and ownership transfer. */

import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { adjustReputation } from './reputation.ts';
import type { FarmState } from './state/types.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly successionPlan?: SuccessionPlanState;
  }
}

/** Filed but not yet executed succession plan. */
export interface SuccessionPlanState {
  readonly successorId: string;
  readonly planKind: 'retirement' | 'illness' | 'death';
  readonly estateCostCents: number;
  readonly plannedYearIndex: number;
  readonly plannedDay: number;
  readonly executed: boolean;
}

/** Nights an owner injury must persist before an illness succession is filed. */
export const SUCCESSION_AUTO_TRIGGER_NIGHTS = 30;

/** Default provisional estate liquidity cost when none is supplied. */
export const DEFAULT_ESTATE_COST_CENTS = 250_000;

/** Validates a succession plan kind. */
export function isSuccessionKind(
  value: string,
): value is SuccessionPlanState['planKind'] {
  return value === 'retirement' || value === 'illness' || value === 'death';
}

/** Files a succession plan, posting estate liquidity and lender continuity standing. */
export function planSuccession(
  state: FarmState,
  input: {
    readonly successorId: string;
    readonly planKind: SuccessionPlanState['planKind'];
    readonly estateCostCents: number;
  },
): FarmState {
  if (state.extendedSystems?.successionPlan !== undefined) {
    throw new RangeError('a succession plan is already on file');
  }
  if (
    !Number.isSafeInteger(input.estateCostCents) ||
    input.estateCostCents < 0
  ) {
    throw new RangeError('estate cost must be non-negative whole cents');
  }
  if (state.finance.cashCents < input.estateCostCents) {
    throw new RangeError('insufficient cash for estate liquidity');
  }
  const ledger =
    input.estateCostCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Succession plan ${input.planKind}`,
          [
            {
              accountId: 'professional_fees',
              direction: 'debit',
              amountCents: input.estateCostCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: input.estateCostCents,
            },
          ],
        )
      : state.ledger;
  const plan: SuccessionPlanState = {
    successorId: input.successorId,
    planKind: input.planKind,
    estateCostCents: input.estateCostCents,
    plannedYearIndex: state.clock.yearIndex,
    plannedDay: state.clock.day,
    executed: false,
  };
  let next: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: { ...state.extendedSystems, successionPlan: plan },
    notices: [
      ...state.notices,
      {
        id: `NOTICE-SUCCESSION-${state.clock.yearIndex}-${state.clock.day}`,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: 'SUCCESSION_PLANNED',
        message: `${plan.planKind} succession plan named ${plan.successorId}; estate liquidity ${plan.estateCostCents}c`,
      },
    ],
  };
  next = adjustReputation(next, 'lender', 5, 'succession plan filed');
  return next;
}

/** Executes a filed plan; transfers managed parcels, obligations and lease rights. */
export function transferOwnership(
  state: FarmState,
  input: {
    readonly successorId: string;
    readonly planKind: SuccessionPlanState['planKind'];
  },
): FarmState {
  const plan = state.extendedSystems?.successionPlan;
  if (plan === undefined) throw new RangeError('no succession plan is on file');
  if (plan.executed) throw new RangeError('succession plan already executed');
  if (plan.successorId !== input.successorId) {
    throw new RangeError('successor does not match the filed plan');
  }
  if (plan.planKind !== input.planKind) {
    throw new RangeError('plan kind does not match the filed plan');
  }
  const transferredParcelIds = state.land.parcels.map(
    (parcel) => parcel.parcelId,
  );
  const transferredObligationIds = state.obligations.map(
    (obligation) => obligation.id,
  );
  const transferredLeaseIds = (state.leases?.agreements ?? []).map(
    (lease) => lease.leaseId,
  );
  return {
    ...state,
    succession: {
      successorId: input.successorId,
      planKind: input.planKind,
      transferredParcelIds,
      transferredObligationIds,
      transferredLeaseIds,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      estateCostCents: plan.estateCostCents,
    },
    extendedSystems: {
      ...state.extendedSystems,
      successionPlan: { ...plan, executed: true },
    },
    notices: [
      ...state.notices,
      {
        id: `NOTICE-OWNERSHIP-TRANSFER-${state.clock.yearIndex}-${state.clock.day}`,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: 'OWNERSHIP_TRANSFERRED',
        message: `Operational control of ${transferredParcelIds.length} parcel(s), ${transferredObligationIds.length} obligation(s) and ${transferredLeaseIds.length} lease(s) transferred to ${input.successorId}`,
      },
    ],
  };
}

/** Files an illness succession automatically after a prolonged owner injury. */
export function advanceSuccessionNight(
  state: FarmState,
  _clock: SimClock,
): FarmState {
  if (
    state.extendedSystems?.successionPlan !== undefined ||
    state.succession !== undefined
  ) {
    return state;
  }
  const injury = state.extendedSystems?.ownerInjury;
  if (
    injury === undefined ||
    !injury.unavailable ||
    injury.waitingDays !== SUCCESSION_AUTO_TRIGGER_NIGHTS ||
    state.finance.cashCents < DEFAULT_ESTATE_COST_CENTS
  ) {
    return state;
  }
  return planSuccession(state, {
    successorId: 'family-successor',
    planKind: 'illness',
    estateCostCents: DEFAULT_ESTATE_COST_CENTS,
  });
}

/** Validates succession seams. */
export function assertSuccessionState(state: FarmState): void {
  const plan = state.extendedSystems?.successionPlan;
  if (plan !== undefined) {
    if (plan.successorId.length === 0)
      throw new TypeError('succession successor is blank');
    if (!isSuccessionKind(plan.planKind))
      throw new TypeError('succession plan kind is invalid');
    if (
      !Number.isSafeInteger(plan.estateCostCents) ||
      plan.estateCostCents < 0
    ) {
      throw new TypeError('succession estate cost is invalid');
    }
    if (typeof plan.executed !== 'boolean')
      throw new TypeError('succession executed flag is invalid');
  }
}
