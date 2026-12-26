import { describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { argIntent, lessonFor } from '../src/game/action-fields.ts';
import {
  buildGameActions,
  defaultChoice,
} from '../src/game/action-catalog.ts';
import { actionSummaryLines } from '../src/game/action-summary.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#action-guidance]]
function tool(overrides: Partial<ToolView> & Pick<ToolView, 'name'>): ToolView {
  return {
    domain: 'inputs',
    action: 'act',
    description: 'Do the thing.',
    phase: '*',
    readOnly: false,
    acceptsDryRun: true,
    available: true,
    inputSchema: { type: 'object', properties: {} },
    inputSchemaGenerated: true,
    ...overrides,
  };
}

function context(overrides: Partial<TurnContext> = {}): TurnContext {
  return {
    turnId: 'turn-1',
    session: {
      sessionId: 'session-1',
      runRef: 'run-ref',
      mode: 'manual',
      status: 'awaiting_turn',
      participant: 'local',
      seedVisible: false,
      day: 3,
      yearIndex: 0,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 4,
      cashCents: 100_000,
      debtCents: 0,
      autonomyLabel: 'human',
      practice: false,
      resumable: false,
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T00:00:00.000Z',
    },
    observation: {},
    weather: { today: null, days: [] },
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
    products: [
      {
        productId: 'seed-corn',
        name: 'Corn seed',
        category: 'seed',
        basePriceCents: 2,
        unit: 'seeds',
        stockQuantity: 100,
      },
    ],
    records: [],
    marketPrices: [],
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    tools: [],
    roundBudget: { used: 0, left: 5, max: 5 },
    ...overrides,
  };
}

describe('guidance text', () => {
  test('lessons stay short enough to read in a dialog', () => {
    for (const id of ['order-input', 'plant', 'spray', 'treat', 'borrow']) {
      const lesson = lessonFor(id);
      expect(lesson).toBeDefined();
      expect(lesson?.why.length ?? 0).toBeLessThanOrEqual(160);
      expect(lesson?.watch.length ?? 0).toBeLessThanOrEqual(160);
    }
    expect(lessonFor('not-a-real-action')).toBeUndefined();
  });

  test('arguments group by what the player is choosing', () => {
    expect(argIntent('field_id')).toBe('Where');
    expect(argIntent('workerId')).toBe('Who');
    expect(argIntent('priceCents')).toBe('Money');
    expect(argIntent('deliveryDay')).toBe('When');
    expect(argIntent('rate_l_ac')).toBe('Rates');
    expect(argIntent('enabled')).toBe('Flags');
    expect(argIntent('product_id')).toBe('What');
  });

  test('an active supply shock is named on the order summary', () => {
    const ctx = context({
      tools: [tool({ name: 'order_input' })],
      desks: {
        market: {
          events: [],
          recentCloses: [],
          futuresCurve: [],
          supplyShocks: [
            {
              id: 'S-1',
              shockId: 'fertilizer-shortage',
              category: 'fertilizer',
              severity: 2,
              rationingPct: 40,
              priceMultiplier: 1.25,
              affectedProductCategories: ['seed'],
              expiresYearIndex: 0,
              expiresDay: 30,
            },
          ],
        },
      },
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'order-input',
    );
    if (action === undefined) throw new Error('order action missing');
    const lines = actionSummaryLines({
      action,
      choice: {
        ...defaultChoice(action),
        values: { ...defaultChoice(action).values, product: 'seed-corn' },
      },
      context: ctx,
    });
    const supply = lines.find((line) => line.label === 'Supply');
    expect(supply?.value).toContain('fertilizer-shortage');
    expect(supply?.value).toContain('40% rationed');
    expect(supply?.tone).toBe('warning');
  });

  test('seed orders preview the deposit and restocking share', () => {
    const base = context();
    const ctx = context({
      tools: [tool({ name: 'order_input' })],
      crops: [
        {
          cropId: 'corn',
          name: 'Corn',
          seedRateQuantity: 33_500,
          seedRateUnit: 'seeds/ac',
        },
      ],
      products: [
        {
          ...base.products[0]!,
          basePriceCents: 500,
          stockQuantity: 100,
          seedDepositPct: 0.1,
          seedRestockingFeePct: 0.1,
        },
      ],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'order-input',
    );
    if (action === undefined) throw new Error('order action missing');
    const lines = actionSummaryLines({
      action,
      choice: {
        ...defaultChoice(action),
        values: {
          ...defaultChoice(action).values,
          product: 'seed-corn',
          quantity: 33_500,
        },
      },
      context: ctx,
    });
    expect(lines.find((line) => line.label === 'Deposit')?.value).toContain(
      '$16,750.00',
    );
    expect(
      lines.find((line) => line.label === 'Restocking')?.value,
    ).toContain('10%');
    expect(
      lines.find((line) => line.label === 'Implied acres')?.value,
    ).toContain('33500 seeds/ac');
  });

  test('repaying shows cash before and after', () => {
    const ctx = context({
      tools: [tool({ name: 'repay_operating_line', domain: 'finance' })],
    });
    const action = buildGameActions(ctx).find((entry) => entry.id === 'repay');
    if (action === undefined) throw new Error('repay action missing');
    const lines = actionSummaryLines({
      action,
      choice: {
        ...defaultChoice(action),
        values: { ...defaultChoice(action).values, amountCents: 5_000 },
      },
      context: ctx,
    });
    expect(lines.find((line) => line.label === 'Cash now')?.value).toBe(
      '$1,000.00',
    );
    expect(lines.find((line) => line.label === 'Cash after')?.value).toBe(
      '$950.00 est.',
    );
  });
});
