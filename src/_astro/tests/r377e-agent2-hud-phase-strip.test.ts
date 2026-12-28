/** Round-377e agent-2 sweep: the HUD shows the four-phase strip outside Run details. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { Hud } from '../src/components/game/farm-summary.tsx';

describe('HUD phase strip', () => {
  test('renders the day phases strip before the Run details panel', () => {
    const context = {
      session: {
        day: 12,
        yearIndex: 1,
        horizonDays: 365,
        phase: 'morning',
        roundsLeft: 2,
        practice: false,
      },
      finance: { cashCents: 100_000, debtCents: 0 },
      weather: { today: null, days: [] },
      fields: [],
      herds: [],
      housings: [],
    } as unknown as TurnContext;
    const markup = renderToStaticMarkup(
      createElement(Hud, { context, farmName: 'Sunrise Acres' }),
    );
    const strip = markup.indexOf('aria-label="Day phases"');
    const details = markup.indexOf('Run details');
    expect(strip).toBeGreaterThanOrEqual(0);
    expect(details).toBeGreaterThan(strip);
  });
});
