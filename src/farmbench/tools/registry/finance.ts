/** Defines agent tools for financial decisions, cooperative equity, and lending. */

import { cappedAncillaryIncomeCents } from '../../engine/ancillary-income.ts';
import {
  COOP_EQUITY_HAIRCUT_PCT,
  coopEquityValueCents,
  membershipShareCents,
} from '../../engine/coop.ts';
import { creditDecision } from '../../engine/credit.ts';
import {
  borrowOperatingLine,
  repayOperatingLine,
} from '../../engine/finance.ts';
import { fsaPaymentCents } from '../../engine/fsa.ts';
import { accountBalanceCents, post } from '../../engine/ledger.ts';
import {
  borrowingBaseCents,
  covenantBreached,
  lenderPackageStatus,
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
  acreageSpotCheck,
  FSA_ACREAGE_SPOT_TOLERANCE_PCT,
  filedAcreageFor,
} from '../../engine/programs.ts';
import { estimatedTaxDue, taxableIncome } from '../../engine/tax.ts';
import {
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
} from '../registry-types.ts';
import { ARC_PLC_DEADLINE_DAY, ARC_PLC_REFERENCE_CENTS } from './programs.ts';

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
            data: { message: (error as Error).message },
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
            data: { message: (error as Error).message },
          };
        }
      },
    },
  },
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
        const ledger = post(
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
        const ledger = post(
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
        const deductions = numberArg(input, 'deductionsCents', 0);
        if (
          !Number.isSafeInteger(income) ||
          income < 0 ||
          !Number.isSafeInteger(deductions) ||
          deductions < 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { income, deductions },
          };
        }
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
          ledger = post(ledger, state.clock, 'Apply tax prepayments', [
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
          ]);
        }
        if (refund > 0) {
          ledger = post(ledger, state.clock, 'Tax overpayment refund', [
            { accountId: 'cash', direction: 'debit', amountCents: refund },
            {
              accountId: 'prepaid_taxes',
              direction: 'credit',
              amountCents: refund,
            },
          ]);
        }
        if (payable > 0) {
          if (accountBalanceCents(ledger, 'cash') < payable) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: { requiredCents: payable },
            };
          }
          ledger = post(ledger, state.clock, 'Year-end tax payment', [
            {
              accountId: 'taxes',
              direction: 'debit',
              amountCents: payable,
            },
            { accountId: 'cash', direction: 'credit', amountCents: payable },
          ]);
        }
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
          state.machinery.machines.reduce((t, m) => t + m.resaleValueCents, 0) +
          state.structures.reduce((t, s) => t + s.resaleValueCents, 0);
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
          commercialDenialOnRecord: input.commercialDenialOnRecord === true,
          cashFlowProjectionFiled: input.cashFlowProjectionFiled === true,
          farmPlanFiled: input.farmPlanFiled === true,
          downPaymentPct: numberArg(input, 'downPaymentPct', 0),
          newStorage: input.newStorage === true,
          promotionalRateOffered: input.promotionalRateOffered === true,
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
        const filed = Array.isArray(input.filedDocuments)
          ? input.filedDocuments.filter(
              (item): item is string => typeof item === 'string',
            )
          : [];
        const packageStatus = lenderPackageStatus(filed);
        const lineLimit = operatingLineLimit(
          numberArg(input, 'tierCapCents', base),
          base,
          packageStatus,
        );
        const rollover = operatingLineRollover({
          day,
          packageStatus,
          openBreaches: Math.max(
            0,
            Math.round(numberArg(input, 'openBreaches', 0)),
          ),
        });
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
            state.clock.day <= ARC_PLC_DEADLINE_DAY;
          if (
            input.spotCheck === true &&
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
          const spotCheckRequested = input.spotCheck === true || filed !== null;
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
            },
          };
        }
        const payment = fsaPaymentCents(
          numberArg(input, 'baseAcres', 0),
          numberArg(input, 'paymentRateCentsPerAcre', 0),
          input.enrolled === true,
        );
        return { state, code: 'OK', data: { paymentCents: payment } };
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
            ...(input.equityCents === undefined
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
        const ledger = post(state.ledger, state.clock, 'Co-op membership', [
          {
            accountId: 'coop_equity',
            direction: 'debit',
            amountCents: costCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: costCents },
        ]);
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
        const rateCents = numberArg(input, 'rateCents', 0);
        const units = numberArg(input, 'units', 0);
        if (rateCents <= 0 || units <= 0) {
          return {
            state,
            code: 'NO_OFFER',
            data: {
              reason: 'no ancillary income offers are currently modeled',
            },
          };
        }
        const grossCents = Math.round(rateCents * units);
        const phase = (
          state.clock.phase === 'night' ? 'evening' : state.clock.phase
        ) as 'morning' | 'afternoon' | 'evening';
        const capped = cappedAncillaryIncomeCents(grossCents, phase);
        const recordedCents = capped.incomeCents;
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
        if (costCents >= recordedCents) {
          return {
            state,
            code: 'NEGATIVE_MARGIN',
            data: { grossCents, recordedCents, costCents },
          };
        }
        const netCents = recordedCents - costCents;
        const entries = [
          {
            accountId: 'cash',
            direction: 'debit' as const,
            amountCents: netCents,
          },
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
          {
            accountId: 'custom_work',
            direction: 'credit' as const,
            amountCents: recordedCents,
          },
        ];
        const ledger = post(
          state.ledger,
          state.clock,
          'Record ancillary custom work',
          entries,
        );
        return {
          state: {
            ...state,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            ledger,
            extendedSystems: {
              ...state.extendedSystems,
              ancillary: {
                incomeCents:
                  (state.extendedSystems?.ancillary?.incomeCents ?? 0) +
                  recordedCents,
              },
            },
          },
          code: recordedCents < grossCents ? 'ANCILLARY_CAPPED' : 'OK',
          data: {
            grossCents,
            recordedCents,
            costCents,
            netCents,
            cappedCents: grossCents - recordedCents,
          },
        };
      },
    },
  },
];
