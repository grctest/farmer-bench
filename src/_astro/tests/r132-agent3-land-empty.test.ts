/** Round 132: land-desk empty state teaches the holdings story. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { LandDesk } from '../src/components/game/land-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r132-agent3-land-empty]]
describe('land desk parcel empty state', () => {
  test('explains owned vs leased acres', () => {
    const html = renderToStaticMarkup(
      createElement(LandDesk, {
        context: {
          turnId: 'turn-1',
          session: { day: 100, yearIndex: 0, phase: 'planning' },
          observation: undefined,
          weather: { today: {}, days: [] },
          alerts: [],
          deadlines: [],
          fields: [],
          herds: [],
          workOrders: [],
          machines: [],
          workers: [],
          housings: [],
          inventory: [],
          crops: [],
          products: [],
          records: [],
          marketPrices: [],
          finance: { cashCents: 0, debtCents: 0, operatingLineCents: 0 },
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Owned acres build NAV; leased acres trade rent');
  });
});
