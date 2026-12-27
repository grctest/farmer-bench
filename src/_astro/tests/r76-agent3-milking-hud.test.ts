/** Round 76: HUD surfaces milking-due warnings from the parlour projection. */
import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { Hud } from '../src/components/game/farm-summary.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r76-agent3-milking-hud]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: {
      day: 12,
      yearIndex: 1,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 2,
      practice: false,
    },
    finance: { cashCents: 100_000, debtCents: 0 },
    weather: { today: null },
    fields: [],
    herds: [],
    housings: [],
    ...overrides,
  } as unknown as TurnContext;
}

function renderText(contextValue: TurnContext): string {
  const markup = renderToStaticMarkup(
    createElement(Hud, { context: contextValue, farmName: 'Sunrise Acres' }),
  );
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window.document.body.textContent ?? '';
}

describe('farm HUD milking warning', () => {
  test('names a herd with missed milkings', () => {
    const text = renderText(
      context({
        parlourCrew: [
          {
            herdId: 'H-DAIRY',
            milkingsDue: 2,
            milkingsDone: 1,
            milkingsMissed: 1,
          },
        ],
      }),
    );
    expect(text).toContain('Milking due');
    expect(text).toContain('H-DAIRY 1/2 done, 1 missed');
  });
});
