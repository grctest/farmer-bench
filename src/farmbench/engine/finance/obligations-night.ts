/** Night obligations subsystem: the mandatory-payment legs that can seed the
 * Night payment-failure candidate (lease rent, property tax), plus the upkeep
 * reserve and deferred-upkeep accrual. */
import { uniqueNoticeId } from '../../core/ids.ts';
import { applyEffects } from '../effects.ts';
import { applyUpkeepDeferredAccrual } from '../finance-upkeep.ts';
import { insuranceSubsidyCents } from '../insurance-engine.ts';
import {
  expireRentRenegotiationsForState,
  payableLeaseInstallmentCents,
} from '../lease-engine.ts';
import { CROP_SHARE_KIND } from '../lease-shared.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postOnceKeyedLedgerEntry,
} from '../ledger.ts';
import {
  decodeNonCropPolicy,
  nonCropPremiumCents,
  nonCropReEnrolledDay,
  policyActive,
  renewalPremiumCents,
} from '../non-crop-insurance.ts';
import { applyPropertyTax } from '../property-tax.ts';
import { adjustReputation, landlordReputationKey } from '../reputation.ts';
import type { FarmState } from '../state/types.ts';
import { postUpkeepTimeWeightedAccrual, upkeepReserve } from '../upkeep.ts';
import type { FinanceNightContext } from './night-context.ts';

/** One known cash obligation inside the requested horizon. */
export interface UpcomingObligationItem {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly amountCents: number;
  readonly overdue?: boolean;
}

/** Read-only payable wall behind the agent's obligation view. */
export interface UpcomingObligationsReport {
  readonly items: readonly UpcomingObligationItem[];
  readonly totalCents: number;
  readonly overdueCents: number;
  readonly horizonDays: number;
  readonly asOfYearIndex: number;
  readonly asOfDay: number;
}

const PAYABLE_SCHEDULED_KINDS = new Set([
  'contractor_booking',
  'lease_payment',
  'coop_capital_call',
  CROP_SHARE_KIND,
]);

const LEASE_RENT_DAYS = [1, 215] as const;

const COOP_CALL_PAYABLE_PREFIX = 'coop_call_payable:';
const COOP_CALL_PAYABLE_CENTS_PREFIX = 'coop_call_payable_cents:';

// @lat: [[finance#Finance and capital#Obligations, tax, and bankruptcy]]
/** Lists known payables due within the horizon without mutating state. */
export function upcomingObligationItems(
  state: FarmState,
  horizonDays = 30,
): UpcomingObligationsReport {
  const horizon = Math.max(1, Math.min(365, Math.floor(horizonDays)));
  const start = state.clock.yearIndex * 365 + state.clock.day;
  const end = start + horizon;
  const items: UpcomingObligationItem[] = [];
  const push = (
    id: string,
    kind: string,
    label: string,
    dueYearIndex: number,
    dueDay: number,
    amountCents: number,
    overdue = false,
  ): void => {
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) return;
    const ordinal = dueYearIndex * 365 + dueDay;
    if (ordinal > end) return;
    // Past-due payables stay on the wall only when they are still unpaid;
    // a settled installment from earlier in the year is not a payable.
    if (ordinal < start && !overdue) return;
    items.push({
      id,
      kind,
      label,
      dueYearIndex,
      dueDay,
      amountCents,
      overdue: overdue || ordinal < start,
    });
  };
  const wagesPayableCents = state.labour?.wagesPayableCents ?? 0;
  if (wagesPayableCents > 0) {
    if (
      state.labour?.payrollDueYearIndex !== undefined &&
      state.labour?.payrollDueDay !== undefined
    ) {
      push(
        'payroll-deadline',
        'payroll',
        'Unpaid wages payable by the payroll deadline',
        state.labour.payrollDueYearIndex,
        state.labour.payrollDueDay,
        wagesPayableCents,
        (state.labour.payrollOverdueDays ?? 0) > 0,
      );
    } else {
      push(
        'payroll-now',
        'payroll',
        'Unpaid wages payable now',
        state.clock.yearIndex,
        state.clock.day,
        wagesPayableCents,
        (state.labour?.payrollOverdueDays ?? 0) > 0,
      );
    }
  }
  for (const item of state.scheduled) {
    if (!PAYABLE_SCHEDULED_KINDS.has(item.kind)) continue;
    const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
    push(
      item.id,
      item.kind,
      `Scheduled ${item.kind.replace(/_/g, ' ')}${item.productId === undefined ? '' : `: ${item.productId}`}`,
      dueYearIndex,
      item.dueDay,
      item.amountCents ?? 0,
      dueYearIndex * 365 + item.dueDay < start,
    );
  }
  const applications = state.programsState?.applications ?? [];
  for (const marker of applications) {
    if (!marker.startsWith(COOP_CALL_PAYABLE_PREFIX)) continue;
    const id = marker.slice(COOP_CALL_PAYABLE_PREFIX.length);
    push(
      `coop-call-payable-${id}`,
      'coop_capital_call',
      `Defaulted co-op capital call ${id} payable`,
      state.clock.yearIndex,
      state.clock.day,
      state.programsState?.funds?.[`${COOP_CALL_PAYABLE_CENTS_PREFIX}${id}`] ??
        0,
      true,
    );
  }
  for (const obligation of state.obligations) {
    const dueYearIndex =
      obligation.dueDay >= state.clock.day
        ? state.clock.yearIndex
        : state.clock.yearIndex + 1;
    push(
      `obligation-${obligation.id}`,
      obligation.kind,
      `Recorded ${obligation.kind.replace(/_/g, ' ')} obligation`,
      dueYearIndex,
      obligation.dueDay,
      obligation.amountCents,
      dueYearIndex === state.clock.yearIndex &&
        obligation.dueDay < state.clock.day,
    );
  }
  for (const loan of state.finance.termLoans ?? []) {
    push(
      `term-loan-${loan.id}`,
      'term_loan',
      `Term loan ${loan.id} balance due`,
      loan.dueYearIndex,
      loan.dueDay,
      loan.balanceCents,
      loan.dueYearIndex < state.clock.yearIndex ||
        (loan.dueYearIndex === state.clock.yearIndex &&
          loan.dueDay < state.clock.day),
    );
  }
  for (const policy of state.insurance?.policies ?? []) {
    if (state.clock.day > policy.premiumDueDay) continue;
    push(
      `crop-premium-${policy.policyId}`,
      'insurance_premium',
      `Crop-insurance premium ${policy.policyId}`,
      state.clock.yearIndex,
      policy.premiumDueDay,
      insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct),
      false,
    );
  }
  for (const application of applications) {
    const policy = decodeNonCropPolicy(application);
    if (policy === null) continue;
    if (state.clock.day > policy.renewalDay) continue;
    const claims =
      state.programsState?.funds?.[`noncrop_claims_${policy.policyId}`] ?? 0;
    const basePremiumCents = nonCropPremiumCents(
      policy.sumInsuredCents,
      policy.rate,
    );
    push(
      `noncrop-premium-${policy.policyId}`,
      'insurance_premium',
      `Non-crop policy ${policy.policyId} renewal premium`,
      state.clock.yearIndex,
      policy.renewalDay,
      renewalPremiumCents(basePremiumCents, claims),
      !policyActive(
        policy.renewalDay,
        state.clock.day,
        nonCropReEnrolledDay(applications, policy.policyId),
      ),
    );
  }
  for (const agreement of state.leases?.agreements ?? []) {
    if (agreement.terminated) continue;
    const structure = agreement.structure ?? 'fixed';
    if (structure === 'flex' || structure === 'crop_share') continue;
    for (
      let yearIndex = state.clock.yearIndex;
      yearIndex <= state.clock.yearIndex + 1;
      yearIndex += 1
    ) {
      LEASE_RENT_DAYS.forEach((dueDay, index) => {
        const pastUnpaid =
          yearIndex * 365 + dueDay < start &&
          !hasLedgerOnceKey(
            state.ledger,
            `settlement:lease-rent:${agreement.leaseId}:${yearIndex}:${dueDay}`,
          ) &&
          !hasLedgerOnceKey(
            state.ledger,
            uncoveredObligationOnceKey(
              `lease_rent:${agreement.leaseId}:${dueDay}`,
              yearIndex,
            ),
          );
        push(
          `lease-rent-${agreement.leaseId}-${yearIndex}-${dueDay}`,
          'lease_rent',
          `Lease rent ${agreement.leaseId} installment ${index + 1}`,
          yearIndex,
          dueDay,
          agreement.installments[index] ?? 0,
          pastUnpaid,
        );
      });
    }
  }
  if (
    state.finance.propertyTaxAccrualYearIndex === state.clock.yearIndex &&
    (state.finance.propertyTaxAccruedCents ?? 0) > 0
  ) {
    const annualTaxCents = state.finance.propertyTaxAccruedCents ?? 0;
    const paid = state.finance.propertyTaxInstallmentsPaid ?? 0;
    if (paid < 1) {
      push(
        'property-tax-1',
        'property_tax',
        'Property-tax installment 1',
        state.clock.yearIndex,
        31,
        Math.ceil(annualTaxCents / 2),
        state.clock.day > 31,
      );
    }
    if (paid < 2) {
      const first = Math.ceil(annualTaxCents / 2);
      push(
        'property-tax-2',
        'property_tax',
        'Property-tax installment 2',
        state.clock.yearIndex,
        214,
        Math.max(0, annualTaxCents - first),
        state.clock.day > 214,
      );
    }
  }
  if (state.finance.mandatoryPaymentFailure !== undefined) {
    const failure = state.finance.mandatoryPaymentFailure;
    push(
      `mandatory-${failure.kind}`,
      failure.kind,
      `Failed mandatory ${failure.kind.replace(/_/g, ' ')} payment`,
      failure.yearIndex,
      failure.day,
      failure.amountCents,
      true,
    );
  }
  items.sort((left, right) => {
    const leftOrdinal = left.dueYearIndex * 365 + left.dueDay;
    const rightOrdinal = right.dueYearIndex * 365 + right.dueDay;
    if (leftOrdinal !== rightOrdinal) return leftOrdinal - rightOrdinal;
    if (left.kind !== right.kind) return left.kind < right.kind ? -1 : 1;
    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  });
  const totalCents = items.reduce((sum, item) => sum + item.amountCents, 0);
  const overdueCents = items
    .filter((item) => item.overdue === true)
    .reduce((sum, item) => sum + item.amountCents, 0);
  return {
    items,
    totalCents,
    overdueCents,
    horizonDays: horizon,
    asOfYearIndex: state.clock.yearIndex,
    asOfDay: state.clock.day,
  };
}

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

/** Application marker prefix for a once-per-year uncovered-amount posting. */
export const UNCOVERED_OBLIGATION_PREFIX = 'uncovered_obligation:';

/** Stable ledger once key for one uncovered obligation source and crop year. */
export function uncoveredObligationOnceKey(
  source: string,
  yearIndex: number,
): string {
  return `settlement:uncovered:${source}:${yearIndex}`;
}

// @lat: [[finance-night#Night finance internals#Transfers and compliance]]
/** The single producer of uncovered clawback, shortfall, theft and filing liabilities. */
export function postUncoveredObligation(
  state: FarmState,
  clock: FarmState['clock'],
  source: string,
  amountCents: number,
  expenseAccount: string,
): FarmState {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) return state;
  const applications = state.programsState?.applications ?? [];
  const marker = `${UNCOVERED_OBLIGATION_PREFIX}${source}:${clock.yearIndex}`;
  const onceKey = uncoveredObligationOnceKey(source, clock.yearIndex);
  if (
    applications.includes(marker) ||
    hasLedgerOnceKey(state.ledger, onceKey)
  ) {
    return state;
  }
  const posted = postOnceKeyedLedgerEntry(
    state.ledger,
    clock,
    `Uncovered ${source}`,
    [
      {
        accountId: expenseAccount,
        direction: 'debit',
        amountCents,
      },
      {
        accountId: 'accounts_payable',
        direction: 'credit',
        amountCents,
      },
    ],
    onceKey,
  );
  return {
    ...state,
    ledger: posted.ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(posted.ledger, 'cash'),
    },
    programsState: {
      applications: [...applications, marker],
      funds: state.programsState?.funds ?? {},
    },
  };
}

// @lat: [[finance-night#Night finance internals#Tax and obligations]]
/** Posts lease rent installments on the two canonical payment days. */
export function leaseRentNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Lease rent installments on the two canonical payment days.
  const clock = ctx.clock;
  // Renegotiation requests past their published deadline close before any
  // rent is touched, so a stale pending request cannot later be accepted.
  let next = expireRentRenegotiationsForState(state, clock);
  const agreements = next.leases?.agreements ?? [];
  for (const agreement of agreements) {
    if (agreement.terminated) {
      continue;
    }
    if (clock.day === 1 || clock.day === 215) {
      const amount = payableLeaseInstallmentCents(agreement, clock.day);
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        continue;
      }
      // One installment per lease and due day: the rent posting and the
      // uncovered-shortfall posting each stamp a stable once key, so a
      // replayed Night cannot post or dock standing twice.
      const rentOnceKey = `settlement:lease-rent:${agreement.leaseId}:${clock.yearIndex}:${clock.day}`;
      const uncoveredOnceKey = uncoveredObligationOnceKey(
        `lease_rent:${agreement.leaseId}:${clock.day}`,
        clock.yearIndex,
      );
      if (
        hasLedgerOnceKey(next.ledger, rentOnceKey) ||
        hasLedgerOnceKey(next.ledger, uncoveredOnceKey)
      ) {
        continue;
      }
      const shortfallCents = paymentShortfallCents(next, amount);
      if (shortfallCents > 0) {
        if (ctx.paymentFailureCandidate === undefined) {
          ctx.paymentFailureCandidate = {
            kind: 'lease_rent',
            yearIndex: clock.yearIndex,
            day: clock.day,
            amountCents: amount,
            shortfallCents,
          };
        }
        // A late installment docks the resolved landlord once per lease and
        // due day; the application key makes a repeated Night pass idempotent.
        const applicationKey = `lease:${agreement.leaseId}:late:${clock.yearIndex}:${clock.day}`;
        const applications = next.programsState?.applications ?? [];
        if (!applications.includes(applicationKey)) {
          const standingKey = landlordReputationKey(next, agreement.leaseId);
          next = {
            ...adjustReputation(
              next,
              standingKey,
              -4,
              'lease rent late',
              clock,
            ),
            programsState: {
              ...(next.programsState ?? { applications: [], funds: {} }),
              applications: [...applications, applicationKey],
            },
          };
        }
      }
      const coveredCents = amount - shortfallCents;
      if (coveredCents > 0) {
        const posted = postOnceKeyedLedgerEntry(
          next.ledger,
          clock,
          `Lease rent ${agreement.leaseId}`,
          [
            {
              accountId: 'rent',
              direction: 'debit',
              amountCents: coveredCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: coveredCents,
            },
          ],
          rentOnceKey,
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
      if (shortfallCents > 0) {
        // The day is part of the marker: a lease has two installments a year,
        // and a day-1 shortfall must not suppress the day-215 posting.
        next = postUncoveredObligation(
          next,
          clock,
          `lease_rent:${agreement.leaseId}:${clock.day}`,
          shortfallCents,
          'rent',
        );
      }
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
      const posted = postOnceKeyedLedgerEntry(
        next.ledger,
        clock,
        `Equipment lease ${item.productId ?? ''} (${item.id})`,
        [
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
        `settlement:machinery-lease:${item.id}:${clock.yearIndex}`,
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
    next = {
      ...next,
      scheduled: next.scheduled.filter(
        (scheduledItem) => scheduledItem.id !== item.id,
      ),
    };
  }
  for (const machine of next.machinery.machines) {
    if (machine.leased !== true) continue;
    const expiryYear = machine.leaseExpiryYearIndex;
    const expiryDay = machine.leaseExpiryDay;
    if (expiryYear === undefined || expiryDay === undefined) continue;
    const expired =
      expiryYear < clock.yearIndex ||
      (expiryYear === clock.yearIndex && expiryDay <= clock.day);
    if (!expired) continue;
    const machineId = machine.machineId;
    next = {
      ...next,
      machinery: {
        ...next.machinery,
        machines: next.machinery.machines.filter(
          (item) => item.machineId !== machineId,
        ),
      },
      scheduled: next.scheduled.filter(
        (item) =>
          !(item.kind === 'lease_payment' && item.productId === machineId),
      ),
      // Explicit lease-return effect: the asset leaves the fleet and the
      // operator is told why, instead of a silent disappearance at expiry.
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-LEASE-RETURN-${machineId}-${clock.ticks}`,
            next.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'LEASE_RETURN',
          message: `Lease term ended for ${machineId}; the machine was returned`,
        },
      ],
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

/** Posts the upkeep reserve and the deferred-upkeep accrual. */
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

  // T8 Night wiring: deferred-upkeep accrual always runs. It accrues
  // 100c per debt point per week (the deferralTradeoff weekly rate),
  // prorated daily, as an observer posting plus an accrual notice.
  next = applyUpkeepDeferredAccrual(next, clock);
  // Book the incremental time-weighted deferred-debt top-up via the upkeep helper.
  next = postUpkeepTimeWeightedAccrual(next, clock);
  return next;
}
