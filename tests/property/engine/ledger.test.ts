/** Ledger posting and report properties. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  balanceSheetCents,
  CHART_OF_ACCOUNTS,
  cashFlowCents,
  closePeriod,
  createLedgerState,
  type LedgerEntry,
  type LedgerState,
  postLedgerEntry,
  profitAndLossCents,
  trialBalanceCents,
} from '../../../src/farmbench/engine/ledger.ts';

const clock = initialClock();
const ACCOUNT_IDS = CHART_OF_ACCOUNTS.map((account) => account.id);

/** Distinct accounts. */
function distinctAccounts(left: string, right: string): [string, string] {
  if (left !== right) return [left, right];
  const alternate = ACCOUNT_IDS.find((id) => id !== left);
  if (alternate === undefined)
    throw new Error('chart of accounts is too small');
  return [left, alternate];
}

/** Entries for. */
function entriesFor(
  debitAccountId: string,
  creditAccountId: string,
  amountCents: number,
): LedgerEntry[] {
  return [
    { accountId: debitAccountId, direction: 'debit', amountCents },
    { accountId: creditAccountId, direction: 'credit', amountCents },
  ];
}

/** Assert reconciled. */
function assertReconciled(ledger: LedgerState): void {
  assertLedgerBalanced(ledger);
  const sheet = balanceSheetCents(ledger);
  expect(sheet.balanced).toBe(true);
  expect(sheet.assetsCents).toBe(
    sheet.liabilitiesCents + sheet.equityCents + sheet.retainedProfitCents,
  );
  const trial = trialBalanceCents(ledger);
  const assets = trial
    .filter((row) => row.type === 'asset')
    .reduce((total, row) => total + row.balanceCents, 0);
  const liabilities = trial
    .filter((row) => row.type === 'liability')
    .reduce((total, row) => total + row.balanceCents, 0);
  const equity = trial
    .filter((row) => row.type === 'equity')
    .reduce((total, row) => total + row.balanceCents, 0);
  expect(assets).toBe(liabilities + equity + profitAndLossCents(ledger));
}

// @lat: [[property-engine#Engine property tests#ledger posting and report properties]]
describe('ledger posting and report properties', () => {
  test('every accepted posting stream balances and reconciles', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(
            fc.constantFrom(...ACCOUNT_IDS),
            fc.constantFrom(...ACCOUNT_IDS),
            fc.integer({ min: 1, max: 5_000_000 }),
            fc.string({ maxLength: 12 }),
          ),
          { minLength: 1, maxLength: 40 },
        ),
        (postings) => {
          let ledger = createLedgerState();
          for (const [left, right, amountCents, memo] of postings) {
            const [debit, credit] = distinctAccounts(left, right);
            ledger = postLedgerEntry(
              ledger,
              clock,
              memo,
              entriesFor(debit, credit, amountCents),
            );
            assertLedgerBalanced(ledger);
          }
          assertReconciled(ledger);
          expect(ledger.postings).toHaveLength(postings.length);
        },
      ),
      { numRuns: 80 },
    );
  });

  test('period close clears income and expense balances into retained earnings', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(
            fc.constantFrom(...ACCOUNT_IDS),
            fc.constantFrom(...ACCOUNT_IDS),
            fc.integer({ min: 1, max: 100_000 }),
          ),
          { minLength: 1, maxLength: 30 },
        ),
        (postings) => {
          let ledger = createLedgerState();
          for (const [left, right, amountCents] of postings) {
            const [debit, credit] = distinctAccounts(left, right);
            ledger = postLedgerEntry(
              ledger,
              clock,
              'property posting',
              entriesFor(debit, credit, amountCents),
            );
          }
          const profitBefore = profitAndLossCents(ledger);
          const retainedBefore = accountBalanceCents(
            ledger,
            'retained_earnings',
          );
          const cashBefore = accountBalanceCents(ledger, 'cash');
          const closed = closePeriod(ledger, clock, 'year end');

          expect(profitAndLossCents(closed)).toBe(0);
          expect(accountBalanceCents(closed, 'retained_earnings')).toBe(
            retainedBefore + profitBefore,
          );
          expect(accountBalanceCents(closed, 'cash')).toBe(cashBefore);
          assertReconciled(closed);
        },
      ),
      { numRuns: 60 },
    );
  });

  test('cash-flow windows reconcile to the cash entries they contain', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 500_000 }), {
          minLength: 1,
          maxLength: 30,
        }),
        fc.integer({ min: 0, max: 10 }),
        fc.integer({ min: 11, max: 40 }),
        (amounts, fromTick, toTick) => {
          let ledger = createLedgerState();
          let cashIn = 0;
          let cashOut = 0;
          let count = 0;
          for (const [index, amountCents] of amounts.entries()) {
            const tick = index % 4;
            const postingClock = { ...clock, ticks: tick };
            const cashInflow = index % 2 === 0;
            const entries: LedgerEntry[] = cashInflow
              ? [
                  { accountId: 'cash', direction: 'debit', amountCents },
                  {
                    accountId: 'crop_sales',
                    direction: 'credit',
                    amountCents,
                  },
                ]
              : [
                  { accountId: 'seed', direction: 'debit', amountCents },
                  { accountId: 'cash', direction: 'credit', amountCents },
                ];
            ledger = postLedgerEntry(
              ledger,
              postingClock,
              'cash property',
              entries,
            );
            if (tick >= fromTick && tick <= toTick) {
              count += 1;
              if (cashInflow) cashIn += amountCents;
              else cashOut += amountCents;
            }
          }
          const flow = cashFlowCents(ledger, fromTick, toTick);
          expect(flow.cashInCents).toBe(cashIn);
          expect(flow.cashOutCents).toBe(cashOut);
          expect(flow.netCents).toBe(cashIn - cashOut);
          expect(flow.postingCount).toBe(count);
        },
      ),
      { numRuns: 60 },
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CHART_OF_ACCOUNTS).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(balanceSheetCents).not.toBeAny();
expectTypeOf(cashFlowCents).not.toBeAny();
expectTypeOf(closePeriod).not.toBeAny();
expectTypeOf(createLedgerState).not.toBeAny();
expectTypeOf(initialClock).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
expectTypeOf(profitAndLossCents).not.toBeAny();
expectTypeOf(trialBalanceCents).not.toBeAny();
