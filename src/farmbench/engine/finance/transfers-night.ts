/** Night transfers subsystem: patronage, theft, grants, and CRP rental.
 *
 * Purpose: the once-in-a-while cash/equity legs — cooperative patronage,
 * theft losses, cost-share grant receipts, and CRP annual rental (with breach
 * handling). Owner: engine/finance/. Sync: patronage tenth, theft eleventh,
 * grants twelfth, CRP fifteenth in the Night order.
 */

import {
  CALIBRATED_PROGRAMS,
  CRP_PAYMENT_DAY,
  crpAnnualPaymentCents,
} from '../calibrated-finance.ts';
import { PATRONAGE_CASH_PCT, patronageSplitCents } from '../coop.ts';
import { coopPatronageCents } from '../coop-system.ts';
import { applyEffects } from '../effects.ts';
import { theftDeterrenceFactor } from '../farm-security.ts';
import { applyLeaseClawback } from '../lease-engine.ts';
import { accountBalanceCents } from '../ledger.ts';
import type { FarmState } from '../state/types.ts';
import type { FinanceNightContext } from './night-context.ts';
import { postUncoveredObligation } from './obligations-night.ts';

// @lat: [[finance-night#Night finance internals#Transfers and compliance]]
/**
 * Taxable income including cooperative patronage cash. `coop_patronage` is an
 * income account, so a distribution is taxable when received; tax measurement
 * should delegate to this list rather than maintain a shorter one.
 */
export function taxableIncomeIncludingPatronageCents(state: FarmState): number {
  const incomeAccounts = [
    'crop_sales',
    'livestock_sales',
    'other_income',
    'gov_payments',
    'custom_work',
    'coop_patronage',
  ];
  return Math.max(
    0,
    incomeAccounts.reduce(
      (total, account) => total + accountBalanceCents(state.ledger, account),
      0,
    ),
  );
}

/** Settles cooperative patronage once per crop year. */
export function patronageNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Cooperative patronage: a member receives one cash/equity split per crop
  // year on co-op-delivered bushels that have not already been patronized at
  // delivery. Delivered volume is the sole authority; generic elevator sales
  // never earn co-op patronage and cannot be credited twice.
  const clock = ctx.clock;
  let next = state;
  if (clock.day === 365 && next.extendedSystems?.coop !== undefined) {
    const coop = next.extendedSystems.coop;
    if (coop.lastPatronageYearIndex !== clock.yearIndex) {
      const eligibleBushels = Math.max(
        0,
        (coop.deliveredBushels ?? 0) - (coop.patronizedBushels ?? 0),
      );
      const totalPatronage = coopPatronageCents(eligibleBushels);
      if (totalPatronage > 0) {
        const split = patronageSplitCents(totalPatronage, PATRONAGE_CASH_PCT);
        next = {
          ...next,
          extendedSystems: {
            ...next.extendedSystems,
            coop: {
              ...coop,
              equityCents: coop.equityCents + split.equityCents,
              cashPatronageCents:
                (coop.cashPatronageCents ?? 0) + split.cashCents,
              patronizedBushels:
                (coop.patronizedBushels ?? 0) + eligibleBushels,
              lastPatronageYearIndex: clock.yearIndex,
            },
          },
          notices: [
            ...next.notices,
            {
              id: `NOTICE-COOP-PATRONAGE-${clock.yearIndex}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'COOP_PATRONAGE',
              message: `Cooperative patronage: ${split.cashCents}c cash, ${split.equityCents}c equity`,
            },
          ],
        };
        next = applyEffects(
          next,
          [
            {
              type: 'post',
              memo: 'Cooperative patronage (cash)',
              entries: [
                {
                  accountId: 'cash',
                  direction: 'debit',
                  amountCents: split.cashCents,
                },
                {
                  accountId: 'coop_patronage',
                  direction: 'credit',
                  amountCents: split.cashCents,
                },
              ],
            },
            ...(split.equityCents > 0
              ? [
                  {
                    type: 'post' as const,
                    memo: 'Cooperative patronage (allocated equity)',
                    entries: [
                      {
                        accountId: 'coop_equity',
                        direction: 'debit' as const,
                        amountCents: split.equityCents,
                      },
                      {
                        accountId: 'coop_patronage',
                        direction: 'credit' as const,
                        amountCents: split.equityCents,
                      },
                    ],
                  },
                ]
              : []),
          ],
          clock,
        );
      } else {
        next = {
          ...next,
          extendedSystems: {
            ...next.extendedSystems,
            coop: {
              ...coop,
              patronizedBushels: coop.deliveredBushels ?? 0,
              lastPatronageYearIndex: clock.yearIndex,
            },
          },
        };
      }
    }
  }
  return next;
}

/** Applies one-time theft losses when a theft event triggers. */
export function theftNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Theft losses: one-time debit when a theft event triggers.
  const clock = ctx.clock;
  let next = state;
  for (const event of next.events) {
    if (event.eventId !== 'theft' || event.startTick !== clock.ticks) {
      continue;
    }
    const lossBySeverity =
      event.severity === 'high'
        ? 25000
        : event.severity === 'medium'
          ? 10000
          : 2500;
    const rawLossCents = Math.round(
      lossBySeverity * theftDeterrenceFactor(next),
    );
    const lossCents = Math.min(
      Math.max(0, next.finance.cashCents),
      rawLossCents,
    );
    if (lossCents > 0) {
      next = applyEffects(
        next,
        [
          {
            type: 'post',
            memo: `Theft loss: ${event.id}`,
            entries: [
              {
                accountId: 'losses',
                direction: 'debit',
                amountCents: lossCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: lossCents,
              },
            ],
          },
        ],
        clock,
      );
    }
    const uncoveredCents = rawLossCents - lossCents;
    if (uncoveredCents > 0) {
      next = postUncoveredObligation(
        next,
        clock,
        `theft:${event.id}`,
        uncoveredCents,
        'losses',
      );
    }
  }
  return next;
}

/** Settles due cost-share grant payments from the approval receivable. */
export function grantReceiptsNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Cost-share grant receipts: settle due scheduled grant payments from
  // the receivable posted when the application was approved.
  const clock = ctx.clock;
  let next = state;
  const dueGrantPayments = next.scheduled.filter(
    (item) =>
      item.kind === 'grant_payment' &&
      item.amountCents !== null &&
      item.amountCents > 0 &&
      (item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex &&
      item.dueDay === clock.day,
  );
  if (dueGrantPayments.length > 0) {
    for (const item of dueGrantPayments) {
      const amountCents = item.amountCents ?? 0;
      next = applyEffects(
        next,
        [
          {
            type: 'post',
            memo: `Grant receipt: ${item.productId ?? item.id}`,
            entries: [
              {
                accountId: 'cash',
                direction: 'debit',
                amountCents,
              },
              {
                accountId: 'receivables',
                direction: 'credit',
                amountCents,
              },
            ],
          },
        ],
        clock,
      );
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-GRANT-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'GRANT_PAYMENT',
            message: `Cost-share payment received: ${item.productId ?? item.id}`,
          },
        ],
      };
    }
    const settledIds = new Set(dueGrantPayments.map((item) => item.id));
    next = {
      ...next,
      scheduled: next.scheduled.filter((item) => !settledIds.has(item.id)),
    };
  }
  return next;
}

/**
 * CRP payment day derived from the calibrated payment month. Purpose: the
 * published October sweep must be the authority instead of an inline day
 * literal. Owner: finance/transfers-night. Sync: month comes from
 * CALIBRATED_PROGRAMS.crp.paymentMonth; legacy day 200 remains an accepted
 * alias for older fixtures but pays at most once per year.
 */
export function crpPaymentDay(): number {
  const month = CALIBRATED_PROGRAMS.crp.paymentMonth;
  return Math.round(((month - 1) / 12) * 365) + 1;
}

/** Pays CRP annual rental, withholding on planted-cover breaches. */
export function crpRentalNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // CRP annual rental: enrolled parcels pay on the published October sweep,
  // including leased parcels that carry an active conservation-restricted lease.
  // The rate and annual cap come from the calibrated central-Iowa band shared
  // with quotes, so an underpaid provisional $150/acre cannot persist.
  // Cash-crop planting on enrolled cover voids the rental: no payment,
  // a $250 breach fine (or the lease clawback), and unenrollment.
  const clock = ctx.clock;
  let next = state;
  const paidKey = `crp_paid:${clock.yearIndex}`;
  if ((next.programsState?.funds?.[paidKey] ?? 0) === 1) return next;
  const paymentDue =
    clock.day === crpPaymentDay() || clock.day === CRP_PAYMENT_DAY;
  if (paymentDue) {
    const enrolled = (next.programsState?.applications ?? []).filter(
      (application) => application.startsWith('crp:'),
    );
    const unenrolled: string[] = [];
    let remainingCapCents = CALIBRATED_PROGRAMS.crp.annualCapCents;
    for (const key of enrolled) {
      const parcelId = key.slice('crp:'.length);
      const parcel = next.land.parcels.find(
        (candidate) => candidate.parcelId === parcelId,
      );
      if (parcel === undefined) continue;
      const activeLease = (next.leases?.agreements ?? []).find(
        (lease) =>
          (lease.parcelId ?? lease.leaseId) === parcelId &&
          !lease.terminated &&
          lease.conservationRestriction !== undefined,
      );
      if (parcel.tenure === 'leased' && activeLease === undefined) continue;
      const breached = next.fields.some(
        (field) => field.parcelId === parcelId && field.cropStand !== undefined,
      );
      if (breached) {
        if (activeLease !== undefined) {
          const cashBefore = next.finance.cashCents;
          const requestedClawbackCents =
            activeLease.conservationRestriction?.clawbackCents ?? 0;
          next = applyLeaseClawback(next, activeLease.leaseId, clock);
          const coveredClawbackCents = Math.max(
            0,
            cashBefore - next.finance.cashCents,
          );
          next = postUncoveredObligation(
            next,
            clock,
            `crp_clawback:${parcelId}`,
            requestedClawbackCents - coveredClawbackCents,
            'fines',
          );
        }
        const fine = 25000;
        if (activeLease === undefined) {
          const paid = Math.min(Math.max(0, next.finance.cashCents), fine);
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `CRP breach: ${parcelId}`,
                entries: [
                  {
                    accountId: 'fines',
                    direction: 'debit',
                    amountCents: fine,
                  },
                  ...(paid > 0
                    ? [
                        {
                          accountId: 'cash' as const,
                          direction: 'credit' as const,
                          amountCents: paid,
                        },
                      ]
                    : []),
                  ...(fine - paid > 0
                    ? [
                        {
                          accountId: 'accounts_payable' as const,
                          direction: 'credit' as const,
                          amountCents: fine - paid,
                        },
                      ]
                    : []),
                ],
              },
            ],
            clock,
          );
        }
        unenrolled.push(key);
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-CRP-BREACH-${parcelId}-${clock.yearIndex}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'CRP_BREACH',
              message: `CRP cover on ${parcelId} was planted; rental withheld, parcel unenrolled`,
            },
          ],
        };
        continue;
      }
      const amount = Math.min(
        remainingCapCents,
        crpAnnualPaymentCents(parcel.acres),
      );
      if (amount <= 0) continue;
      remainingCapCents -= amount;
      next = applyEffects(
        next,
        [
          {
            type: 'post',
            memo: `CRP rental ${parcelId}`,
            entries: [
              {
                accountId: 'cash',
                direction: 'debit',
                amountCents: amount,
              },
              {
                accountId: 'gov_payments',
                direction: 'credit',
                amountCents: amount,
              },
            ],
          },
        ],
        clock,
      );
    }
    if (unenrolled.length > 0) {
      next = {
        ...next,
        programsState: {
          applications: (next.programsState?.applications ?? []).filter(
            (application) => !unenrolled.includes(application),
          ),
          funds: next.programsState?.funds ?? {},
        },
      };
    }
    next = {
      ...next,
      programsState: {
        applications: next.programsState?.applications ?? [],
        funds: { ...(next.programsState?.funds ?? {}), [paidKey]: 1 },
      },
    };
  }
  return next;
}
