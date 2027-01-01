/** A closed crop year is sealed: no posting may mutate it later. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { PeriodClosedError } from '../../../src/farmbench/core/errors.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  closePeriod,
  createLedgerState,
  ledgerPeriodStatus,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { stateProbeAudit } from '../../../src/farmbench/engine/state/invariants.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { classifyToolError } from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-engine#Engine unit tests#period-close-watermark]]
const clock = { yearIndex: 0, day: 10, phase: 'morning' as const, ticks: 40 };
const nextYearClock = {
  day: 1,
  phase: 'morning' as const,
  ticks: 365 * PHASES_PER_DAY,
  yearIndex: 1,
};

function saleEntry(amountCents: number) {
  return [
    { accountId: 'cash', direction: 'debit' as const, amountCents },
    { accountId: 'crop_sales', direction: 'credit' as const, amountCents },
  ];
}

const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

describe('period close seals the crop year', () => {
  test('rejects same-tick and later-tick postings in the closed year', () => {
    const ledger = postLedgerEntry(
      createLedgerState(),
      clock,
      'Opening',
      saleEntry(1_000),
    );
    const closed = closePeriod(ledger, clock, 'Close');
    expect(closed.closed).toBe(true);
    expect(closed.closedAtTick).toBe(40);
    expect(closed.closedYears).toEqual([0]);
    expect(() =>
      postLedgerEntry(closed, clock, 'Same tick', saleEntry(100)),
    ).toThrow(/period closed/);
    const laterSameYear = {
      yearIndex: 0,
      day: 11,
      phase: 'morning' as const,
      ticks: 44,
    };
    expect(() =>
      postLedgerEntry(closed, laterSameYear, 'Later in year', saleEntry(100)),
    ).toThrow(PeriodClosedError);
    // A later crop year is a different period and stays postable.
    const nextYear = postLedgerEntry(
      closed,
      nextYearClock,
      'Next year',
      saleEntry(500),
    );
    expect(accountBalanceCents(nextYear, 'cash')).toBe(1_500);
  });

  test('a second close in the same year is a no-op', () => {
    const closed = closePeriod(createLedgerState(), clock, 'Close');
    const second = closePeriod(closed, { ...clock, ticks: 44 }, 'Close again');
    expect(second).toBe(closed);
    expect(second.closedYears).toEqual([0]);
  });

  test('closed-period refusal classifies as a domain PERIOD_CLOSED code', () => {
    const closed = closePeriod(createLedgerState(), clock, 'Close');
    let thrown: unknown;
    try {
      postLedgerEntry(closed, clock, 'late', saleEntry(100));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PeriodClosedError);
    const classified = classifyToolError(thrown);
    expect(classified.code).toBe('PERIOD_CLOSED');
    expect(classified.harness).toBe(false);
    expect(classified.enablingTool).toBe('get_balance_sheet');
  });
});

describe('year rollover closes the completed crop year', () => {
  test('runTick seals the year after the final night pass and keeps the next year open', () => {
    const opening = buildStartingState(catalog);
    const finalNight = clockAtTick(365 * PHASES_PER_DAY - 1);
    expect(finalNight.yearIndex).toBe(0);
    expect(finalNight.day).toBe(365);
    expect(finalNight.phase).toBe('night');
    const atNight = { ...opening, clock: finalNight };
    const rolled = runTick(atNight, []);
    expect(rolled.clock.yearIndex).toBe(1);
    expect(rolled.ledger.closedYears).toEqual([0]);
    expect(rolled.ledger.closed).toBe(true);
    expect(ledgerPeriodStatus(rolled.ledger, 1).closed).toBe(false);
    expect(ledgerPeriodStatus(rolled.ledger, 1).postable).toBe(true);
    // A year-0 posting is rejected after the rollover seal.
    expect(() =>
      postLedgerEntry(rolled.ledger, finalNight, 'late', saleEntry(100)),
    ).toThrow(PeriodClosedError);
    const audit = stateProbeAudit(rolled).find(
      (row) => row.family === 'post-close',
    );
    expect(audit?.ok).toBe(true);
  });
});

describe('close_period tool refuses a mid-year close', () => {
  test('returns a domain refusal instead of sealing mid-year and does not wedge end_phase', async () => {
    const run = await createRun({ seed: 'period-close-watermark' });
    const session = createSession(run);

    const refused = await invokeTool(session, 'close_period', {});
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new Error('expected a mid-year refusal');
    expect(refused.code).toBe('PRECONDITION_FAILED');
    // The ledger was not sealed, so the next phase tick still succeeds.
    expect(session.run.state.ledger.closedYears).toBeUndefined();
    const ended = await invokeTool(session, 'end_phase', {});
    expect(ended.ok).toBe(true);
    expect(session.run.state.clock.ticks).toBe(1);

    const sheet = await invokeTool(session, 'get_balance_sheet', {});
    expect(sheet.ok).toBe(true);
    if (!sheet.ok) throw new Error('expected a balance sheet');
    const status = (
      sheet.data as {
        periodStatus: {
          closed: boolean;
          postable: boolean;
          closedPeriods: number[];
        };
      }
    ).periodStatus;
    expect(status.closed).toBe(false);
    expect(status.postable).toBe(true);
    expect(status.closedPeriods).toEqual([]);
  });

  test('reports ALREADY_CLOSED once the year is sealed', () => {
    const opening = buildStartingState(catalog);
    const closed = closePeriod(opening.ledger, opening.clock, 'Close');
    const sealed = { ...opening, ledger: closed };
    const result = requireTool('close_period').invoke(sealed, {});
    expect(result.code).toBe('ALREADY_CLOSED');
  });
});
