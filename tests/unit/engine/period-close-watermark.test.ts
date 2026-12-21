/** Period close is a per-year record plus a tick watermark, not a permanent lock. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  closePeriod,
  createLedgerState,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#period-close-watermark]]
const clock = { day: 10, phase: 'morning' as const, ticks: 40 };
const laterClock = { ...clock, day: 11, ticks: 44 };

function saleEntry(amountCents: number) {
  return [
    { accountId: 'cash', direction: 'debit' as const, amountCents },
    { accountId: 'crop_sales', direction: 'credit' as const, amountCents },
  ];
}

describe('period close watermark', () => {
  test('rejects postings at the closed tick but allows the next period', () => {
    const ledger = postLedgerEntry(
      createLedgerState(),
      clock,
      'Opening',
      saleEntry(1_000),
    );
    const closed = closePeriod(ledger, clock, 'Close');
    expect(closed.closed).toBe(true);
    expect(closed.closedAtTick).toBe(40);
    expect(() =>
      postLedgerEntry(closed, clock, 'Same tick', saleEntry(100)),
    ).toThrow(/closed/);
    const reopened = postLedgerEntry(
      closed,
      laterClock,
      'Next period',
      saleEntry(500),
    );
    expect(accountBalanceCents(reopened, 'cash')).toBe(1_500);
  });

  test('a second close at a later tick moves the watermark', () => {
    const closed = closePeriod(createLedgerState(), clock, 'Close');
    const second = closePeriod(closed, laterClock, 'Close again');
    expect(second.closedAtTick).toBe(44);
  });
});

describe('close_period tool', () => {
  test('persists the seal and reports period status from the watermark', async () => {
    const run = await createRun({ seed: 'period-close-watermark' });
    const session = createSession(run);

    const closed = await invokeTool(session, 'close_period', {});
    expect(closed.ok).toBe(true);
    const tick = session.run.state.clock.ticks;
    expect(session.run.state.ledger.closed).toBe(true);
    expect(session.run.state.ledger.closedAtTick).toBe(tick);

    const again = await invokeTool(session, 'close_period', {});
    expect(again.ok).toBe(false);
    if (again.ok) throw new Error('expected ALREADY_CLOSED');
    expect(again.code).toBe('ALREADY_CLOSED');

    const sheet = await invokeTool(session, 'get_balance_sheet', {});
    expect(sheet.ok).toBe(true);
    if (!sheet.ok) throw new Error('expected a balance sheet');
    const status = (
      sheet.data as {
        periodStatus: { closed: boolean; postable: boolean };
      }
    ).periodStatus;
    expect(status.closed).toBe(true);
    expect(status.postable).toBe(false);
  });
});
