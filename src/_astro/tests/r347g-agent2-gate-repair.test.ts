/** Round-347g agent-2 sweep: a failed gate pins a repair banner with the repair path. */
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
    records: [],
    marketPrices: [],
    alerts: [],
    deadlines: [],
    workOrders: [],
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    desks: {
      infrastructure: {
        gates: [
          { id: 'GATE-1', failed: true, conditionPct: 12 },
          { id: 'GATE-2', failed: false, conditionPct: 88 },
        ],
      },
    },
  } as unknown as TurnContext;
}

describe('failed gate repair banner', () => {
  test('pins the failed gates and offers the repair action', () => {
    const html = renderToStaticMarkup(
      createElement(SecurityDesk, {
        context: context(),
        detail: undefined,
        actions: [
          {
            id: 'repair-infrastructure',
            toolName: 'repair_infrastructure_asset',
            label: 'Repair an infrastructure asset',
            description: 'Restore a failed asset to 100% and post the cost.',
            available: true,
            propertyKeys: ['assetId'],
          },
        ] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('1 gate');
    expect(html).toContain('failed - the perimeter is compromised');
    expect(html).toContain('Repair Gate 1');
  });

  test('shows no failed banner when every gate is passable', () => {
    const ok = context();
    (ok.desks as Record<string, unknown>).infrastructure = {
      gates: [{ id: 'GATE-2', failed: false, conditionPct: 88 }],
    };
    const html = renderToStaticMarkup(
      createElement(SecurityDesk, {
        context: ok,
        detail: undefined,
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).not.toContain('failed - the perimeter is compromised');
  });
});
