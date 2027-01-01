import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { ActionDialog } from '../src/components/game/action-dialog.tsx';
import { argFamily } from '../src/game/action-fields.ts';
import {
  buildGameActions,
  defaultChoice,
} from '../src/game/action-catalog.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#action-catalog-matrix]]
interface ReferenceSchema {
  readonly name: string;
  readonly domain: string;
  readonly action: string;
  readonly description: string;
  readonly phase: string;
  readonly inputSchema: Record<string, unknown>;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

/** The committed tool reference is generated from the registry. */
function referenceTools(): ToolView[] {
  const dir = join(import.meta.dir, '../../../docs/reference/tools');
  const tools: ToolView[] = [];
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    const rows = JSON.parse(
      readFileSync(join(dir, file), 'utf8'),
    ) as ReferenceSchema[];
    for (const row of rows) {
      tools.push({
        name: row.name,
        domain: row.domain,
        action: row.action,
        description: row.description,
        phase: row.phase,
        readOnly: false,
        acceptsDryRun: true,
        available: true,
        inputSchema: row.inputSchema,
        inputSchemaGenerated: true,
      });
    }
  }
  return tools;
}

function matrixContext(tools: readonly ToolView[]): TurnContext {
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
      cashCents: 1_000_000,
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
    fields: [{ fieldId: 'F-1', acres: 40, cropId: 'corn', ph: 6.2 }],
    herds: [{ id: 'H-1', herdId: 'H-1', speciesId: 'beef_cow_calf', head: 10 }],
    workOrders: [
      {
        id: 'WO-1',
        operation: 'planting',
        fieldId: 'F-1',
        status: 'pending',
        progressPct: 0,
        priority: 1,
        dueDay: null,
        pausedReason: null,
        pausedDay: null,
        machineId: null,
        operatorId: null,
        acres: 40,
      },
    ],
    machines: [
      {
        machineId: 'M-1',
        name: 'Tractor',
        condition: 80,
        resaleValueCents: 1_000_000,
      },
    ],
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
    housings: [{ housingId: 'B-1', name: 'Barn', capacityHead: 100 }],
    inventory: [
      { id: 'L-1', lotId: 'L-1', productId: 'corn', quantity: 100, unit: 'bu' },
    ],
    crops: [
      { cropId: 'corn', name: 'Corn' },
      { cropId: 'wheat', name: 'Wheat' },
    ],
    products: [
      {
        productId: 'seed-corn',
        name: 'Corn seed',
        category: 'seed',
        basePriceCents: 1,
        unit: 'seeds',
        stockQuantity: 10,
      },
      {
        productId: 'fertilizer-n',
        name: 'Nitrogen fertilizer',
        category: 'fertilizer',
        basePriceCents: 50,
        unit: 'kg',
        stockQuantity: 3,
      },
    ],
    records: [
      { kind: 'parcel', id: 'PAR-1' },
      { kind: 'lease', id: 'LEA-1' },
      { kind: 'contract', id: 'CON-1' },
    ],
    marketPrices: [],
    finance: { cashCents: 1_000_000, debtCents: 0, operatingLineCents: 0 },
    tools,
    roundBudget: { used: 0, left: 5, max: 5 },
  };
}

function renderDialog(action: ReturnType<typeof buildGameActions>[number]) {
  const markup = renderToStaticMarkup(
    createElement(ActionDialog, {
      action,
      choice: defaultChoice(action),
      suggestions: {},
      preview: [],
      busy: false,
      devMode: false,
      onChange: () => undefined,
      onTarget: () => undefined,
      onPreview: () => undefined,
      onConfirm: () => undefined,
      onCancel: () => undefined,
    }),
  );
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window;
}

const tools = referenceTools();
const actions = buildGameActions(matrixContext(tools));
const guided = actions.filter(
  (action) => !action.id.startsWith('tool:') && action.available,
);

describe('tool dialog smoke matrix', () => {
  test('the reference fixture loads every published tool', () => {
    expect(tools.length).toBeGreaterThan(400);
    expect(guided.length).toBeGreaterThan(100);
  });

  test('every guided action de-aliases its fields', () => {
    for (const action of guided) {
      const families = action.inputs.map((input) => argFamily(input.key));
      expect(new Set(families).size).toBe(families.length);
    }
  });

  test('every required schema alternative is represented as a field', () => {
    const byName = new Map(tools.map((tool) => [tool.name, tool] as const));
    for (const action of guided) {
      const schema = byName.get(action.toolName)?.inputSchema ?? {};
      const requiredFamilies = new Set(
        action.inputs
          .filter((input) => input.optional !== true)
          .map((input) => argFamily(input.key)),
      );
      if (action.targetArg !== undefined) {
        requiredFamilies.add(argFamily(action.targetArg));
      }
      for (const key of Object.keys(action.fixedArgs ?? {})) {
        requiredFamilies.add(argFamily(key));
      }
      const allOf = Array.isArray(schema['allOf']) ? schema['allOf'] : [];
      const nodeSatisfied = (node: unknown): boolean => {
        const record = asRecord(node);
        const required = record['required'];
        if (Array.isArray(required) && required.length > 0) {
          return required.every(
            (key) =>
              typeof key === 'string' && requiredFamilies.has(argFamily(key)),
          );
        }
        if (Array.isArray(record['allOf'])) {
          return (record['allOf'] as readonly unknown[]).every(nodeSatisfied);
        }
        if (Array.isArray(record['anyOf'])) {
          return (record['anyOf'] as readonly unknown[]).some(nodeSatisfied);
        }
        return record['not'] !== undefined;
      };
      for (const clause of allOf) {
        const alternatives = Array.isArray(asRecord(clause)['anyOf'])
          ? (asRecord(clause)['anyOf'] as readonly unknown[])
          : [];
        if (alternatives.length === 0) continue;
        const enforced = alternatives.some((alternative) =>
          nodeSatisfied(alternative),
        );
        expect(
          enforced,
          `${action.id} misses one of ${alternatives
            .map((alternative) => asRecord(alternative)['required'])
            .map((required) => (Array.isArray(required) ? required.join('+') : '?'))
            .join(' | ')}`,
        ).toBe(true);
      }
    }
  });

  test('no guided dialog offers a raw JSON editor', () => {
    for (const action of guided) {
      const window = renderDialog(action);
      expect(
        window.document.querySelector('textarea'),
        `${action.id} has a textarea`,
      ).toBeNull();
      expect(window.document.body.textContent ?? '').not.toContain(
        'Expert: extra arguments',
      );
    }
  });

  test('every guided dialog is a labelled, navigable dialog', () => {
    for (const action of guided) {
      const window = renderDialog(action);
      const document = window.document;
      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog, `${action.id} has no dialog`).not.toBeNull();
      expect(dialog?.getAttribute('aria-modal')).toBe('true');
      const labelledBy = dialog?.getAttribute('aria-labelledby') ?? '';
      expect(document.getElementById(labelledBy)?.textContent).toBeTruthy();
      const describedBy = dialog?.getAttribute('aria-describedby') ?? '';
      expect(document.getElementById(describedBy)?.textContent).toBeTruthy();
      expect(
        [...document.querySelectorAll('button')].some(
          (button) => button.textContent === 'Close',
        ),
      ).toBe(true);
      expect(
        [...document.querySelectorAll('button')].some(
          (button) => button.textContent === 'Review',
        ),
      ).toBe(true);
      const ids = [...document.querySelectorAll('[id]')].map(
        (element) => element.id,
      );
      expect(new Set(ids).size, `${action.id} repeats an id`).toBe(ids.length);
    }
  });

  test('every rendered control has an accessible name', () => {
    for (const action of guided) {
      const window = renderDialog(action);
      const controls = [
        ...window.document.querySelectorAll(
          'input:not([type="range"]), select, textarea',
        ),
      ];
      for (const control of controls) {
        const labelled =
          control.getAttribute('aria-label') !== null ||
          control.closest('label') !== null ||
          (control.id !== '' &&
            window.document.querySelector(`label[for="${control.id}"]`) !==
              null);
        expect(
          labelled,
          `${action.id}: ${control.outerHTML.slice(0, 120)} has no name`,
        ).toBe(true);
      }
    }
  });

  test('specialist dialogs expose their arguments without JSON', () => {
    const specialists = actions
      .filter((action) => action.id.startsWith('tool:') && action.available)
      .slice(0, 25);
    expect(specialists.length).toBeGreaterThan(0);
    for (const action of specialists) {
      const window = renderDialog(action);
      expect(window.document.querySelector('textarea')).toBeNull();
      expect(action.inputs.length).toBeGreaterThan(0);
    }
  });
});
