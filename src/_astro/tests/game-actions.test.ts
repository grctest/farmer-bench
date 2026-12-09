import { describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import {
  buildGameActions,
  defaultChoice,
  gameActionsByVerb,
  partitionActionGroups,
  planGameAction,
} from '../src/game/action-catalog.ts';
import { explainCode, toolCategory } from '../src/game/language.ts';

function tool(overrides: Partial<ToolView> & Pick<ToolView, 'name'>): ToolView {
  return {
    domain: 'field_work',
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
    fields: [{ fieldId: 'F-001', cropId: 'corn', stage: 'growing', acres: 40 }],
    herds: [{ herdId: 'H-001', speciesId: 'layer', head: 60 }],
    workOrders: [],
    machines: [{ machineId: 'M-001', name: 'Tractor', condition: 60 }],
    workers: [{ workerId: 'W-001', name: 'Alex', skill: 4 }],
    housings: [{ housingId: 'B-001', name: 'Barn', capacityHead: 100 }],
    inventory: [],
    crops: [
      { cropId: 'corn', name: 'Corn' },
      { cropId: 'wheat', name: 'Wheat' },
    ],
    products: [{ productId: 'corn-seed', name: 'Corn seed' }],
    records: [],
    marketPrices: [],
    finance: {
      cashCents: 100_000,
      debtCents: 0,
      operatingLineCents: 0,
    },
    tools: [
      tool({
        name: 'plant_field',
        inputSchema: {
          type: 'object',
          required: ['field_id', 'crop', 'seed_units'],
          properties: {
            field_id: { type: 'string' },
            crop: { type: 'string' },
            seed_units: { type: 'number', minimum: 1 },
          },
        },
      }),
      tool({
        name: 'manage_livestock',
        domain: 'livestock',
        inputSchema: {
          type: 'object',
          properties: {
            herd_id: { type: 'string' },
            action: { type: 'string' },
          },
        },
      }),
    ],
    roundBudget: { used: 1, left: 4, max: 5 },
    ...overrides,
  };
}

describe('guided farm action catalog', () => {
  test('derives only missing required inputs and uses live crop options', () => {
    const actions = buildGameActions(context());
    const plant = actions.find((action) => action.id === 'plant');
    expect(plant).toBeDefined();
    expect(plant?.available).toBe(true);
    expect(plant?.targets.map((target) => target.id)).toEqual(['F-001']);
    expect(plant?.inputs.map((input) => input.key)).toEqual([
      'crop',
      'seed_units',
    ]);
    const cropInput = plant?.inputs.find((input) => input.key === 'crop');
    expect(cropInput?.kind).toBe('select');
    expect(cropInput?.options?.map((option) => option.value)).toEqual([
      'corn',
      'wheat',
    ]);
  });

  test('plans a call from the selected target and values', () => {
    const actions = buildGameActions(context());
    const plant = actions.find((action) => action.id === 'plant');
    expect(plant).toBeDefined();
    if (plant === undefined) return;
    const choice = {
      ...defaultChoice(plant),
      values: { crop: 'corn', seed_units: 800 },
    };
    const plan = planGameAction(plant, choice);
    expect(plan.calls).toEqual([
      {
        name: 'plant_field',
        args: { field_id: 'F-001', crop: 'corn', seed_units: 800 },
      },
    ]);
  });

  test('marks a missing tool unavailable', () => {
    const actions = buildGameActions(context({ tools: [] }));
    const plant = actions.find((action) => action.id === 'plant');
    expect(plant?.available).toBe(false);
    expect(plant?.reason).toBe('Not available yet');
  });

  test('partitions available and unavailable groups', () => {
    const groups = gameActionsByVerb(buildGameActions(context()));
    const partitioned = partitionActionGroups(groups);
    expect(partitioned.visible.length).toBeGreaterThan(0);
    expect(
      partitioned.visible.every((group) =>
        group.actions.some((action) => action.available),
      ),
    ).toBe(true);
    expect(
      partitioned.hidden.every((group) =>
        group.actions.every((action) => !action.available),
      ),
    ).toBe(true);
  });

  test('adds a specialist fallback for uncovered tools', () => {
    const actions = buildGameActions(
      context({ tools: [tool({ name: 'custom_widget' })] }),
    );
    const specialist = actions.find(
      (action) => action.id === 'tool:custom_widget',
    );
    expect(specialist?.verb).toBe('specialist');
    expect(specialist?.available).toBe(true);
  });

  test('does not duplicate covered tools as specialists', () => {
    const actions = buildGameActions(context());
    expect(actions.some((action) => action.id === 'tool:plant_field')).toBe(
      false,
    );
  });

  test('groups actions by verb', () => {
    const groups = gameActionsByVerb(buildGameActions(context()));
    expect(groups.map((group) => group.verb)).toContain('crops');
    expect(groups.map((group) => group.verb)).toContain('animals');
  });
});

describe('guided farm language', () => {
  test('explains known, unknown, and absent codes', () => {
    expect(explainCode('OK')).toBe('Done.');
    expect(explainCode(undefined)).toBe('Done.');
    expect(explainCode('SOME_NEW_CODE')).toBe('Some new code.');
  });

  test('categorizes tools for the journal filter', () => {
    expect(toolCategory('plant_field')).toBe('crops');
    expect(toolCategory('manage_livestock')).toBe('animals');
    expect(toolCategory('sell_product')).toBe('money');
    expect(toolCategory('end_phase')).toBe('other');
  });
});
