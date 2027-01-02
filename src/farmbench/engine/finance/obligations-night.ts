/** Night obligations subsystem: the mandatory-payment legs that can seed the
 * Night payment-failure candidate (lease rent, property tax), plus the upkeep
 * reserve and deferred-upkeep accrual. */
import { uniqueNoticeId } from '../../core/ids.ts';
import { CREDIT_DISBURSEMENT_KIND } from '../credit.ts';
import { applyEffects } from '../effects.ts';
import { applyUpkeepDeferredAccrual } from '../finance-upkeep.ts';
import {
  applyPendingLeaseRenewals,
  expireRentRenegotiationsForState,
  payableLeaseInstallmentCents,
  pendingLeaseSettlements,
  releaseRefusedLeaseGrounds,
  scheduledCropShareLandlordCents,
  splitLeaseRent,
} from '../lease-engine.ts';
import { CROP_SHARE_KIND } from '../lease-shared.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postOnceKeyedLedgerEntry,
} from '../ledger.ts';
import { returnExpiredLeasedMachines } from '../machinery-lease.ts';
import {
  decodeNonCropPolicy,
  findNonCropInspection,
  nonCropBilledPremiumCents,
  nonCropReEnrolledDay,
  policyActive,
} from '../non-crop-insurance.ts';
import { crpEnrollmentEffects } from '../programs.ts';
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
  readonly enablingTool?: string;
  /** Level term-loan instalment, when the payable is an amortising payment. */
  readonly installmentCents?: number;
  /** Next instalment date for an amortising term loan. */
  readonly nextPaymentYearIndex?: number;
  readonly nextPaymentDay?: number;
}

/** Read-only payable wall behind the agent's obligation view. */
export interface UpcomingObligationsReport {
  readonly items: readonly UpcomingObligationItem[];
  readonly totalCents: number;
  readonly overdueCents: number;
  /** Prepaid inputs still in transit; informational and excluded from payables. */
  readonly prepaidInTransit: readonly UpcomingObligationItem[];
  readonly prepaidInTransitCents: number;
  readonly horizonDays: number;
  readonly asOfYearIndex: number;
  readonly asOfDay: number;
}

/** Scheduled kinds that represent a known cash payable. */
export const PAYABLE_SCHEDULED_KINDS = new Set([
  'contractor_booking',
  'lease_payment',
  'coop_capital_call',
  CROP_SHARE_KIND,
]);

const LEASE_RENT_DAYS = [1, 215] as const;

const COOP_CALL_PAYABLE_PREFIX = 'coop_call_payable:';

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
    enablingTool?: string,
    extra?: Partial<UpcomingObligationItem>,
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
      ...(enablingTool === undefined ? {} : { enablingTool }),
      ...(extra ?? {}),
    });
  };
  const accountsPayableCents = Math.max(
    0,
    accountBalanceCents(state.ledger, 'accounts_payable'),
  );
  if (accountsPayableCents > 0) {
    // A futures liquidation shortfall (or any other unpaid charge) sits in the
    // ledger as accounts payable; the wall must show it with the settlement tool
    // so the liability is neither invisible nor permanent.
    push(
      'accounts-payable',
      'accounts_payable',
      'Accounts payable balance',
      state.clock.yearIndex,
      state.clock.day,
      accountsPayableCents,
      true,
      'pay_accounts_payable',
    );
  }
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
  const shareQuotes = new Map<string, number | null>();
  if (state.scheduled.some((item) => item.kind === CROP_SHARE_KIND)) {
    for (const settlement of pendingLeaseSettlements(state)) {
      shareQuotes.set(settlement.scheduledId, settlement.quotedLandlordCents);
    }
  }
  for (const item of state.scheduled) {
    if (item.kind === CREDIT_DISBURSEMENT_KIND) {
      // An approved credit disbursement is a scheduled cash inflow; show it
      // on the wall so a resumed agent can see the pending settlement day.
      const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
      push(
        item.id,
        'credit_disbursement',
        `Scheduled credit disbursement${item.productId === undefined ? '' : `: ${item.productId}`}`,
        dueYearIndex,
        item.dueDay,
        item.amountCents ?? 0,
        dueYearIndex * 365 + item.dueDay < start,
        'get_credit_status',
      );
      continue;
    }
    if (!PAYABLE_SCHEDULED_KINDS.has(item.kind)) continue;
    const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
    let amountCents = item.amountCents ?? 0;
    if (item.kind === CROP_SHARE_KIND) {
      const quoted = shareQuotes.get(item.id);
      // A blocked quote still owes the landlord share the schedule recorded,
      // so the wall and the NAV obligation stay in step.
      amountCents =
        typeof quoted === 'number'
          ? quoted
          : scheduledCropShareLandlordCents(item);
    }
    push(
      item.id,
      item.kind,
      `Scheduled ${item.kind.replace(/_/g, ' ')}${item.productId === undefined ? '' : `: ${item.productId}`}`,
      dueYearIndex,
      item.dueDay,
      amountCents,
      dueYearIndex * 365 + item.dueDay < start,
    );
  }
  // A defaulted call's recoverable balance is what `pay_coop_call` demands in
  // cash; its accounts-payable remainder is already on the wall through the
  // ledger balance, so the wall must not repeat it under the call id.
  const coopFunds = state.programsState?.funds ?? {};
  const coopRecoverableCents = Object.entries(coopFunds)
    .filter(
      ([key]) =>
        key === 'coop_call_default_cents' ||
        key.startsWith('coop_call_default_cents:'),
    )
    .reduce(
      (total, [, value]) => total + Math.max(0, Math.round(value ?? 0)),
      0,
    );
  const applications = state.programsState?.applications ?? [];
  for (const marker of applications) {
    if (!marker.startsWith(COOP_CALL_PAYABLE_PREFIX)) continue;
    const id = marker.slice(COOP_CALL_PAYABLE_PREFIX.length);
    push(
      `coop-call-payable-${id}`,
      'coop_capital_call',
      `Defaulted co-op capital call ${id} recoverable balance`,
      state.clock.yearIndex,
      state.clock.day,
      coopRecoverableCents,
      true,
      'pay_coop_call',
    );
  }
  for (const obligation of state.obligations) {
    const dueYearIndex =
      obligation.dueYearIndex ??
      (obligation.dueDay >= state.clock.day
        ? state.clock.yearIndex
        : state.clock.yearIndex + 1);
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
    const scheduled =
      loan.nextInstallmentYearIndex !== undefined &&
      loan.nextInstallmentDay !== undefined &&
      (loan.remainingInstallments ?? 0) > 0;
    const dueYearIndex = scheduled
      ? (loan.nextInstallmentYearIndex as number)
      : loan.dueYearIndex;
    const dueDay = scheduled
      ? (loan.nextInstallmentDay as number)
      : loan.dueDay;
    const amountCents = scheduled
      ? Math.min(loan.installmentCents ?? loan.balanceCents, loan.balanceCents)
      : loan.balanceCents;
    push(
      `term-loan-${loan.id}`,
      'term_loan',
      scheduled
        ? `Term loan ${loan.id} instalment due`
        : `Term loan ${loan.id} balance due`,
      dueYearIndex,
      dueDay,
      amountCents,
      dueYearIndex < state.clock.yearIndex ||
        (dueYearIndex === state.clock.yearIndex && dueDay < state.clock.day),
      'repay_term_loan',
      scheduled
        ? {
            installmentCents: loan.installmentCents,
            nextPaymentYearIndex: dueYearIndex,
            nextPaymentDay: dueDay,
          }
        : undefined,
    );
  }
  for (const policy of state.insurance?.policies ?? []) {
    // Only the current coverage year's premium can be billed by
    // `insuranceBillingNight`: a policy left un-renewed (stale coverage year)
    // or already billed this crop year is not an upcoming payable.
    if (
      (policy.coverageYearIndex ?? state.clock.yearIndex) !==
      state.clock.yearIndex
    ) {
      continue;
    }
    if (policy.premiumBilledYearIndex === state.clock.yearIndex) continue;
    if (state.clock.day > policy.premiumDueDay) continue;
    // `premiumCents` is already the producer-paid share stored at enrollment
    // and billed by `insuranceBillingNight`; the wall must show the exact
    // amount the Night debit will post, not re-apply the federal subsidy
    // (F-RF-02 / F16-13). A cancelled policy keeps its non-refundable premium
    // owed for the coverage year, matching the billing pass.
    push(
      `crop-premium-${policy.policyId}`,
      'insurance_premium',
      `Crop-insurance premium ${policy.policyId}`,
      state.clock.yearIndex,
      policy.premiumDueDay,
      policy.premiumCents,
      false,
    );
  }
  for (const application of applications) {
    const policy = decodeNonCropPolicy(application);
    if (policy === null) continue;
    if (state.clock.day > policy.renewalDay) continue;
    const claims =
      state.programsState?.funds?.[`noncrop_claims_${policy.policyId}`] ?? 0;
    const inspection = findNonCropInspection(
      applications,
      policy.policyId,
      state.clock.yearIndex,
    );
    push(
      `noncrop-premium-${policy.policyId}`,
      'insurance_premium',
      `Non-crop policy ${policy.policyId} renewal premium`,
      state.clock.yearIndex,
      policy.renewalDay,
      nonCropBilledPremiumCents(policy, claims, inspection),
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
      if (
        agreement.termStartYearIndex !== undefined &&
        yearIndex < agreement.termStartYearIndex
      ) {
        continue;
      }
      LEASE_RENT_DAYS.forEach((dueDay, index) => {
        // A renewed lease bills the renewed rent from its new term onward;
        // the expiring term keeps its signed installments until then.
        const renewedInstallments =
          yearIndex >= (agreement.renewalYearIndex ?? 0) &&
          agreement.pendingRenewalAnnualRentCents !== undefined
            ? splitLeaseRent(agreement.pendingRenewalAnnualRentCents)
            : undefined;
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
          renewedInstallments?.[index] ?? agreement.installments[index] ?? 0,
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
  const prepaidInTransit = state.scheduled
    .filter(
      (item) =>
        item.kind === 'input_delivery' &&
        (item.amountCents ?? 0) > 0 &&
        (item.dueYearIndex ?? state.clock.yearIndex) * 365 + item.dueDay <= end,
    )
    .map(
      (item): UpcomingObligationItem => ({
        id: item.id,
        kind: 'prepaid_in_transit',
        label: `Prepaid input delivery${item.productId === undefined ? '' : `: ${item.productId}`}`,
        dueYearIndex: item.dueYearIndex ?? state.clock.yearIndex,
        dueDay: item.dueDay,
        amountCents: item.amountCents ?? 0,
        overdue:
          (item.dueYearIndex ?? state.clock.yearIndex) * 365 + item.dueDay <
          start,
      }),
    )
    .sort(
      (left, right) =>
        left.dueYearIndex * 365 +
        left.dueDay -
        (right.dueYearIndex * 365 + right.dueDay),
    );
  const prepaidInTransitCents = prepaidInTransit.reduce(
    (sum, item) => sum + item.amountCents,
    0,
  );
  const totalCents = items.reduce((sum, item) => sum + item.amountCents, 0);
  const overdueCents = items
    .filter((item) => item.overdue === true)
    .reduce((sum, item) => sum + item.amountCents, 0);
  return {
    items,
    totalCents,
    overdueCents,
    prepaidInTransit,
    prepaidInTransitCents,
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

/**
 * CRP rent-obligation factor for one lease (0..1). Purpose: when a leased
 * parcel is enrolled in CRP with the landlord's consent, the conserved acres
 * leave the cash-rent obligation, so the Night installment must be reduced by
 * the same `crpEnrollmentEffects` ratio the enrollment response quotes.
 */
function crpLeaseRentObligationFactor(
  state: FarmState,
  agreement: {
    readonly parcelId?: string;
    readonly leaseId: string;
    readonly conservationRestriction?: { readonly code: string };
  },
): number {
  if (agreement.conservationRestriction?.code !== 'CRP_COVER') return 1;
  const parcelId = agreement.parcelId ?? agreement.leaseId;
  if (!(state.programsState?.applications ?? []).includes(`crp:${parcelId}`)) {
    return 1;
  }
  const parcel = state.land.parcels.find(
    (candidate) => candidate.parcelId === parcelId,
  );
  if (parcel === undefined || parcel.acres <= 0) return 1;
  const effects = crpEnrollmentEffects(
    parcel.acres,
    parcel.acres,
    parcel.tenure === 'leased',
    true,
  );
  if (effects.gateCode !== 'OK') return 1;
  return Math.max(0, Math.min(1, effects.rentObligationAcres / parcel.acres));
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
  // A day-185 renewal carried into a new term takes effect before that term's
  // day-1 installment is billed.
  let next = applyPendingLeaseRenewals(
    expireRentRenegotiationsForState(state, clock),
    clock,
  );
  // A refused day-185 renewal gives the ground back once the refused term has
  // closed, so the parcel and field are never left locked and rent-free.
  next = releaseRefusedLeaseGrounds(next, clock);
  const agreements = next.leases?.agreements ?? [];
  for (const agreement of agreements) {
    if (agreement.terminated) {
      continue;
    }
    // An auction lease starts in the following crop year and a refused
    // renewal ends at the close of its current term.
    if (
      agreement.termStartYearIndex !== undefined &&
      clock.yearIndex < agreement.termStartYearIndex
    ) {
      continue;
    }
    if (
      agreement.renewalRefusedYearIndex !== undefined &&
      clock.yearIndex > agreement.renewalRefusedYearIndex
    ) {
      continue;
    }
    const dueDays: number[] = [];
    if (clock.day === 1 || clock.day === 215) dueDays.push(clock.day);
    // A lease created after an installment day backfills every missed
    // installment of the current term so the first crop year is never
    // rent-free: a day-216 lease owes both the day-1 and day-215 halves.
    if (
      agreement.termStartYearIndex === clock.yearIndex &&
      agreement.createdDay !== undefined &&
      clock.day >= agreement.createdDay
    ) {
      for (const day of LEASE_RENT_DAYS) {
        if (day < (agreement.createdDay as number) && day < clock.day) {
          if (!dueDays.includes(day)) dueDays.push(day);
        }
      }
    }
    for (const dueDay of dueDays) {
      const crpFactor = crpLeaseRentObligationFactor(next, agreement);
      const amount = Math.round(
        payableLeaseInstallmentCents(agreement, dueDay) * crpFactor,
      );
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        continue;
      }
      // One installment per lease and due day: the rent posting and the
      // uncovered-shortfall posting each stamp a stable once key, so a
      // replayed Night cannot post or dock standing twice.
      const rentOnceKey = `settlement:lease-rent:${agreement.leaseId}:${clock.yearIndex}:${dueDay}`;
      const uncoveredOnceKey = uncoveredObligationOnceKey(
        `lease_rent:${agreement.leaseId}:${dueDay}`,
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
            day: dueDay,
            amountCents: amount,
            shortfallCents,
          };
        }
        // A late installment docks the resolved landlord once per lease and
        // due day; the application key makes a repeated Night pass idempotent.
        const applicationKey = `lease:${agreement.leaseId}:late:${clock.yearIndex}:${dueDay}`;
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
          `lease_rent:${agreement.leaseId}:${dueDay}`,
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
  const returned = returnExpiredLeasedMachines(next, clock);
  if (returned.expiredMachineIds.length > 0) {
    next = {
      ...returned.state,
      // Explicit lease-return effect: the asset leaves the fleet and the
      // operator is told why, instead of a silent disappearance at expiry.
      notices: [
        ...next.notices,
        ...returned.expiredMachineIds.map((machineId) => ({
          id: uniqueNoticeId(
            `NOTICE-LEASE-RETURN-${machineId}-${clock.ticks}`,
            next.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'LEASE_RETURN',
          message: `Lease term ended for ${machineId}; the machine was returned`,
        })),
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
