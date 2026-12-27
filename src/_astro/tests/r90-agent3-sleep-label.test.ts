/** Round 90: Sleep confirm labels the phases crossed and wake risk. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { SleepDialog } from '../src/components/game/day-clock.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r90-agent3-sleep-label]]
describe('sleep confirm label', () => {
  test('names the phase count and critical wake risk', () => {
    const html = renderToStaticMarkup(
      createElement(SleepDialog, {
        open: true,
        context: {
          session: {
            day: 12,
            yearIndex: 0,
            horizonDays: 365,
            phase: 'evening',
          },
          deadlines: [],
        } as unknown as TurnContext,
        busy: false,
        onCancel: () => undefined,
        onNextPhase: () => undefined,
        onNextDay: () => undefined,
        onSleepDays: () => undefined,
      }),
    );
    expect(html).toContain('Sleep 1 day - 4 phases, may wake on criticals');
  });
});
