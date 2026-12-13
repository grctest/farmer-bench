import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  cullQuote,
  DEFAULT_DAILY_FEED_KG_PER_HEAD,
  DEFAULT_DAILY_WATER_L_PER_HEAD,
  type HerdSnapshot,
  herdAlerts,
  herdConditionBand,
  herdLifecycle,
  herdReserveMeters,
  herdSections,
  isSaleAction,
  productionCard,
  rationSummary,
  reproTimeline,
  saleBlock,
  withdrawalClocks,
} from '../src/game/herd-plan.ts';

function herd(overrides: Partial<HerdSnapshot> = {}): HerdSnapshot {
  return { id: 'H-1', flags: [], ...overrides };
}

function record(overrides: Partial<EntityRecordView>): EntityRecordView {
  return { kind: 'lot', id: 'L-1', ...overrides };
}

describe('herd sections', () => {
  test('groups reported values into health, feed, reproduction, production and housing', () => {
    const sections = herdSections(
      herd({
        head: 40,
        healthPct: 82,
        flags: ['pregnant'],
        withdrawalDays: 4,
        feedReserveKg: 120,
        waterReserveL: 300,
        breeding: { status: 'bred', daysBred: 30 },
        calvingDue: { dueDay: 250 },
        lactationDay: 90,
        productUnits: 12,
        avgWeightKg: 520,
        housingId: 'B-1',
      }),
      [{ id: 'B-1', capacityHead: 50 }],
    );
    expect(sections.map((section) => section.title)).toEqual([
      'Health',
      'Feed & water',
      'Reproduction',
      'Production',
      'Housing',
    ]);
    const labels = (id: string) =>
      sections
        .find((section) => section.id === id)
        ?.rows.map((row) => row.label);
    expect(labels('health')).toEqual(['Health', 'Flags', 'Withdrawal Days']);
    expect(labels('feed')).toEqual(['Feed reserve', 'Water reserve']);
    expect(labels('reproduction')).toEqual([
      'Breeding',
      'Calving due',
      'Lactation day',
    ]);
    expect(labels('production')).toEqual([
      'Product units',
      'Avg weight',
      'Lactation day',
    ]);
    expect(
      sections.find((section) => section.id === 'housing')?.rows[0]?.value,
    ).toContain('40/50 head');
    expect(
      sections.find((section) => section.id === 'feed')?.rows[0]?.value,
    ).toBe('120 kg');
  });

  test('keeps sections but leaves rows empty when nothing is reported', () => {
    const sections = herdSections(herd({ id: 'H-2' }), []);
    expect(sections).toHaveLength(5);
    expect(sections.every((section) => section.rows.length === 0)).toBe(true);
  });
});

describe('reproduction timeline', () => {
  test('is empty when breeding, calving and lactation are absent', () => {
    expect(reproTimeline(herd())).toEqual([]);
  });

  test('reports breeding, calving due and lactation day', () => {
    const entries = reproTimeline(
      herd({
        breeding: { status: 'bred', daysBred: 20 },
        calvingDue: { dueDay: 100 },
        lactationDay: 10,
      }),
      95,
    );
    expect(entries).toEqual([
      { label: 'Bred', day: 20 },
      { label: 'Calving due', day: 100, daysLeft: 5 },
      { label: 'Lactation day', day: 10 },
    ]);
  });
});

describe('withdrawal clocks', () => {
  test('lists every numeric withdrawal field, including nested records', () => {
    const clocks = withdrawalClocks(
      herd({
        withdrawalDays: 5,
        withdrawal: { ticksRemaining: 8, blocked: true },
        treatments: [{ withdrawalTicksRemaining: 3 }],
      }),
    );
    expect(clocks).toContainEqual({ label: 'Withdrawal Days', days: 5 });
    expect(clocks).toContainEqual({
      label: 'Withdrawal Ticks Remaining',
      days: 8,
    });
    expect(clocks).toContainEqual({
      label: 'Treatments Withdrawal Ticks Remaining',
      days: 3,
    });
  });

  test('omits non-numeric withdrawal fields', () => {
    expect(withdrawalClocks(herd({ withdrawal: { blocked: true } }))).toEqual(
      [],
    );
  });
});

describe('production card', () => {
  test('formats only the values the herd reports', () => {
    expect(productionCard(herd({ productUnits: 4, avgWeightKg: 510 }))).toEqual(
      { productUnits: '4 unit(s)', avgWeightKg: '510 kg/head' },
    );
    expect(productionCard(herd())).toEqual({});
  });
});

describe('reserve meters', () => {
  test('uses engine-published days when the observation carries them', () => {
    const meters = herdReserveMeters(
      herd({
        head: 10,
        feedReserveKg: 40,
        waterReserveL: 90,
        nutrition: { feedDaysRemaining: 8, waterDaysRemaining: 3 },
      }),
    );
    expect(
      meters.map((meter) => [meter.id, meter.days, meter.estimated]),
    ).toEqual([
      ['feed', 8, false],
      ['water', 3, false],
    ]);
    expect(meters[0]?.note).toContain('Reported');
  });

  test('estimates days from the documented default draw and labels it', () => {
    const meters = herdReserveMeters(herd({ head: 4, feedReserveKg: 20 }));
    expect(meters).toHaveLength(1);
    expect(meters[0]?.days).toBe(20 / (DEFAULT_DAILY_FEED_KG_PER_HEAD * 4));
    expect(meters[0]?.dailyDraw).toBe(DEFAULT_DAILY_FEED_KG_PER_HEAD * 4);
    expect(meters[0]?.estimated).toBe(true);
    expect(meters[0]?.note).toContain('Estimate');
    expect(meters[0]?.note).toContain('not an engine reading');
  });

  test('estimates water at the default draw with a single head fallback', () => {
    const meters = herdReserveMeters(herd({ waterReserveL: 60 }));
    expect(meters[0]).toMatchObject({
      id: 'water',
      days: 60 / DEFAULT_DAILY_WATER_L_PER_HEAD,
      estimated: true,
      unit: 'L',
    });
  });

  test('treats a published zero as reported rather than missing', () => {
    const meters = herdReserveMeters(
      herd({ nutrition: { feedDaysRemaining: 0 } }),
    );
    expect(meters[0]).toMatchObject({ id: 'feed', days: 0, estimated: false });
  });

  test('is empty without reserves or published days', () => {
    expect(herdReserveMeters(herd())).toEqual([]);
  });
});

describe('herd lifecycle', () => {
  test('lists the current stage rows with days and days left', () => {
    const stages = herdLifecycle(
      herd({
        breeding: { status: 'bred', daysBred: 20 },
        calvingDue: { dueDay: 100 },
        lactationDay: 10,
      }),
      95,
    );
    expect(stages).toEqual([
      { id: 'breeding', label: 'Bred', day: 20 },
      { id: 'calving', label: 'Calving due', day: 100, daysLeft: 5 },
      { id: 'lactating', label: 'Lactating', day: 10 },
    ]);
  });

  test('omits days left when the current day is unknown', () => {
    const stages = herdLifecycle(herd({ calvingDue: { dueDay: 100 } }));
    expect(stages).toEqual([{ id: 'calving', label: 'Calving due', day: 100 }]);
  });

  test('reports an open breeding status without a day', () => {
    expect(herdLifecycle(herd({ breeding: { status: 'open' } }))).toEqual([
      { id: 'breeding', label: 'Open for breeding' },
    ]);
  });

  test('is empty when no lifecycle values are reported', () => {
    expect(herdLifecycle(herd())).toEqual([]);
  });
});

describe('herd condition band', () => {
  test('bands a healthy herd as good with a success tone', () => {
    expect(herdConditionBand(herd({ healthPct: 86 }))).toMatchObject({
      band: 'good',
      label: 'Good',
      tone: 'success',
      value: 86,
      source: 'health',
    });
  });

  test('bands mid and low condition with warning and danger tones', () => {
    expect(herdConditionBand(herd({ healthPct: 70 }))).toMatchObject({
      band: 'fair',
      tone: 'warning',
    });
    expect(herdConditionBand(herd({ healthPct: 45 }))).toMatchObject({
      band: 'poor',
      tone: 'danger',
    });
  });

  test('falls back to the welfare score when health is missing', () => {
    expect(
      herdConditionBand(
        herd({
          welfare: {
            score: 55,
            band: 'fair',
            premiumMultiplier: 1,
            eligible: false,
          },
        }),
      ),
    ).toMatchObject({
      band: 'poor',
      tone: 'danger',
      value: 55,
      source: 'welfare',
    });
  });

  test('reports unknown without inventing a value', () => {
    const band = herdConditionBand(herd());
    expect(band).toMatchObject({
      band: 'unknown',
      label: 'Unknown',
      tone: 'muted',
    });
    expect(band.value).toBeUndefined();
    expect(band.detail).toContain('No health');
  });
});

describe('linked records', () => {
  const records: readonly EntityRecordView[] = [
    record({
      kind: 'saleQuote',
      id: 'Q-1',
      label: 'Cull quote',
      fields: { priceCentsPerHead: 15000, head: 3 },
      links: ['H-1'],
    }),
    record({
      kind: 'saleQuote',
      id: 'Q-2',
      fields: { priceCentsPerHead: 12000 },
      links: ['H-2'],
    }),
    record({
      kind: 'ration',
      id: 'R-1',
      fields: { quantityKg: 50, herdId: 'H-1' },
    }),
    record({ kind: 'ration', id: 'R-2', fields: { quantityKg: 8 } }),
  ];

  test('cull quote keeps only sale rows linked to the herd', () => {
    expect(cullQuote(records, 'H-1').map((row) => row.id)).toEqual(['Q-1']);
    const quote = cullQuote(records, 'H-1')[0];
    expect(quote?.rows).toContainEqual({
      label: 'Price Cents Per Head',
      value: '$150.00',
    });
  });

  test('ration summary keeps feed rows linked by links or field id', () => {
    expect(rationSummary(records, 'H-1').map((row) => row.id)).toEqual(['R-1']);
    expect(rationSummary(records, 'H-1')[0]?.rows[0]?.value).toBe('50 kg');
  });
});

describe('herd alerts', () => {
  test('keeps alerts that mention the herd and drops the rest', () => {
    const lines = herdAlerts(
      [
        { id: 'A-1', message: 'Herd H-1 is low on feed', severity: 'high' },
        {
          id: 'A-2',
          message: 'Heat watch',
          data: { herdId: 'H-1' },
          severity: 'medium',
        },
        { id: 'A-3', message: 'Herd H-2 needs water' },
      ],
      'H-1',
    );
    expect(lines.map((line) => line.id)).toEqual(['A-1', 'A-2']);
    expect(lines[0]?.tone).toBe('danger');
    expect(lines[1]?.tone).toBe('warning');
  });

  test('is empty without matching alerts', () => {
    expect(herdAlerts([], 'H-1')).toEqual([]);
  });
});

describe('saleBlock', () => {
  test('blocks a sale while a withdrawal clock is running', () => {
    const block = saleBlock(herd({ withdrawal: { meatDays: 5 } }));
    expect(block?.daysRemaining).toBe(5);
    expect(block?.reason).toContain('blocks this sale');
  });

  test('blocks when the herd flags withdrawal as blocked', () => {
    const block = saleBlock(herd({ withdrawal: { blocked: true } }));
    expect(block?.reason).toBe('A treatment withdrawal blocks this sale.');
  });

  test('prefers the longest clock and uses treatment records', () => {
    const block = saleBlock(herd({ withdrawal: { milkDays: 2 } }), [
      record({
        kind: 'treatment',
        fields: { herdId: 'H-1', withdrawalDays: 9 },
      }),
    ]);
    expect(block?.daysRemaining).toBe(9);
  });

  test('is undefined without any withdrawal', () => {
    expect(saleBlock(herd())).toBeUndefined();
  });
});

describe('isSaleAction', () => {
  test('recognizes the sale-class guided verbs', () => {
    for (const id of [
      'sell-livestock',
      'auction-livestock',
      'process-livestock',
      'cull',
    ]) {
      expect(isSaleAction(id)).toBe(true);
    }
    expect(isSaleAction('feed')).toBe(false);
  });
});
