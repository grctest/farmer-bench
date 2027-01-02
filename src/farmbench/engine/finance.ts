/** Implements farm finance actions such as borrowing, repayment, and cash management. */
import { compareCodeUnits } from '../core/canonical.ts';
import { FarmBenchError, ToolInputError } from '../core/errors.ts';
import type { SimClock } from './clock.ts';
import { adjustNeighbourStanding } from './community.ts';
import {
  CREDIT_DISBURSEMENT_KIND,
  CREDIT_INSTALLMENT_INTERVAL_DAYS,
  CREDIT_LOAN_PREFIX,
  CREDIT_PRODUCT_AMORTIZATION,
  CREDIT_PRODUCT_TERM_DAYS,
  type CreditProduct,
  creditAbsoluteDay,
  creditDisbursementRateKey,
  creditInstallmentCents,
  creditLoanProductFromId,
  creditRateBps,
  creditYearAndDay,
  DEFAULT_PRIME_PCT,
  EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS,
  EMERGENCY_MICRO_LOAN_PREFIX,
  EMERGENCY_MICRO_PERIOD_DAYS,
  emergencyMicroLoanDrawCents,
  emergencyMicroLoanInterestCents,
  isCreditProduct,
  lenderStandingTermFactor,
  openEmergencyMicroLoan,
  pledgedCollateralHeadroomCents,
  recordLoanDefaultConsequences,
} from './credit.ts';
import { applyEffects } from './effects.ts';
import { accountBalanceCents } from './ledger.ts';
import {
  COLLATERAL_PLEDGE_PENDING_PREFIX,
  covenantDefaultOnLine,
  deriveCollateralFunds,
  isCollateralPledged,
  LIEN_PAYOFF_PREFIX,
  operatingLineDrawCeilingCents,
  pendingPledgeFor,
  recordCollateralPledge,
  resolveCollateralValueCents,
  syncLandMortgageBalances,
} from './lender.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getReputationScore,
  LENDER_REPUTATION_KEY,
  recordSaleReputation,
} from './reputation.ts';
import type { FarmState, TermLoanState } from './state/types.ts';

/** A published custom-work offer posted on the programs application seam. */
export interface CustomWorkOffer {
  readonly offerId: string;
  readonly rateCents: number;
  readonly units: number;
  readonly licenceRequired: boolean;
}

/**
 * Published cap on custom-work offers a farm may post in one season. Purpose:
 * the offer seam is agent-writable demand, so an unbounded list would let one
 * caller author an arbitrary market; eight covers a realistic week of jobs.
 * Owner: ancillary income. Sync: `post_custom_offer` enforces it against the
 * per-year counter and `publishedCustomWorkOffers` reads the same rows.
 */
export const MAX_CUSTOM_OFFERS_PER_YEAR = 8;

/** Programs funds key counting posted custom-work offers in one crop year. */
export function customOfferCountKey(yearIndex: number): string {
  return `custom_offers_posted:${yearIndex}`;
}

/** Reads the offers published by `post_custom_offer` from farm state. */
export function publishedCustomWorkOffers(
  state: FarmState,
): readonly CustomWorkOffer[] {
  return (state.programsState?.applications ?? [])
    .filter((entry) => entry.startsWith('custom_offer:'))
    .flatMap((entry) => {
      const parts = entry.split(':');
      if (parts.length !== 5) return [];
      const rateCents = Number(parts[2]);
      const units = Number(parts[3]);
      if (!Number.isSafeInteger(rateCents) || !Number.isSafeInteger(units)) {
        return [];
      }
      return [
        {
          offerId: parts[1] ?? '',
          rateCents,
          units,
          licenceRequired: parts[4] === '1',
        },
      ];
    });
}

/**
 * Resolves custom-work rate/units only against a published offer. Caller
 * supplied rate/units are never a fallback; without an offer the call is
 * rejected with `NO_OFFER`.
 */
export function resolvePublishedCustomWorkRates(
  state: FarmState,
  input: {
    readonly offerId?: string;
    readonly rateCents?: number;
    readonly units?: number;
  },
):
  | {
      readonly ok: true;
      readonly offer: CustomWorkOffer;
      readonly source: 'published_offer';
      readonly ignoredCallerArgs: readonly string[];
    }
  | {
      readonly ok: false;
      readonly code: 'NO_OFFER';
      readonly data: Record<string, unknown>;
    } {
  const offers = publishedCustomWorkOffers(state);
  const offer =
    input.offerId === undefined
      ? undefined
      : offers.find((candidate) => candidate.offerId === input.offerId);
  if (offer === undefined) {
    return {
      ok: false,
      code: 'NO_OFFER',
      data: {
        reason: 'a published custom-work offer is required',
        offerId: input.offerId ?? null,
        publishedOffers: offers.map((candidate) => candidate.offerId),
      },
    };
  }
  if (offer.licenceRequired) {
    const licensed = (state.programsState?.applications ?? []).includes(
      'custom_work_licence',
    );
    if (!licensed) {
      return {
        ok: false,
        code: 'NO_OFFER',
        data: {
          reason: 'custom_work_licence_required',
          offerId: offer.offerId,
        },
      };
    }
  }
  const ignoredCallerArgs = [
    ...(input.rateCents === undefined ? [] : ['rateCents']),
    ...(input.units === undefined ? [] : ['units']),
  ];
  return { ok: true, offer, source: 'published_offer', ignoredCallerArgs };
}

/**
 * Posts late/failed custom-work liability as a real loss even when the phase
 * cap has consumed all payable income. Cash pays first; any remainder stays as
 * accounts payable so the claim cannot silently disappear.
 */
export function postCustomWorkLateLiability(
  state: FarmState,
  postingClock: FarmState['clock'],
  liabilityCents: number,
  memo = 'Custom work late liability',
  onceKey?: string,
): FarmState {
  if (!Number.isFinite(liabilityCents) || liabilityCents <= 0) return state;
  const total = Math.round(liabilityCents);
  const cashPaidCents = Math.min(total, Math.max(0, state.finance.cashCents));
  const unpaidCents = total - cashPaidCents;
  const posted = applyEffects(
    state,
    [
      {
        type: 'post',
        memo,
        ...(onceKey === undefined ? {} : { onceKey }),
        entries: [
          {
            accountId: 'losses',
            direction: 'debit',
            amountCents: total,
          },
          ...(cashPaidCents > 0
            ? [
                {
                  accountId: 'cash',
                  direction: 'credit' as const,
                  amountCents: cashPaidCents,
                },
              ]
            : []),
          ...(unpaidCents > 0
            ? [
                {
                  accountId: 'accounts_payable',
                  direction: 'credit' as const,
                  amountCents: unpaidCents,
                },
              ]
            : []),
        ],
      },
    ],
    postingClock,
  );
  return {
    ...posted,
    finance: {
      ...posted.finance,
      cashCents: accountBalanceCents(posted.ledger, 'cash'),
    },
  };
}

// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
/**
 * Routes a custom-work standing hit to a sale-priced counterparty and to
 * community neighbour standing, so late work reaches real prices and terms.
 * The named neighbour's `neighbour:<id>` reputation record is updated too, so
 * its `lastReason`/`defaults` match the timely path.
 */
export function applyCustomWorkStandingHit(
  state: FarmState,
  postingClock: FarmState['clock'],
  clientId: string,
  hit: number,
  reason = 'custom work completed late',
): FarmState {
  const buyerId = COUNTERPARTY.contractor;
  const withBuyer = adjustReputation(state, buyerId, -Math.abs(hit), reason);
  const canonical = clientId.startsWith('neighbour:')
    ? clientId.slice('neighbour:'.length)
    : clientId;
  // `adjustNeighbourStanding` mirrors the applied delta into the
  // `neighbour:<id>` reputation record itself.
  return adjustNeighbourStanding(
    withBuyer,
    canonical,
    -Math.abs(hit),
    postingClock,
    reason,
  );
}

/** Evidence that a hired-out machine actually performed harvest work. */
export interface HarvestWorkEvidence {
  readonly ok: boolean;
  readonly orderId?: string;
  readonly machineId?: string;
  readonly hours: number;
}

/**
 * Finds a completed, machine-bound harvest work order as work evidence. A
 * bare posted offer cannot pay: the work order must be a completed harvest
 * with a machine on record. Reads persisted work-order truth, never caller
 * hours. Shared by `accept_custom_job`'s posted lane and
 * `record_ancillary_income` so both outlets enforce one evidence gate.
 */
export function completedHarvestWorkEvidence(
  state: FarmState,
  input: Record<string, unknown> = {},
): HarvestWorkEvidence {
  const requestedOrderId =
    typeof input['workOrderId'] === 'string' && input['workOrderId'].length > 0
      ? input['workOrderId']
      : typeof input['work_order_id'] === 'string' &&
          input['work_order_id'].length > 0
        ? input['work_order_id']
        : undefined;
  const requestedMachineId =
    typeof input['machineId'] === 'string' && input['machineId'].length > 0
      ? input['machineId']
      : typeof input['machine_id'] === 'string' &&
          input['machine_id'].length > 0
        ? input['machine_id']
        : undefined;
  for (const order of state.workOrders) {
    if (order.operation !== 'harvest' || order.status !== 'complete') continue;
    if (requestedOrderId !== undefined && order.id !== requestedOrderId) {
      continue;
    }
    const machineId = order.machineId ?? order.lastMachineId ?? undefined;
    if (machineId === undefined || machineId === null) continue;
    if (requestedMachineId !== undefined && machineId !== requestedMachineId) {
      continue;
    }
    const hours = Math.max(0, order.lastProgressHours ?? 0);
    if (
      order.progressPct >= 100 ||
      hours > 0 ||
      typeof order.lastProgressTick === 'number'
    ) {
      return { ok: true, orderId: order.id, machineId, hours };
    }
  }
  return { ok: false, hours: 0 };
}

// @lat: [[finance#Finance and capital#Final finance parity pass#Idempotent settlement and observation parity#Once-only settlement keys]]
/**
 * Funds marker key for one settled custom-work completion per work-evidence
 * id: a retried or replayed completion posts standing exactly once, since the
 * marker is persisted before the reputation posting. Callers key it on the
 * completed work-order evidence id (order + machine), never a caller label.
 */
export function customWorkCompletionKey(evidenceId: string): string {
  if (evidenceId.length === 0) {
    throw new RangeError('custom-work evidence id must not be empty');
  }
  return `custom_work_settled:${evidenceId}`;
}

/** True when the given work-evidence id already settled custom work. */
export function isCustomWorkSettled(
  state: FarmState,
  evidenceId: string,
): boolean {
  return (
    (state.programsState?.funds?.[customWorkCompletionKey(evidenceId)] ?? 0) > 0
  );
}

/** Records timely custom work as a sale so standing feeds price multipliers. */
export function recordCustomWorkSale(
  state: FarmState,
  revenueCents: number,
  evidenceId?: string,
): FarmState {
  if (evidenceId !== undefined && evidenceId.length > 0) {
    if (isCustomWorkSettled(state, evidenceId)) return state;
    const funds = state.programsState?.funds ?? {};
    const marked: FarmState = {
      ...state,
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: { ...funds, [customWorkCompletionKey(evidenceId)]: 1 },
      },
    };
    return recordSaleReputation(marked, COUNTERPARTY.contractor, revenueCents);
  }
  return recordSaleReputation(state, COUNTERPARTY.contractor, revenueCents);
}

/** Authoritative buyer score after a custom-work standing change. */
export function customWorkBuyerStanding(state: FarmState): number {
  return getReputationScore(state, COUNTERPARTY.contractor);
}

// @lat: [[finance#Finance and capital#Credit and debt]]
/** Borrows against the operating line and posts the cash/debt entries. */
export function borrowOperatingLine(
  state: FarmState,
  amountCents: number,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new ToolInputError('borrow amount must be a positive safe integer');
  }
  if (covenantDefaultOnLine(state)) {
    throw new RangeError('operating line is in covenant default');
  }
  const headroomCents = pledgedCollateralHeadroomCents(
    deriveCollateralFunds(state),
  );
  if (
    state.finance.debtCents + amountCents >
    state.finance.operatingLineCents + headroomCents
  ) {
    throw new RangeError('borrow amount exceeds the operating line');
  }
  // `debtCents` is the NAV authority and must move together with the ledger:
  // pre-book it so the invariant `debt === operating_loan + accrued_interest`
  // holds in the intermediate state the effect applier validates.
  const borrowed = applyEffects(
    {
      ...state,
      finance: {
        ...state.finance,
        debtCents: state.finance.debtCents + amountCents,
      },
    },
    [
      {
        type: 'post',
        memo: 'Operating line draw',
        entries: [
          { accountId: 'cash', direction: 'debit', amountCents },
          { accountId: 'operating_loan', direction: 'credit', amountCents },
        ],
      },
    ],
    postingClock,
  );
  // Any new operating draw recreates lender exposure, so a stale payoff
  // artifact cannot authorise a future lien release while debt is outstanding.
  const applications = borrowed.programsState?.applications ?? [];
  const cleared = applications.filter(
    (entry) => !entry.startsWith(LIEN_PAYOFF_PREFIX),
  );
  if (cleared.length === applications.length) return borrowed;
  return {
    ...borrowed,
    programsState: {
      applications: cleared,
      funds: borrowed.programsState?.funds ?? {},
    },
  };
}

/** Synchronizes debt records with the current finance state. */
export function syncDebt(state: FarmState, debtCents: number): FarmState {
  return { ...state, finance: { ...state.finance, debtCents } };
}

/** Repays operating-line debt: accrued interest first, then principal. */
export function repayOperatingLine(
  state: FarmState,
  amountCents: number,
): FarmState {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new ToolInputError(
      'repayment amount must be a positive safe integer',
    );
  }
  const payment = Math.min(
    amountCents,
    state.finance.debtCents,
    Math.max(0, state.finance.cashCents),
  );
  if (payment <= 0) return state;
  // Interest is carried in its own liability account; clearing it first keeps
  // `operating_loan` from going negative when the line is repaid in full.
  const accruedInterestCents = Math.max(
    0,
    accountBalanceCents(state.ledger, 'accrued_interest'),
  );
  const interestPortionCents = Math.min(payment, accruedInterestCents);
  const principalPortionCents = payment - interestPortionCents;
  const posted = applyEffects(
    {
      ...state,
      finance: {
        ...state.finance,
        debtCents: state.finance.debtCents - payment,
      },
    },
    [
      {
        type: 'post',
        memo: 'Operating line repayment',
        entries: [
          ...(interestPortionCents > 0
            ? [
                {
                  accountId: 'accrued_interest',
                  direction: 'debit' as const,
                  amountCents: interestPortionCents,
                },
              ]
            : []),
          ...(principalPortionCents > 0
            ? [
                {
                  accountId: 'operating_loan',
                  direction: 'debit' as const,
                  amountCents: principalPortionCents,
                },
              ]
            : []),
          { accountId: 'cash', direction: 'credit', amountCents: payment },
        ],
      },
    ],
  );
  const repaid = {
    ...posted,
    finance: {
      ...posted.finance,
      debtCents: state.finance.debtCents - payment,
    },
  };
  return repaid.finance.debtCents === 0
    ? recordOperatingLinePayoffCredit(repaid)
    : repaid;
}

/**
 * Bounded positive lender-standing recovery for a full operating-line payoff.
 * Purpose: lender standing (OLC-14) had only a default-hit path; a clean
 * payoff earns a small reputation credit through the same `adjustReputation`
 * authority, at most once per crop year so it cannot be farmed.
 */
function recordOperatingLinePayoffCredit(state: FarmState): FarmState {
  const key = `lender_repaid_full:${state.clock.yearIndex}`;
  const funds = state.programsState?.funds ?? {};
  if (funds[key] === 1) return state;
  const bumped = adjustReputation(
    state,
    LENDER_REPUTATION_KEY,
    3,
    'operating line repaid in full',
    state.clock,
  );
  return {
    ...bumped,
    programsState: {
      applications: bumped.programsState?.applications ?? [],
      funds: { ...(bumped.programsState?.funds ?? {}), [key]: 1 },
    },
  };
}

/** Accrues interest on outstanding debt. */
export function accrueInterest(
  state: FarmState,
  annualRateBps: number,
  days: number,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  if (state.finance.debtCents <= 0) {
    return state;
  }
  const interestCents = Math.round(
    (state.finance.debtCents * annualRateBps * days) / (10000 * 365),
  );
  if (interestCents <= 0) {
    return state;
  }
  return applyEffects(
    {
      ...state,
      finance: {
        ...state.finance,
        debtCents: state.finance.debtCents + interestCents,
      },
    },
    [
      {
        type: 'post',
        memo: 'Interest accrual',
        entries: [
          {
            accountId: 'interest',
            direction: 'debit',
            amountCents: interestCents,
          },
          {
            accountId: 'accrued_interest',
            direction: 'credit',
            amountCents: interestCents,
          },
        ],
      },
    ],
    postingClock,
  );
}

/**
 * Attaches the monthly amortisation schedule to a credit-product term loan.
 * Bullet products, emergency micro-loans and loans with an existing schedule
 * are left unchanged.
 */
function withTermLoanAmortization(
  state: FarmState,
  loan: TermLoanState,
): TermLoanState {
  if (loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)) return loan;
  if (loan.remainingInstallments !== undefined) return loan;
  const product = creditLoanProductFromId(loan.id);
  if (product === null) return loan;
  const installmentCount = CREDIT_PRODUCT_AMORTIZATION[product];
  if (installmentCount <= 1) return loan;
  const first = creditYearAndDay(
    creditAbsoluteDay(state.clock.yearIndex, state.clock.day) +
      CREDIT_INSTALLMENT_INTERVAL_DAYS,
  );
  return {
    ...loan,
    installmentCents: creditInstallmentCents(
      loan.balanceCents,
      loan.annualInterestBps,
      installmentCount,
    ),
    nextInstallmentYearIndex: first.yearIndex,
    nextInstallmentDay: first.day,
    remainingInstallments: installmentCount,
  };
}

/** Issues a term loan with explicit terms and balanced cash/liability entries. */
export function issueTermLoan(
  state: FarmState,
  loan: TermLoanState,
): FarmState {
  if (
    loan.id.length === 0 ||
    !Number.isSafeInteger(loan.balanceCents) ||
    loan.balanceCents <= 0 ||
    !Number.isSafeInteger(loan.annualInterestBps) ||
    loan.annualInterestBps < 0 ||
    !Number.isSafeInteger(loan.dueYearIndex) ||
    loan.dueYearIndex < state.clock.yearIndex ||
    !Number.isSafeInteger(loan.dueDay) ||
    loan.dueDay < 1 ||
    loan.dueDay > 365 ||
    (loan.dueYearIndex === state.clock.yearIndex &&
      loan.dueDay <= state.clock.day)
  ) {
    throw new RangeError('term loan terms are invalid or already due');
  }
  if ((state.finance.termLoans ?? []).some((item) => item.id === loan.id)) {
    throw new TypeError(`term loan ${loan.id} already exists`);
  }
  const standingFactor = lenderStandingTermFactor(state);
  const effectiveLoan =
    standingFactor === 1 || loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)
      ? { ...loan }
      : {
          ...loan,
          annualInterestBps: Math.round(
            loan.annualInterestBps * standingFactor,
          ),
        };
  const scheduledLoan = withTermLoanAmortization(state, effectiveLoan);
  const next = applyEffects(
    {
      ...state,
      finance: {
        ...state.finance,
        termLoans: [...(state.finance.termLoans ?? []), scheduledLoan],
      },
    },
    [
      {
        type: 'post',
        memo: `Term loan issued ${loan.id}`,
        entries: [
          {
            accountId: 'cash',
            direction: 'debit',
            amountCents: loan.balanceCents,
          },
          {
            accountId: 'term_loan',
            direction: 'credit',
            amountCents: loan.balanceCents,
          },
        ],
      },
    ],
  );
  return next;
}

/**
 * True when a term loan already recorded its one default event. The persisted
 * marker survives even when `defaultedLoanId` names a different loan, so a
 * second default cannot re-charge interest or consequences.
 */
export function termLoanDefaultSettled(
  state: FarmState,
  loanId: string,
): boolean {
  return (
    state.finance.defaultedLoanId === loanId ||
    (state.programsState?.funds?.[`term_loan_default_settled:${loanId}`] ?? 0) >
      0
  );
}

/** Capitalizes one night's interest on each outstanding term loan. */
export function accrueTermLoanInterest(
  state: FarmState,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  const loans = state.finance.termLoans ?? [];
  const updatedLoans: TermLoanState[] = [];
  const entries = [];
  let totalInterestCents = 0;
  for (const loan of loans) {
    // A defaulted loan is quarantined: it is not serviced or cured, and
    // capitalizing more interest on it only deepens a stuck liability.
    if (termLoanDefaultSettled(state, loan.id)) {
      updatedLoans.push(loan);
      continue;
    }
    // An emergency micro-loan carries its annual equivalent for disclosure
    // only: its flat period charge is capitalized by
    // `accrueEmergencyMicroInterest`, never by the daily annual-rate accrual.
    if (loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)) {
      updatedLoans.push(loan);
      continue;
    }
    const interestCents = Math.round(
      (loan.balanceCents * loan.annualInterestBps) / (10000 * 365),
    );
    updatedLoans.push({
      ...loan,
      balanceCents: loan.balanceCents + interestCents,
    });
    if (interestCents > 0) {
      totalInterestCents += interestCents;
    }
  }
  if (totalInterestCents === 0) {
    return state;
  }
  entries.push(
    {
      accountId: 'interest',
      direction: 'debit' as const,
      amountCents: totalInterestCents,
    },
    {
      accountId: 'term_loan',
      direction: 'credit' as const,
      amountCents: totalInterestCents,
    },
  );
  const next = applyEffects(
    syncLandMortgageBalances({
      ...state,
      finance: { ...state.finance, termLoans: updatedLoans },
    }),
    [
      {
        type: 'post',
        memo: 'Term loan interest accrual',
        entries,
      },
    ],
    postingClock,
  );
  return next;
}

/** Accrues the flat per-period charge on emergency micro-loan draws. */
export function accrueEmergencyMicroInterest(
  state: FarmState,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  const loans = state.finance.termLoans ?? [];
  if (!loans.some((loan) => loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX))) {
    return state;
  }
  const updatedLoans: TermLoanState[] = [];
  let totalInterestCents = 0;
  for (const loan of loans) {
    if (
      !loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX) ||
      termLoanDefaultSettled(state, loan.id)
    ) {
      updatedLoans.push(loan);
      continue;
    }
    // A flat period charge applies once per 10-day period, not once per Night.
    // The draw tool records the starting day so a loan cannot be compounded
    // by repeated Night passes inside the same period.
    const absoluteDay = postingClock.yearIndex * 365 + postingClock.day;
    const chargedThrough =
      loan.microInterestChargedThroughDay ??
      loan.dueYearIndex * 365 + loan.dueDay - 10;
    if (absoluteDay < chargedThrough + 10) {
      updatedLoans.push(loan);
      continue;
    }
    const interestCents = emergencyMicroLoanInterestCents(loan.balanceCents, 1);
    updatedLoans.push({
      ...loan,
      balanceCents: loan.balanceCents + interestCents,
      microInterestChargedThroughDay: absoluteDay,
    });
    totalInterestCents += interestCents;
  }
  if (totalInterestCents === 0) {
    return state;
  }
  const next = applyEffects(
    {
      ...state,
      finance: { ...state.finance, termLoans: updatedLoans },
    },
    [
      {
        type: 'post',
        memo: 'Emergency micro-loan period charge',
        entries: [
          {
            accountId: 'interest',
            direction: 'debit',
            amountCents: totalInterestCents,
          },
          {
            accountId: 'term_loan',
            direction: 'credit',
            amountCents: totalInterestCents,
          },
        ],
      },
    ],
    postingClock,
  );
  return next;
}

/** Pays matured term-loan instalments from cash and available operating credit. */
export function serviceDueTermLoans(
  state: FarmState,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  let next = state;
  const currentAbsolute = creditAbsoluteDay(
    postingClock.yearIndex,
    postingClock.day,
  );
  const hasSchedule = (loan: TermLoanState): boolean =>
    loan.nextInstallmentYearIndex !== undefined &&
    loan.nextInstallmentDay !== undefined &&
    (loan.remainingInstallments ?? 0) > 0;
  const dueAbsolute = (loan: TermLoanState): number =>
    hasSchedule(loan)
      ? creditAbsoluteDay(
          loan.nextInstallmentYearIndex as number,
          loan.nextInstallmentDay as number,
        )
      : creditAbsoluteDay(loan.dueYearIndex, loan.dueDay);
  const dueLoans = [...(state.finance.termLoans ?? [])].sort(
    (left, right) =>
      dueAbsolute(left) - dueAbsolute(right) ||
      compareCodeUnits(left.id, right.id),
  );
  for (const loan of dueLoans) {
    if (dueAbsolute(loan) > currentAbsolute) continue;
    // One default event per loan id. The marker (and the persisted
    // defaultedLoanId) keeps a later Night from repeating the rating and
    // reputation hit, and `continue` keeps servicing the remaining due loans.
    const defaultKey = `term_loan_default_settled:${loan.id}`;
    if (termLoanDefaultSettled(next, loan.id)) {
      continue;
    }
    const scheduled = hasSchedule(loan);
    const remainingInstallments = loan.remainingInstallments ?? 0;
    const finalInstalment = scheduled && remainingInstallments <= 1;
    const dueCents = scheduled
      ? finalInstalment
        ? loan.balanceCents
        : Math.min(
            loan.installmentCents ?? loan.balanceCents,
            loan.balanceCents,
          )
      : loan.balanceCents;
    const requiredDrawCents = Math.max(0, dueCents - next.finance.cashCents);
    // The auto-draw is a draw like any other: it must honour the persisted
    // lender package ceiling and pledged-collateral headroom, not just the
    // tier cap, and it is blocked while the line is in covenant default.
    // A shortfall is left to the default path below.
    const availableCreditCents = covenantDefaultOnLine(next)
      ? 0
      : Math.max(
          0,
          operatingLineDrawCeilingCents(next) - next.finance.debtCents,
        );
    if (requiredDrawCents > 0 && availableCreditCents > 0) {
      next = borrowOperatingLine(
        next,
        Math.min(requiredDrawCents, availableCreditCents),
        postingClock,
      );
    }
    if (next.finance.cashCents < dueCents) {
      const remembered = recordLoanDefaultConsequences(next, dueCents);
      next = {
        ...remembered,
        finance: {
          ...remembered.finance,
          ...(remembered.finance.defaultedLoanId === undefined
            ? { defaultedLoanId: loan.id }
            : {}),
        },
        programsState: {
          applications: remembered.programsState?.applications ?? [],
          funds: {
            ...(remembered.programsState?.funds ?? {}),
            [defaultKey]: 1,
          },
        },
      };
      continue;
    }
    const remainingBalanceCents = loan.balanceCents - dueCents;
    const principalBefore = loan.principalCents ?? loan.balanceCents;
    const accruedInterestCents = Math.max(
      0,
      loan.balanceCents - principalBefore,
    );
    const principalPaidCents = Math.max(0, dueCents - accruedInterestCents);
    const updatedLoans =
      remainingBalanceCents <= 0
        ? (next.finance.termLoans ?? []).filter((item) => item.id !== loan.id)
        : (next.finance.termLoans ?? []).map((item) => {
            if (item.id !== loan.id) return item;
            const updated: TermLoanState = {
              ...item,
              balanceCents: remainingBalanceCents,
              ...(item.principalCents === undefined
                ? {}
                : {
                    principalCents: Math.max(
                      0,
                      principalBefore - principalPaidCents,
                    ),
                  }),
              ...(scheduled
                ? (() => {
                    const nextDue = creditYearAndDay(
                      dueAbsolute(loan) + CREDIT_INSTALLMENT_INTERVAL_DAYS,
                    );
                    return {
                      nextInstallmentYearIndex: nextDue.yearIndex,
                      nextInstallmentDay: nextDue.day,
                      remainingInstallments: Math.max(
                        0,
                        remainingInstallments - 1,
                      ),
                    };
                  })()
                : {}),
            };
            return updated;
          });
    next = applyEffects(
      syncLandMortgageBalances({
        ...next,
        finance: { ...next.finance, termLoans: updatedLoans },
      }),
      [
        {
          type: 'post',
          memo: `Term loan repayment ${loan.id}`,
          entries: [
            {
              accountId: 'term_loan',
              direction: 'debit',
              amountCents: dueCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: dueCents,
            },
          ],
        },
      ],
      postingClock,
    );
  }
  return syncLandMortgageBalances(next);
}

/**
 * Opens the capped emergency micro-loan.
 * Purpose: one named engine authority for the 500,000c draw so the registry
 * handler cannot diverge from the cap or the ten-day due date. Owner: finance
 * engine. Sync: the request posts exactly one term loan under the prefix the
 * Night accrual reads.
 */
export function requestEmergencyMicro(
  state: FarmState,
  amountCents: number,
  clock: FarmState['clock'] = state.clock,
): {
  readonly state: FarmState;
  readonly loanId: string;
  readonly drawnCents: number;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly crossesYearBoundary: boolean;
} {
  const drawnCents = emergencyMicroLoanDrawCents(amountCents);
  if (!Number.isSafeInteger(drawnCents) || drawnCents <= 0) {
    throw new RangeError('emergency micro draw must be positive');
  }
  const existingLoan = openEmergencyMicroLoan(state);
  if (existingLoan !== undefined) {
    throw new FarmBenchError(
      'LIMIT_REACHED',
      `emergency micro-loan ${existingLoan.id} is already open; repay it before drawing again`,
    );
  }
  const dueDay = clock.day + EMERGENCY_MICRO_PERIOD_DAYS;
  const dueYearIndex = dueDay > 365 ? clock.yearIndex + 1 : clock.yearIndex;
  const dueDayOfYear = dueDay > 365 ? dueDay - 365 : dueDay;
  const crossesYearBoundary = dueYearIndex > clock.yearIndex;
  const funds = state.programsState?.funds ?? {};
  const priorSequence = funds['emergency_micro_seq'];
  let sequence =
    typeof priorSequence === 'number' &&
    Number.isSafeInteger(priorSequence) &&
    priorSequence >= 0
      ? priorSequence + 1
      : 1;
  // Never reuse an id: a stale sequence counter must not mint a second draw
  // under a repaid (or still open) loan's id.
  let loanId = `${EMERGENCY_MICRO_LOAN_PREFIX}${clock.yearIndex}-${clock.day}-${sequence}`;
  for (let attempt = 0; attempt < 1_000; attempt += 1) {
    const reused =
      (state.finance.termLoans ?? []).some((loan) => loan.id === loanId) ||
      funds[termLoanRepaidKey(loanId)] !== undefined;
    if (!reused) break;
    sequence += 1;
    loanId = `${EMERGENCY_MICRO_LOAN_PREFIX}${clock.yearIndex}-${clock.day}-${sequence}`;
  }
  const withSequence: FarmState = {
    ...state,
    programsState: {
      applications: state.programsState?.applications ?? [],
      funds: { ...funds, emergency_micro_seq: sequence },
    },
  };
  const next = issueTermLoan(withSequence, {
    id: loanId,
    balanceCents: drawnCents,
    annualInterestBps: EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS,
    principalCents: drawnCents,
    microInterestChargedThroughDay: clock.yearIndex * 365 + clock.day,
    dueYearIndex,
    dueDay: dueDayOfYear,
  });
  // A late draw matures in the next crop year. Disclose that instead of
  // silently issuing a loan the current run horizon will never service.
  const withHorizonNotice: FarmState = crossesYearBoundary
    ? {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-MICRO-CROSS-YEAR-${loanId}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'MICRO_LOAN_CROSS_YEAR',
            message: `Emergency micro-loan ${loanId} matures ${dueYearIndex}:${dueDayOfYear}, past the current crop-year horizon`,
          },
        ],
      }
    : next;
  return {
    state: withHorizonNotice,
    loanId,
    drawnCents,
    dueYearIndex,
    dueDay: dueDayOfYear,
    crossesYearBoundary,
  };
}

/** Funds-seam key recording a fully repaid term loan. */
export function termLoanRepaidKey(loanId: string): string {
  return `term_loan_repaid:${loanId}`;
}

/** Result of a voluntary term-loan repayment. */
export interface TermLoanRepayment {
  readonly state: FarmState;
  readonly loanId: string;
  readonly paidCents: number;
  readonly principalPortionCents: number;
  readonly interestPortionCents: number;
  readonly remainingCents: number;
  readonly closed: boolean;
  readonly clearedDefault: boolean;
}

/**
 * Flat period charge an emergency micro-loan still owes on the clock day.
 * Purpose: the Night accrual posts the charge at the ten-day boundary, so a
 * repayment inside that window would otherwise settle principal only. The
 * draw day is `dueDay - periodDays`, and the Night sets
 * `microInterestChargedThroughDay` to the posting day, so an unchanged value
 * means the first period charge is still outstanding. Owner: finance engine.
 */
function emergencyMicroPeriodChargeCents(loan: TermLoanState): number {
  if (!loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)) return 0;
  const drawDay =
    loan.dueYearIndex * 365 + loan.dueDay - EMERGENCY_MICRO_PERIOD_DAYS;
  const chargedThrough = loan.microInterestChargedThroughDay ?? drawDay;
  if (chargedThrough !== drawDay) return 0;
  return emergencyMicroLoanInterestCents(loan.balanceCents, 1);
}

/** Cash a full term-loan payoff requires today, including a pending charge. */
export function termLoanPayoffCents(loan: TermLoanState): number {
  return loan.balanceCents + emergencyMicroPeriodChargeCents(loan);
}

/** Capitalizes the pending emergency micro period charge onto the loan row. */
function settleEmergencyMicroPeriodCharge(
  state: FarmState,
  loan: TermLoanState,
  clock: SimClock,
): { readonly state: FarmState; readonly loan: TermLoanState } {
  const chargeCents = emergencyMicroPeriodChargeCents(loan);
  if (chargeCents <= 0) return { state, loan };
  const updated: TermLoanState = {
    ...loan,
    balanceCents: loan.balanceCents + chargeCents,
    // The charge covers this first ten-day period, so the next boundary is
    // the due day plus one period and the Night accrual cannot double charge.
    microInterestChargedThroughDay: loan.dueYearIndex * 365 + loan.dueDay,
  };
  const next = applyEffects(
    {
      ...state,
      finance: {
        ...state.finance,
        termLoans: (state.finance.termLoans ?? []).map((item) =>
          item.id === loan.id ? updated : item,
        ),
      },
    },
    [
      {
        type: 'post',
        memo: `Emergency micro-loan period charge ${loan.id}`,
        entries: [
          {
            accountId: 'interest',
            direction: 'debit',
            amountCents: chargeCents,
          },
          {
            accountId: 'term_loan',
            direction: 'credit',
            amountCents: chargeCents,
          },
        ],
      },
    ],
    clock,
  );
  return { state: next, loan: updated };
}

/**
 * Repays a term loan (including an emergency micro draw) from cash.
 * Purpose: the only voluntary exit from a term loan; the posting is the
 * balance authority, so the loan list and the `term_loan` account move by the
 * same amount and a repaid id is stamped on the funds seam.
 */
export function repayTermLoan(
  inputState: FarmState,
  loanId: string,
  amountCents?: number,
  postingClock: FarmState['clock'] = inputState.clock,
): TermLoanRepayment {
  const loans = inputState.finance.termLoans ?? [];
  const found = loans.find((item) => item.id === loanId);
  if (found === undefined) {
    throw new FarmBenchError('UNKNOWN_ID', `unknown term loan: ${loanId}`);
  }
  // An emergency micro draw owes one flat period charge whether the Night
  // accrual posts it at the boundary or the borrower repays inside the
  // period; settling the pending charge here closes the interest-free window.
  const settled = settleEmergencyMicroPeriodCharge(
    inputState,
    found,
    postingClock,
  );
  const state = settled.state;
  const loan = settled.loan;
  const requested = amountCents ?? loan.balanceCents;
  if (!Number.isSafeInteger(requested) || requested <= 0) {
    throw new ToolInputError(
      'repayment amount must be a positive safe integer',
    );
  }
  const payable = Math.min(requested, loan.balanceCents);
  if (state.finance.cashCents < payable) {
    throw new FarmBenchError(
      'INSUFFICIENT_FUNDS',
      `insufficient cash to repay ${loanId}: ${state.finance.cashCents}c available, ${payable}c required`,
    );
  }
  // The flat period charge is capitalized into balanceCents, so a payment
  // clears accrued charge first and principal second.
  const principalCents = loan.principalCents ?? loan.balanceCents;
  const accruedCents = Math.max(0, loan.balanceCents - principalCents);
  const interestPortionCents = Math.min(payable, accruedCents);
  const principalPortionCents = payable - interestPortionCents;
  const remainingCents = loan.balanceCents - payable;
  const closed = remainingCents === 0;
  const clearedDefault = closed && state.finance.defaultedLoanId === loanId;
  const { defaultedLoanId, ...financeBase } = state.finance;
  const settledLoans = state.finance.termLoans ?? [];
  const nextLoans = closed
    ? settledLoans.filter((item) => item.id !== loanId)
    : settledLoans.map((item) =>
        item.id !== loanId
          ? item
          : {
              ...item,
              balanceCents: remainingCents,
              ...(item.principalCents === undefined
                ? {}
                : {
                    principalCents: Math.max(
                      0,
                      item.principalCents - principalPortionCents,
                    ),
                  }),
            },
      );
  const funds = state.programsState?.funds ?? {};
  const posted = applyEffects(
    syncLandMortgageBalances({
      ...state,
      finance: {
        ...financeBase,
        termLoans: nextLoans,
        ...(clearedDefault || defaultedLoanId === undefined
          ? {}
          : { defaultedLoanId }),
      },
      ...(closed
        ? {
            programsState: {
              applications: state.programsState?.applications ?? [],
              funds: { ...funds, [termLoanRepaidKey(loanId)]: payable },
            },
          }
        : {}),
    }),
    [
      {
        type: 'post',
        memo: `Term loan repayment ${loanId}`,
        entries: [
          {
            accountId: 'term_loan',
            direction: 'debit',
            amountCents: payable,
          },
          { accountId: 'cash', direction: 'credit', amountCents: payable },
        ],
      },
    ],
    postingClock,
  );
  return {
    state: posted,
    loanId,
    paidCents: payable,
    principalPortionCents,
    interestPortionCents,
    remainingCents,
    closed,
    clearedDefault,
  };
}

/**
 * Settles due approved-credit disbursements: each due `credit_disbursement`
 * issues a per-product term loan at its approved rate. An optional collateral
 * id recorded at approval pledges the borrowing base; unknown products fall
 * back to a one-year term so the seam can never stick.
 */
export function settleDueCreditDisbursements(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const due = state.scheduled.filter(
    (item) =>
      item.kind === CREDIT_DISBURSEMENT_KIND &&
      (item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex &&
      item.dueDay === clock.day &&
      (item.amountCents ?? 0) > 0,
  );
  if (due.length === 0) return state;
  let next = state;
  for (const item of due) {
    const amountCents = item.amountCents ?? 0;
    const rawProduct = item.productId ?? '';
    const product: CreditProduct = isCreditProduct(rawProduct)
      ? rawProduct
      : 'operating_line';
    const termDays = CREDIT_PRODUCT_TERM_DAYS[product] ?? 365;
    const funds = next.programsState?.funds ?? {};
    const storedRate = funds[creditDisbursementRateKey(item.id)];
    const annualInterestBps =
      storedRate !== undefined &&
      Number.isSafeInteger(storedRate) &&
      storedRate >= 0
        ? storedRate
        : creditRateBps(product, 'C', DEFAULT_PRIME_PCT);
    const maturity = creditYearAndDay(
      creditAbsoluteDay(clock.yearIndex, clock.day) + termDays,
    );
    const loanId = `${CREDIT_LOAN_PREFIX}${product}-${item.id}`;
    next = issueTermLoan(next, {
      id: loanId,
      balanceCents: amountCents,
      principalCents: amountCents,
      annualInterestBps,
      dueYearIndex: maturity.yearIndex,
      dueDay: maturity.day,
    });
    const disbursementApps = next.programsState?.applications ?? [];
    const pledgeId = pendingPledgeFor(disbursementApps, item.id);
    const pendingPledgeMarker =
      pledgeId === null
        ? null
        : `${COLLATERAL_PLEDGE_PENDING_PREFIX}${item.id}:${pledgeId}`;
    const pledgeCollateralValid =
      pledgeId !== null && resolveCollateralValueCents(next, pledgeId) !== null;
    if (
      pledgeId !== null &&
      !isCollateralPledged(disbursementApps, pledgeId) &&
      pledgeCollateralValid
    ) {
      next = {
        ...next,
        programsState: {
          applications: recordCollateralPledge(
            disbursementApps.filter(
              (entry) =>
                entry !==
                `${COLLATERAL_PLEDGE_PENDING_PREFIX}${item.id}:${pledgeId}`,
            ),
            pledgeId,
            loanId,
            clock,
          ),
          funds: next.programsState?.funds ?? {},
        },
      };
    } else if (
      pledgeId !== null &&
      !pledgeCollateralValid &&
      pendingPledgeMarker !== null
    ) {
      // The collateral may have been sold or its receipt removed between the
      // approval and the disbursement. Never convert a stale pending pledge
      // into a binding lien: disburse and drop the pending marker.
      next = {
        ...next,
        programsState: {
          applications: (next.programsState?.applications ?? []).filter(
            (entry) => entry !== pendingPledgeMarker,
          ),
          funds: next.programsState?.funds ?? {},
        },
        notices: [
          ...next.notices,
          {
            id: `NOTICE-CREDIT-COLLATERAL-SKIPPED-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'COLLATERAL_PLEDGE_SKIPPED',
            message: `Collateral ${pledgeId} no longer resolves at disbursement; no lien recorded`,
          },
        ],
      };
    }
    const cleanedFunds = { ...(next.programsState?.funds ?? {}) };
    for (const key of Object.keys(cleanedFunds)) {
      if (key.startsWith(`credit_${item.id}_`)) delete cleanedFunds[key];
    }
    next = {
      ...next,
      programsState: {
        applications: [...(next.programsState?.applications ?? [])],
        funds: cleanedFunds,
      },
      scheduled: next.scheduled.filter(
        (scheduledItem) => scheduledItem.id !== item.id,
      ),
      notices: [
        ...next.notices,
        {
          id: `NOTICE-CREDIT-DISBURSED-${item.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'CREDIT_DISBURSED',
          message:
            `Credit disbursed: ${product} ${amountCents}c at ` +
            `${annualInterestBps}bps due ${maturity.yearIndex}:${maturity.day}`,
        },
      ],
    };
  }
  return next;
}
