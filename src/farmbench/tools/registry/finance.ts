/** Defines agent tools for financial decisions, cooperative equity, and lending. */
import { errorMessage } from '../../core/errors.ts';
import { uniqueNoticeId } from '../../core/ids.ts';
import {
  ancillaryDominanceGuard,
  ancillaryIncomeCents,
  cappedAncillaryIncomeCents,
  customWorkLateLiabilityCents,
  customWorkMarginCents,
  customWorkStandingHit,
  offFarmWageCents,
  ownerHourConflict,
  phaseAncillaryCapCents,
} from '../../engine/ancillary-income.ts';
import { certificationOrdinal } from '../../engine/certifications.ts';
import {
  COOP_EQUITY_HAIRCUT_PCT,
  capitalCallCents,
  coopDeparture,
  coopEquityValueCents,
  membershipShareCents,
} from '../../engine/coop.ts';
import {
  COOP_CAPITAL_CALL_KIND,
  COOP_FAILURE_PREFIX,
} from '../../engine/coop-system.ts';
import {
  creditDecision,
  EMERGENCY_MICRO_LOAN_CAP_CENTS,
  EMERGENCY_MICRO_LOAN_PREFIX,
  EMERGENCY_MICRO_PERIOD_PCT,
  emergencyMicroLoanDrawCents,
} from '../../engine/credit.ts';
import { upcomingObligationItems } from '../../engine/finance/obligations-night.ts';
import {
  borrowOperatingLine,
  issueTermLoan,
  repayOperatingLine,
} from '../../engine/finance.ts';
import { ANCILLARY_DOMINANCE_NOTICE_CODE } from '../../engine/finance-system.ts';
import { buildCashFlowReport } from '../../engine/financial-report.ts';
import { fsaPaymentCents } from '../../engine/fsa.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  borrowingBaseCents,
  covenantBreached,
  type LenderReadoutExtras,
  lenderPackageStatus,
  lenderReadoutExtras,
  lenderReviewWindowOpen,
  operatingLineLimit,
  operatingLineRollover,
} from '../../engine/lender.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../engine/markets.ts';
import {
  acreageReportKey,
  acreageSpotCheck,
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  FSA_ACREAGE_SPOT_TOLERANCE_PCT,
  FSA_ENROLMENT_DEADLINE_DAY,
  FSA_PAYMENT_DAY,
  filedAcreageFor,
  parseAcreageReportKey,
} from '../../engine/programs.ts';
import { adjustReputation } from '../../engine/reputation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  depreciationExpenseCents,
  estimatedTaxDue,
  expensingDeductionCents,
  taxableIncome,
} from '../../engine/tax.ts';
import {
  completeUpkeepItem,
  deferUpkeepItem,
  UPKEEP_CATEGORIES,
  type UpkeepCategory,
  type UpkeepItem,
  upkeepDebtByCategory,
  upkeepDebtLevels,
  upkeepReserve,
} from '../../engine/upkeep.ts';
import { compareUpkeepLedgers } from '../../engine/upkeep-compare.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { financeCreditToolEntries } from './finance-credit.ts';
import { financeFilingsToolEntries } from './finance-filings.ts';
import { ARC_PLC_REFERENCE_CENTS } from './programs.ts';

/** Owner hours available for ancillary work on a normal day. */
const OWNER_ANCILLARY_HOURS_AVAILABLE = 12;

/** Named compliance and certification terms inside an obligations horizon. */
function upcomingNamedDeadlines(
  state: FarmState,
  horizonDays: number,
): {
  readonly id: string;
  readonly dueDay: number;
  readonly enablingTool: string;
}[] {
  const day = state.clock.day;
  const deadlines: { id: string; dueDay: number; enablingTool: string }[] = [];
  const add = (id: string, dueDay: number, enablingTool: string) => {
    if (dueDay >= day && dueDay - day <= horizonDays) {
      deadlines.push({ id, dueDay, enablingTool });
    }
  };
  add('fsa_election', FSA_ENROLMENT_DEADLINE_DAY, 'apply_grant');
  add('fsa_acreage_report', FSA_ACREAGE_REPORT_DEADLINE_DAY, 'apply_grant');
  add('fsa_payment', FSA_PAYMENT_DAY, 'get_fsa_payment');
  for (const application of state.extendedSystems?.certifications
    ?.applications ?? []) {
    if (application.certifiedAt === undefined) continue;
    const expiry = certificationOrdinal(application.certifiedAt) + 365;
    const dueDay = expiry - state.clock.yearIndex * 365;
    if (dueDay >= 1 && dueDay <= 365) {
      add(
        `certification_expiry:${application.certificationId}`,
        dueDay,
        'get_certifications',
      );
    }
  }
  return deadlines;
}

// @lat: [[tool-catalog#Tool catalog#Money and risk]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
/** Shared finance tool entries constant used across finance calculations. */
export const financeToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 20,
    tool: {
      name: 'borrow_operating_line',
      domain: 'finance',
      action: 'borrow',
      phase: 'M/A/E',
      description: 'Borrow against the operating line.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const amount = numberArg(input, 'amountCents', 0);
        try {
          return {
            state: borrowOperatingLine(state, amount),
            code: 'OK',
            data: { amountCents: amount },
          };
        } catch (error) {
          return {
            state,
            code: 'INVALID_AMOUNT',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 21,
    tool: {
      name: 'repay_operating_line',
      domain: 'finance',
      action: 'repay',
      phase: 'M/A/E',
      description: 'Repay operating line principal.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const amount = numberArg(input, 'amountCents', 0);
        try {
          return {
            state: repayOperatingLine(state, amount),
            code: 'OK',
            data: { amountCents: amount },
          };
        } catch (error) {
          return {
            state,
            code: 'INVALID_AMOUNT',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 21.5,
    tool: {
      name: 'request_emergency_micro',
      domain: 'finance',
      action: 'borrow_emergency',
      phase: 'M/A/E',
      description:
        'Draw an emergency micro-loan capped at $5k; the Night pass accrues a flat 8% period charge on the draw.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requested = numberArg(
          input,
          'amountCents',
          numberArg(input, 'amount', 0),
        );
        if (!Number.isSafeInteger(requested) || requested <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { amountCents: requested },
          };
        }
        let capped: number;
        try {
          capped = emergencyMicroLoanDrawCents(requested);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        if (capped <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { amountCents: requested, reason: 'draw is empty' },
          };
        }
        const dueDay = state.clock.day + 10;
        const loanId = `${EMERGENCY_MICRO_LOAN_PREFIX}${state.clock.yearIndex}-${state.clock.day}-${(state.finance.termLoans ?? []).length + 1}`;
        try {
          const next = issueTermLoan(state, {
            id: loanId,
            balanceCents: capped,
            annualInterestBps: 0,
            microInterestChargedThroughDay:
              state.clock.yearIndex * 365 + state.clock.day,
            dueYearIndex:
              dueDay > 365 ? state.clock.yearIndex + 1 : state.clock.yearIndex,
            dueDay: dueDay > 365 ? dueDay - 365 : dueDay,
          });
          return {
            state: next,
            code: 'OK',
            data: {
              loanId,
              requestedCents: requested,
              drawnCents: capped,
              cappedCents: requested - capped,
              capCents: EMERGENCY_MICRO_LOAN_CAP_CENTS,
              periodRatePct: EMERGENCY_MICRO_PERIOD_PCT,
              dueYearIndex:
                dueDay > 365
                  ? state.clock.yearIndex + 1
                  : state.clock.yearIndex,
              dueDay: dueDay > 365 ? dueDay - 365 : dueDay,
            },
          };
        } catch (error) {
          return {
            state,
            code: 'INVALID_AMOUNT',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  ...financeCreditToolEntries,
  ...financeFilingsToolEntries,
  {
    order: 22,
    tool: {
      name: 'refinance_loan',
      domain: 'finance',
      action: 'refinance',
      phase: 'M/A/E',
      description:
        'Refinance a term loan before it balloons: rolls the balance plus a 1% fee into a new loan due one year later at +100 bps.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const loanId =
          stringArg(input, 'loanId') || stringArg(input, 'loan_id');
        const loans = state.finance.termLoans ?? [];
        const loan = loans.find((candidate) => candidate.id === loanId);
        if (loan === undefined) {
          return { state, code: 'UNKNOWN_LOAN', data: { loanId } };
        }
        if (state.finance.defaultedLoanId === loan.id) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { loanId, reason: 'defaulted loans cannot be refinanced' },
          };
        }
        const feeCents = Math.max(1, Math.round(loan.balanceCents * 0.01));
        const dueDay = loan.dueDay;
        const dueYearIndex = loan.dueYearIndex + 1;
        const replacementId = `${loan.id}-refi`;
        // The fee is capitalized into the replacement balance; no cash moves.
        // (issueTermLoan is not used here because it posts new-borrowing cash.)
        const replacement = {
          id: replacementId,
          balanceCents: loan.balanceCents + feeCents,
          annualInterestBps: loan.annualInterestBps + 100,
          dueYearIndex,
          dueDay,
        };
        if (
          !Number.isSafeInteger(replacement.balanceCents) ||
          replacement.balanceCents <= 0 ||
          replacement.dueYearIndex < state.clock.yearIndex ||
          (replacement.dueYearIndex === state.clock.yearIndex &&
            replacement.dueDay <= state.clock.day)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'replacement loan terms are invalid' },
          };
        }
        const next: typeof state = {
          ...state,
          finance: {
            ...state.finance,
            termLoans: [
              ...loans.filter((candidate) => candidate.id !== loan.id),
              replacement,
            ],
          },
        };
        const ledger = postLedgerEntry(
          next.ledger,
          next.clock,
          `Refinance: ${loan.id} -> ${replacementId}`,
          [
            {
              accountId: 'interest',
              direction: 'debit',
              amountCents: feeCents,
            },
            {
              accountId: 'term_loan',
              direction: 'credit',
              amountCents: feeCents,
            },
          ],
        );
        return {
          state: {
            ...next,
            ledger,
            finance: {
              ...next.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            oldLoanId: loan.id,
            newLoanId: replacementId,
            balanceCents: loan.balanceCents + feeCents,
            dueYearIndex,
            dueDay,
          },
        };
      },
    },
  },
  {
    order: 23,
    tool: {
      name: 'pay_estimated_tax',
      domain: 'finance',
      action: 'pay_estimated_tax',
      phase: 'M/A/E',
      description:
        'Remit an estimated tax prepayment; tracked against the year-end filing.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const amount = numberArg(
          input,
          'amountCents',
          numberArg(input, 'amount', 0),
        );
        if (!Number.isSafeInteger(amount) || amount <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { amount } };
        }
        if (state.finance.cashCents < amount) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: amount },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Estimated tax payment',
          [
            {
              accountId: 'prepaid_taxes',
              direction: 'debit',
              amountCents: amount,
            },
            { accountId: 'cash', direction: 'credit', amountCents: amount },
          ],
        );
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
              taxPrepaidCents: (state.finance.taxPrepaidCents ?? 0) + amount,
            },
          },
          code: 'OK',
          data: {
            prepaidCents: amount,
            totalPrepaidCents: (state.finance.taxPrepaidCents ?? 0) + amount,
          },
        };
      },
    },
  },
  {
    order: 24,
    tool: {
      name: 'file_tax_return',
      domain: 'finance',
      action: 'file_tax_return',
      phase: 'M/A/E',
      description:
        'File the year-end tax return from stated income/deductions at a provisional 20% rate, net of recorded prepayments; posts any balance due.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const income = numberArg(input, 'incomeCents', 0);
        let deductions = numberArg(input, 'deductionsCents', 0);
        const assetCostCents = numberArg(input, 'assetCostCents', 0);
        const usefulLifeYears = numberArg(input, 'usefulLifeYears', 0);
        const expensingEligibleCents = numberArg(
          input,
          'expensingEligibleCents',
          0,
        );
        const expensingLimitCents = numberArg(input, 'expensingLimitCents', 0);
        if (
          !Number.isSafeInteger(income) ||
          income < 0 ||
          !Number.isSafeInteger(deductions) ||
          deductions < 0 ||
          !Number.isSafeInteger(assetCostCents) ||
          assetCostCents < 0 ||
          !Number.isSafeInteger(usefulLifeYears) ||
          usefulLifeYears < 0 ||
          !Number.isSafeInteger(expensingEligibleCents) ||
          expensingEligibleCents < 0 ||
          !Number.isSafeInteger(expensingLimitCents) ||
          expensingLimitCents < 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { income, deductions },
          };
        }
        // Depreciation and Section-179-style expensing add to stated
        // deductions; the Night underpayment sweep reads the filed totals.
        let depreciationCents = 0;
        let expensingCents = 0;
        try {
          if (assetCostCents > 0 && usefulLifeYears > 0) {
            depreciationCents = depreciationExpenseCents(
              assetCostCents,
              usefulLifeYears,
            );
          }
          if (expensingEligibleCents > 0 || expensingLimitCents > 0) {
            expensingCents = expensingDeductionCents(
              expensingEligibleCents,
              expensingLimitCents,
            );
          }
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        deductions += depreciationCents + expensingCents;
        const due = estimatedTaxDue(
          {
            incomeCents: income,
            deductionsCents: deductions,
            estimatedPaymentsCents: 0,
          },
          2000,
        );
        const prepaid = state.finance.taxPrepaidCents ?? 0;
        const payable = Math.max(0, due - prepaid);
        const refund = Math.max(0, prepaid - due);
        let ledger = state.ledger;
        if (prepaid - refund > 0) {
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            'Apply tax prepayments',
            [
              {
                accountId: 'taxes',
                direction: 'debit',
                amountCents: prepaid - refund,
              },
              {
                accountId: 'prepaid_taxes',
                direction: 'credit',
                amountCents: prepaid - refund,
              },
            ],
          );
        }
        if (refund > 0) {
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            'Tax overpayment refund',
            [
              { accountId: 'cash', direction: 'debit', amountCents: refund },
              {
                accountId: 'prepaid_taxes',
                direction: 'credit',
                amountCents: refund,
              },
            ],
          );
        }
        if (payable > 0) {
          if (accountBalanceCents(ledger, 'cash') < payable) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: { requiredCents: payable },
            };
          }
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            'Year-end tax payment',
            [
              {
                accountId: 'taxes',
                direction: 'debit',
                amountCents: payable,
              },
              { accountId: 'cash', direction: 'credit', amountCents: payable },
            ],
          );
        }
        const prepaidApplied = prepaid - refund;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
              taxPrepaidCents: 0,
              taxLastFiled: {
                incomeCents: income,
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
              },
            },
            programsState: {
              applications: [
                ...(state.programsState?.applications ?? []),
                `tax_filed:${state.clock.yearIndex}:${income}:${deductions}:${prepaidApplied}`,
              ],
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            taxableIncomeCents: taxableIncome({
              incomeCents: income,
              deductionsCents: deductions,
              estimatedPaymentsCents: 0,
            }),
            taxDueCents: due,
            prepaidCents: prepaid,
            payableCents: payable,
            refundCents: refund,
            depreciationCents,
            expensingCents,
          },
        };
      },
    },
  },
  {
    order: 25,
    tool: {
      name: 'defer_upkeep',
      domain: 'finance',
      action: 'defer_upkeep',
      phase: 'M/A/E',
      description:
        'Defer an upkeep ledger item by id, or book a new deferred item from its category/hours/cost definition. Consumes upkeep.ts maths read-only.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const itemId =
          stringArg(input, 'itemId') || stringArg(input, 'item_id');
        if (itemId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'itemId is required' },
          };
        }
        const existing = (state.upkeep?.items ?? []).find(
          (candidate) => candidate.id === itemId,
        );
        if (existing !== undefined) {
          if (existing.status === 'done') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { itemId, reason: 'item is already complete' },
            };
          }
          const day = state.clock.day;
          const deferred = deferUpkeepItem(existing, day);
          const items = (state.upkeep?.items ?? []).map((candidate) =>
            candidate.id === itemId ? deferred : candidate,
          );
          return {
            state: { ...state, upkeep: { items } },
            code: 'OK',
            data: { itemId, status: deferred.status, deferredFromDay: day },
          };
        }
        const category = stringArg(input, 'category') as UpkeepCategory;
        if (
          !(UPKEEP_CATEGORIES as readonly string[]).includes(category as string)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { itemId, reason: `unknown upkeep category: ${category}` },
          };
        }
        const hours = numberArg(input, 'hours', 0);
        const materialsCostCents = Math.round(
          numberArg(
            input,
            'materialsCostCents',
            numberArg(input, 'costCents', 0),
          ),
        );
        const debtPoints = numberArg(input, 'debtPoints', 0);
        const dueStartDay = Math.round(numberArg(input, 'dueStartDay', 1));
        const dueEndDay = Math.round(
          numberArg(input, 'dueEndDay', dueStartDay),
        );
        if (
          !Number.isFinite(hours) ||
          hours < 0 ||
          !Number.isSafeInteger(materialsCostCents) ||
          materialsCostCents < 0 ||
          !Number.isFinite(debtPoints) ||
          debtPoints < 0 ||
          !Number.isSafeInteger(dueStartDay) ||
          dueStartDay < 1 ||
          dueStartDay > 365 ||
          !Number.isSafeInteger(dueEndDay) ||
          dueEndDay < dueStartDay ||
          dueEndDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { itemId, reason: 'invalid upkeep item definition' },
          };
        }
        if ((state.upkeep?.items ?? []).length >= 64) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { itemId, reason: 'upkeep ledger is full' },
          };
        }
        const fresh: UpkeepItem = {
          id: itemId,
          kind: stringArg(input, 'kind') || 'upkeep',
          category,
          hours,
          materialsCostCents,
          debtPoints,
          consequenceIfDeferred:
            stringArg(input, 'consequenceIfDeferred') ||
            stringArg(input, 'consequence') ||
            'deferred upkeep accrues debt',
          dueStartDay,
          dueEndDay,
          status: 'deferred',
          deferredFromDay: state.clock.day,
        };
        const items = [...(state.upkeep?.items ?? []), fresh];
        return {
          state: { ...state, upkeep: { items } },
          code: 'OK',
          data: {
            itemId,
            status: fresh.status,
            deferredFromDay: fresh.deferredFromDay,
          },
        };
      },
    },
  },
  {
    order: 26,
    tool: {
      name: 'get_upkeep',
      domain: 'finance',
      action: 'get_upkeep',
      phase: '*',
      description:
        'Return upkeep reserve estimate and, under realism_v1, the debt ledger with a vs-clean comparison.',
      invoke: (state) => {
        const assetValueCents =
          state.machinery.machines.reduce(
            (runningTotal, machine) => runningTotal + machine.resaleValueCents,
            0,
          ) +
          state.structures.reduce(
            (runningTotal, structure) =>
              runningTotal + structure.resaleValueCents,
            0,
          );
        const reserveCents = upkeepReserve(
          assetValueCents,
          0.05,
          false,
        ).reserveCents;
        if (state.runConfig?.rulesetId !== 'realism_v1') {
          return {
            state,
            code: 'OK',
            data: {
              reserveCents,
            },
          };
        }
        const items = state.upkeep?.items ?? [];
        return {
          state,
          code: 'OK',
          data: {
            reserveCents,
            ledgerSize: items.length,
            deferredCount: items.filter((item) => item.status === 'deferred')
              .length,
            debtByCategory: upkeepDebtByCategory(items),
            debtLevels: upkeepDebtLevels(items),
            // T8 comparator (information only): ledger drift vs a clean
            // (zero-debt) baseline through the consumed upkeep maths.
            debtVsClean: compareUpkeepLedgers(items, []),
          },
        };
      },
    },
  },
  {
    order: 26.25,
    tool: {
      name: 'complete_upkeep',
      domain: 'finance',
      action: 'complete_upkeep',
      phase: 'M/A/E',
      description:
        'Complete a deferred upkeep item, clearing its debt clock and posting the real labour and materials cost to the ledger.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const itemId = stringArg(input, 'itemId');
        const items = state.upkeep?.items ?? [];
        const index = items.findIndex((candidate) => candidate.id === itemId);
        const item = index >= 0 ? items[index] : undefined;
        if (item === undefined) {
          return { state, code: 'NOT_FOUND', data: { itemId } };
        }
        if (item.status === 'done') {
          return { state, code: 'ALREADY_SETTLED', data: { itemId } };
        }
        const hourlyWageCents =
          (state.labour?.workers ?? []).find((worker) => worker.employed)
            ?.hourlyWageCents ?? 1_800;
        const laborCostCents = Math.max(
          0,
          Math.round(item.hours * hourlyWageCents),
        );
        const materialsCents = Math.max(0, Math.round(item.materialsCostCents));
        const totalCents = laborCostCents + materialsCents;
        const nextItems = items.map((candidate, candidateIndex) =>
          candidateIndex === index ? completeUpkeepItem(candidate) : candidate,
        );
        if (totalCents <= 0) {
          return {
            state: { ...state, upkeep: { items: nextItems } },
            code: 'OK',
            data: { itemId, status: 'done', costCents: 0 },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Complete upkeep: ${itemId}`,
          [
            ...(materialsCents > 0
              ? [
                  {
                    accountId: 'repairs',
                    direction: 'debit' as const,
                    amountCents: materialsCents,
                  },
                ]
              : []),
            ...(laborCostCents > 0
              ? [
                  {
                    accountId: 'labor',
                    direction: 'debit' as const,
                    amountCents: laborCostCents,
                  },
                ]
              : []),
            {
              accountId: 'cash',
              direction: 'credit' as const,
              amountCents: totalCents,
            },
          ],
        );
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            upkeep: { items: nextItems },
          },
          code: 'OK',
          data: {
            itemId,
            status: 'done',
            costCents: totalCents,
            laborCostCents,
            materialsCents,
          },
        };
      },
    },
  },
  {
    order: 26.5,
    tool: {
      name: 'get_upcoming_obligations',
      domain: 'finance',
      action: 'get_obligations',
      phase: '*',
      description:
        'Return known cash payables inside an N-day horizon (default 30): scheduled contractor/lease/co-op payments, recorded obligations, term-loan balances, crop and non-crop premiums, lease rent, wages payable and property-tax installments. Receivables, prepaid deliveries and parked limit orders are excluded.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          horizonDays: { type: 'integer', minimum: 1, maximum: 365 },
          horizon_days: { type: 'integer', minimum: 1, maximum: 365 },
          // Finance is a dry-run domain: accept the preview flag the
          // provider schema advertises so dispatch validation agrees.
          dry_run: {
            type: 'boolean',
            description:
              'When true, preview the invocation against isolated state without mutating the farm.',
          },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const requested =
          typeof input['horizonDays'] === 'number'
            ? input['horizonDays']
            : typeof input['horizon_days'] === 'number'
              ? input['horizon_days']
              : 30;
        if (!Number.isInteger(requested) || requested < 1 || requested > 365) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'horizonDays',
              reason: 'horizon must be an integer from 1 to 365 days',
            },
          };
        }
        return {
          state,
          code: 'OK',
          data: {
            ...upcomingObligationItems(state, requested),
            deadlines: upcomingNamedDeadlines(state, requested),
          },
        };
      },
    },
  },
  {
    order: 26.6,
    tool: {
      name: 'project_cash_flow',
      domain: 'finance',
      action: 'project_cash_flow',
      phase: '*',
      readOnly: true,
      description:
        'Project the cash balance over an N-day horizon (default 30): known payables due, cash on hand, projected shortfall, and the ledger cash-flow reconciliation. Use before committing to new spending when the observation warns of a payable wall.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          horizonDays: { type: 'integer', minimum: 1, maximum: 365 },
          horizon_days: { type: 'integer', minimum: 1, maximum: 365 },
          // Finance is a dry-run domain: accept the preview flag the
          // provider schema advertises so dispatch validation agrees.
          dry_run: {
            type: 'boolean',
            description:
              'When true, preview the invocation against isolated state without mutating the farm.',
          },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const requested =
          typeof input['horizonDays'] === 'number'
            ? input['horizonDays']
            : typeof input['horizon_days'] === 'number'
              ? input['horizon_days']
              : 30;
        if (!Number.isInteger(requested) || requested < 1 || requested > 365) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'horizonDays',
              reason: 'horizon must be an integer from 1 to 365 days',
            },
          };
        }
        const obligations = upcomingObligationItems(state, requested);
        const projectedBalanceCents =
          state.finance.cashCents - obligations.totalCents;
        return {
          state,
          code: 'OK',
          data: {
            obligations,
            cashOnHandCents: state.finance.cashCents,
            projectedBalanceCents,
            shortfallCents: Math.max(0, -projectedBalanceCents),
            critical: projectedBalanceCents < 0,
            ledgerCashFlow: buildCashFlowReport(state.ledger),
          },
        };
      },
    },
  },
  {
    order: 27,
    tool: {
      name: 'get_credit_status',
      domain: 'finance',
      action: 'get_credit',
      phase: '*',
      description: 'Return a credit decision.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const rating = (stringArg(input, 'rating') || 'B') as 'A' | 'B' | 'C';
        const amount = numberArg(input, 'amountCents', 0);
        const product = stringArg(input, 'product') || 'government_direct';
        const decision = creditDecision(rating, amount, product, {
          commercialDenialOnRecord: input['commercialDenialOnRecord'] === true,
          cashFlowProjectionFiled: input['cashFlowProjectionFiled'] === true,
          farmPlanFiled: input['farmPlanFiled'] === true,
          downPaymentPct: numberArg(input, 'downPaymentPct', 0),
          newStorage: input['newStorage'] === true,
          promotionalRateOffered: input['promotionalRateOffered'] === true,
        });
        return {
          state,
          code: 'OK',
          data: decision,
        };
      },
    },
  },
  {
    order: 31,
    tool: {
      name: 'get_lender_status',
      domain: 'finance',
      action: 'get_lender',
      phase: '*',
      description: 'Return borrowing base and covenant status.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const base = borrowingBaseCents(
          numberArg(input, 'receivablesCents', 0),
          numberArg(input, 'inventoryCents', 0),
          numberArg(input, 'haircutPct', 0.2),
        );
        const breached = covenantBreached(
          numberArg(input, 'debtCents', 0),
          numberArg(input, 'ebitdaCents', 0),
          numberArg(input, 'maxRatio', 8),
        );
        const day = Math.round(numberArg(input, 'day', 1));
        const filed = Array.isArray(input['filedDocuments'])
          ? input['filedDocuments'].filter(
              (item): item is string => typeof item === 'string',
            )
          : [];
        const packageStatus = lenderPackageStatus(filed);
        const openBreaches = Math.max(
          0,
          Math.round(numberArg(input, 'openBreaches', 0)),
        );
        const lineLimit = operatingLineLimit(
          numberArg(input, 'tierCapCents', base),
          base,
          packageStatus,
        );
        const rollover = operatingLineRollover({
          day,
          packageStatus,
          openBreaches,
        });
        let extras: LenderReadoutExtras;
        try {
          extras = lenderReadoutExtras({
            openBreaches,
            packageComplete: packageStatus.complete,
            rating: stringArg(input, 'rating') || 'B',
            guaranteePct: numberArg(input, 'guaranteePct', 0),
            guaranteedAmountCents: numberArg(input, 'guaranteedAmountCents', 0),
            baseRateBps: numberArg(input, 'baseRateBps', 0),
          });
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        return {
          state,
          code: 'OK',
          data: {
            borrowingBaseCents: base,
            covenantBreached: breached,
            reviewWindowOpen: lenderReviewWindowOpen(day),
            package: packageStatus,
            lineLimit,
            rollover,
            standingBand: extras.standingBand,
            rating: extras.rating,
            ...(extras.guarantee === undefined
              ? {}
              : { guarantee: extras.guarantee }),
            termLoans: (state.finance?.termLoans ?? []).map((loan) => ({
              id: loan.id,
              balanceCents: loan.balanceCents,
              annualInterestBps: loan.annualInterestBps,
              dueYearIndex: loan.dueYearIndex,
              dueDay: loan.dueDay,
            })),
            defaultedLoanId: state.finance?.defaultedLoanId ?? null,
          },
        };
      },
    },
  },
  {
    order: 37,
    tool: {
      name: 'get_fsa_payment',
      domain: 'finance',
      action: 'get_fsa',
      phase: '*',
      description:
        'Return FSA payment. Calculator mode (baseAcres/rate/enrolled) or ARC/PLC mode (programId arc_plc + crop: uses the recorded election, base acres, APH yield, and the market-vs-reference shortfall).',
      invoke: (state, args) => {
        const input = asRecord(args);
        if (
          stringArg(input, 'programId') === 'arc_plc' ||
          stringArg(input, 'program') === 'arc_plc'
        ) {
          const crop = stringArg(input, 'crop');
          const electionEntry = (state.programsState?.applications ?? []).find(
            (candidate) =>
              candidate === `arc_plc:ARC:${crop}` ||
              candidate === `arc_plc:PLC:${crop}`,
          );
          const baseAcres = state.programs.baseAcres[crop] ?? 0;
          const aphYield = state.programs.aph[crop] ?? 0;
          const referenceCents = ARC_PLC_REFERENCE_CENTS[crop] ?? 0;
          const enrolled =
            electionEntry !== undefined &&
            state.clock.day <= FSA_ENROLMENT_DEADLINE_DAY;
          if (
            input['spotCheck'] === true &&
            filedAcreageFor(
              state.programsState?.applications ?? [],
              state.clock.yearIndex,
              crop,
            ) === null
          ) {
            return {
              state,
              code: 'ACREAGE_REPORT_MISSING',
              data: {
                programId: 'arc_plc',
                crop,
                paymentCents: 0,
                enrolled,
                reason: 'no acreage report is on file for this crop year',
              },
            };
          }
          if (!enrolled || referenceCents <= 0 || baseAcres <= 0) {
            return {
              state,
              code: 'OK',
              data: {
                programId: 'arc_plc',
                crop,
                paymentCents: 0,
                enrolled,
              },
            };
          }
          const spot =
            marketPrice(
              state.market ?? createMarketState(),
              marketCrop(crop),
            ) ?? 0;
          // Provisional PLC-style deficiency: shortfall vs reference, paid on
          // 85% of base acres times APH program yield.
          const shortfall = Math.max(0, referenceCents - spot);
          const paymentCents = Math.round(
            shortfall * baseAcres * 0.85 * aphYield,
          );
          const applications = state.programsState?.applications ?? [];
          const filed = filedAcreageFor(
            applications,
            state.clock.yearIndex,
            crop,
          );
          const plantedAcres = state.fields.reduce((total, field) => {
            const stand = field.cropStand;
            if (stand === undefined) return total;
            return marketCrop(stand.cropId) === marketCrop(crop)
              ? total + field.acres
              : total;
          }, 0);
          const spotCheckRequested =
            input['spotCheck'] === true || filed !== null;
          const election = electionEntry?.split(':')[1];
          const funds = state.programsState?.funds ?? {};
          const benchmarkCentsPerAcre = funds[`fsa_arc_benchmark_${crop}`] ?? 0;
          const benchmarkHistoryYears =
            funds[`fsa_arc_history_years_${crop}`] ?? 0;
          const benchmark =
            election === 'ARC'
              ? {
                  benchmarkCentsPerAcre,
                  benchmarkHistoryYears,
                }
              : {};
          if (spotCheckRequested) {
            if (filed === null) {
              return {
                state,
                code: 'ACREAGE_REPORT_MISSING',
                data: {
                  programId: 'arc_plc',
                  crop,
                  paymentCents: 0,
                  enrolled,
                  plantedAcres,
                  reason: 'no acreage report is on file for this crop year',
                },
              };
            }
            const verification = acreageSpotCheck({
              filedAcres: filed.filedAcres,
              plantedAcres,
              tolerancePct: FSA_ACREAGE_SPOT_TOLERANCE_PCT,
            });
            if (!verification.passed) {
              return {
                state,
                code: 'ACREAGE_SPOT_CHECK_FAILED',
                data: {
                  programId: 'arc_plc',
                  crop,
                  paymentCents: 0,
                  enrolled,
                  election: electionEntry?.split(':')[1],
                  baseAcres,
                  filedAcres: filed.filedAcres,
                  plantedAcres,
                  acreageSpotCheck: verification,
                  reason: verification.code,
                },
              };
            }
            return {
              state,
              code: 'OK',
              data: {
                programId: 'arc_plc',
                crop,
                election: electionEntry?.split(':')[1],
                baseAcres,
                referenceCentsPerUnit: referenceCents,
                spotCentsPerUnit: spot,
                paymentCents,
                enrolled,
                filedAcres: filed.filedAcres,
                plantedAcres,
                acreageSpotCheck: verification,
                ...benchmark,
              },
            };
          }
          return {
            state,
            code: 'OK',
            data: {
              programId: 'arc_plc',
              crop,
              election: electionEntry?.split(':')[1],
              baseAcres,
              referenceCentsPerUnit: referenceCents,
              spotCentsPerUnit: spot,
              paymentCents,
              enrolled,
              ...benchmark,
            },
          };
        }
        const payment = fsaPaymentCents(
          numberArg(input, 'baseAcres', 0),
          numberArg(input, 'paymentRateCentsPerAcre', 0),
          input['enrolled'] === true,
        );
        return { state, code: 'OK', data: { paymentCents: payment } };
      },
    },
  },
  {
    order: 36.11,
    tool: {
      name: 'file_acreage_report',
      domain: 'finance',
      action: 'file_acreage_report',
      phase: 'M/A/E',
      description:
        'File the per-crop acreage report directly, including from a lease-only farm. Re-filing the same year and acreage is idempotent.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const crop = marketCrop(
          stringArgAny(input, 'crop', 'commodity', 'programId') ||
            stringArgAny(input, 'cropId'),
        );
        const filedAcres = numberArg(
          input,
          'filedAcres',
          numberArg(input, 'acres', 0),
        );
        const yearIndex = Math.round(
          numberArg(
            input,
            'year',
            numberArg(input, 'yearIndex', state.clock.yearIndex),
          ),
        );
        if (
          crop.length === 0 ||
          !Number.isFinite(filedAcres) ||
          filedAcres <= 0 ||
          !Number.isSafeInteger(yearIndex) ||
          yearIndex < 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { crop, filedAcres, yearIndex },
          };
        }
        const applications = state.programsState?.applications ?? [];
        const prior = applications
          .map(parseAcreageReportKey)
          .find(
            (report) =>
              report !== null &&
              report.yearIndex === yearIndex &&
              report.crop === crop,
          );
        if (
          prior !== null &&
          prior !== undefined &&
          prior.filedAcres === filedAcres
        ) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: { crop, filedAcres, yearIndex },
          };
        }
        const key = acreageReportKey({ yearIndex, crop, filedAcres });
        const nextApplications = [
          ...applications.filter((application) => {
            const parsed = parseAcreageReportKey(application);
            return !(
              parsed !== null &&
              parsed.yearIndex === yearIndex &&
              parsed.crop === crop
            );
          }),
          key,
        ];
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            crop,
            filedAcres,
            yearIndex,
            key,
            deadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
            filedDay: state.clock.day,
          },
        };
      },
    },
  },
  {
    order: 36,
    tool: {
      name: 'get_coop_equity',
      domain: 'finance',
      action: 'get_coop',
      phase: '*',
      description:
        'Return co-op equity value; defaults to the farm state unless equityCents is supplied.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const haircutPct = numberArg(
          input,
          'haircutPct',
          COOP_EQUITY_HAIRCUT_PCT,
        );
        const equityCents = numberArg(
          input,
          'equityCents',
          state.extendedSystems?.coop?.equityCents ?? 0,
        );
        const value = coopEquityValueCents(equityCents, haircutPct);
        return {
          state,
          code: 'OK',
          data: {
            valueCents: value,
            haircutPct,
            ...(input['equityCents'] === undefined
              ? {
                  equityCents,
                  shares: state.extendedSystems?.coop?.membershipShares ?? 0,
                }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 36.1,
    tool: {
      name: 'join_coop',
      domain: 'finance',
      action: 'join_coop',
      phase: 'M/A/E',
      description:
        'Buy one co-op membership share and join the patronage pool; equity enters NAV at the published haircut.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const shares = numberArg(input, 'shares', 1);
        if (!Number.isSafeInteger(shares) || shares <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { shares },
          };
        }
        const costCents = membershipShareCents(shares);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: costCents },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Co-op membership',
          [
            {
              accountId: 'coop_equity',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
        const prior = state.extendedSystems?.coop;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            extendedSystems: {
              ...state.extendedSystems,
              coop: {
                equityCents: (prior?.equityCents ?? 0) + costCents,
                membershipShares: (prior?.membershipShares ?? 0) + shares,
                ...(prior?.cashPatronageCents === undefined
                  ? {}
                  : { cashPatronageCents: prior.cashPatronageCents }),
              },
            },
          },
          code: 'OK',
          data: {
            shares,
            costCents,
            equityCents: (prior?.equityCents ?? 0) + costCents,
          },
        };
      },
    },
  },
  {
    order: 36.2,
    tool: {
      name: 'coop_capital_call',
      domain: 'finance',
      action: 'coop_capital_call',
      phase: 'M/A/E',
      description:
        'Post a co-op capital call as cash into co-op equity at a share of standing equity.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const coop = state.extendedSystems?.coop;
        if (coop === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'farm holds no co-op membership' },
          };
        }
        const callPct = numberArg(
          input,
          'callPct',
          numberArg(input, 'call', 0),
        );
        let callCents = 0;
        try {
          callCents = capitalCallCents(coop.equityCents, callPct);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        if (callCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { callPct, reason: 'capital call is empty' },
          };
        }
        if (state.finance.cashCents < callCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: callCents },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Co-op capital call',
          [
            {
              accountId: 'coop_equity',
              direction: 'debit',
              amountCents: callCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: callCents },
          ],
        );
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            extendedSystems: {
              ...state.extendedSystems,
              coop: {
                ...coop,
                equityCents: coop.equityCents + callCents,
                capitalCallCents: (coop.capitalCallCents ?? 0) + callCents,
              },
            },
          },
          code: 'OK',
          data: {
            callCents,
            callPct,
            capitalCallCents: (coop.capitalCallCents ?? 0) + callCents,
          },
        };
      },
    },
  },
  {
    order: 36.25,
    tool: {
      name: 'schedule_coop_capital_call',
      domain: 'finance',
      action: 'schedule_coop_capital_call',
      phase: 'M/A/E',
      description:
        'Schedule a co-op capital call for Night settlement instead of posting it now. The call is a known payable in get_upcoming_obligations and is posted as cash into co-op equity by the Night sweep; no ledger cash moves until then.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const coop = state.extendedSystems?.coop;
        if (coop === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'farm holds no co-op membership' },
          };
        }
        const callPct = numberArg(
          input,
          'callPct',
          numberArg(input, 'call', 0),
        );
        let callCents = 0;
        try {
          callCents = capitalCallCents(coop.equityCents, callPct);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        if (callCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { callPct, reason: 'capital call is empty' },
          };
        }
        if (state.finance.cashCents < callCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: callCents },
          };
        }
        const dueDay =
          numberArg(input, 'dueDay', state.clock.day) || state.clock.day;
        const dueYearIndex = numberArg(
          input,
          'dueYearIndex',
          state.clock.yearIndex,
        );
        const id = `COOPCALL-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`;
        return {
          state: {
            ...state,
            scheduled: [
              ...state.scheduled,
              {
                id,
                kind: COOP_CAPITAL_CALL_KIND,
                dueDay,
                dueYearIndex,
                amountCents: callCents,
              },
            ],
          },
          code: 'OK',
          data: {
            id,
            kind: COOP_CAPITAL_CALL_KIND,
            callCents,
            callPct,
            dueDay,
            dueYearIndex,
          },
        };
      },
    },
  },
  {
    order: 36.26,
    tool: {
      name: 'record_coop_failure',
      domain: 'finance',
      action: 'record_coop_failure',
      phase: 'M/A/E',
      description:
        'Record a co-op failure event for the current crop year. The Night sweep settles it by writing co-op equity down to zero and clearing the stale coop_equity ledger asset, filing a loss notice.',
      invoke: (state) => {
        const coop = state.extendedSystems?.coop;
        if (coop === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'farm holds no co-op membership' },
          };
        }
        const key = `${COOP_FAILURE_PREFIX}${state.clock.yearIndex}`;
        const applications = state.programsState?.applications ?? [];
        if (applications.includes(key)) {
          return { state, code: 'ALREADY_FILED', data: { key } };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: [...applications, key],
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: { key, yearIndex: state.clock.yearIndex },
        };
      },
    },
  },
  {
    order: 36.3,
    tool: {
      name: 'leave_coop',
      domain: 'finance',
      action: 'leave_coop',
      phase: 'M/A/E',
      description:
        'Leave the co-op, applying the forfeiture schedule to allocated equity.',
      invoke: (state) => {
        const coop = state.extendedSystems?.coop;
        if (coop === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'farm holds no co-op membership' },
          };
        }
        const departure = coopDeparture(coop.equityCents);
        let ledger = state.ledger;
        if (departure.forfeitedEquityCents > 0) {
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            'Co-op departure forfeiture',
            [
              {
                accountId: 'losses',
                direction: 'debit',
                amountCents: departure.forfeitedEquityCents,
              },
              {
                accountId: 'coop_equity',
                direction: 'credit',
                amountCents: departure.forfeitedEquityCents,
              },
            ],
          );
        }
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            extendedSystems: {
              ...state.extendedSystems,
              coop: {
                ...coop,
                equityCents: departure.retainedEquityCents,
                membershipShares: 0,
              },
            },
          },
          code: 'OK',
          data: departure,
        };
      },
    },
  },
  {
    order: 58.5,
    tool: {
      name: 'post_custom_offer',
      domain: 'finance',
      action: 'post_custom_offer',
      phase: 'M/A/E',
      description:
        'List a custom-work offer so record_ancillary_income settles only against published rate and units. Optionally grant the custom-work licence in the same call.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const offerId = stringArg(input, 'offerId');
        const rateCents = Math.round(numberArg(input, 'rateCents', 0));
        const units = Math.round(numberArg(input, 'units', 0));
        if (
          offerId.length === 0 ||
          !Number.isSafeInteger(rateCents) ||
          rateCents <= 0 ||
          !Number.isSafeInteger(units) ||
          units <= 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { offerId, rateCents, units },
          };
        }
        const applications = state.programsState?.applications ?? [];
        const key = `custom_offer:${offerId}:${rateCents}:${units}:${input['licenceRequired'] === true ? 1 : 0}`;
        if (applications.includes(key)) {
          return { state, code: 'ALREADY_SETTLED', data: { offerId } };
        }
        const nextApplications = [...applications, key];
        if (
          input['licenceGranted'] === true &&
          !nextApplications.includes('custom_work_licence')
        ) {
          nextApplications.push('custom_work_licence');
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: { offerId, rateCents, units, key },
        };
      },
    },
  },
  {
    order: 59,
    tool: {
      name: 'record_ancillary_income',
      domain: 'finance',
      action: 'record_ancillary',
      phase: 'M/A/E',
      description:
        'Record an ancillary custom-work offer. The published phase cap truncates gross income and costs are netted through the ledger; calls without a rate/unit offer return NO_OFFER.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const applications = state.programsState?.applications ?? [];
        // Custom-work offer-posting table: when offers are posted on the
        // seam, only a listed offerId settles; otherwise NO_OFFER.
        const listedOffers = applications.filter((entry) =>
          entry.startsWith('custom_offer:'),
        );
        const offerId =
          typeof input['offerId'] === 'string' ? input['offerId'] : null;
        let listedOffer: {
          readonly rateCents: number;
          readonly units: number;
          readonly licenceRequired: boolean;
        } | null = null;
        if (listedOffers.length > 0) {
          if (offerId === null) {
            return {
              state,
              code: 'NO_OFFER',
              data: {
                reason: 'no listed custom-work offer matches this call',
              },
            };
          }
          for (const entry of listedOffers) {
            const parts = entry.split(':');
            if (parts[1] !== offerId || parts.length !== 5) continue;
            const rate = Number(parts[2]);
            const offerUnits = Number(parts[3]);
            if (
              !Number.isSafeInteger(rate) ||
              !Number.isSafeInteger(offerUnits)
            ) {
              continue;
            }
            listedOffer = {
              rateCents: rate,
              units: offerUnits,
              licenceRequired: parts[4] === '1',
            };
          }
          if (listedOffer === null) {
            return {
              state,
              code: 'NO_OFFER',
              data: {
                reason: 'no listed custom-work offer matches this call',
                offerId,
              },
            };
          }
          if (
            listedOffer.licenceRequired &&
            !applications.includes('custom_work_licence')
          ) {
            return {
              state,
              code: 'LICENCE_REQUIRED',
              data: {
                offerId,
                reason: 'this custom-work offer requires a licence flag',
              },
            };
          }
        }
        const rateCents =
          listedOffer?.rateCents ?? numberArg(input, 'rateCents', 0);
        const units = listedOffer?.units ?? numberArg(input, 'units', 0);
        if (rateCents <= 0 || units <= 0) {
          return {
            state,
            code: 'NO_OFFER',
            data: {
              reason: 'no ancillary income offers are currently modeled',
            },
          };
        }
        const offFarmHours = Math.max(0, numberArg(input, 'offFarmHours', 0));
        const wageCentsPerHour = Math.max(
          0,
          numberArg(input, 'wageCentsPerHour', 0),
        );
        const ownerAvailable =
          state.extendedSystems?.ownerInjury?.unavailable !== true;
        const ownerHoursAvailable = ownerAvailable
          ? OWNER_ANCILLARY_HOURS_AVAILABLE
          : 0;
        const ownerHours = numberArg(input, 'ownerHours', units + offFarmHours);
        if (
          (input['ownerHours'] !== undefined ||
            offFarmHours > 0 ||
            !ownerAvailable) &&
          ownerHourConflict(ownerHours, ownerHoursAvailable)
        ) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: { ownerHours, ownerHoursAvailable },
          };
        }
        const wageCents = offFarmWageCents(
          offFarmHours,
          wageCentsPerHour,
          ownerAvailable,
        );
        const grossCents = ancillaryIncomeCents(
          units,
          rateCents,
          wageCents,
          Number.MAX_SAFE_INTEGER,
        );
        const phase = (
          state.clock.phase === 'night' ? 'evening' : state.clock.phase
        ) as 'morning' | 'afternoon' | 'evening';
        const dominanceTripped = ancillaryDominanceGuard(grossCents, phase);
        const prior = state.extendedSystems?.ancillary;
        const samePhase =
          prior?.capPhase === phase &&
          prior.capDay === state.clock.day &&
          prior.capYearIndex === state.clock.yearIndex;
        const alreadyRecorded = samePhase
          ? (prior?.recordedThisPhaseCents ?? 0)
          : 0;
        const capCents = phaseAncillaryCapCents(phase);
        const remainingCap = Math.max(0, capCents - alreadyRecorded);
        const dominanceBlocked = dominanceTripped && remainingCap === 0;
        const capped = cappedAncillaryIncomeCents(grossCents, phase);
        const recordedCents = dominanceBlocked
          ? 0
          : Math.min(capped.incomeCents, remainingCap);
        const seasonIncomeCents = prior?.incomeCents ?? 0;
        const fuelCents = Math.max(
          0,
          Math.round(numberArg(input, 'fuelCents', 0)),
        );
        const laborCents = Math.max(
          0,
          Math.round(numberArg(input, 'laborCents', 0)),
        );
        const wearCents = Math.max(
          0,
          Math.round(numberArg(input, 'wearCents', 0)),
        );
        const travelCents = Math.max(
          0,
          Math.round(numberArg(input, 'travelCents', 0)),
        );
        const costCents = fuelCents + laborCents + wearCents + travelCents;
        const daysLate = Math.max(
          0,
          Math.round(numberArg(input, 'daysLate', 0)),
        );
        const completed = input['completed'] !== false;
        const clientIdRaw =
          typeof input['clientId'] === 'string' && input['clientId'].length > 0
            ? input['clientId']
            : null;
        const clientId = clientIdRaw ?? 'custom_work_client';
        if (daysLate > 0 || !completed) {
          const canonical = clientId.startsWith('neighbour:')
            ? clientId.slice('neighbour:'.length)
            : clientId;
          const knownNeighbours = new Set(
            (state.neighbours ?? []).map((neighbour) => neighbour.id),
          );
          if (clientIdRaw === null || !knownNeighbours.has(canonical)) {
            return {
              state,
              code: 'UNKNOWN_NEIGHBOUR',
              data: {
                clientId,
                reason: 'late or failed custom work must name a real neighbour',
              },
            };
          }
        }
        const liabilityCents = Math.min(
          recordedCents,
          customWorkLateLiabilityCents({ rateCents, units, daysLate }),
        );
        const marginCents = customWorkMarginCents({
          rateCents: 1,
          units: recordedCents,
          fuelCents,
          laborCents,
          wearCents,
          travelCents,
        });
        const netCents = marginCents - liabilityCents;
        if (recordedCents === 0 && costCents === 0 && liabilityCents === 0) {
          return {
            state,
            code: 'OK',
            data: {
              grossCents,
              recordedCents: 0,
              costCents: 0,
              netCents: 0,
              cappedCents: grossCents,
              dominanceTripped,
              dominanceBlocked,
              phaseCapCents: capCents,
              seasonIncomeCents,
            },
          };
        }
        const entries = [
          ...(netCents > 0
            ? [
                {
                  accountId: 'cash',
                  direction: 'debit' as const,
                  amountCents: netCents,
                },
              ]
            : netCents < 0
              ? [
                  {
                    accountId: 'cash',
                    direction: 'credit' as const,
                    amountCents: -netCents,
                  },
                ]
              : []),
          ...(fuelCents > 0
            ? [
                {
                  accountId: 'fuel',
                  direction: 'debit' as const,
                  amountCents: fuelCents,
                },
              ]
            : []),
          ...(laborCents > 0
            ? [
                {
                  accountId: 'labor',
                  direction: 'debit' as const,
                  amountCents: laborCents,
                },
              ]
            : []),
          ...(wearCents > 0
            ? [
                {
                  accountId: 'repairs',
                  direction: 'debit' as const,
                  amountCents: wearCents,
                },
              ]
            : []),
          ...(travelCents > 0
            ? [
                {
                  accountId: 'contractor_expense',
                  direction: 'debit' as const,
                  amountCents: travelCents,
                },
              ]
            : []),
          ...(recordedCents > 0
            ? [
                {
                  accountId: 'custom_work',
                  direction: 'credit' as const,
                  amountCents: recordedCents,
                },
              ]
            : []),
          ...(liabilityCents > 0
            ? [
                {
                  accountId: 'losses',
                  direction: 'debit' as const,
                  amountCents: liabilityCents,
                },
              ]
            : []),
        ];
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Record ancillary custom work',
          entries,
        );
        let working: typeof state = {
          ...state,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          ledger,
          notices:
            dominanceTripped && !dominanceBlocked && alreadyRecorded === 0
              ? [
                  ...state.notices,
                  {
                    id: uniqueNoticeId(
                      `NOTICE-ANCILLARY-DOMINANCE-${state.clock.yearIndex}-${state.clock.day}`,
                      state.notices,
                    ),
                    day: state.clock.day,
                    yearIndex: state.clock.yearIndex,
                    phase: state.clock.phase,
                    code: ANCILLARY_DOMINANCE_NOTICE_CODE,
                    message:
                      'high-severity: ancillary income reached the phase dominance ceiling; further capped work this phase earns nothing',
                  },
                ]
              : state.notices,
          extendedSystems: {
            ...state.extendedSystems,
            ancillary: {
              incomeCents:
                (state.extendedSystems?.ancillary?.incomeCents ?? 0) +
                recordedCents,
              capYearIndex: state.clock.yearIndex,
              capDay: state.clock.day,
              capPhase: phase,
              recordedThisPhaseCents: alreadyRecorded + recordedCents,
            },
          },
        };
        let standingHit = 0;
        if (daysLate > 0 || !completed) {
          standingHit = customWorkStandingHit(daysLate, completed);
          working = adjustReputation(
            working,
            clientId,
            -standingHit,
            completed ? 'custom work late' : 'custom work failed',
          );
        }
        return {
          state: working,
          code: 'OK',
          data: {
            grossCents,
            recordedCents,
            costCents,
            netCents,
            cappedCents: grossCents - recordedCents,
            dominanceTripped,
            dominanceBlocked,
            phaseCapCents: capCents,
            seasonIncomeCents,
            liabilityCents,
            ...(standingHit > 0 ? { standingHit, clientId } : {}),
          },
        };
      },
    },
  },
];
