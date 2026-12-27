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

describe('plant preview seed stock', () => {
  test('compares seed on hand with the chosen seed amount', () => {
    const ctx = context({
      inventory: [
        {
          productId: 'seed-corn',
          unit: 'seeds',
          quantity: 100,
          valueCents: 200,
          lots: 1,
        },
      ],
    });
    const action = {
      id: 'plant',
      toolName: 'plant_field',
      label: 'Plant a crop',
      description: 'Put a crop in the ground.',
      targets: [{ id: 'F-1', label: 'Field F-1' }],
      inputs: [],
      available: true,
      readOnly: false,
      propertyKeys: [],
      suggestedValues: {},
    } as unknown as Parameters<typeof actionSummaryLines>[0]['action'];
    const lines = actionSummaryLines({
      action,
      choice: {
        targetId: 'F-1',
        values: { crop: 'corn', seed_units: 150, product: 'seed-corn' },
      } as unknown as Parameters<typeof actionSummaryLines>[0]['choice'],
      context: ctx,
    });
    const line = lines.find((entry) => entry.label === 'Seed on hand');
    expect(line?.value).toContain('short 50');
    expect(line?.tone).toBe('warning');
  });
});

describe('harvest preview deal', () => {
  test('shows field acres, readiness and estimated yield from published data', () => {
    const ctx = context({
      fields: [
        {
          fieldId: 'F-1',
          acres: 40,
          crop: { id: 'corn', stage: 'mature' },
          gddFraction: 1,
        },
      ],
      crops: [
        {
          cropId: 'corn',
          name: 'Corn',
          yieldCeiling: { quantity: 220, unit: 'bu/ac' },
        },
      ],
    });
    const action = {
      id: 'harvest',
      toolName: 'harvest_field',
      label: 'Harvest a field',
      targets: [{ id: 'F-1', label: 'Field F-1' }],
      inputs: [],
      available: true,
      readOnly: false,
    } as unknown as Parameters<typeof actionSummaryLines>[0]['action'];
    const lines = actionSummaryLines({
      action,
      choice: {
        targetId: 'F-1',
        values: {},
      } as unknown as Parameters<typeof actionSummaryLines>[0]['choice'],
      context: ctx,
    });
    expect(lines.find((line) => line.label === 'Field size')?.value).toBe(
      '40 ac',
    );
    expect(lines.find((line) => line.label === 'Harvest ready')?.value).toBe(
      'yes',
    );
    expect(lines.find((line) => line.label === 'Est. yield')?.value).toBe(
      '8800 bu est.',
    );
  });
});

describe('hire preview deal', () => {
  test('shows crew count, current wage band, offer wage and shift cost', () => {
    const ctx = context({
      workers: [
        { workerId: 'W-1', wageCentsPerHour: 1500, owner: false },
        { workerId: 'W-2', wageCentsPerHour: 2200, owner: false },
      ],
    });
    const action = {
      id: 'hire-worker',
      toolName: 'hire_worker',
      label: 'Hire a worker',
      targets: [],
      inputs: [],
      available: true,
      readOnly: false,
    } as unknown as Parameters<typeof actionSummaryLines>[0]['action'];
    const lines = actionSummaryLines({
      action,
      choice: {
        targetId: undefined,
        values: { role: 'operator', hourlyWageCents: 1000 },
      } as unknown as Parameters<typeof actionSummaryLines>[0]['choice'],
      context: ctx,
    });
    expect(lines.find((line) => line.label === 'Crew now')?.value).toBe(
      '2 workers',
    );
    expect(lines.find((line) => line.label === 'Current wage band')?.value).toContain(
      '$15.00',
    );
    expect(lines.find((line) => line.label === 'Offer wage')?.tone).toBe(
      'warning',
    );
    expect(lines.find((line) => line.label === 'Shift cost (8 h)')?.value).toBe(
      '$80.00 est.',
    );
  });
});

describe('sell preview buyer terms', () => {
  test('shows the standing band, multiplier and net at terms', () => {
    const ctx = context({
      inventory: [
        { productId: 'corn', unit: 'bu', quantity: 500, valueCents: 200_000 },
      ],
      marketPrices: [
        {
          productId: 'corn',
          priceCents: 460,
          unit: 'bu',
          day: 10,
        },
      ],
      desks: {
        sales: {
          buyerTerms: {
            standingBand: 'good',
            blacklisted: [],
            priceMultiplier: 0.9,
          },
        },
      } as unknown as TurnContext['desks'],
    });
    const action = {
      id: 'sell',
      toolName: 'sell_product',
      label: 'Sell product',
      targets: [],
      inputs: [],
      available: true,
      readOnly: false,
    } as unknown as Parameters<typeof actionSummaryLines>[0]['action'];
    const lines = actionSummaryLines({
      action,
      choice: {
        targetId: undefined,
        values: { product: 'corn', quantity: 500 },
      } as unknown as Parameters<typeof actionSummaryLines>[0]['choice'],
      context: ctx,
    });
    expect(lines.find((line) => line.label === 'Buyer terms')?.value).toContain(
      'good · ×0.9',
    );
    expect(
      lines.find((line) => line.label === 'Net at buyer terms')?.value,
    ).toBe('$2,070.00 est.');
  });
});

describe('plant preview planter calibration', () => {
  test('warns when the selected planter calibration is overdue', () => {
    const ctx = context({
      machines: [
        {
          machineId: 'M-1',
          name: 'Planter',
          condition: 80,
          calibration: [
            {
              kind: 'planter',
              lastCalibratedDayOrdinal: 5,
              intervalDays: 365,
              dueDayOrdinal: 370,
              overdue: true,
            },
          ],
        },
      ],
    });
    const action = {
      id: 'plant',
      toolName: 'plant_field',
      label: 'Plant a crop',
      targets: [{ id: 'F-1', label: 'Field F-1' }],
      inputs: [],
      available: true,
      readOnly: false,
    } as unknown as Parameters<typeof actionSummaryLines>[0]['action'];
    const lines = actionSummaryLines({
      action,
      choice: {
        targetId: 'F-1',
        values: { machine_id: 'M-1' },
      } as unknown as Parameters<typeof actionSummaryLines>[0]['choice'],
      context: ctx,
    });
    const line = lines.find((entry) => entry.label === 'Planter calibration');
    expect(line?.value).toContain('overdue');
    expect(line?.tone).toBe('warning');
  });
});

describe('move herd action', () => {
  test('surfaces the engine move_herd tool with housing and paddock inputs', () => {
    const ctx = context({
      tools: [
        tool({
          name: 'move_herd',
          domain: 'livestock',
          action: 'move',
          inputSchema: {
            type: 'object',
            properties: {
              herdId: { type: 'string' },
              housingId: { type: 'string' },
              paddockId: { type: 'string' },
            },
          },
        }),
      ],
      herds: [
        { id: 'H-1', speciesId: 'beef_cow_calf', head: 10 },
      ] as unknown as TurnContext['herds'],
    });
    const action = buildGameActions(ctx).find((entry) => entry.id === 'move-herd');
    expect(action).toBeDefined();
    expect(action?.targets.map((target) => target.id)).toContain('H-1');
    expect(action?.inputs.some((input) => input.key === 'housingId')).toBe(true);
  });
});

describe('infrastructure action catalogue', () => {
  test('surfaces inspect, repair and dispose actions with an asset picker', () => {
    const tools = [
      tool({
        name: 'inspect_infrastructure_asset',
        domain: 'operations',
        action: 'inspect_infrastructure',
        inputSchema: {
          type: 'object',
          properties: { assetId: { type: 'string' } },
        },
      }),
      tool({
        name: 'repair_infrastructure_asset',
        domain: 'operations',
        action: 'repair_infrastructure',
        inputSchema: {
          type: 'object',
          properties: {
            assetId: { type: 'string' },
            work_order_id: { type: 'string' },
          },
        },
      }),
      tool({
        name: 'dispose_infrastructure_asset',
        domain: 'operations',
        action: 'dispose_infrastructure_asset',
        inputSchema: {
          type: 'object',
          properties: { assetId: { type: 'string' } },
        },
      }),
    ];
    const actions = buildGameActions(context({ tools }));
    for (const id of [
      'inspect-infrastructure',
      'repair-infrastructure',
      'dispose-infrastructure',
    ]) {
      const action = actions.find((entry) => entry.id === id);
      expect(action).toBeDefined();
      expect(action?.inputs.some((input) => input.key === 'assetId')).toBe(
        true,
      );
    }
  });
});

describe('energy conversion preview', () => {
  test('shows capital cost, capacity after, annual revenue and payback', () => {
    const ctx = context({
      desks: {
        ecology: {
          diversified: {
            events: 0,
            energySites: 0,
            digesters: 0,
            energyQuotes: [
              {
                fieldId: 'F-1',
                technology: 'solar',
                acres: 40,
                capitalCents: 36_000_000,
                annualRevenueCents: 4_800_000,
                paybackYears: 7.5,
                capacityKw: 480,
                affordable: false,
              },
            ],
          },
        },
      },
    } as unknown as Partial<TurnContext>);
    const action = {
      id: 'energy',
      toolName: 'convert_field_to_energy',
      label: 'Convert a field to energy',
      targets: [{ id: 'F-1', label: 'Field F-1' }],
      inputs: [],
      available: true,
      readOnly: false,
    } as unknown as Parameters<typeof actionSummaryLines>[0]['action'];
    const lines = actionSummaryLines({
      action,
      choice: {
        targetId: 'F-1',
        values: { technology: 'solar' },
      } as unknown as Parameters<typeof actionSummaryLines>[0]['choice'],
      context: ctx,
    });
    expect(
      lines.find((entry) => entry.label === 'Capital cost')?.value,
    ).toContain('exceeds cash');
    expect(
      lines.find((entry) => entry.label === 'Capacity after')?.value,
    ).toBe('480 kW');
    expect(
      lines.find((entry) => entry.label === 'Annual revenue (estimate)')
        ?.value,
    ).toContain('/year est.');
    expect(lines.find((entry) => entry.label === 'Payback')?.value).toBe(
      '7.5 years',
    );
  });
});
