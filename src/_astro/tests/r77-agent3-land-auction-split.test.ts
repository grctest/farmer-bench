/** Round 77: land desk splits open auction lots from settled lots. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { LandDesk } from '../src/components/game/land-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r77-agent3-land-auction-split]]
function context(records: readonly unknown[]): TurnContext {
  return {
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
    records,
    marketPrices: [],
    finance: { cashCents: 0, debtCents: 0, operatingLineCents: 0 },
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
  } as unknown as TurnContext;
}

describe('land desk auction split', () => {
  test('renders open lots separately from won and lost lots', () => {
    const markup = renderToStaticMarkup(
      createElement(LandDesk, {
        context: context([
          {
            kind: 'lot',
            id: 'AU-OPEN',
            fields: { status: 'open', openingBidCents: 5_000_000 },
          },
          {
            kind: 'lot',
            id: 'AU-WON',
            fields: { status: 'won', openingBidCents: 4_000_000 },
          },
        ]),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Open lots');
    expect(markup).toContain('Won, lost, withdrawn and closed lots');
    expect(markup).toContain('AU-OPEN');
    expect(markup).toContain('AU-WON');
  });
});
