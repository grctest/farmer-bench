import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FinanceDesk } from '../src/components/game/finance-desk.tsx';
import { destinationBoard } from '../src/game/haul-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r24-agent1]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    turnId: 'turn-r24',
    session: { day: 20, phase: 'morning' },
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
    finance: { cashCents: 20_000 },
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    ...overrides,
  } as unknown as TurnContext;
}

describe('round-24 elevator capacity absence', () => {
  test('names missing elevator capacity instead of reporting zero', () => {
    const board = destinationBoard({
      slots: [],
      // capacityUnits/bookedUnits deliberately absent
    } as unknown as Parameters<typeof destinationBoard>[0]);
    expect(board.capacityUnits).toBeUndefined();
    expect(board.bookedUnits).toBeUndefined();
    expect(board.fillPct).toBeUndefined();
    expect(
      board.notPublished.some((entry) => entry.field === 'capacityUnits'),
    ).toBe(true);
    expect(
      board.notPublished.some((entry) => entry.field === 'bookedUnits'),
    ).toBe(true);
  });
});

describe('round-24 tax sheet consumer', () => {
  test('renders Not published for missing tax figures instead of $0.00', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: context({
          desks: {
            tax: {
              filedThisYear: false,
              extensionThisYear: false,
            },
          },
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Tax sheet');
    expect(markup).toContain('Not published');
  });

  test('renders the engine refund line when published', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: context({
          desks: {
            tax: {
              incomeCents: 120_000,
              taxDueCents: 10_000,
              prepaidCents: 16_000,
              balanceDueCents: 0,
              refundCents: 6_000,
              filedThisYear: false,
              extensionThisYear: false,
            },
          },
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Refund');
    expect(markup).toContain('$60.00');
  });
});
