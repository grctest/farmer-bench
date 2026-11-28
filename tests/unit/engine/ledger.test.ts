/** Double-entry ledger. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  closePeriod,
  createLedgerState,
  postLedgerEntry,
  profitAndLossCents,
} from '../../../src/farmbench/engine/ledger.ts';

const clock = initialClock();

// @lat: [[unit-engine#Engine unit tests#double-entry ledger]]
describe('double-entry ledger', () => {
  test('starts with a zeroed chart of accounts', () => {
    const ledger = createLedgerState();
    expect(ledger.postings).toHaveLength(0);
    expect(ledger.accounts.length).toBeGreaterThan(20);
    expect(accountBalanceCents(ledger, 'cash')).toBe(0);
    assertLedgerBalanced(ledger);
  });

  test('posts balanced entries and computes income', () => {
    let ledger = createLedgerState();
    ledger = postLedgerEntry(ledger, clock, 'Opening balance', [
      { accountId: 'cash', direction: 'debit', amountCents: 10_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 10_000_000,
      },
    ]);
    ledger = postLedgerEntry(ledger, clock, 'Sell corn', [
      { accountId: 'cash', direction: 'debit', amountCents: 500_000 },
      { accountId: 'crop_sales', direction: 'credit', amountCents: 500_000 },
    ]);
    ledger = postLedgerEntry(ledger, clock, 'Buy seed', [
      { accountId: 'seed', direction: 'debit', amountCents: 120_000 },
      { accountId: 'cash', direction: 'credit', amountCents: 120_000 },
    ]);

    expect(accountBalanceCents(ledger, 'cash')).toBe(10_380_000);
    expect(accountBalanceCents(ledger, 'crop_sales')).toBe(500_000);
    expect(accountBalanceCents(ledger, 'seed')).toBe(120_000);
    expect(profitAndLossCents(ledger)).toBe(380_000);
    expect(ledger.postings.map((posting) => posting.id)).toEqual([
      'POST-000001',
      'POST-000002',
      'POST-000003',
    ]);
    assertLedgerBalanced(ledger);
  });

  test('rejects postings after a period is closed', () => {
    const closed = closePeriod(createLedgerState(), clock, 'close');
    expect(closed.closed).toBe(true);
    expect(() =>
      postLedgerEntry(closed, clock, 'late', [
        { accountId: 'cash', direction: 'debit', amountCents: 100 },
        { accountId: 'crop_sales', direction: 'credit', amountCents: 100 },
      ]),
    ).toThrow(/period closed/);
  });

  test('rejects unbalanced, unknown, repeated, and non-positive entries', () => {
    const ledger = createLedgerState();
    expect(() =>
      postLedgerEntry(ledger, clock, 'Unbalanced', [
        { accountId: 'cash', direction: 'debit', amountCents: 100 },
        { accountId: 'crop_sales', direction: 'credit', amountCents: 99 },
      ]),
    ).toThrow(/not balanced/);
    expect(() =>
      postLedgerEntry(ledger, clock, 'Unknown', [
        { accountId: 'cash', direction: 'debit', amountCents: 100 },
        { accountId: 'nope', direction: 'credit', amountCents: 100 },
      ]),
    ).toThrow(/unknown ledger account/);
    expect(() =>
      postLedgerEntry(ledger, clock, 'Repeated', [
        { accountId: 'cash', direction: 'debit', amountCents: 100 },
        { accountId: 'cash', direction: 'credit', amountCents: 100 },
      ]),
    ).toThrow(/repeats account/);
    expect(() =>
      postLedgerEntry(ledger, clock, 'Zero', [
        { accountId: 'cash', direction: 'debit', amountCents: 0 },
        { accountId: 'crop_sales', direction: 'credit', amountCents: 0 },
      ]),
    ).toThrow(/positive safe integer/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(createLedgerState).not.toBeAny();
expectTypeOf(initialClock).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
expectTypeOf(profitAndLossCents).not.toBeAny();
