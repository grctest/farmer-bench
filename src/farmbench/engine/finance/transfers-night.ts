/** Night transfers subsystem: patronage, theft, grants, and CRP rental.
 *
 * Purpose: the once-in-a-while cash/equity legs — cooperative patronage,
 * theft losses, cost-share grant receipts, and CRP annual rental (with breach
 * handling). Owner: engine/finance/. Sync: patronage tenth, theft eleventh,
 * grants twelfth, CRP fifteenth in the Night order.
 */

import coverMixCatalog from '../../catalog/data/crops/cover_mix.json' with {
  type: 'json',
};
import {
  CALIBRATED_PROGRAMS,
  crpPaymentDay as calibratedCrpPaymentDay,
  crpAnnualPaymentCents,
} from '../calibrated-finance.ts';
import { PATRONAGE_CASH_PCT, patronageSplitCents } from '../coop.ts';
import { coopMembershipActive, coopPatronageCents } from '../coop-system.ts';
import { eventLossCents } from '../events-breadth.ts';
import {
  raiseSecurityAlarm,
  THEFT_EXPOSURE_CENTS,
  theftDeterrenceFactor,
} from '../farm-security.ts';
import { applyLeaseClawback, type LeaseAgreement } from '../lease-engine.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  payOrAccrue,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from '../ledger.ts';
import { crpPaidForYear, crpPaidKey } from '../programs.ts';
import type { FarmState } from '../state/types.ts';
import type { FinanceNightContext } from './night-context.ts';
import {
  postUncoveredObligation,
  uncoveredObligationOnceKey,
} from './obligations-night.ts';

// @lat: [[finance-night#Night finance internals#Transfers and compliance]]
/**
 * Taxable income including cooperative patronage. Both legs of a patronage
 * split — cash and allocated equity — are qualified allocations that are
 * taxable on receipt, so both credit the `coop_patronage` income account; tax
 * measurement should delegate to this list rather than maintain a shorter one.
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

/**
 * Patronage still owed on delivered-but-unpatronized co-op bushels. The sale
 * surfaces had no readout of the outstanding amount, so a member could not see
 * what the year-end settlement still holds.
 */
export function patronageDueCents(state: FarmState): number {
  const coop = state.extendedSystems?.coop;
  if (coop === undefined) return 0;
  const eligibleBushels = Math.max(
    0,
    (coop.deliveredBushels ?? 0) - (coop.patronizedBushels ?? 0),
  );
  return coopPatronageCents(eligibleBushels);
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
  if (
    clock.day === 365 &&
    next.extendedSystems?.coop !== undefined &&
    coopMembershipActive(next)
  ) {
    const coop = next.extendedSystems.coop;
    const cashOnceKey = `settlement:coop-patronage-cash:coop:${clock.yearIndex}`;
    const equityOnceKey = `settlement:coop-patronage-equity:coop:${clock.yearIndex}`;
    if (
      coop.lastPatronageYearIndex !== clock.yearIndex &&
      !hasLedgerOnceKey(next.ledger, cashOnceKey) &&
      !hasLedgerOnceKey(next.ledger, equityOnceKey)
    ) {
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
        let ledger = next.ledger;
        if (split.cashCents > 0) {
          ledger = postOnceKeyedLedgerEntry(
            ledger,
            clock,
            'Cooperative patronage (cash)',
            [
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
            cashOnceKey,
          ).ledger;
        }
        if (split.equityCents > 0) {
          ledger = postOnceKeyedLedgerEntry(
            ledger,
            clock,
            'Cooperative patronage (allocated equity)',
            [
              {
                accountId: 'coop_equity',
                direction: 'debit',
                amountCents: split.equityCents,
              },
              {
                accountId: 'coop_patronage',
                direction: 'credit',
                amountCents: split.equityCents,
              },
            ],
            equityOnceKey,
          ).ledger;
        }
        next = {
          ...next,
          ledger,
          finance: {
            ...next.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        };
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
    const onceKey = `settlement:theft:${event.id}:${clock.yearIndex}`;
    const uncoveredOnceKey = uncoveredObligationOnceKey(
      `theft:${event.id}`,
      clock.yearIndex,
    );
    if (
      hasLedgerOnceKey(next.ledger, onceKey) ||
      hasLedgerOnceKey(next.ledger, uncoveredOnceKey)
    ) {
      continue;
    }
    const siteId = event.siteId;
    const baseLossCents = eventLossCents({
      eventId: 'theft',
      severity: event.severity,
      rawSeverity: event.rawSeverity,
      exposureCents: THEFT_EXPOSURE_CENTS,
      compoundFactor: event.compoundFactor,
    });
    const factor = theftDeterrenceFactor(next, siteId);
    const rawLossCents = Math.round(baseLossCents * factor);
    const cashAvailableCents = Math.max(0, next.finance.cashCents);
    const lossCents = Math.min(cashAvailableCents, rawLossCents);
    if (lossCents > 0) {
      const posted = postOnceKeyedLedgerEntry(
        next.ledger,
        clock,
        `Theft loss: ${event.id}`,
        [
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
        onceKey,
      );
      next = {
        ...next,
        ledger: posted.ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(posted.ledger, 'cash'),
        },
      };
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
    // Keep the receipt, not just the ledger memo: the loss, the cash cap and
    // each factor's contribution must stay inspectable after the posting.
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-THEFT-${event.id}-${clock.yearIndex}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'THEFT_LOSS',
          message: `Theft ${event.id}${siteId === undefined ? '' : ` at ${siteId}`}: base ${baseLossCents}c × deterrence ${factor.toFixed(2)} = ${rawLossCents}c; cash cap ${cashAvailableCents}c → ${lossCents}c paid, ${uncoveredCents}c accrued`,
        },
      ],
    };
    // A real theft raises an alarm at the targeted site so the alarm loop is
    // not purely self-generated; the loss above already used pre-theft alarms.
    if (siteId !== undefined) {
      const alarmed = raiseSecurityAlarm(next, siteId, clock, ctx.seed);
      if (alarmed.ok) next = alarmed.state;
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
      const onceKey = `settlement:grant:${item.id}:${clock.yearIndex}`;
      if (hasLedgerOnceKey(next.ledger, onceKey)) continue;
      const posted = postOnceKeyedLedgerEntry(
        next.ledger,
        clock,
        `Grant receipt: ${item.productId ?? item.id}`,
        [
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
        onceKey,
      );
      next = {
        ...next,
        ledger: posted.ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(posted.ledger, 'cash'),
        },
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

export function crpPaymentDay(): number {
  return calibratedCrpPaymentDay();
}

const CRP_COVER_RESTRICTION_CODE = 'CRP_COVER';

const CRP_CONFORMING_COVER_CROPS: ReadonlySet<string> = new Set([
  coverMixCatalog.id,
]);

function crpCoverCashCropBreached(
  state: FarmState,
  parcelId: string,
  yearIndex: number,
): boolean {
  const breachedFieldIds = new Set(
    state.fields
      .filter((field) => field.parcelId === parcelId)
      .map((field) => field.id),
  );
  const recordedViolation = (
    state.extendedSystems?.compliance?.violations ?? []
  ).some(
    (violation) =>
      violation.kind === 'crp_planting' &&
      violation.yearIndex === yearIndex &&
      violation.fieldId !== undefined &&
      breachedFieldIds.has(violation.fieldId),
  );
  if (recordedViolation) return true;
  return state.fields.some((field) => {
    if (field.parcelId !== parcelId || field.cropStand === undefined) {
      return false;
    }
    return !CRP_CONFORMING_COVER_CROPS.has(field.cropStand.cropId);
  });
}

/** A lease has CRP cover only when its conservation restriction is CRP_COVER. */
function crpActiveLease(
  state: FarmState,
  parcelId: string,
): LeaseAgreement | undefined {
  return (state.leases?.agreements ?? []).find(
    (lease) =>
      (lease.parcelId ?? lease.leaseId) === parcelId &&
      !lease.terminated &&
      lease.conservationRestriction?.code === CRP_COVER_RESTRICTION_CODE,
  );
}

/**
 * Unenrolls one parcel key from the CRP contract and its term marker.
 * Shared by the payment sweep and the post-payment breach reconciliation so
 * both routes clear exactly the same persisted state.
 */
function unenrollCrpParcel(next: FarmState, key: string): FarmState {
  const parcelId = key.slice('crp:'.length);
  const applications = (next.programsState?.applications ?? []).filter(
    (application) =>
      application !== key &&
      !(
        application.startsWith('crp_contract:') &&
        application.slice(
          'crp_contract:'.length,
          application.lastIndexOf(':'),
        ) === parcelId
      ),
  );
  return {
    ...next,
    programsState: {
      applications,
      funds: next.programsState?.funds ?? {},
    },
  };
}

/**
 * Reconciles a CRP breach that happened after the October rental sweep: the
 * rental already booked must be clawed back, the fine or lease clawback
 * posted, and the parcel unenrolled — once per parcel and crop year.
 */
function crpBreachReconciliation(
  state: FarmState,
  clock: FarmState['clock'],
): FarmState {
  const enrolled = (state.programsState?.applications ?? []).filter(
    (application) => application.startsWith('crp:'),
  );
  if (enrolled.length === 0) return state;
  let next = state;
  const paidKey = crpPaidKey(clock.yearIndex);
  for (const key of enrolled) {
    const parcelId = key.slice('crp:'.length);
    const parcel = next.land.parcels.find(
      (candidate) => candidate.parcelId === parcelId,
    );
    if (parcel === undefined) continue;
    const activeLease = crpActiveLease(next, parcelId);
    if (parcel.tenure === 'leased' && activeLease === undefined) continue;
    const clawbackOnceKey = `settlement:crp-breach-clawback:${parcelId}:${clock.yearIndex}`;
    if (hasLedgerOnceKey(next.ledger, clawbackOnceKey)) continue;
    if (!crpCoverCashCropBreached(next, parcelId, clock.yearIndex)) continue;
    // Reverse the rental posting booked earlier this year, if one exists.
    const posted = next.ledger.postings.find(
      (posting) => posting.onceKey === `${paidKey}:${parcelId}`,
    );
    const rentalCents =
      posted?.entries
        .filter(
          (entry) => entry.accountId === 'cash' && entry.direction === 'debit',
        )
        .reduce((total, entry) => total + entry.amountCents, 0) ?? 0;
    if (rentalCents > 0) {
      const ledger = payOrAccrue(
        next.ledger,
        clock,
        `CRP breach clawback: ${parcelId}`,
        'gov_payments',
        rentalCents,
        { onceKey: clawbackOnceKey },
      );
      next = {
        ...next,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      };
    }
    if (activeLease !== undefined) {
      next = applyLeaseClawback(next, activeLease.leaseId, clock);
    } else {
      const ledger = payOrAccrue(
        next.ledger,
        clock,
        `CRP breach: ${parcelId}`,
        'fines',
        25000,
        { onceKey: `settlement:crp-breach:${parcelId}:${clock.yearIndex}` },
      );
      next = {
        ...next,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      };
    }
    next = unenrollCrpParcel(next, key);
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
          message: `CRP cover on ${parcelId} was planted after the rental sweep; rental clawed back, parcel unenrolled`,
        },
      ],
    };
  }
  return next;
}

/** Pays CRP annual rental, withholding on planted-cover breaches. */
export function crpRentalNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // CRP annual rental: enrolled parcels pay on the calibrated October sweep
  // (crpPaymentDay, day 275), leased conservation-restricted parcels included,
  // at the calibrated band rate under the annual cap.
  // Cash-crop planting voids it: no payment, a 25,000-cent fine (or lease
  // clawback) and unenrollment.
  const clock = ctx.clock;
  let next = state;
  const paidKey = crpPaidKey(clock.yearIndex);
  if (crpPaidForYear(next.programsState?.funds, clock.yearIndex)) {
    // The rental for this year is already booked: reconcile any breach that
    // happened after the sweep so a post-payment planting cannot retain it.
    return crpBreachReconciliation(next, clock);
  }
  if (clock.day === crpPaymentDay()) {
    const enrolled = (next.programsState?.applications ?? []).filter(
      (application) => application.startsWith('crp:'),
    );
    const unenrolled: string[] = [];
    let processedCount = 0;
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
          lease.conservationRestriction?.code === CRP_COVER_RESTRICTION_CODE,
      );
      if (parcel.tenure === 'leased' && activeLease === undefined) continue;
      processedCount += 1;
      const breached = crpCoverCashCropBreached(
        next,
        parcelId,
        clock.yearIndex,
      );
      if (breached) {
        if (activeLease !== undefined) {
          next = applyLeaseClawback(next, activeLease.leaseId, clock);
        }
        const fine = 25000;
        if (activeLease === undefined) {
          const ledger = payOrAccrue(
            next.ledger,
            clock,
            `CRP breach: ${parcelId}`,
            'fines',
            fine,
            { onceKey: `settlement:crp-breach:${parcelId}:${clock.yearIndex}` },
          );
          next = {
            ...next,
            ledger,
            finance: {
              ...next.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          };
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
      const ledger = postLedgerEntry(
        next.ledger,
        clock,
        `CRP rental ${parcelId}`,
        [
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
        `${paidKey}:${parcelId}`,
      );
      next = {
        ...next,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      };
    }
    if (unenrolled.length > 0) {
      const unenrolledParcels = new Set(
        unenrolled.map((key) => key.slice('crp:'.length)),
      );
      next = {
        ...next,
        programsState: {
          applications: (next.programsState?.applications ?? []).filter(
            (application) =>
              !unenrolled.includes(application) &&
              !(
                application.startsWith('crp_contract:') &&
                unenrolledParcels.has(
                  application.slice(
                    'crp_contract:'.length,
                    application.lastIndexOf(':'),
                  ),
                )
              ),
          ),
          funds: next.programsState?.funds ?? {},
        },
      };
    }
    if (processedCount > 0) {
      next = {
        ...next,
        programsState: {
          applications: next.programsState?.applications ?? [],
          funds: { ...(next.programsState?.funds ?? {}), [paidKey]: 1 },
        },
      };
    }
  }
  return next;
}
