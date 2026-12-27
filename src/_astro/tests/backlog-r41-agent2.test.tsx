/** Round-41 sweep: field desk day close receipt from the published nightClose. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FieldDesk } from '../src/components/game/field-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r41-agent2]]
describe('field desk day close receipt', () => {
  test('renders the night close net and harvests', () => {
    const markup = renderToStaticMarkup(
      createElement(FieldDesk, {
        context: {
          turnId: 't',
          session: {
            sessionId: 's',
            day: 13,
            yearIndex: 0,
            phase: 'morning',
            roundsLeft: 3,
          },
          fields: [],
          records: [],
          alerts: [],
          deadlines: [],
          workOrders: [],
          tools: [],
          inventory: [],
          herds: [],
          machines: [],
          workers: [],
          housings: [],
          crops: [],
          products: [],
          marketPrices: [],
          finance: { cashCents: 1000, debtCents: 0, operatingLineCents: 0 },
          roundBudget: { used: 0, left: 3, max: 3 },
          desks: {},
          nightClose: {
            yearIndex: 0,
            day: 12,
            postingCount: 2,
            revenueCents: 50_000,
            expensesCents: 20_000,
            netCents: 30_000,
            events: [],
            notices: [],
            completedWorkOrders: [],
            harvestsYesterday: [{ cropId: 'corn', bushels: 1200, acres: 20 }],
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Day close receipt · day 12');
    expect(markup).toContain('net $300.00');
    expect(markup).toContain('Corn 1200 bu on 20 ac');
  });
});
