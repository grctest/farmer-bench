import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  agingLadder,
  batchPreview,
  capacityPlan,
  compareStrip,
  FLORIST_GRADE_LADDER,
  gradeLadder,
  lineAccepts,
  processingInputs,
  processingPlan,
} from '../src/game/processing-plan.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#processing-plan]]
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

  test('does not offer processing line or batch records as raw inputs', () => {
    const inputs = processingInputs([
      record({ kind: 'processingBatch', id: 'VAL-BATCH-1' }),
      record({ kind: 'processingLine', id: 'LINE-1' }),
      record({ kind: 'lot', id: 'L-2', fields: { quantity: 10 } }),
    ]);
    expect(inputs.map((entry) => entry.id)).toEqual(['L-2']);
  });
});

describe('processing line decisions', () => {
  const cheese = {
    kind: 'cheese',
    label: 'Farmhouse cheese',
    capacityKgPerDay: 120,
    remainingKg: 120,
    yieldRatio: 0.11,
    shelfLifeDays: 60,
    salePriceCentsPerKg: 8500,
    inputProductId: 'milk',
    inputAliases: ['milk'],
  };
  const butter = {
    ...cheese,
    kind: 'butter',
    label: 'Cultured butter',
    yieldRatio: 0.045,
    salePriceCentsPerKg: 9500,
    shelfLifeDays: 45,
  };

  test('lines accept only their published input ids', () => {
    expect(lineAccepts(cheese, 'milk')).toBe(true);
    expect(lineAccepts(cheese, 'potato')).toBe(false);
    expect(lineAccepts(cheese, undefined)).toBe(false);
  });

  test('the aging ladder changes wording with the band', () => {
    expect(agingLadder({ kind: 'butter', daysLeft: 19 }).band).toBe('fresh');
    expect(agingLadder({ kind: 'butter', daysLeft: 8 }).sentence).toContain(
      'plan the sale',
    );
    const red = agingLadder({
      kind: 'butter',
      label: 'Cultured butter',
      daysLeft: 2,
      kgAtRisk: 45,
    });
    expect(red.band).toBe('red');
    expect(red.sentence).toContain('sell this cultured butter now');
    expect(red.sentence).toContain('45 kg at risk');
    expect(agingLadder({ kind: 'canning', daysLeft: 400 }).sentence).toContain(
      'a year is still a clock',
    );
    expect(
      agingLadder({ kind: 'cheese', daysLeft: undefined }).band,
    ).toBe('unknown');
  });

  test('the compare strip prices one lot across compatible lines', () => {
    const rows = compareStrip(1000, 'milk', [cheese, butter]);
    expect(rows.map((row) => row.label)).toEqual([
      'Farmhouse cheese',
      'Cultured butter',
    ]);
    expect(rows[0]?.outputKg).toBe(110);
    expect(rows[0]?.grossCents).toBe(935_000);
    expect(rows[1]?.outputKg).toBe(45);
    expect(compareStrip(1000, 'potato', [cheese, butter])).toEqual([]);
    expect(compareStrip(0, 'milk', [cheese])).toEqual([]);
  });

  test('the batch preview caps at remaining capacity and says so', () => {
    const preview = batchPreview({
      lotKg: 500,
      lotProductId: 'milk',
      line: { ...cheese, remainingKg: 120, usedTodayKg: 0 },
    });
    expect(preview.plannedKg).toBe(120);
    expect(preview.cappedByCapacity).toBe(true);
    expect(preview.outputKg).toBe(13.2);
    expect(preview.grossCents).toBe(112_200);
    expect(preview.lines.find((line) => line.label === 'Batch')?.value).toBe(
      '120 kg milk -> 13.2 kg cheese',
    );
    expect(
      preview.lines.find((line) => line.label === 'Est. gross')?.value,
    ).toContain('estimate');
    expect(preview.warnings.join(' ')).toContain('380 kg stays in the lot');
  });

  test('the batch preview prices labour, energy and the margin from the line profile', () => {
    const preview = batchPreview({
      lotKg: 100,
      lotProductId: 'milk',
      line: {
        ...cheese,
        labourMinutesPerKg: 18,
        energyCentsPerKg: 420,
        labourCentsPerMinute: 25,
      },
    });
    expect(preview.costCents).toBe(87_000);
    expect(preview.marginCents).toBe(6_500);
    expect(
      preview.lines.find((line) => line.label === 'Est. cost')?.value,
    ).toContain('$870.00');
    expect(
      preview.lines.find((line) => line.label === 'Est. margin')?.value,
    ).toContain('$65.00');
  });

  test('the batch preview refuses an incompatible lot with a reason', () => {
    const preview = batchPreview({
      lotKg: 100,
      lotProductId: 'potato',
      line: cheese,
    });
    expect(preview.warnings.join(' ')).toContain('does not accept potato');
  });

  test('the postharvest ladder shares the component with its own bands', () => {
    expect(agingLadder({ kind: 'postharvest', daysLeft: 5 }).band).toBe('fresh');
    expect(agingLadder({ kind: 'postharvest', daysLeft: 2 }).band).toBe('amber');
    const red = agingLadder({
      kind: 'postharvest',
      daysLeft: 0,
      kgAtRisk: 40,
    });
    expect(red.band).toBe('red');
    expect(red.sentence).toContain('40 kg at risk');
  });
});

describe('grade ladder', () => {
  test('marks the current rung and never invents a was/now pair', () => {
    const ladder = gradeLadder('B');
    expect(ladder.rungs.map((rung) => rung.label)).toEqual([
      'cull',
      'C',
      'B',
      'A',
      'premium',
    ]);
    expect(
      ladder.rungs
        .filter((rung) => rung.state === 'current')
        .map((rung) => rung.label),
    ).toEqual(['B']);
    expect(ladder.rungs[0]?.state).toBe('below');
    expect(ladder.rungs[4]?.state).toBe('above');
    expect(ladder.sentence).toContain('not published');
  });

  test('reads the florist ladder when the grade is a florist stamp', () => {
    const ladder = gradeLadder('florist_a', FLORIST_GRADE_LADDER);
    expect(ladder.rungs.at(-1)).toEqual({
      label: 'florist_a',
      state: 'current',
    });
  });

  test('leaves every rung unmarked for a grade off the ladder', () => {
    const ladder = gradeLadder('chilled');
    expect(ladder.rungs.every((rung) => rung.state === 'unmarked')).toBe(true);
    expect(ladder.sentence).toContain('chilled');
    expect(gradeLadder(undefined).sentence).toContain('Ungraded');
  });
});

describe('line capacity planner', () => {
  const milkLine = (id: string, remainingKg: number) => ({
    id,
    kind: 'cheese',
    label: `Line ${id}`,
    capacityKgPerDay: 120,
    remainingKg,
    yieldRatio: 0.11,
    shelfLifeDays: 60,
    salePriceCentsPerKg: 8500,
    inputProductId: 'milk',
    inputAliases: ['milk'],
  });

  test('fills the oldest lot first and never exceeds remaining capacity', () => {
    const plan = capacityPlan({
      lines: [milkLine('L-1', 100), milkLine('L-2', 50)],
      lots: [
        { id: 'MILK-NEW', productId: 'milk', quantity: 40, daysHeld: 1 },
        { id: 'MILK-OLD', productId: 'milk', quantity: 120, daysHeld: 6 },
      ],
    });
    expect(plan.assignments[0]?.lots[0]?.lotId).toBe('MILK-OLD');
    expect(plan.assignments[0]?.plannedKg).toBe(100);
    expect(plan.assignments[1]?.plannedKg).toBe(50);
    expect(plan.leftovers).toEqual([
      {
        lotId: 'MILK-NEW',
        kg: 10,
        reason: 'Every accepting line is out of capacity today.',
      },
    ]);
    expect(plan.totalPlannedKg).toBe(150);
    expect(plan.spareKg).toBe(0);
  });

  test('names why a lot cannot run instead of planning it', () => {
    const plan = capacityPlan({
      lines: [milkLine('L-1', 120)],
      lots: [
        { id: 'POTATO-1', productId: 'potato', quantity: 30 },
        { id: 'MYSTERY-1', quantity: 5 },
        { id: 'EMPTY-1', productId: 'milk', quantity: 0 },
      ],
    });
    expect(plan.assignments[0]?.lots).toEqual([]);
    expect(plan.assignments[0]?.plannedKg).toBe(0);
    expect(plan.spareKg).toBe(120);
    expect(plan.leftovers.map((entry) => entry.reason)).toEqual([
      'No line accepts potato.',
      'No line accepts this product.',
      'The lot is empty.',
    ]);
  });

  test('keeps a used-up line in the plan with zero capacity', () => {
    const plan = capacityPlan({
      lines: [milkLine('L-1', 0)],
      lots: [{ id: 'MILK-1', productId: 'milk', quantity: 80 }],
    });
    expect(plan.assignments[0]?.remainingKg).toBe(0);
    expect(plan.assignments[0]?.lots).toEqual([]);
    expect(plan.leftovers[0]?.lotId).toBe('MILK-1');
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
