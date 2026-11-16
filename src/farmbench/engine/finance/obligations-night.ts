/** Night obligations subsystem: rents, property tax, and upkeep reserves.
 *
 * Purpose: the mandatory-payment legs that can seed the Night
 * payment-failure candidate (lease rent, property tax) plus the upkeep
 * reserve and the realism-gated deferred-upkeep accrual.
 * Owner: engine/finance/. Sync: lease rent ninth, machinery leases sixteenth,
 * property tax seventeenth, upkeep eighteenth in the Night order.
 */
import { applyEffects } from '../effects.ts';
import { applyUpkeepDeferredAccrual } from '../finance-upkeep.ts';
import { applyPropertyTax } from '../property-tax.ts';
import type { FarmState } from '../state/types.ts';
import { postUpkeepTimeWeightedAccrual, upkeepReserve } from '../upkeep.ts';
import type { FinanceNightContext } from './night-context.ts';

/** Calculates the unpaid portion of a scheduled debt payment. */
function paymentShortfallCents(state: FarmState, amountCents: number): number {
  const availableCreditCents = Math.max(
    0,
    state.finance.operatingLineCents - state.finance.debtCents,
  );
  return Math.max(
    0,
    amountCents - state.finance.cashCents - availableCreditCents,
  );
}

// @lat: [[finance-night#Night finance internals#Tax and obligations]]
/** Posts lease rent installments on the two canonical payment days. */
export function leaseRentNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Lease rent installments on the two canonical payment days.
  const clock = ctx.clock;
  let next = state;
  const agreements = next.leases?.agreements ?? [];
  for (const agreement of agreements) {
    if (agreement.terminated) {
      continue;
    }
    if (clock.day === 1 || clock.day === 215) {
      const amount =
        clock.day === 1 ? agreement.installments[0] : agreement.installments[1];
      const shortfallCents = paymentShortfallCents(next, amount);
      if (shortfallCents > 0 && ctx.paymentFailureCandidate === undefined) {
        ctx.paymentFailureCandidate = {
          kind: 'lease_rent',
          yearIndex: clock.yearIndex,
          day: clock.day,
          amountCents: amount,
          shortfallCents,
        };
      }
      next = applyEffects(
        next,
        [
          {
            type: 'post',
            memo: `Lease rent ${agreement.leaseId}`,
            entries: [
              {
                accountId: 'rent',
                direction: 'debit',
                amountCents: amount,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: amount,
              },
            ],
          },
        ],
        clock,
      );
    }
  }
  return next;
}

/** Settles equipment lease payments due today (kind 'lease_payment'). */
export function machineryLeaseNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Machinery lease payments due today (kind 'lease_payment').
  const clock = ctx.clock;
  let next = state;
  const dueLease = next.scheduled.filter(
    (item) =>
      item.kind === 'lease_payment' &&
      item.dueYearIndex === clock.yearIndex &&
      item.dueDay === clock.day &&
      item.amountCents !== null,
  );
  for (const item of dueLease) {
    const amount = item.amountCents ?? 0;
    if (amount > 0) {
      next = applyEffects(
        next,
        [
          {
            type: 'post',
            memo: `Equipment lease ${item.productId ?? ''} (${item.id})`,
            entries: [
              {
                accountId: 'rent',
                direction: 'debit',
                amountCents: amount,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: amount,
              },
            ],
          },
        ],
        clock,
      );
    }
    next = {
      ...next,
      scheduled: next.scheduled.filter(
        (scheduledItem) => scheduledItem.id !== item.id,
      ),
    };
  }
  return next;
}

/** Applies owned-land property tax and records tax shortfalls for failure. */
export function propertyTaxNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  const clock = ctx.clock;
  let next = state;
  const propertyTax = applyPropertyTax(next, clock);
  next = propertyTax.state;
  if (propertyTax.accruedCents > 0 || propertyTax.paymentDueCents > 0) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-PROPERTY-TAX-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code:
            propertyTax.paymentDueCents > 0
              ? 'PROPERTY_TAX_INSTALLMENT_DUE'
              : 'PROPERTY_TAX_ACCRUED',
          message:
            propertyTax.paymentDueCents > 0
              ? `Owned-land property tax installment due: ${propertyTax.paymentDueCents} cents`
              : `Owned-land property tax accrued: ${propertyTax.accruedCents} cents`,
        },
      ],
    };
  }
  if (
    propertyTax.paymentShortfallCents > 0 &&
    ctx.paymentFailureCandidate === undefined
  ) {
    ctx.paymentFailureCandidate = {
      kind: 'property_tax',
      yearIndex: clock.yearIndex,
      day: clock.day,
      amountCents: propertyTax.paymentDueCents,
      shortfallCents: propertyTax.paymentShortfallCents,
    };
  }
  return next;
}

/** Posts the upkeep reserve and the realism-gated deferred-upkeep accrual. */
export function upkeepReserveNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Upkeep reserve posting.
  const clock = ctx.clock;
  let next = state;
  const assetValueCents =
    next.machinery.machines.reduce(
      (runningTotal, machine) => runningTotal + machine.resaleValueCents,
      0,
    ) +
    next.structures.reduce(
      (runningTotal, structure) => runningTotal + structure.resaleValueCents,
      0,
    );
  const upkeep = upkeepReserve(assetValueCents, 0.05 / 365, false);
  if (upkeep.reserveCents > 0) {
    next = applyEffects(
      next,
      [
        {
          type: 'post',
          memo: 'Upkeep reserve',
          entries: [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: upkeep.reserveCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: upkeep.reserveCents,
            },
          ],
        },
      ],
      clock,
    );
  }

  // T8 Night wiring (realism_v1 only): deferred-upkeep accrual.
  // Standard never reaches this branch, so the reserve above stays
  // byte-identical. Realism accrues 100c per debt point per week
  // (the deferralTradeoff weekly rate), prorated daily, as an observer
  // posting plus an accrual notice.
  if (next.runConfig?.rulesetId === 'realism_v1') {
    next = applyUpkeepDeferredAccrual(next, clock);
    // Realism-only: book the incremental time-weighted deferred-debt top-up via the upkeep helper.
    next = postUpkeepTimeWeightedAccrual(next, clock);
  }
  return next;
}
