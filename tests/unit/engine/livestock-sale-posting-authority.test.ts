/**
 * Wave 9: `livestockSaleBookValueEntries` is the single sale-settlement
 * authority. It books every account at most once, reconciles removed book
 * value against proceeds, and sends a shortfall to `losses`.
 */
import { describe, expect, test } from 'bun:test';
import type { LedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { livestockSaleBookValueEntries } from '../../../src/farmbench/engine/livestock-value.ts';

// @lat: [[unit-engine#Engine unit tests#movement, culls and disposal]]
function debitCents(entry: LedgerEntry): number {
  return entry.direction === 'debit' ? entry.amountCents : -entry.amountCents;
}

function expectOneLegPerAccount(entries: readonly LedgerEntry[]): void {
  const accounts = entries.map((entry) => entry.accountId);
  expect(new Set(accounts).size).toBe(accounts.length);
  const debits = entries
    .filter((entry) => entry.direction === 'debit')
    .reduce((total, entry) => total + entry.amountCents, 0);
  const credits = entries
    .filter((entry) => entry.direction === 'credit')
    .reduce((total, entry) => total + entry.amountCents, 0);
  expect(debits).toBe(credits);
  expect(entries.reduce((total, entry) => total + debitCents(entry), 0)).toBe(
    0,
  );
}

describe('livestock sale settlement authority', () => {
  test('a gain credits livestock_sales with proceeds over book value', () => {
    const entries = livestockSaleBookValueEntries(400, {
      proceedsCents: 1_000,
      proceedsAccountId: 'cash',
    });
    expectOneLegPerAccount(entries);
    expect(entries).toEqual([
      { accountId: 'cash', direction: 'debit', amountCents: 1_000 },
      { accountId: 'livestock', direction: 'credit', amountCents: 400 },
      { accountId: 'livestock_sales', direction: 'credit', amountCents: 600 },
    ]);
  });

  test('a shortfall debits losses, never the asset twice', () => {
    const entries = livestockSaleBookValueEntries(1_000, {
      proceedsCents: 400,
      proceedsAccountId: 'receivables',
    });
    expectOneLegPerAccount(entries);
    expect(entries).toEqual([
      { accountId: 'receivables', direction: 'debit', amountCents: 400 },
      { accountId: 'livestock', direction: 'credit', amountCents: 1_000 },
      { accountId: 'losses', direction: 'debit', amountCents: 600 },
    ]);
  });

  test('write-off loss aggregates with a sale shortfall into one losses leg', () => {
    const entries = livestockSaleBookValueEntries(300, {
      proceedsCents: 500,
      writeOffCents: 200,
    });
    expectOneLegPerAccount(entries);
    expect(entries).toEqual([
      { accountId: 'cash', direction: 'debit', amountCents: 500 },
      { accountId: 'livestock', direction: 'credit', amountCents: 500 },
      { accountId: 'losses', direction: 'debit', amountCents: 200 },
      { accountId: 'livestock_sales', direction: 'credit', amountCents: 200 },
    ]);
  });

  test('product book value leaves inventory and reduces the margin', () => {
    const entries = livestockSaleBookValueEntries(100, {
      proceedsCents: 500,
      inventoryBookValueCents: 200,
    });
    expectOneLegPerAccount(entries);
    expect(entries).toEqual([
      { accountId: 'cash', direction: 'debit', amountCents: 500 },
      { accountId: 'inventory', direction: 'credit', amountCents: 200 },
      { accountId: 'livestock', direction: 'credit', amountCents: 100 },
      { accountId: 'livestock_sales', direction: 'credit', amountCents: 200 },
    ]);
  });

  test('no proceeds still derecognizes book value through losses', () => {
    const entries = livestockSaleBookValueEntries(250);
    expectOneLegPerAccount(entries);
    expect(entries).toEqual([
      { accountId: 'livestock', direction: 'credit', amountCents: 250 },
      { accountId: 'losses', direction: 'debit', amountCents: 250 },
    ]);
  });

  test('zero settlement emits nothing', () => {
    expect(livestockSaleBookValueEntries(0)).toEqual([]);
    expect(
      livestockSaleBookValueEntries(0, { proceedsCents: 0, writeOffCents: 0 }),
    ).toEqual([]);
  });

  test('invalid cents and proceed accounts are refused', () => {
    expect(() => livestockSaleBookValueEntries(-1)).toThrow(RangeError);
    expect(() => livestockSaleBookValueEntries(1.5)).toThrow(RangeError);
    expect(() =>
      livestockSaleBookValueEntries(1, { proceedsCents: -1 }),
    ).toThrow(RangeError);
    expect(() =>
      livestockSaleBookValueEntries(1, {
        proceedsAccountId: 'livestock' as 'cash',
      }),
    ).toThrow(RangeError);
  });
});
