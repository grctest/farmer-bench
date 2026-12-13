import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  processingInputs,
  processingPlan,
} from '../src/game/processing-plan.ts';
import type { GameActionView } from '../src/game/types.ts';

function record(overrides: Partial<EntityRecordView>): EntityRecordView {
  return { kind: 'lot', id: 'L-1', ...overrides };
}

function action(overrides: Partial<GameActionView>): GameActionView {
  return {
    id: 'process',
    verb: 'specialist',
    label: 'Process lot',
    description: 'Run the lot through the line.',
    toolName: 'process_batch',
    available: true,
    propertyKeys: ['lot_id', 'quantity'],
    suggestedValues: {},
    targets: [],
    inputs: [],
    ...overrides,
  } as GameActionView;
}

describe('processing inputs', () => {
  test('keeps processing records and parses their fields', () => {
    const inputs = processingInputs([
      record({
        fields: {
          productId: 'flour',
          quantity: 12,
          unit: 't',
          valueCents: 250_000,
          grade: 'A',
          daysHeld: 4,
        },
      }),
      record({ kind: 'machine', id: 'M-1' }),
      record({ kind: 'batch', id: 'B-2', fields: { quantity: '5' } }),
    ]);
    expect(inputs.map((entry) => entry.id)).toEqual(['L-1', 'B-2']);
    expect(inputs[0]?.productId).toBe('flour');
    expect(inputs[0]?.quantity).toBe(12);
    expect(inputs[0]?.unit).toBe('t');
    expect(inputs[0]?.valueCents).toBe(250_000);
    expect(inputs[0]?.grade).toBe('A');
    expect(inputs[0]?.daysHeld).toBe(4);
    expect(inputs[1]?.quantity).toBe(5);
  });
});

describe('processing plan', () => {
  test('lists the lot lines for a valid lot and action', () => {
    const plan = processingPlan({
      lot: {
        id: 'L-1',
        productId: 'flour',
        quantity: 10,
        unit: 't',
        valueCents: 250_000,
      },
      fields: { expectedOutputQuantity: 8, shelfLifeDays: 30 },
      action: action({}),
    });
    expect(plan.lines.map((line) => line.label)).toEqual([
      'Input',
      'Product',
      'Quantity',
      'Value',
      'Expected output',
      'Shelf life',
    ]);
    expect(plan.lines.find((line) => line.label === 'Quantity')?.value).toBe(
      '10 t',
    );
    expect(plan.lines.find((line) => line.label === 'Value')?.value).toBe(
      '$2,500.00',
    );
    expect(
      plan.lines.find((line) => line.label === 'Expected output')?.value,
    ).toBe('8');
    expect(plan.lines.find((line) => line.label === 'Shelf life')?.value).toBe(
      '30 days',
    );
    expect(plan.warnings).toEqual([]);
    expect(plan.estimate).toBe('8');
  });

  test('shows unknown output when the engine reports none', () => {
    const plan = processingPlan({ lot: { id: 'L-1', quantity: 2 } });
    expect(
      plan.lines.find((line) => line.label === 'Expected output')?.value,
    ).toBe('unknown until processed');
    expect(plan.estimate).toBeUndefined();
  });

  test('warns when the lot quantity is zero', () => {
    const plan = processingPlan({
      lot: { id: 'L-1', quantity: 0 },
      action: action({}),
    });
    expect(plan.warnings.join(' ')).toContain('greater than zero');
    expect(plan.lines.find((line) => line.label === 'Quantity')?.tone).toBe(
      'danger',
    );
  });

  test('warns about a missing quantity, full storage and no action', () => {
    const plan = processingPlan({
      lot: { id: 'L-1' },
      fields: { storageFull: true },
    });
    expect(plan.warnings.join(' ')).toContain('No quantity');
    expect(plan.warnings.join(' ')).toContain('Storage is full');
    expect(plan.warnings.join(' ')).toContain('No processing action');
  });
});
