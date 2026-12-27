import { describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { ActionDialog } from '../src/components/game/action-dialog.tsx';
import { argFamily } from '../src/game/action-fields.ts';
import { workerOptions } from '../src/game/entity-options.ts';
import {
  buildGameActions,
  choiceIssues,
  defaultChoice,
  inputValueError,
  planGameAction,
  remapToInputs,
  targetFromValues,
} from '../src/game/action-catalog.ts';
import type { GameInput } from '../src/game/types.ts';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// @lat: [[unit-dashboard-web#Web dashboard tests#action-dialog]]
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
      cashCents: 10_000,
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
        stockQuantity: 120,
      },
    ],
    records: [],
    marketPrices: [],
    finance: { cashCents: 10_000, debtCents: 0, operatingLineCents: 0 },
    tools: [],
    roundBudget: { used: 1, left: 4, max: 5 },
    pendingInputs: [
      { productId: 'seed-corn', quantity: 30, dueDay: 4, dueYearIndex: 0 },
    ],
    ...overrides,
  };
}

function orderContext(): TurnContext {
  return context({
    tools: [
      tool({
        name: 'order_input',
        inputSchema: {
          type: 'object',
          properties: {
            item: { type: 'string' },
            product: { type: 'string' },
            product_id: { type: 'string' },
            qty: { type: 'number' },
            quantity: { type: 'number' },
            priceCents: { type: 'number', readOnly: true },
            field_id: { type: 'string' },
            fieldId: { type: 'string' },
          },
        },
      }),
    ],
  });
}

function orderAction() {
  const action = buildGameActions(orderContext()).find(
    (entry) => entry.id === 'order-input',
  );
  if (action === undefined) throw new Error('order action missing');
  return action;
}

describe('guided action dialog', () => {
  test('order supplies asks for product and quantity with live cost context', () => {
    const action = orderAction();
    const markup = renderToStaticMarkup(
      createElement(ActionDialog, {
        action,
        choice: defaultChoice(action),
        suggestions: {},
        preview: [],
        busy: false,
        devMode: false,
        context: orderContext(),
        onChange: () => undefined,
        onTarget: () => undefined,
        onPreview: () => undefined,
        onConfirm: () => undefined,
        onCancel: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    const document = window.document;
    expect(document.querySelector('[aria-label="Product"]')).not.toBeNull();
    expect(document.querySelector('[aria-label="Quantity"]')).not.toBeNull();
    expect(document.body.textContent).toContain('What you need');
    expect(document.body.textContent).toContain('The deal');
    expect(document.body.textContent).toContain(
      'If blank: the supplier lead time',
    );
    expect(document.body.textContent).toContain('e.g. 100');
    expect(document.body.textContent).toContain('Already on farm');
    expect(document.body.textContent).toContain('120 seeds');
    expect(document.body.textContent).toContain('30 more arriving');
    expect(document.body.textContent).toContain('$0.02 est.');
    expect(document.body.textContent).not.toContain('Expert');
    expect(document.body.textContent).not.toContain('preview=');
    expect(document.querySelector('textarea')).toBeNull();
    const quantity = document.querySelector('[aria-label="Quantity"]');
    expect(quantity?.getAttribute('min')).toBe('1');
    expect(quantity?.getAttribute('step')).toBe('1');
    expect((quantity as HTMLInputElement | null)?.value).toBe('1');
  });

  test('one field per alias family and no engine-owned readouts', () => {
    const action = orderAction();
    const keys = action.inputs.map((input) => input.key);
    const families = keys.map(argFamily);
    expect(keys).toContain('product');
    expect(keys).toContain('quantity');
    expect(new Set(families).size).toBe(families.length);
    expect(keys).not.toContain('priceCents');
  });

  test('prefill aliases land on the rendered input keys', () => {
    const action = orderAction();
    expect(remapToInputs(action, { item: 'seed-corn' })).toEqual({
      product: 'seed-corn',
    });
  });

  test('specialist forms collapse aliases and skip engine-owned keys', () => {
    const actions = buildGameActions(
      context({
        tools: [
          tool({
            name: 'custom_widget',
            inputSchema: {
              type: 'object',
              properties: {
                lotId: { type: 'string' },
                lot_id: { type: 'string' },
                priceCents: { type: 'number', readOnly: true },
              },
            },
          }),
        ],
      }),
    );
    const specialist = actions.find(
      (action) => action.id === 'tool:custom_widget',
    );
    const keys = specialist?.inputs.map((input) => input.key) ?? [];
    expect(keys.filter((key) => argFamily(key) === 'lot')).toHaveLength(1);
    expect(keys).not.toContain('priceCents');
  });

  test('worker options sort by availability and disable unavailable hands', () => {
    const options = workerOptions([
      {
        workerId: 'W-1',
        name: 'operator (W-1)',
        role: 'operator',
        skill: 1.2,
        fatigue: 20,
        hoursUsedToday: 2,
        shiftHours: 8,
        certifications: ['cdl'],
      },
      {
        workerId: 'W-2',
        name: 'field (W-2)',
        role: 'field',
        skill: 0.8,
        fatigue: 80,
        hoursUsedToday: 1,
        shiftHours: 8,
      },
      {
        workerId: 'W-3',
        name: 'livestock (W-3)',
        role: 'livestock',
        skill: 1,
        fatigue: 10,
        hoursUsedToday: 8,
        shiftHours: 8,
      },
      {
        workerId: 'W-4',
        name: 'hand (W-4)',
        role: 'field',
        skill: 1,
        fatigue: 10,
        hoursUsedToday: 0,
        shiftHours: 8,
        injured: true,
      },
    ]);
    expect(options[0]?.group).toBe('Available');
    const injured = options.find((option) => option.value === 'W-4');
    expect(injured?.disabled).toBe(true);
    expect(injured?.detail).toContain('injured');
    const offShift = options.find((option) => option.value === 'W-3');
    expect(offShift?.group).toBe('Off shift');
    expect(offShift?.disabled).toBe(true);
    const tired = options.find((option) => option.value === 'W-2');
    expect(tired?.group).toBe('Tired');
    expect(tired?.disabled).toBeUndefined();
    expect(options.find((option) => option.value === 'W-1')?.detail).toContain(
      'certs: cdl',
    );
  });

  test('worker field renders grouped options with unavailable hands disabled', () => {
    const ctx = context({
      workers: [
        {
          workerId: 'W-1',
          name: 'operator (W-1)',
          role: 'operator',
          skill: 1.2,
          fatigue: 20,
          hoursUsedToday: 2,
          shiftHours: 8,
        },
        {
          workerId: 'W-4',
          name: 'hand (W-4)',
          role: 'field',
          skill: 1,
          fatigue: 10,
          hoursUsedToday: 0,
          shiftHours: 8,
          injured: true,
        },
      ],
      tools: [
        tool({
          name: 'assign_task',
          inputSchema: {
            type: 'object',
            properties: {
              workerId: { type: 'string' },
              task: { type: 'string' },
            },
          },
        }),
      ],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'assign-task',
    );
    if (action === undefined) throw new Error('assign action missing');
    const markup = renderToStaticMarkup(
      createElement(ActionDialog, {
        action,
        choice: defaultChoice(action),
        suggestions: {},
        preview: [],
        busy: false,
        devMode: false,
        context: ctx,
        onChange: () => undefined,
        onTarget: () => undefined,
        onPreview: () => undefined,
        onConfirm: () => undefined,
        onCancel: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    expect(
      window.document.querySelector('optgroup[label="Available"]'),
    ).not.toBeNull();
    expect(
      window.document
        .querySelector('option[value="W-4"]')
        ?.hasAttribute('disabled'),
    ).toBe(true);
    const worker = window.document.querySelector(
      '[aria-label="Worker"]',
    ) as HTMLSelectElement | null;
    expect(worker?.value).toBe('W-1');
  });

  test('a prefilled target beats the first target in the list', () => {
    const ctx = context({
      fields: [
        { fieldId: 'F-1', acres: 10 },
        { fieldId: 'F-2', acres: 20 },
      ],
      tools: [
        tool({
          name: 'plant_field',
          inputSchema: {
            type: 'object',
            properties: {
              field_id: { type: 'string' },
              crop: { type: 'string' },
              seed_units: { type: 'number' },
            },
          },
        }),
      ],
    });
    const plant = buildGameActions(ctx).find(
      (action) => action.id === 'plant',
    );
    if (plant === undefined) throw new Error('plant action missing');
    expect(targetFromValues(plant, { fieldId: 'F-2' })).toBe('F-2');
  });

  test('specialist dialogs explain themselves and expose every argument', () => {
    const properties: Record<string, unknown> = {};
    for (let index = 0; index < 12; index += 1) {
      properties[`setting_${index}`] = {
        type: 'number',
        minimum: 0,
        ...(index === 0 ? { maximum: 10 } : {}),
      };
    }
    properties['machine_id'] = { type: 'string' };
    const ctx = context({
      machines: [
        {
          machineId: 'M-1',
          name: 'Tractor',
          condition: 80,
          resaleValueCents: 1_000_000,
        },
      ],
      tools: [
        tool({
          name: 'custom_widget',
          description: 'Tune the widget.',
          inputSchema: { type: 'object', properties },
        }),
      ],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'tool:custom_widget',
    );
    if (action === undefined) throw new Error('specialist action missing');
    expect(action.moreInputs?.length ?? 0).toBeGreaterThan(0);
    const markup = renderToStaticMarkup(
      createElement(ActionDialog, {
        action,
        choice: defaultChoice(action),
        suggestions: {},
        preview: [],
        busy: false,
        devMode: false,
        context: ctx,
        onChange: () => undefined,
        onTarget: () => undefined,
        onPreview: () => undefined,
        onConfirm: () => undefined,
        onCancel: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('How this works');
    expect(text).toContain('More arguments');
    expect(
      window.document.querySelector('[aria-label="Search arguments"]'),
    ).not.toBeNull();
    expect(window.document.querySelector('textarea')).toBeNull();
    expect(window.document.querySelector('input[type="range"]')).not.toBeNull();
    expect(text).toContain('Number · 0 or more');
  });

  test('nested object arguments become child fields, not JSON', () => {
    const ctx = context({
      workers: [{ workerId: 'W-1', name: 'Alex' }],
      tools: [
        tool({
          name: 'assign_task',
          inputSchema: {
            type: 'object',
            properties: {
              workerId: { type: 'string' },
              task: { type: 'string' },
              stopRule: {
                type: 'object',
                properties: {
                  windKphMax: { type: 'number', minimum: 0 },
                  rainRisk: { type: 'number', minimum: 0, maximum: 1 },
                },
              },
            },
          },
        }),
      ],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'assign-task',
    );
    if (action === undefined) throw new Error('assign action missing');
    const keys = action.inputs.map((input) => input.key);
    expect(keys).toContain('stopRule.windKphMax');
    expect(keys).toContain('stopRule.rainRisk');
    const plan = planGameAction(action, {
      values: {
        workerId: 'W-1',
        task: 'mend fence',
        'stopRule.windKphMax': 20,
        'stopRule.rainRisk': 0.5,
      },
    });
    expect(plan.args).toEqual({
      workerId: 'W-1',
      task: 'mend fence',
      stopRule: { windKphMax: 20, rainRisk: 0.5 },
    });
  });

  test('untyped count-like keys get a bounded number control', () => {
    const ctx = context({
      tools: [
        tool({
          name: 'custom_widget',
          inputSchema: {
            type: 'object',
            properties: {
              acres: {},
              label: {},
            },
          },
        }),
      ],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'tool:custom_widget',
    );
    const acres = action?.inputs.find((input) => input.key === 'acres');
    const label = action?.inputs.find((input) => input.key === 'label');
    expect(acres?.kind).toBe('number');
    expect(acres?.min).toBe(0);
    expect(label?.kind).toBe('text');
  });

  test('qualified herd ids resolve the herd picker', () => {
    const ctx = context({
      herds: [
        { id: 'H-1', herdId: 'H-1', speciesId: 'cattle', head: 10 },
        { id: 'H-2', herdId: 'H-2', speciesId: 'cattle', head: 4 },
      ],
      tools: [
        tool({
          name: 'transfer_embryo',
          domain: 'livestock',
          inputSchema: {
            type: 'object',
            properties: {
              recipientHerdId: { type: 'string' },
              donorHerdId: { type: 'string' },
            },
          },
        }),
      ],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'embryo-transfer',
    );
    const donor = action?.inputs.find(
      (input) => input.key === 'donorHerdId',
    );
    expect(donor?.kind).toBe('select');
    expect(donor?.options?.map((option) => option.value)).toEqual([
      'H-1',
      'H-2',
    ]);
  });

  test('cross-field rules catch a refuge larger than the total', () => {
    const action = orderAction();
    const choice = {
      ...defaultChoice(action),
      values: {
        ...defaultChoice(action).values,
        refugeAcres: 30,
        refugeTotalAcres: 20,
      },
    };
    const issues = choiceIssues(action, choice);
    expect(issues.errors['refugeAcres']).toContain('cannot exceed');
    expect(issues.errors['quantity']).toBeUndefined();
  });

  test('warns before selling more than is in storage', () => {
    const ctx = context({
      inventory: [{ id: 'L-1', productId: 'seed-corn', quantity: 5, unit: 'seeds' }],
      tools: [tool({ name: 'sell_product', domain: 'markets' })],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'sell',
    );
    if (action === undefined) throw new Error('sell action missing');
    const choice = {
      ...defaultChoice(action),
      values: {
        ...defaultChoice(action).values,
        product: 'seed-corn',
        quantity: 10,
      },
    };
    expect(choiceIssues(action, choice, ctx).warnings['quantity']).toContain(
      'Only 5 in storage',
    );
  });

  test('defaults skip a disabled worker and the dialog explains the block', () => {
    const ctx = context({
      workers: [
        {
          workerId: 'W-4',
          name: 'hand (W-4)',
          role: 'field',
          skill: 1,
          fatigue: 10,
          hoursUsedToday: 0,
          shiftHours: 8,
          injured: true,
        },
      ],
      tools: [
        tool({
          name: 'assign_task',
          inputSchema: {
            type: 'object',
            properties: {
              workerId: { type: 'string' },
              task: { type: 'string' },
            },
          },
        }),
      ],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'assign-task',
    );
    if (action === undefined) throw new Error('assign action missing');
    const worker = action.inputs.find((input) => input.key === 'workerId');
    const choice = defaultChoice(action);
    expect(worker?.options?.[0]?.disabled).toBe(true);
    expect(choice.values['workerId']).toBeUndefined();
    const markup = renderToStaticMarkup(
      createElement(ActionDialog, {
        action,
        choice,
        suggestions: {},
        preview: [],
        busy: false,
        devMode: false,
        context: ctx,
        onChange: () => undefined,
        onTarget: () => undefined,
        onPreview: () => undefined,
        onConfirm: () => undefined,
        onCancel: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    expect(window.document.body.textContent).toContain('Not available:');
    expect(window.document.body.textContent).toContain('injured');
  });

  test('assignees is a grouped worker multi-select', () => {
    const ctx = context({
      workers: [
        {
          workerId: 'W-1',
          name: 'operator (W-1)',
          role: 'operator',
          skill: 1.2,
          fatigue: 20,
          hoursUsedToday: 2,
          shiftHours: 8,
        },
      ],
      tools: [tool({ name: 'manage_workforce' })],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'manage-workforce',
    );
    const assignees = action?.inputs.find(
      (input) => input.key === 'assignees',
    );
    expect(assignees?.kind).toBe('multiselect');
    expect(assignees?.options?.map((option) => option.value)).toContain('W-1');
  });

  test('irreversible chores require an acknowledgement and show the round cost', () => {
    const ctx = context({
      records: [{ kind: 'parcel', id: 'PAR-1' }],
      tools: [tool({ name: 'sell_land', domain: 'land' })],
    });
    const action = buildGameActions(ctx).find(
      (entry) => entry.id === 'sell-land',
    );
    if (action === undefined) throw new Error('sell-land action missing');
    expect(action.risk).toBe('irreversible');
    const markup = renderToStaticMarkup(
      createElement(ActionDialog, {
        action,
        choice: defaultChoice(action),
        suggestions: {},
        preview: [],
        busy: false,
        devMode: false,
        context: ctx,
        roundsLeft: 3,
        onChange: () => undefined,
        onTarget: () => undefined,
        onPreview: () => undefined,
        onConfirm: () => undefined,
        onCancel: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Cannot be undone');
    expect(text).toContain('Uses 1 round · 3 left');
    expect(text).toContain('I understand this cannot be undone');
    const review = [...window.document.querySelectorAll('button')].find(
      (button) => button.textContent === 'Review',
    );
    expect(review?.hasAttribute('disabled')).toBe(true);
  });

  test('bounds and whole-number rules block an invalid value', () => {
    const quantity: GameInput = {
      key: 'quantity',
      label: 'Quantity',
      kind: 'number',
      min: 1,
      max: 10,
      integer: true,
    };
    expect(inputValueError(quantity, 0)).toBe('Must be at least 1.');
    expect(inputValueError(quantity, 11)).toBe('Must be at most 10.');
    expect(inputValueError(quantity, 2.5)).toBe('Enter a whole number.');
    expect(inputValueError(quantity, 4)).toBeUndefined();
    expect(
      inputValueError({ ...quantity, optional: true }, undefined),
    ).toBeUndefined();
  });
});

describe('record-resolved spray bounds', () => {
  test('a rate above the selected product label maximum blocks the form', () => {
    const base = orderContext();
    const ctx = {
      ...base,
      fields: [{ fieldId: 'F-1', id: 'F-1', acres: 10 }],
      tools: [
        ...base.tools,
        tool({
          name: 'spray_field',
          domain: 'crops',
          action: 'spray',
          inputSchema: {
            type: 'object',
            properties: {
              field_id: { type: 'string' },
              machine_id: { type: 'string' },
              operator: { type: 'string' },
              product_id: { type: 'string' },
              rate_l_ac: { type: 'number' },
            },
          },
        }),
      ],
      desks: {
        pest: {
          labels: [{ productId: 'glyphosate', maxRateLPerAcre: 2.5 }],
        },
      },
    } as unknown as TurnContext;
    const action = buildGameActions(ctx).find((entry) => entry.id === 'spray');
    if (action === undefined) throw new Error('spray action missing');
    const markup = renderToStaticMarkup(
      createElement(ActionDialog, {
        action,
        choice: {
          targetId: 'F-1',
          values: { product_id: 'glyphosate', rate_l_ac: 4 },
        },
        suggestions: {},
        preview: [],
        busy: false,
        devMode: false,
        context: ctx,
        onChange: () => undefined,
        onTarget: () => undefined,
        onPreview: () => undefined,
        onConfirm: () => undefined,
        onCancel: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    expect(window.document.body.textContent).toContain('Must be at most 2.5.');
  });
});
