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

// @lat: [[unit-dashboard-web#Web dashboard tests#game-actions]]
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
    herds: [{ id: 'H-001', herdId: 'H-001', speciesId: 'layer', head: 60 }],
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
    expect(
      plant?.inputs
        .filter((input) => input.optional !== true)
        .map((input) => input.key),
    ).toEqual(['crop', 'seed_units']);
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

  test('surfaces the lime rate and spreader instead of hiding them in JSON', () => {
    const actions = buildGameActions(
      context({
        tools: [
          tool({
            name: 'apply_lime',
            inputSchema: {
              type: 'object',
              properties: {
                field_id: { type: 'string' },
                tonsPerAcre: { type: 'number', minimum: 0 },
                spreaderId: { type: 'string' },
                acres: { type: 'number' },
                incorporationPlanned: { type: 'boolean' },
              },
            },
          }),
        ],
      }),
    );
    const lime = actions.find((action) => action.id === 'lime');
    expect(lime?.inputs.map((input) => input.key)).toEqual([
      'tonsPerAcre',
      'spreaderId',
      'acres',
      'incorporation_planned',
    ]);
  });

  test('surfaces the fertilizer product, rate and stage', () => {
    const actions = buildGameActions(
      context({
        tools: [
          tool({
            name: 'fertilise_field',
            inputSchema: {
              type: 'object',
              properties: {
                field_id: { type: 'string' },
                product_id: { type: 'string' },
                rate_lb_ac: { type: 'number' },
                growthStageAtApplication: { type: 'string' },
                incorporation_planned: { type: 'boolean' },
              },
            },
          }),
        ],
      }),
    );
    const fertilize = actions.find((action) => action.id === 'fertilize');
    expect(fertilize?.inputs.map((input) => input.key)).toEqual([
      'product_id',
      'rate_lb_ac',
      'growthStageAtApplication',
      'incorporation_planned',
    ]);
    expect(
      fertilize?.inputs.find((input) => input.key === 'product_id')?.kind,
    ).toBe('select');
    const rate = fertilize?.inputs.find((input) => input.key === 'rate_lb_ac');
    expect(rate?.min).toBe(0);
    expect(rate?.max).toBe(90);
    expect(rate?.defaultValue).toBe(45);
  });

  test('asks for the product and quantity when ordering supplies', () => {
    const actions = buildGameActions(
      context({
        tools: [
          tool({
            name: 'order_input',
            inputSchema: {
              type: 'object',
              properties: {
                product: { type: 'string' },
                quantity: { type: 'number' },
                supplier: { type: 'string' },
              },
            },
          }),
        ],
        products: [{ productId: 'fertilizer-n', name: 'Nitrogen fertilizer' }],
      }),
    );
    const order = actions.find((action) => action.id === 'order-input');
    expect(
      order?.inputs
        .filter((input) => input.optional !== true)
        .map((input) => input.key),
    ).toEqual(['product', 'quantity']);
    const product = order?.inputs.find((input) => input.key === 'product');
    expect(product?.kind).toBe('select');
    expect(product?.options?.[0]).toEqual({
      value: 'fertilizer-n',
      label: 'Nitrogen fertilizer',
    });
    if (order === undefined) return;
    expect(defaultChoice(order).values).toEqual({
      product: 'fertilizer-n',
      quantity: 1,
    });
  });

  test('offers colostrum and birth assist as guided herd verbs', () => {
    const actions = buildGameActions(context());
    const colostrum = actions.find((action) => action.id === 'colostrum');
    expect(colostrum?.available).toBe(true);
    expect(colostrum?.fixedArgs).toEqual({ action: 'colostrum' });
    const assist = actions.find((action) => action.id === 'assist-birth');
    expect(assist?.fixedArgs).toEqual({ action: 'assist_birth' });
    if (colostrum === undefined) return;
    const plan = planGameAction(colostrum, {
      targetId: 'H-001',
      values: {},
    });
    expect(plan.calls).toEqual([
      {
        name: 'manage_livestock',
        args: { action: 'colostrum', herd_id: 'H-001' },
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

  test('offers the business verbs as guided actions, not tool-name fallbacks', () => {
    const names = [
      'get_hire_market',
      'open_negotiation',
      'make_negotiation_offer',
      'get_negotiation_status',
      'withdraw_negotiation',
      'borrow_operating_line',
      'repay_operating_line',
      'refinance_loan',
      'pay_payroll',
      'buy_ppe',
      'file_acreage_report',
      'refuel',
      'set_tax_election',
      'give_lease_notice',
      'terminate_lease',
      'settle_negotiated_lease',
      'get_lease_status',
    ];
    const actions = buildGameActions(
      context({
        tools: names.map((name) => tool({ name })),
      }),
    );
    for (const name of names) {
      expect(
        actions.some(
          (action) =>
            action.toolName === name &&
            action.verb !== 'specialist' &&
            action.available,
        ),
      ).toBe(true);
      expect(actions.some((action) => action.id === `tool:${name}`)).toBe(
        false,
      );
    }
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
    for (const code of [
      'CLAIM_DENIED',
      'NO_LOSS_RECORD',
      'RECOVERY_CAP_EXCEEDED',
    ]) {
      expect(explainCode(code)).not.toBe(
        `${code.charAt(0)}${code.slice(1).replace(/_/g, ' ').toLowerCase()}.`,
      );
    }
  });

  test('explains infrastructure, power and automation codes', () => {
    for (const code of [
      'INSPECTION_DEFECT',
      'GRID_DOWN',
      'POWER_UNAVAILABLE',
      'IRRIGATION_POWER_UNAVAILABLE',
      'FENCE_DOWN',
      'IRRIGATION_ASSET_FAILED',
      'INFRASTRUCTURE_FAILED_DITCH',
    ]) {
      expect(explainCode(code)).not.toBe(
        `${code.charAt(0)}${code.slice(1).replace(/_/g, ' ').toLowerCase()}.`,
      );
    }
    expect(explainCode('INFRASTRUCTURE_FAILED_PUMP')).toBe(
      explainCode('INFRASTRUCTURE_FAILED'),
    );
  });

  test('explains the people and contractor refusal codes', () => {
    for (const code of [
      'CROP_NOT_MATURE',
      'SECOND_OPINION_REQUIRED',
      'COPPER_RISK',
      'WATER_SETBACK_VIOLATION',
      'LABEL_VIOLATION',
      'DRIFT_RISK_EXCEEDED',
      'INVALID_COUNTERPARTY',
      'INTAKE_CAPACITY_EXCEEDED',
      'UNKNOWN_LEASE',
      'ADVICE_EXPIRED',
      'BELOW_ACTION_THRESHOLD',
      'COOLING_REQUIRED',
      'COOLER_FULL',
      'QUARANTINE_BLOCK',
      'CONTROL_ZONE_BLOCK',
      'CERTIFICATE_REQUIRED',
      'MILK_HOLD',
      'TRACEABILITY_INCOMPLETE',
      'IMMATURE_BATCH',
      'COPPER_TOXICITY',
      'STANDSTILL_BLOCK',
      'POPULATION_OUT_OF_BAND',
      'SEED_LICENSE_REQUIRED',
      'LICENCE_REQUIRED',
      'SEED_MAX_DOCKAGE',
      'SEED_DISPOSAL',
      'ALREADY_CONTAINED',
      'LIME_SPREADER_REQUIRED',
      'TANK_CAPACITY',
      'WATER_RIGHT_EXPIRED',
      'SOURCE_UNAVAILABLE_DROUGHT',
      'DUPLICATE_SENSOR',
      'OUT_OF_WINDOW',
      'SLOT_FULL',
      'NOT_AT_ELEVATOR',
      'LOAN_LIMIT_EXCEEDED',
      'NO_NEW_CREDIT',
      'CREDIT_DENIED',
      'NEGATIVE_MARGIN',
      'RESERVE_ALERT',
      'INSURANCE_CLAIM_BLOCKED',
      'OUTSIDE_FILING_WINDOW',
      'STANDSTILL_ORDER',
      'PPE_REQUIRED',
      'WAGE_OUT_OF_BAND',
      'LEASE_NOTICE_GIVEN',
      'RENEGOTIATION_REFUSED',
    ]) {
      expect(explainCode(code)).not.toBe(
        `${code.charAt(0)}${code.slice(1).replace(/_/g, ' ').toLowerCase()}.`,
      );
    }
    expect(explainCode('ADVICE_EXPIRED')).toContain('expired');
  });

  test('explains the head of a warning code carrying values', () => {
    expect(explainCode('population_out_of_band:34000:28000_38000')).toBe(
      'The seeding population is outside the crop band. Adjust the rate or accept the stand risk.',
    );
    expect(explainCode('SOMETHING_UNKNOWN:1:2')).toBe('Something unknown:1:2.');
  });

  test('categorizes tools for the journal filter', () => {
    expect(toolCategory('plant_field')).toBe('crops');
    expect(toolCategory('manage_livestock')).toBe('animals');
    expect(toolCategory('sell_product')).toBe('money');
    expect(toolCategory('end_phase')).toBe('other');
    expect(toolCategory('record_farm_plan')).toBe('money');
    expect(toolCategory('get_farm_plan_variance')).toBe('money');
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
    expect(
      direct?.inputs
        .filter((input) => input.optional !== true)
        .map((input) => input.key),
    ).toEqual(['channel_id', 'lot_id']);
    expect(actions.find((entry) => entry.id === 'buyers')?.available).toBe(
      true,
    );
  });

  test('forage actions fix the mow, rake and bale operations', () => {
    const actions = buildGameActions(
      context({
        tools: [
          tool({
            name: 'start_work_order',
            inputSchema: {
              type: 'object',
              properties: {
                operation: { type: 'string' },
                field_id: { type: 'string' },
                machine_id: { type: 'string' },
                cropId: { type: 'string' },
                acres: { type: 'number' },
              },
            },
          }),
        ],
      }),
    );
    expect(
      actions.find((entry) => entry.id === 'mow-forage')?.fixedArgs,
    ).toEqual({ operation: 'mow_forage' });
    expect(
      actions.find((entry) => entry.id === 'rake-forage')?.fixedArgs,
    ).toEqual({ operation: 'rake_forage' });
    expect(
      actions.find((entry) => entry.id === 'bale-forage')?.fixedArgs,
    ).toEqual({ operation: 'bale_forage' });
    expect(actions.find((entry) => entry.id === 'mow-forage')?.available).toBe(
      true,
    );
  });
});

describe('dry-run support', () => {
  test('marks an action whose tool refuses a dry run', () => {
    const actions = buildGameActions(
      context({
        tools: [
          tool({ name: 'plant_field', acceptsDryRun: false }),
          tool({ name: 'scout_field' }),
        ],
      }),
    );
    expect(
      actions.find((action) => action.toolName === 'plant_field')
        ?.acceptsDryRun,
    ).toBe(false);
    expect(
      actions.find((action) => action.toolName === 'scout_field')
        ?.acceptsDryRun,
    ).toBe(true);
  });
});

describe('grazing language', () => {
  test('explains the pasture gate codes with a next action', () => {
    expect(explainCode('PASTURE_REST_REQUIRED')).toContain('rested');
    expect(explainCode('WATER_FROZEN')).toContain('heater');
    for (const code of ['PASTURE_REST_REQUIRED', 'WATER_FROZEN']) {
      expect(explainCode(code)).not.toBe(
        `${code.charAt(0)}${code.slice(1).replace(/_/g, ' ').toLowerCase()}.`,
      );
    }
  });

  test('offers the grazing lease as a guided verb, not a tool-name fallback', () => {
    const actions = buildGameActions(
      context({
        tools: [tool({ name: 'lease_pasture' })],
      }),
    );
    const lease = actions.find((action) => action.toolName === 'lease_pasture');
    expect(lease?.verb).toBe('animals');
    expect(actions.some((action) => action.id === 'tool:lease_pasture')).toBe(
      false,
    );
  });
});

describe('recent result-code language', () => {
  const rawFallback = (code: string): string => {
    const words = code.replace(/_/g, ' ').toLowerCase();
    return `${words.charAt(0).toUpperCase()}${words.slice(1)}.`;
  };

  test('explains the codes recent reports surfaced instead of echoing them', () => {
    for (const code of [
      'NO_OUTSTANDING_CALL',
      'GUARDIAN_ALREADY_ASSIGNED',
      'HONEY_WITHDRAWAL_ACTIVE',
      'DUPLICATE_EQUIPMENT',
      'NON_ROOT_CROP',
      'TANK_FULL',
      'NOT_DUE',
      'INVARIANT_VIOLATION',
      'PHASE_NOT_ALLOWED',
      'PADDOCK_PARASITE_LOAD',
    ]) {
      const text = explainCode(code);
      expect(text).not.toBe(rawFallback(code));
      expect(text.endsWith('.')).toBe(true);
    }
  });

  test('names the cause and the next step for the money and call codes', () => {
    expect(explainCode('NO_OUTSTANDING_CALL')).toContain('capital call');
    expect(explainCode('CALL_ALREADY_SCHEDULED')).toContain('scheduled');
    expect(explainCode('DEFERRAL_CAP_REACHED')).toContain('deferral cap');
    expect(explainCode('NO_DEFAULT')).toContain('default');
    expect(explainCode('COOP_REJOIN_COOLDOWN')).toContain('cooldown');
  });

  test('explains the storage, livestock and integrity codes', () => {
    expect(explainCode('NON_ROOT_CROP')).toContain('root crop');
    expect(explainCode('TANK_FULL')).toContain('full');
    expect(explainCode('NOT_DUE')).toContain('not due');
    expect(explainCode('ALREADY_SETTLED')).toContain('settled');
    expect(explainCode('INVARIANT_VIOLATION')).toContain('rolled back');
    expect(explainCode('PADDOCK_PARASITE_LOAD')).toContain('Parasite load');
  });

  test('invents no number the engine did not publish', () => {
    expect(explainCode('PADDOCK_PARASITE_LOAD')).not.toMatch(/\d/);
    expect(explainCode('INVARIANT_VIOLATION')).not.toMatch(/\d/);
  });
});
