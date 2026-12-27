/** Round 143: day recap reconciles cash delta against the settled day net. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { DayRecapDialog } from '../src/components/game/day-recap-dialog.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r143-agent3-day-recap-reconcile]]
describe('day recap cash reconcile', () => {
  test('shows a mismatch against the settled net', () => {
    const html = renderToStaticMarkup(
      createElement(DayRecapDialog, {
        open: true,
        day: 4,
        nextDay: 5,
        delta: {
          changed: true,
          cashDeltaCents: 35_000,
          newMessages: 0,
          alertDelta: 0,
          deadlineDelta: 0,
          dayChanged: true,
          phaseChanged: false,
        },
        suggestions: [],
        context: {
          session: { sessionId: 'session-1', day: 5, phase: 'morning' },
          nightClose: {
            yearIndex: 0,
            day: 4,
            netCents: 38_000,
            postingCount: 2,
            revenueCents: 50_000,
            expensesCents: 12_000,
            events: [],
            notices: [],
            completedWorkOrders: [],
          },
        } as unknown as TurnContext,
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('cash delta $350.00 vs settled day net $380.00');
    expect(html).toContain('differs');
    expect(html).toContain('/game?session=session-1');
    expect(html).toContain('New day - full view');
  });
});
