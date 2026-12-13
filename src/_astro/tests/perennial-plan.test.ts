import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  blockChoices,
  blockPlan,
  fruitLots,
  vintageTimeline,
  windowAlerts,
} from '../src/game/perennial-plan.ts';

function record(overrides: Partial<EntityRecordView>): EntityRecordView {
  return { kind: 'perennialBlock', id: 'B-1', ...overrides };
}

describe('block choices', () => {
  test('keeps perennial, orchard, vineyard and block records', () => {
    const choices = blockChoices([
      record({ fields: { cropId: 'apple', acres: 12 } }),
      record({ kind: 'orchard', id: 'O-1' }),
      record({ kind: 'vineyard', id: 'V-1', label: 'North vines' }),
      record({
        kind: 'structure',
        id: 'PERENNIAL-F-1',
        label: 'Apple orchard block',
      }),
      record({ kind: 'machine', id: 'M-1' }),
      record({ kind: 'lot', id: 'L-1' }),
    ]);
    expect(choices.map((choice) => choice.id)).toEqual([
      'B-1',
      'O-1',
      'V-1',
      'PERENNIAL-F-1',
    ]);
    expect(choices[2]?.label).toBe('North vines');
    expect(choices[0]?.fields).toEqual({ cropId: 'apple', acres: 12 });
  });
});

describe('block plan', () => {
  test('warns when a juvenile block is not bearing', () => {
    const block = blockChoices([
      record({
        fields: { cropId: 'apple', acres: 12, ageYears: 2, yearsToBearing: 2 },
      }),
    ])[0];
    expect(block).toBeDefined();
    if (block === undefined) return;
    const plan = blockPlan(block, 100);
    expect(plan.lines.map((line) => line.label)).toEqual([
      'Block',
      'Crop',
      'Acres',
      'Age',
      'Bearing',
    ]);
    expect(plan.lines.find((line) => line.label === 'Bearing')?.value).toBe(
      'Not bearing (2 yr to bearing)',
    );
    expect(plan.warnings.join(' ')).toContain('not bearing');
  });

  test('warns on a cold forecast in the fields', () => {
    const block = blockChoices([
      record({ fields: { cropId: 'grape', minTempC: -3 } }),
    ])[0];
    expect(block).toBeDefined();
    if (block === undefined) return;
    const plan = blockPlan(block, 100);
    expect(plan.warnings.join(' ')).toContain('Frost risk');
  });

  test('reports chill shortfall and crop load over the cap', () => {
    const block = blockChoices([
      record({
        fields: {
          cropId: 'peach',
          chillHours: 600,
          chillHoursRequired: 900,
          cropLoadPct: 80,
          targetCropLoadPct: 65,
          resaleValueCents: 250_000,
        },
      }),
    ])[0];
    expect(block).toBeDefined();
    if (block === undefined) return;
    const plan = blockPlan(block, 100);
    expect(plan.lines.find((line) => line.label === 'Chill hours')?.value).toBe(
      '600 h of 900 h',
    );
    expect(plan.lines.find((line) => line.label === 'Crop load')?.value).toBe(
      '80% · cap 65%',
    );
    expect(
      plan.lines.find((line) => line.label === 'NAV / resale')?.value,
    ).toBe('$2,500.00');
    expect(plan.warnings.join(' ')).toContain('Chill shortfall');
    expect(plan.warnings.join(' ')).toContain('above the 65% cap');
  });

  test('renders labelled empty states for missing values', () => {
    const block = blockChoices([record({})])[0];
    expect(block).toBeDefined();
    if (block === undefined) return;
    const plan = blockPlan(block, 100);
    expect(plan.lines.find((line) => line.label === 'Age')?.value).toBe(
      'not reported',
    );
    expect(plan.lines.find((line) => line.label === 'Bearing')?.value).toBe(
      'not reported',
    );
  });
});

describe('vintage timeline', () => {
  test('sorts rows by year and reads yield and price', () => {
    const rows = vintageTimeline([
      record({
        kind: 'lot',
        id: 'L-2',
        fields: {
          vintageYear: 2022,
          status: 'sold',
          yieldLb: 900,
          priceCents: 45,
        },
      }),
      record({
        kind: 'lot',
        id: 'L-1',
        fields: { year: 2020, status: 'bearing', yield: 800, price: 40 },
      }),
      record({ kind: 'machine', id: 'M-1', fields: { hours: 1200 } }),
    ]);
    expect(rows.map((row) => row.year)).toEqual([2020, 2022]);
    expect(rows[1]).toEqual({
      year: 2022,
      status: 'sold',
      yield: 900,
      price: 45,
      priceCents: true,
    });
  });
});

describe('fruit lots', () => {
  test('parses fruit lot fields and skips other lots', () => {
    const lots = fruitLots([
      record({
        kind: 'lot',
        id: 'FRUIT-F-1-0',
        fields: {
          productId: 'apple',
          quantity: 1200,
          unit: 'lb',
          grade: 'US No. 1',
          valueCents: 54_000,
        },
      }),
      record({
        kind: 'lot',
        id: 'L-9',
        fields: { productId: 'corn', quantity: 100, unit: 'bu' },
      }),
      record({ kind: 'machine', id: 'M-1' }),
    ]);
    expect(lots).toEqual([
      {
        id: 'FRUIT-F-1-0',
        productId: 'apple',
        quantity: 1200,
        unit: 'lb',
        grade: 'US No. 1',
        valueCents: 54_000,
      },
    ]);
  });

  test('omits fields the record does not report', () => {
    const lots = fruitLots([
      record({ kind: 'fruitLot', id: 'F-2', fields: { productId: 'grape' } }),
    ]);
    expect(lots).toEqual([{ id: 'F-2', productId: 'grape' }]);
  });
});

describe('window alerts', () => {
  test('lists upcoming prune, thin and harvest windows with days left', () => {
    const alerts = windowAlerts(
      [
        record({
          id: 'B-1',
          fields: {
            pruneWindow: '350-70',
            thinDueDay: 130,
            harvestWindow: '150-180',
          },
        }),
      ],
      100,
    );
    expect(alerts.map((alert) => alert.window)).toEqual(['thin', 'harvest']);
    expect(alerts[0]?.daysLeft).toBe(30);
    expect(alerts[1]?.daysLeft).toBe(80);
    expect(alerts[1]?.startDay).toBe(150);
  });
});
