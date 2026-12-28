/** Round-296 agent-2 sweep: an open alarm row offers the investigate action. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { SecurityDesk } from '../src/components/game/security-desk.tsx';

function context(): TurnContext {
  return {
    session: {
      day: 40,
      yearIndex: 0,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 3,
    },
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
    records: [
      {
        id: 'ALM-1',
        kind: 'security_alarm',
        label: 'Yard alarm',
        fields: { siteId: 'S-1' },
      },
    ],
    marketPrices: [],
    alerts: [],
    deadlines: [],
    workOrders: [],
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    desks: {},
  } as unknown as TurnContext;
}

describe('security alarm investigate action', () => {
  test('offers the investigate button on an open alarm row', () => {
    const text = renderToStaticMarkup(
      createElement(SecurityDesk, {
        context: context(),
        detail: undefined,
        actions: [
          {
            id: 'investigate',
            toolName: 'investigate_security_alarm',
            label: 'Investigate alarm',
            description: 'Investigate the alarm',
            available: true,
            propertyKeys: ['alarm_id'],
          },
        ] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(text).toContain('Investigate alarm');
  });
});
