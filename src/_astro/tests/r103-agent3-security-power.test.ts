/** Round 103: security desk reads the published infrastructure power seam. */
import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { SecurityDesk } from '../src/components/game/security-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r103-agent3-security-power]]
function context(desks: unknown): TurnContext {
  return {
    session: { day: 40, yearIndex: 0, horizonDays: 365, phase: 'morning', roundsLeft: 3 },
    finance: { cashCents: 500_000, debtCents: 0, operatingLineCents: 0 },
    weather: { today: null, days: [] },
    fields: [],
    herds: [],
    machines: [],
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    alerts: [],
    deadlines: [],
    workOrders: [],
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    desks,
  } as unknown as TurnContext;
}

describe('security desk power seam', () => {
  test('shows outage cause and remaining days from the power slice', () => {
    const markup = renderToStaticMarkup(
      createElement(SecurityDesk, {
        context: context({
          infrastructure: {
            securityStatus: { powered: true, controls: [] },
            power: { gridUp: false, cause: 'storm', outageDaysRemaining: 2 },
          },
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('No power: powered controls are offline · storm');
    expect(text).toContain('2 days of outage left');
  });
});
