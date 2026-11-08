/** Defines agent tools for financial decisions, cooperative equity, and lending. */
import {
  COOP_EQUITY_HAIRCUT_PCT,
  coopEquityValueCents,
} from '../../engine/coop.ts';
import { creditDecision } from '../../engine/credit.ts';
import {
  borrowOperatingLine,
  repayOperatingLine,
} from '../../engine/finance.ts';
import { fsaPaymentCents } from '../../engine/fsa.ts';
import {
  borrowingBaseCents,
  covenantBreached,
  lenderPackageStatus,
  lenderReviewWindowOpen,
  operatingLineLimit,
  operatingLineRollover,
} from '../../engine/lender.ts';
import { upkeepReserve } from '../../engine/upkeep.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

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
    order: 26,
    tool: {
      name: 'get_upkeep',
      domain: 'finance',
      action: 'get_upkeep',
      phase: '*',
      description: 'Return upkeep reserve estimate.',
      invoke: (state) => {
        const assetValueCents =
          state.machinery.machines.reduce((t, m) => t + m.resaleValueCents, 0) +
          state.structures.reduce((t, s) => t + s.resaleValueCents, 0);
        return {
          state,
          code: 'OK',
          data: {
            reserveCents: upkeepReserve(assetValueCents, 0.05, false)
              .reserveCents,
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
          },
        };
      },
    },
  },
  {
    order: 35,
    tool: {
      name: 'get_fsa_payment',
      domain: 'finance',
      action: 'get_fsa',
      phase: '*',
      description: 'Return FSA payment.',
      invoke: (state, args) => {
        const input = asRecord(args);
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
      description: 'Return co-op equity value.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const haircutPct = numberArg(
          input,
          'haircutPct',
          COOP_EQUITY_HAIRCUT_PCT,
        );
        const value = coopEquityValueCents(
          numberArg(input, 'equityCents', 0),
          haircutPct,
        );
        return {
          state,
          code: 'OK',
          data: { valueCents: value, haircutPct },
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
      description: 'Record ancillary income from an active offer.',
      invoke: (state) => ({
        state,
        code: 'NO_OFFER',
        data: { reason: 'no ancillary income offers are currently modeled' },
      }),
    },
  },
];
