/** Round-367 agent-2 sweep: the HUD world badge names a missing cache version instead of a blank. */
import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { Hud } from '../src/components/game/farm-summary.tsx';

function context(spatial: Record<string, unknown>): TurnContext {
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
    spatial,
  } as unknown as TurnContext;
}

function renderText(value: TurnContext): string {
  const markup = renderToStaticMarkup(
    createElement(Hud, { context: value, farmName: 'Sunrise Acres' }),
  );
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window.document.body.textContent ?? '';
}

describe('cache version badge', () => {
  test('names the unavailable state when the cache version is missing', () => {
    const text = renderText(context({ worldScope: 'farm' }));
    expect(text).toContain('world farm');
    expect(text).toContain('cache version not published');
  });

  test('shows the version when it is published', () => {
    const text = renderText(context({ worldScope: 'farm', cacheVersion: 7 }));
    expect(text).toContain('cache v7');
  });
});
