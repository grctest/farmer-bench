/** Round 96: HUD explains what the active ruleset simulates. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { Hud } from '../src/components/game/farm-summary.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r96-agent3-ruleset-explainer]]
function context(rulesetId: string): TurnContext {
  return {
    session: {
      day: 12,
      yearIndex: 1,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 2,
      practice: false,
      rulesetId,
    },
    finance: { cashCents: 100_000, debtCents: 0 },
    weather: { today: null },
    fields: [],
    herds: [],
    housings: [],
  } as unknown as TurnContext;
}

describe('HUD ruleset explainer', () => {
  test('explains Realism zone simulation and links to season setup', () => {
    const html = renderToStaticMarkup(
      createElement(Hud, {
        context: context('realism_v1'),
        farmName: 'Sunrise Acres',
      }),
    );
    expect(html).toContain('Zones and cells are simulated in Realism seasons.');
    expect(html).toContain('href="/settings"');
  });

  test('explains that Standard uses whole-field values', () => {
    const html = renderToStaticMarkup(
      createElement(Hud, {
        context: context('standard'),
        farmName: 'Sunrise Acres',
      }),
    );
    expect(html).toContain(
      'Standard seasons use whole-field values; zones and cells are not simulated.',
    );
  });
});
