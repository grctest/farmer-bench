/** Defines agent tools for estimated tax prepayments and year-end filing. */
import { DAYS_PER_CROP_YEAR } from '../../core/calendar.ts';
import { creditPledgeView } from '../../engine/credit.ts';
import { supportedDeductionCeilingCents } from '../../engine/crop-plan.ts';
import {
  buildBalanceSheetReport,
  buildCashFlowReport,
  buildFinancialReport,
} from '../../engine/financial-report.ts';
import {
  accountBalanceCents,
  closePeriod,
  postLedgerEntry,
  trialBalanceCents,
} from '../../engine/ledger.ts';
import {
  applyPendingAssetSaleGains,
  applyPendingLandSaleGains,
  applyTaxElection,
  CAPITAL_GAINS_TAXED_PREFIX,
  cashBasisTaxableIncome,
  deferredIncomePosition,
  prepaidTaxCents,
  stateDerivedTaxPosition,
  TAX_ELECTION_PREFIX,
  TAX_FILED_PREFIX,
  TAX_FILING_WINDOW_START_DAY,
  taxPrepaidCents,
  unsupportedDeductionAssessmentCents,
  untaxedCapitalGainsCents,
  validateTaxElection,
} from '../../engine/tax.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Money and risk#Tax and filings]]
// @lat: [[tool-catalog#Tool catalog#Money and risk]]
/** Shared finance-tax tool entries covering prepayments and year-end filing. */
export const financeTaxToolEntries: readonly OrderedToolDefinition[] = [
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
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: amount,
            },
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
    order: 23.5,
    tool: {
      name: 'set_tax_election',
      domain: 'finance',
      action: 'set_tax_election',
      phase: 'M/A/E',
      description:
        'Record one bounded tax depreciation election per crop year. The asset class is validated against the calibrated MACRS table and caller cost or expensing assertions against recorded purchase basis; unsupported values are rejected.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const assetClass = stringArg(input, 'assetClass');
        const result = applyTaxElection(state, state.clock, {
          ...(assetClass.length > 0 ? { assetClass } : {}),
          ...(input['expensingLimitCents'] === undefined
            ? {}
            : {
                expensingLimitCents: numberArg(
                  input,
                  'expensingLimitCents',
                  -1,
                ),
              }),
          ...(input['assetCostCents'] === undefined
            ? {}
            : { assetCostCents: numberArg(input, 'assetCostCents', -1) }),
        });
        if (!result.ok) {
          return {
            state,
            code: result.code,
            data: {
              yearIndex: state.clock.yearIndex,
              markerPrefix: `${TAX_ELECTION_PREFIX}${state.clock.yearIndex}:`,
              violations: result.violations,
              ignoredArgs: result.ignoredArgs,
            },
          };
        }
        return {
          state: result.state,
          code: 'OK',
          data: {
            yearIndex: state.clock.yearIndex,
            markerPrefix: `${TAX_ELECTION_PREFIX}${state.clock.yearIndex}:`,
            election: result.election,
            ignoredArgs: result.ignoredArgs,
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
        'File the year-end tax return from state-derived income/deductions at a provisional 20% rate, net of recorded prepayments; allowed only from day 300 of the close window and once per crop year. Unsupported claimed deductions are assessed back tax plus 25%.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const yearIndex = state.clock.yearIndex;
        const applications = state.programsState?.applications ?? [];
        if (state.clock.day < TAX_FILING_WINDOW_START_DAY) {
          return {
            state,
            code: 'OUTSIDE_FILING_WINDOW',
            data: {
              yearIndex,
              day: state.clock.day,
              windowStartDay: TAX_FILING_WINDOW_START_DAY,
            },
          };
        }
        if (
          state.finance.taxLastFiled?.yearIndex === yearIndex ||
          applications.some(
            (entry) =>
              entry.startsWith(TAX_FILED_PREFIX) &&
              entry.split(':')[1] === String(yearIndex),
          )
        ) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: { yearIndex, day: state.clock.day },
          };
        }
        // Settle every pending sale classification before measuring the
        // return so a same-day disposal cannot be taxed twice or omitted.
        const taxState = applyPendingAssetSaleGains(
          applyPendingLandSaleGains(state, state.clock),
          state.clock,
        );
        const expensingLimitCents = numberArg(input, 'expensingLimitCents', 0);
        const assetCostCents = numberArg(input, 'assetCostCents', 0);
        const claimedDeductionsCents = numberArg(
          input,
          'deductionsCents',
          numberArg(input, 'deductions', 0),
        );
        const validation = validateTaxElection(taxState, {
          expensingLimitCents,
          assetCostCents,
          ...(input['deductionsCents'] === undefined &&
          input['deductions'] === undefined
            ? {}
            : { deductionsCents: claimedDeductionsCents }),
        });
        const ignoredPenaltyArgs = ['dailyPenaltyCents', 'capCents'].filter(
          (key) => input[key] !== undefined,
        );
        const supportedCeilingCents = Math.min(
          validation.supportedDeductionsCents,
          supportedDeductionCeilingCents(taxState),
        );
        const unsupportedPenaltyCents = unsupportedDeductionAssessmentCents(
          Math.max(
            validation.unsupportedDeductionsCents,
            Math.max(
              0,
              Math.round(claimedDeductionsCents - supportedCeilingCents),
            ),
          ),
        );
        const position = stateDerivedTaxPosition(taxState);
        // Already included in the position's income and tax due; record the
        // assessed amount so the same persisted gain is not taxed next year.
        const capitalGainsCents = untaxedCapitalGainsCents(taxState);
        const income = position.incomeCents;
        const depreciationCents = position.depreciationCents;
        const expensingCents = position.expensingCents;
        const deductions =
          position.deductionsCents + depreciationCents + expensingCents;
        const due = position.taxDueCents;
        const prepaid = taxPrepaidCents(taxState);
        const payable = Math.max(0, due - prepaid) + unsupportedPenaltyCents;
        const refund = Math.max(0, prepaid - due);
        const prepaidAppliedReadCents = prepaidTaxCents(income, prepaid);
        const cashBasisIncomeCents = cashBasisTaxableIncome(
          {
            incomeCents: income,
            deductionsCents: deductions,
            estimatedPaymentsCents: prepaid,
          },
          prepaidAppliedReadCents,
        );
        const taxView = {
          deferredIncomePosition: deferredIncomePosition(
            taxState,
            validation.election,
          ),
          creditPledgeView: creditPledgeView(taxState),
          prepaidTaxCents: prepaidAppliedReadCents,
          cashBasisTaxableIncomeCents: cashBasisIncomeCents,
        };
        let ledger = taxState.ledger;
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
              data: {
                enablingTool: 'borrow_operating_line',
                requiredCents: payable,
              },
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
            ...taxState,
            ledger,
            finance: {
              ...taxState.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
              taxPrepaidCents: 0,
              taxLastFiled: {
                incomeCents: income,
                yearIndex,
                day: state.clock.day,
              },
            },
            programsState: {
              applications: [
                ...(taxState.programsState?.applications ?? []),
                `${TAX_FILED_PREFIX}${yearIndex}:${income}:${deductions}:${prepaidApplied}`,
                ...(capitalGainsCents > 0
                  ? [
                      `${CAPITAL_GAINS_TAXED_PREFIX}${yearIndex}:${capitalGainsCents}`,
                    ]
                  : []),
                ...(unsupportedPenaltyCents > 0
                  ? [
                      `tax_unsupported_deduction:${yearIndex}:${unsupportedPenaltyCents}`,
                    ]
                  : []),
              ],
              funds: taxState.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            taxableIncomeCents: position.taxableIncomeCents,
            taxDueCents: due,
            capitalGainsCents,
            prepaidCents: prepaid,
            payableCents: payable,
            refundCents: refund,
            depreciationCents,
            expensingCents,
            unsupportedDeductionsCents: validation.unsupportedDeductionsCents,
            unsupportedPenaltyCents,
            supportedDeductionsCents: supportedCeilingCents,
            supportedDeductionCeilingCents: supportedCeilingCents,
            election: validation.election,
            violations: validation.violations,
            ignoredArgs: [...validation.ignoredArgs, ...ignoredPenaltyArgs],
            ...taxView,
          },
        };
      },
    },
  },
  {
    order: 25,
    tool: {
      name: 'close_period',
      domain: 'finance',
      action: 'close_period',
      phase: 'M/A/E',
      description:
        'Close the current crop-year ledger once via the canonical closePeriod helper; closes income/expense into retained earnings and publishes a trial balance.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const yearIndex = state.clock.yearIndex;
        const marker = `period_closed:${yearIndex}`;
        const applications = state.programsState?.applications ?? [];
        const watermarkSealed =
          state.ledger.closed === true &&
          (state.ledger.closedAtTick === undefined ||
            state.clock.ticks <= state.ledger.closedAtTick);
        if (applications.includes(marker) || watermarkSealed) {
          return {
            state,
            code: 'ALREADY_CLOSED',
            data: { yearIndex, ignoredArgs: Object.keys(input) },
          };
        }
        const ledger = closePeriod(
          state.ledger,
          state.clock,
          `Period close ${yearIndex}`,
        );
        return {
          state: {
            ...state,
            ledger,
            programsState: {
              applications: [...applications, marker],
              funds: state.programsState?.funds ?? {},
            },
            notices: [
              ...state.notices,
              {
                id: `NOTICE-PERIOD-CLOSED-${yearIndex}`,
                day: state.clock.day,
                yearIndex,
                phase: state.clock.phase,
                code: 'PERIOD_CLOSED',
                message: `Ledger period ${yearIndex} closed; income and expense moved to retained earnings`,
              },
            ],
          },
          code: 'OK',
          data: {
            yearIndex,
            closedAtTick: ledger.closedAtTick ?? null,
            trialBalance: trialBalanceCents(ledger),
            balanceSheet: buildBalanceSheetReport(ledger),
          },
        };
      },
    },
  },
  {
    order: 26,
    tool: {
      name: 'get_balance_sheet',
      domain: 'finance',
      action: 'get_balance_sheet',
      phase: '*',
      description:
        'Return the canonical balance-sheet reconciliation, per-account trial balance, and persisted period-close status from the ledger.',
      invoke: (state) => {
        const closedPeriods = (state.programsState?.applications ?? [])
          .filter((entry) => entry.startsWith('period_closed:'))
          .map((entry) => Number(entry.slice('period_closed:'.length)))
          .filter((yearIndex) => Number.isSafeInteger(yearIndex))
          .sort((left, right) => left - right);
        return {
          state,
          code: 'OK',
          data: {
            ...buildBalanceSheetReport(state.ledger),
            trialBalance: trialBalanceCents(state.ledger),
            periodStatus: {
              yearIndex: state.clock.yearIndex,
              // The close is a per-year record plus a tick watermark: postings
              // after the closed tick belong to the next period.
              closed: closedPeriods.includes(state.clock.yearIndex),
              closedAtTick: state.ledger.closedAtTick ?? null,
              postable:
                state.ledger.closed !== true ||
                state.ledger.closedAtTick === undefined ||
                state.clock.ticks > state.ledger.closedAtTick,
              closedPeriods,
            },
          },
        };
      },
    },
  },
  {
    order: 27,
    tool: {
      name: 'get_cash_flow_statement',
      domain: 'finance',
      action: 'get_cash_flow_statement',
      phase: '*',
      description:
        'Return cash in/out and the current crop-year income/expense report from the same ledger postings the financial reports use.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const yearStart = state.clock.yearIndex * DAYS_PER_CROP_YEAR;
        const report = buildFinancialReport(state, {
          fromAbsoluteDay: yearStart,
          toAbsoluteDay: yearStart + state.clock.day - 1,
          ...(input['monthly'] === true ? { monthly: true } : {}),
          ...(typeof input['category'] === 'string'
            ? { category: input['category'] }
            : {}),
        });
        return {
          state,
          code: 'OK',
          data: {
            ...buildCashFlowReport(state.ledger),
            report,
          },
        };
      },
    },
  },
];
