/** Get_financial_report tool. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createLedgerState,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

/** State with report entries. */
async function stateWithReportEntries(): Promise<FarmState> {
  const run = await createRun({ seed: 'financial-report' });
  let ledger = createLedgerState();
  ledger = postLedgerEntry(ledger, clockAtTick(0), 'Crop sale', [
    { accountId: 'cash', direction: 'debit', amountCents: 1_000 },
    { accountId: 'crop_sales', direction: 'credit', amountCents: 1_000 },
  ]);
  ledger = postLedgerEntry(ledger, clockAtTick(4), 'Seed purchase', [
    { accountId: 'seed', direction: 'debit', amountCents: 400 },
    { accountId: 'cash', direction: 'credit', amountCents: 400 },
  ]);
  ledger = postLedgerEntry(ledger, clockAtTick(4), 'Other income', [
    { accountId: 'cash', direction: 'debit', amountCents: 600 },
    { accountId: 'other_income', direction: 'credit', amountCents: 600 },
  ]);
  return {
    ...run.state,
    clock: clockAtTick(4),
    ledger,
  };
}

/** Invoke report. */
function invokeReport(state: FarmState, args: unknown) {
  const tool = findTool('get_financial_report');
  if (tool === undefined) {
    throw new TypeError('get_financial_report tool is not registered');
  }
  return tool.invoke(state, args);
}

// @lat: [[unit-tools#Tool unit tests#get_financial_report tool]]
describe('get_financial_report tool', () => {
  test('summarizes ledger postings inside an inclusive day window', async () => {
    const state = await stateWithReportEntries();

    expect(invokeReport(state, { from_day: 1, to_day: 1 })).toMatchObject({
      code: 'OK',
      data: {
        window: {
          from: { yearIndex: 0, day: 1 },
          to: { yearIndex: 0, day: 1 },
        },
        revenueCents: 1_000,
        expensesCents: 0,
        netCents: 1_000,
        byAccount: [
          {
            accountId: 'crop_sales',
            type: 'income',
            amountCents: 1_000,
          },
        ],
      },
    });

    expect(invokeReport(state, { from_day: 2, to_day: 2 })).toMatchObject({
      code: 'OK',
      data: {
        revenueCents: 600,
        expensesCents: 400,
        netCents: 200,
      },
    });
  });

  test('returns monthly year-to-date totals and supports account categories', async () => {
    const state = await stateWithReportEntries();

    expect(invokeReport(state, { monthly: true })).toMatchObject({
      code: 'OK',
      data: {
        monthly: [
          {
            month: 'March',
            revenueCents: 1_600,
            expensesCents: 400,
            netCents: 1_200,
          },
        ],
        ytd: {
          revenueCents: 1_600,
          expensesCents: 400,
          netCents: 1_200,
        },
      },
    });
    expect(
      invokeReport(state, { from_day: 1, to_day: 2, category: 'expense' }),
    ).toMatchObject({
      code: 'OK',
      data: {
        revenueCents: 0,
        expensesCents: 400,
        netCents: -400,
      },
    });
  });

  test('rejects invalid and conflicting report windows', async () => {
    const state = await stateWithReportEntries();

    expect(invokeReport(state, { days: 0 })).toMatchObject({
      code: 'VALIDATION_ERROR',
      data: { field: 'days' },
    });
    expect(invokeReport(state, { from_day: 2 })).toMatchObject({
      code: 'VALIDATION_ERROR',
      data: { field: 'window' },
    });
    expect(invokeReport(state, { monthly: true, days: 2 })).toMatchObject({
      code: 'VALIDATION_ERROR',
      data: { field: 'window' },
    });
    expect(
      invokeReport(state, { from_day: 1, to_day: 2, category: 'cash' }),
    ).toMatchObject({
      code: 'VALIDATION_ERROR',
      data: { field: 'category' },
    });
  });

  test('allows trailing-day windows to span crop years', async () => {
    const run = await createRun({ seed: 'financial-report-year-boundary' });
    let ledger = createLedgerState();
    ledger = postLedgerEntry(
      ledger,
      clockAtTick(1_456),
      'Prior-year crop sale',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 700 },
        { accountId: 'crop_sales', direction: 'credit', amountCents: 700 },
      ],
    );
    ledger = postLedgerEntry(
      ledger,
      clockAtTick(1_460),
      'New-year seed purchase',
      [
        { accountId: 'seed', direction: 'debit', amountCents: 200 },
        { accountId: 'cash', direction: 'credit', amountCents: 200 },
      ],
    );
    const state: FarmState = {
      ...run.state,
      clock: clockAtTick(1_460),
      ledger,
    };

    expect(invokeReport(state, { days: 366 })).toMatchObject({
      code: 'OK',
      data: {
        window: {
          from: { yearIndex: 0, day: 1 },
          to: { yearIndex: 1, day: 1 },
        },
        revenueCents: 700,
        expensesCents: 200,
        netCents: 500,
      },
    });
  });

  test('includePostings pages the committed posting rows in the window', async () => {
    const state = await stateWithReportEntries();
    const report = invokeReport(state, {
      from_day: 1,
      to_day: 1,
      includePostings: true,
    });
    expect(report).toMatchObject({
      code: 'OK',
      data: {
        postingsTotal: 1,
        postingsNextCursor: null,
      },
    });
    const data = report.data as {
      postings: { memo: string; id: string }[];
      postingsTotal: number;
    };
    expect(data.postings).toHaveLength(1);
    expect(data.postings[0]?.memo).toBe('Crop sale');
    const paged = invokeReport(state, {
      from_day: 1,
      to_day: 2,
      includePostings: true,
      cursor: 1,
      limit: 1,
    });
    expect(paged).toMatchObject({
      code: 'OK',
      data: { postingsTotal: 3, postingsNextCursor: 2 },
    });
    expect((paged.data as { postings: unknown[] }).postings).toHaveLength(1);
    expect(
      invokeReport(state, {
        includePostings: true,
        limit: 0,
      }),
    ).toMatchObject({
      code: 'VALIDATION_ERROR',
      data: { field: 'limit' },
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(createLedgerState).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
