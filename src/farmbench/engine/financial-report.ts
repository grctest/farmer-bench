/** Summarizes ledger income and expense entries over a requested crop-year window. */

import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { assertSafeInteger } from '../core/money.ts';
import { clockAtTick } from './clock.ts';
import {
  type AccountDefinition,
  balanceSheetCents,
  CHART_OF_ACCOUNTS,
  cashFlowCents,
  type LedgerState,
} from './ledger.ts';
import { calendarMonthForCropYearDay } from './manure-management.ts';
import type { FarmState } from './state/types.ts';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
const ACCOUNT_BY_ID = new Map(
  CHART_OF_ACCOUNTS.map((account) => [account.id, account]),
);

/** Structured financial report range exchanged between financial report callers. */
export interface FinancialReportRange {
  readonly fromAbsoluteDay: number;
  readonly toAbsoluteDay: number;
  readonly category?: string;
  readonly monthly?: boolean;
}

/** Structured financial account total exchanged between financial report callers. */
export interface FinancialAccountTotal {
  readonly accountId: string;
  readonly name: string;
  readonly type: 'income' | 'expense';
  readonly amountCents: number;
}

/** Structured financial totals exchanged between financial report callers. */
export interface FinancialTotals {
  readonly revenueCents: number;
  readonly expensesCents: number;
  readonly netCents: number;
  readonly byAccount: readonly FinancialAccountTotal[];
}

/** Structured financial report exchanged between financial report callers. */
export interface FinancialReport extends FinancialTotals {
  readonly window: {
    readonly from: { readonly yearIndex: number; readonly day: number };
    readonly to: { readonly yearIndex: number; readonly day: number };
  };
  readonly category?: string;
  readonly monthly?: readonly {
    readonly month: string;
    readonly revenueCents: number;
    readonly expensesCents: number;
    readonly netCents: number;
  }[];
  readonly ytd?: FinancialTotals;
}

// @lat: [[finance#Finance and capital#Lifecycles and reports]]
/** Builds period totals from postings, never from current cumulative balances. */
export function buildFinancialReport(
  state: FarmState,
  range: FinancialReportRange,
): FinancialReport {
  if (
    !Number.isSafeInteger(range.fromAbsoluteDay) ||
    !Number.isSafeInteger(range.toAbsoluteDay) ||
    range.fromAbsoluteDay < 0 ||
    range.fromAbsoluteDay > range.toAbsoluteDay
  ) {
    throw new RangeError('financial report range is invalid');
  }

  const yearStartAbsoluteDay = state.clock.yearIndex * DAYS_PER_CROP_YEAR;
  const currentAbsoluteDay = yearStartAbsoluteDay + state.clock.day - 1;
  const fromAbsoluteDay = range.monthly
    ? yearStartAbsoluteDay
    : range.fromAbsoluteDay;
  const toAbsoluteDay = range.monthly
    ? currentAbsoluteDay
    : range.toAbsoluteDay;
  const totals = totalsForWindow(
    state.ledger,
    fromAbsoluteDay,
    toAbsoluteDay,
    range.category,
  );
  const from = cropYearDate(fromAbsoluteDay);
  const to = cropYearDate(toAbsoluteDay);

  if (!range.monthly) {
    return {
      window: { from, to },
      ...(range.category === undefined ? {} : { category: range.category }),
      ...totals,
    };
  }

  const monthRanges = new Map<number, { firstDay: number; lastDay: number }>();
  for (let day = 1; day <= state.clock.day; day += 1) {
    const monthNumber = calendarMonthForCropYearDay(day);
    const monthRange = monthRanges.get(monthNumber);
    if (monthRange === undefined) {
      monthRanges.set(monthNumber, { firstDay: day, lastDay: day });
    } else {
      monthRange.lastDay = day;
    }
  }
  const monthly = [...monthRanges.entries()]
    .map(([monthNumber, monthRange]) => {
      const monthTotals = totalsForWindow(
        state.ledger,
        yearStartAbsoluteDay + monthRange.firstDay - 1,
        yearStartAbsoluteDay + monthRange.lastDay - 1,
        range.category,
      );
      return {
        month: MONTH_NAMES[monthNumber - 1] ?? `Month ${monthNumber}`,
        revenueCents: monthTotals.revenueCents,
        expensesCents: monthTotals.expensesCents,
        netCents: monthTotals.netCents,
      };
    })
    .filter((month) => month.revenueCents !== 0 || month.expensesCents !== 0);

  return {
    window: { from, to },
    ...(range.category === undefined ? {} : { category: range.category }),
    ...totals,
    monthly,
    ytd: totals,
  };
}

/** Totals for window. */
function totalsForWindow(
  ledger: LedgerState,
  fromAbsoluteDay: number,
  toAbsoluteDay: number,
  category?: string,
): FinancialTotals {
  const accountTotals = new Map<string, number>();
  for (const posting of ledger.postings) {
    const postingClock = clockAtTick(posting.tick);
    const postingAbsoluteDay =
      postingClock.yearIndex * DAYS_PER_CROP_YEAR + postingClock.day - 1;
    if (
      postingAbsoluteDay < fromAbsoluteDay ||
      postingAbsoluteDay > toAbsoluteDay
    ) {
      continue;
    }
    for (const entry of posting.entries) {
      const account = ACCOUNT_BY_ID.get(entry.accountId);
      if (account === undefined) {
        throw new TypeError(
          `financial report found unknown account: ${entry.accountId}`,
        );
      }
      if (!isIncludedAccount(account, category)) continue;
      const signedAmount =
        account.type === 'income'
          ? entry.direction === 'credit'
            ? entry.amountCents
            : -entry.amountCents
          : entry.direction === 'debit'
            ? entry.amountCents
            : -entry.amountCents;
      accountTotals.set(
        account.id,
        assertSafeInteger((accountTotals.get(account.id) ?? 0) + signedAmount),
      );
    }
  }

  let revenueCents = 0;
  let expensesCents = 0;
  const byAccount = CHART_OF_ACCOUNTS.filter((account) =>
    isIncludedAccount(account, category),
  )
    .map((account) => {
      const amountCents = accountTotals.get(account.id) ?? 0;
      if (account.type === 'income') {
        revenueCents = assertSafeInteger(revenueCents + amountCents);
      } else if (account.type === 'expense') {
        expensesCents = assertSafeInteger(expensesCents + amountCents);
      }
      return {
        accountId: account.id,
        name: account.name,
        type: account.type,
        amountCents,
      };
    })
    .filter((account) => account.amountCents !== 0);

  return {
    revenueCents,
    expensesCents,
    netCents: assertSafeInteger(revenueCents - expensesCents),
    byAccount,
  };
}

/** Is included account. */
function isIncludedAccount(
  account: AccountDefinition,
  category?: string,
): account is AccountDefinition & {
  readonly type: 'income' | 'expense';
} {
  if (account.type !== 'income' && account.type !== 'expense') return false;
  if (category === undefined) return true;
  if (category === 'income' || category === 'expense') {
    return account.type === category;
  }
  // Fuel spend is booked to two expense accounts (`fuel` for tankless burn
  // and leaks, `fuel_expense` for yard/pump refuel, drying and power). A
  // caller asking for either sees the combined spend instead of half the bill.
  if (category === 'fuel' || category === 'fuel_expense') {
    return account.id === 'fuel' || account.id === 'fuel_expense';
  }
  return account.id === category;
}

/** Crop year date. */
function cropYearDate(absoluteDay: number) {
  return {
    yearIndex: Math.floor(absoluteDay / DAYS_PER_CROP_YEAR),
    day: (absoluteDay % DAYS_PER_CROP_YEAR) + 1,
  };
}

/** Structured balance sheet report exchanged between financial report callers. */
export interface BalanceSheetReport {
  readonly assetsCents: number;
  readonly liabilitiesCents: number;
  readonly equityCents: number;
  readonly retainedProfitCents: number;
  readonly balanced: boolean;
}

/** Builds the balance-sheet reconciliation from cumulative ledger balances. */
export function buildBalanceSheetReport(
  ledger: LedgerState,
): BalanceSheetReport {
  return balanceSheetCents(ledger);
}

/** Structured cash flow report exchanged between financial report callers. */
export interface CashFlowReport {
  readonly cashInCents: number;
  readonly cashOutCents: number;
  readonly netCents: number;
  readonly postingCount: number;
}

/** Builds the cash-flow reconciliation over an optional tick window. */
export function buildCashFlowReport(
  ledger: LedgerState,
  fromTick?: number,
  toTick?: number,
): CashFlowReport {
  return cashFlowCents(ledger, fromTick, toTick);
}
