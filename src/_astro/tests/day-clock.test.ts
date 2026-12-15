import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  boundaryReceiptLines,
  clampSleepDays,
  dayClockState,
  SleepDialog,
  wakeDay,
} from '../src/components/game/day-clock.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#day-clock]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: {
      day: 12,
      yearIndex: 0,
      horizonDays: 365,
      phase: 'evening',
    },
    ...overrides,
  } as unknown as TurnContext;
}

describe('day clock', () => {
  test('names the next phase and warns that evening crosses the Night tick', () => {
    const evening = dayClockState(context());
    expect(evening.nextPhase).toBe('night');
    expect(evening.boundaryLine).toContain('Night tick');
    expect(evening.night).toBe(false);
    expect(evening.remainingDays).toBe(353);
    const night = dayClockState(
      context({
        session: { day: 12, yearIndex: 0, horizonDays: 365, phase: 'night' },
      }),
    );
    expect(night.night).toBe(true);
    expect(night.boundaryLine).toContain('wait for morning');
    expect(night.nextPhase).toBe('morning');
  });

  test('clamps a sleep to 30 days and to the season horizon', () => {
    expect(clampSleepDays(context(), 3)).toEqual({ days: 3, pinned: false });
    expect(clampSleepDays(context(), 40)).toEqual({ days: 30, pinned: true });
    const lastDay = context({
      session: { day: 364, yearIndex: 0, horizonDays: 365, phase: 'morning' },
    });
    expect(clampSleepDays(lastDay, 10)).toEqual({ days: 1, pinned: true });
    expect(wakeDay(lastDay, 10)).toBe(365);
  });

  test('receipt reads the settled day result and omits empty deltas', () => {
    const lines = boundaryReceiptLines(
      {
        changed: true,
        cashDeltaCents: -12_500,
        newMessages: 2,
        alertDelta: 0,
        deadlineDelta: 1,
        dayChanged: true,
        phaseChanged: true,
      },
      {
        yearIndex: 0,
        day: 4,
        postingCount: 2,
        revenueCents: 50_000,
        expensesCents: 12_000,
        netCents: 38_000,
        events: [],
        notices: [],
        completedWorkOrders: [
          { id: 'WO-1', operation: 'harvest', fieldId: 'F-001', acres: 12 },
        ],
      },
    );
    expect(lines[0]).toContain('Day 4 settled');
    expect(lines[0]).toContain('2 postings');
    expect(lines).toContain('1 work order completed');
    expect(lines.some((line) => line.startsWith('Cash -'))).toBe(true);
    expect(lines.some((line) => line.includes('alert'))).toBe(false);
    expect(lines.some((line) => line.includes('deadline'))).toBe(true);
    expect(boundaryReceiptLines(undefined, undefined)).toEqual([]);
  });

  test('sleep dialog counts the days it will simulate and pins at the horizon', () => {
    const html = renderToStaticMarkup(
      createElement(SleepDialog, {
        open: true,
        context: context({
          session: {
            day: 364,
            yearIndex: 0,
            horizonDays: 365,
            phase: 'evening',
          },
        }),
        busy: false,
        onCancel: () => undefined,
        onNextPhase: () => undefined,
        onNextDay: () => undefined,
        onSleepDays: () => undefined,
      }),
    );
    expect(html).toContain('Next phase (night)');
    expect(html).toContain('Pinned to the season end');
    expect(html).toContain('Sleep 1 day');
    expect(html).toContain('wake on day 365');
    expect(html).toContain('On critical alerts');
    expect(html).toContain('Never interrupt');
  });
});
