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
    machines: [
      {
        machineId: 'M-001',
        name: 'Tractor',
        condition: 60,
        resaleValueCents: 4_000_000,
      },
    ],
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

describe('contractor and market actions', () => {
  test('books a contractor against the selected field', () => {
    const ctx = context({
      tools: [
        tool({
          name: 'hire_contractor',
          domain: 'machinery',
          inputSchema: {
            type: 'object',
            required: ['field_id', 'service'],
            properties: {
              field_id: { type: 'string' },
              service: {
                type: 'string',
                enum: ['combine_harvest', 'spraying'],
              },
              startDay: { type: 'number' },
            },
          },
        }),
      ],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'hire-contractor',
    );
    expect(action).toBeDefined();
    expect(action?.available).toBe(true);
    expect(action?.targets.map((target) => target.id)).toEqual(['F-001']);
    expect(action?.inputs.map((input) => input.key)).toContain('service');
    const service = action?.inputs.find((input) => input.key === 'service');
    expect(service?.kind).toBe('select');
    expect(service?.options?.map((option) => option.value)).toEqual([
      'combine_harvest',
      'spraying',
    ]);
  });

  test('exposes spot sales and elevator settlement as guided actions', () => {
    const ctx = context({
      tools: [
        tool({
          name: 'sell_spot',
          domain: 'markets',
          inputSchema: {
            type: 'object',
            required: ['crop'],
            properties: {
              crop: { type: 'string' },
              lot_id: { type: 'string' },
            },
          },
        }),
        tool({
          name: 'settle_elevator',
          domain: 'markets',
          inputSchema: {
            type: 'object',
            required: ['ticket_id'],
            properties: { ticket_id: { type: 'string' } },
          },
        }),
      ],
    });
    const ids = buildGameActions(ctx).map((entry) => entry.id);
    expect(ids).toContain('sell-spot');
    expect(ids).toContain('settle-elevator');
  });
});

const DAIRY_ACTIONS = new Set([
  'bind_tank',
  'cool_tank',
  'service_cooler',
  'treat_mastitis',
  'clean_spill',
  'repair_fire',
  'get_dairy_status',
]);

const HUSBANDRY_TASKS = new Set([
  'feed',
  'water',
  'bedding',
  'clean',
  'pen_cleaning',
  'vaccinate',
  'deworm',
  'foot_trim',
  'shear',
  'inspect',
  'vet',
  'dispose',
  'milking',
  'tank_check',
  'breeding',
  'pond',
]);

const HEALTH_PROGRAMME_KINDS = new Set([
  'vaccinate',
  'preg_check',
  'lameness_score',
  'fec',
  'scc',
]);

const POULTRY_ACTIONS = new Set([
  'register',
  'set_eggs',
  'place',
  'light',
  'molt',
  'status',
]);

function livestockTool(
  name: string,
  properties: Record<string, unknown>,
): ToolView {
  return tool({
    name,
    domain: 'livestock',
    inputSchema: { type: 'object', properties },
  });
}

function livestockContext(): TurnContext {
  return context({
    tools: [
      livestockTool('manage_dairy', {
        action: { type: 'string' },
        herd_id: { type: 'string' },
        machine_id: { type: 'string' },
      }),
      livestockTool('husbandry_task', {
        task: { type: 'string' },
        herd_id: { type: 'string' },
      }),
      livestockTool('schedule_health_programme', {
        kind: { type: 'string' },
        herd_id: { type: 'string' },
      }),
      livestockTool('manage_poultry', {
        action: { type: 'string' },
        herd_id: { type: 'string' },
        batch_id: { type: 'string' },
        eggs: { type: 'number' },
        hours: { type: 'number' },
      }),
      livestockTool('cull_livestock', {
        herd_id: { type: 'string' },
        head_count: { type: 'number' },
      }),
    ],
  });
}

function actionById(id: string) {
  return buildGameActions(livestockContext()).find((entry) => entry.id === id);
}

describe('livestock specialist actions as guided verbs', () => {
  test('gives every guided action a unique id', () => {
    const ids = buildGameActions(livestockContext()).map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('guides dairy cold-chain actions with real manage_dairy verbs', () => {
    const actions = buildGameActions(livestockContext());
    const dairyIds = [
      'dairy-bind-tank',
      'dairy-cool-tank',
      'dairy-service-cooler',
      'dairy-treat-mastitis',
      'dairy-status',
    ];
    for (const id of dairyIds) {
      const action = actions.find((entry) => entry.id === id);
      expect(action).toBeDefined();
      expect(action?.toolName).toBe('manage_dairy');
      expect(action?.targetEntity).toBe('herd');
      expect(action?.targetArg).toBe('herd_id');
      expect(action?.targets.map((target) => target.id)).toEqual(['H-001']);
      const verb = String(action?.fixedArgs?.['action'] ?? '');
      expect(DAIRY_ACTIONS.has(verb)).toBe(true);
    }
  });

  test('guides husbandry chores with real husbandry_task values', () => {
    const actions = buildGameActions(livestockContext());
    const husbandryIds = [
      'husbandry-vaccinate',
      'husbandry-deworm',
      'husbandry-shear',
      'husbandry-bedding',
    ];
    for (const id of husbandryIds) {
      const action = actions.find((entry) => entry.id === id);
      expect(action).toBeDefined();
      expect(action?.toolName).toBe('husbandry_task');
      expect(action?.targetEntity).toBe('herd');
      expect(action?.targetArg).toBe('herd_id');
      expect(action?.targets.map((target) => target.id)).toEqual(['H-001']);
      const task = String(action?.fixedArgs?.['task'] ?? '');
      expect(HUSBANDRY_TASKS.has(task)).toBe(true);
    }
  });

  test('guides the health programme with a real preventive task kind', () => {
    const action = actionById('health-programme');
    expect(action).toBeDefined();
    expect(action?.toolName).toBe('schedule_health_programme');
    expect(action?.targetEntity).toBe('herd');
    expect(action?.targetArg).toBe('herd_id');
    expect(action?.targets.map((target) => target.id)).toEqual(['H-001']);
    expect(action?.extraInputs).toContain('kind');
    for (const value of Object.values(action?.fixedArgs ?? {})) {
      expect(HEALTH_PROGRAMME_KINDS.has(String(value))).toBe(true);
    }
  });

  test('guides poultry lifecycle actions and stops calling manage_poultry an egg room', () => {
    const actions = buildGameActions(livestockContext());
    const poultry = actions.filter(
      (entry) => entry.toolName === 'manage_poultry',
    );
    expect(poultry.length).toBeGreaterThan(0);
    for (const action of poultry) {
      expect(action.label.toLowerCase()).not.toContain('grade and pack eggs');
      expect(action.targetEntity).toBe('herd');
      expect(action.targets.map((target) => target.id)).toEqual(['H-001']);
      const verb = String(action.fixedArgs?.['action'] ?? '');
      expect(POULTRY_ACTIONS.has(verb)).toBe(true);
    }
    const ids = poultry.map((entry) => entry.id);
    expect(ids).toContain('poultry-incubate');
    expect(ids).toContain('poultry-place');
    expect(ids).toContain('poultry-light');
    expect(ids).toContain('poultry-molt');
    expect(ids).toContain('poultry-status');
    expect(ids).not.toContain('egg-room');
  });

  test('retires birds through the cull tool because manage_poultry has no cull verb', () => {
    const action = actionById('poultry-retire');
    expect(action).toBeDefined();
    expect(action?.toolName).toBe('cull_livestock');
    expect(action?.targetEntity).toBe('herd');
    expect(action?.targetArg).toBe('herd_id');
    expect(action?.targets.map((target) => target.id)).toEqual(['H-001']);
  });

  test('plans fixed verbs without asking for the raw action again', () => {
    const incubate = actionById('poultry-incubate');
    expect(incubate).toBeDefined();
    if (incubate === undefined) return;
    expect(incubate.inputs.map((input) => input.key)).toEqual(['eggs']);
    const plan = planGameAction(incubate, {
      targetId: 'H-001',
      values: { eggs: 120 },
    });
    expect(plan.calls).toEqual([
      {
        name: 'manage_poultry',
        args: { action: 'set_eggs', herd_id: 'H-001', eggs: 120 },
      },
    ]);
  });
});

describe('domain action coverage', () => {
  test('resolves inputs for newly guided domain tools', () => {
    const ctx = context({
      tools: [
        tool({
          name: 'sell_direct',
          domain: 'markets',
          inputSchema: {
            type: 'object',
            required: ['channel_id', 'lot_id'],
            properties: {
              channel_id: { type: 'string' },
              lot_id: { type: 'string' },
            },
          },
        }),
        tool({
          name: 'get_market_standing',
          domain: 'markets',
          readOnly: true,
        }),
      ],
    });
    const actions = buildGameActions(ctx);
    const direct = actions.find((entry) => entry.id === 'sell-direct');
    expect(direct?.available).toBe(true);
    expect(direct?.inputs.map((input) => input.key)).toEqual([
      'channel_id',
      'lot_id',
    ]);
    expect(actions.find((entry) => entry.id === 'buyers')?.available).toBe(
      true,
    );
  });
});
