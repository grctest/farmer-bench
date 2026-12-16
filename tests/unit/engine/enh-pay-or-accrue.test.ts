/** Shared pay-or-accrue ledger helper: a fine never vanishes when cash is short. */
import { describe, expect, test } from 'bun:test';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import {
  accountBalanceCents,
  createLedgerState,
  payOrAccrue,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';

// @lat: [[unit-engine#Engine unit tests#enh-pay-or-accrue]]
const clock = initialClock();

function fundedLedger(cashCents: number) {
  return postLedgerEntry(createLedgerState(), clock, 'Opening cash', [
    { accountId: 'cash', direction: 'debit', amountCents: cashCents },
    { accountId: 'owner_equity', direction: 'credit', amountCents: cashCents },
  ]);
}

describe('payOrAccrue', () => {
  test('zero cash carries the whole fine to accounts payable', () => {
    const next = payOrAccrue(
      createLedgerState(),
      clock,
      'Waste fine',
      'fines',
      25_000,
    );
    expect(accountBalanceCents(next, 'cash')).toBe(0);
    expect(accountBalanceCents(next, 'accounts_payable')).toBe(25_000);
    expect(accountBalanceCents(next, 'fines')).toBe(25_000);
    expect(next.postings).toHaveLength(1);
  });

  test('sufficient cash pays the fine without a payable', () => {
    const ledger = fundedLedger(100_000);
    const next = payOrAccrue(ledger, clock, 'Waste fine', 'fines', 25_000);
    expect(accountBalanceCents(next, 'cash')).toBe(75_000);
    expect(accountBalanceCents(next, 'accounts_payable')).toBe(0);
    expect(accountBalanceCents(next, 'fines')).toBe(25_000);
  });

  test('partial cash splits the fine between cash and payable', () => {
    const ledger = fundedLedger(10_000);
    const next = payOrAccrue(ledger, clock, 'Waste fine', 'fines', 25_000);
    expect(accountBalanceCents(next, 'cash')).toBe(0);
    expect(accountBalanceCents(next, 'accounts_payable')).toBe(15_000);
    expect(accountBalanceCents(next, 'fines')).toBe(25_000);
  });

  test('onceKey replay is a no-op', () => {
    const first = payOrAccrue(
      createLedgerState(),
      clock,
      'Waste fine',
      'fines',
      25_000,
      { onceKey: 'fine:1' },
    );
    const replay = payOrAccrue(
      first,
      clock,
      'Waste fine retry',
      'fines',
      99_000,
      {
        onceKey: 'fine:1',
      },
    );
    expect(replay).toBe(first);
    expect(replay.postings).toHaveLength(1);
    expect(accountBalanceCents(replay, 'accounts_payable')).toBe(25_000);
  });

  test('rejects negative or fractional cents', () => {
    const ledger = createLedgerState();
    expect(() => payOrAccrue(ledger, clock, 'bad', 'fines', -1)).toThrow(
      RangeError,
    );
    expect(() => payOrAccrue(ledger, clock, 'bad', 'fines', 1.5)).toThrow(
      RangeError,
    );
  });
});
