import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  blockChoices,
  blockPlan,
  fruitLots,
  vintageTimeline,
  windowAlerts,
} from '../src/game/perennial-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#perennial-plan]]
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
      'Maturity timeline',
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

  test('renders the biennial swing, care windows and payback from the block projection', () => {
    const block = blockChoices([
      record({
        fields: {
          cropId: 'apple',
          biennialStrengthPct: 18,
          thinStartDay: 100,
          thinEndDay: 160,
          pruneStartDay: 350,
          pruneEndDay: 70,
          bearingGrossRevenueCentsPerAcre: 900_000,
          paybackYears: 2,
          paybackBeyondHorizon: true,
        },
      }),
    ])[0];
    expect(block).toBeDefined();
    if (block === undefined) return;
    const plan = blockPlan(block, 100);
    const line = (label: string) =>
      plan.lines.find((item) => item.label === label)?.value;
    expect(line('Biennial swing')).toContain('18%');
    expect(line('Thin window')).toBe('day 100–160');
    expect(line('Prune window')).toBe('day 350–70');
    expect(line('Payback')).toContain('2 yr');
    expect(line('Payback')).toContain('beyond the run horizon');
  });

  test('reports chill shortfall and crop load over the cap', () => {    const block = blockChoices([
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
      '80% · engine target 65%',
    );
    expect(
      plan.lines.find((line) => line.label === 'NAV / resale')?.value,
    ).toBe('$2,500.00');
    expect(plan.warnings.join(' ')).toContain('Chill shortfall');
    expect(plan.warnings.join(' ')).toContain("above the engine's 65% target");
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

  test('reads the provisional haircut and unhaircut fruit value', () => {
    const lots = fruitLots([
      record({
        kind: 'lot',
        id: 'FRUIT-PROV-1',
        fields: {
          productId: 'apple',
          provisional: true,
          provisionalHaircutPct: 18,
          provisionalUnhaircutValueCents: 100_000,
        },
      }),
    ]);
    expect(lots[0]).toMatchObject({
      provisional: true,
      haircutPct: 18,
      unhaircutValueCents: 100_000,
    });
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

  test('keeps a wrap-around prune window open across the year boundary', () => {
    const alerts = windowAlerts(
      [record({ id: 'B-1', fields: { pruneWindow: '350-70' } })],
      355,
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.window).toBe('prune');
    expect(alerts[0]?.open).toBe(true);
    expect(alerts[0]?.wraps).toBe(true);
    expect(alerts[0]?.daysLeft).toBe(80);
  });

  test('never reads the last prune stamp as an upcoming window', () => {
    const alerts = windowAlerts(
      [record({ id: 'B-1', fields: { lastPruneDay: 340 } })],
      350,
    );
    expect(alerts).toEqual([]);
  });
});

describe('field-keyed block identity', () => {
  test('two blocks of one crop in two fields stay two choices', () => {
    const choices = blockChoices(
      [record({ fields: { cropId: 'apple', acres: 5 } })],
      [
        { fieldId: 'F-1', acres: 5, perennialBlock: { cropId: 'apple', ageYears: 2 } },
        { fieldId: 'F-2', acres: 7, perennialBlock: { cropId: 'apple', ageYears: 4 } },
        { fieldId: 'F-3', acres: 3 },
      ],
    );
    expect(choices.map((choice) => choice.id)).toEqual(['F-1', 'F-2']);
    expect(choices[0]?.fields['acres']).toBe(5);
    expect(choices[1]?.fields['ageYears']).toBe(4);
  });

  test('keeps a record-backed block no field represents', () => {
    const choices = blockChoices(
      [record({ kind: 'orchard', id: 'O-1' })],
      [{ fieldId: 'F-1', perennialBlock: { cropId: 'apple' } }],
    );
    expect(choices.map((choice) => choice.id)).toEqual(['F-1', 'O-1']);
  });

  test('the nested block card reads the engine crop-load target', () => {
    const block = blockChoices([], [
      {
        fieldId: 'F-1',
        perennialBlock: { cropId: 'apple', cropLoadPct: 80, targetCropLoadPct: 65 },
      },
    ])[0];
    expect(block).toBeDefined();
    if (block === undefined) return;
    const plan = blockPlan(block, 100);
    expect(plan.lines.find((line) => line.label === 'Crop load')?.value).toBe(
      '80% · engine target 65%',
    );
  });
});
