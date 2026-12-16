/** The ledger invariant re-applies the writer's rules to the persisted journal. */
import { describe, expect, test } from 'bun:test';
import {
  assertLedgerBalanced,
  closePeriod,
  createLedgerState,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';

// @lat: [[unit-engine#Engine unit tests#ledger-invariant-journal]]
const clock = { day: 1, phase: 'morning' as const, ticks: 4 };
const entry = (accountId: string, direction: 'debit' | 'credit', amountCents: number) => ({
  accountId,
  direction,
  amountCents,
});

function seededLedger() {
  return postLedgerEntry(createLedgerState(), clock, 'Opening', [
    entry('cash', 'debit', 10_000),
    entry('owner_equity', 'credit', 10_000),
  ]);
}

describe('ledger invariant matches the writer', () => {
  test('a forged account row is rejected', () => {
    const ledger = seededLedger();
    const forged = {
      ...ledger,
      accounts: ledger.accounts.map((account) =>
        account.accountId === 'cash'
          ? {
              ...account,
              // Keep the global totals balanced so only the journal
              // reconciliation can catch the forgery.
              debitsCents: account.debitsCents + 1,
              creditsCents: account.creditsCents + 1,
            }
          : account,
      ),
    };
    expect(() => assertLedgerBalanced(forged)).toThrow(
      /does not match its journal/,
    );
  });

  test('a journal entry for an unregistered account is rejected', () => {
    const ledger = seededLedger();
    const orphan = {
      ...ledger,
      accounts: ledger.accounts.filter(
        (account) =>
          account.accountId !== 'cash' &&
          account.accountId !== 'owner_equity',
      ),
    };
    expect(() => assertLedgerBalanced(orphan)).toThrow(
      /unregistered account cash/,
    );
  });

  test('duplicate once keys are rejected', () => {
    const first = postLedgerEntry(
      createLedgerState(),
      clock,
      'Once',
      [entry('cash', 'debit', 100), entry('crop_sales', 'credit', 100)],
      'once:test',
    );
    const duplicated = {
      ...first,
      postings: [
        ...first.postings,
        { ...first.postings[0], id: 'POST-999998' },
      ],
    };
    expect(() => assertLedgerBalanced(duplicated)).toThrow(
      /duplicate ledger once key/,
    );
  });

  test('a posting with one entry is rejected', () => {
    const ledger = seededLedger();
    const malformed = {
      ...ledger,
      postings: [
        ...ledger.postings,
        {
          id: 'POST-999999',
          day: 1,
          phase: 'morning' as const,
          tick: 4,
          memo: 'malformed',
          entries: [entry('cash', 'debit', 5)],
        },
      ],
    };
    expect(() => assertLedgerBalanced(malformed)).toThrow(
      /at least two entries/,
    );
  });

  test('a replay at the closed tick cannot pass through the once-key short-circuit', () => {
    const posted = postLedgerEntry(
      createLedgerState(),
      clock,
      'Once',
      [entry('cash', 'debit', 100), entry('crop_sales', 'credit', 100)],
      'once:closed',
    );
    const closed = closePeriod(posted, clock, 'Close');
    expect(() =>
      postLedgerEntry(
        closed,
        clock,
        'Replay',
        [entry('cash', 'debit', 100), entry('crop_sales', 'credit', 100)],
        'once:closed',
      ),
    ).toThrow(/closed/);
  });
});
