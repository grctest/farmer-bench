import { describe, expect, test } from 'bun:test';
import {
  dairyHerdRows,
  milkSummary,
  tankBand,
  tankBandLabel,
  withdrawalActive,
} from '../src/game/dairy-plan.ts';

describe('tank band', () => {
  test('maps the display bands at their boundaries', () => {
    expect(tankBand(undefined)).toBe('no-reading');
    expect(tankBand(Number.NaN)).toBe('no-reading');
    expect(tankBand(0)).toBe('cool');
    expect(tankBand(4.5)).toBe('cool');
    expect(tankBand(4.6)).toBe('warm');
    expect(tankBand(10)).toBe('warm');
    expect(tankBand(10.1)).toBe('critical');
    expect(tankBand(22)).toBe('critical');
  });

  test('labels never rely on color alone', () => {
    expect(tankBandLabel('no-reading')).toBe('No reading');
    expect(tankBandLabel('cool')).toBe('Cool');
    expect(tankBandLabel('warm')).toBe('Warm');
    expect(tankBandLabel('critical')).toBe('Critical');
  });
});

describe('dairy herd rows', () => {
  test('reads a full dairy herd observation', () => {
    const rows = dairyHerdRows([
      {
        id: 'H-1',
        speciesId: 'dairy_cow',
        head: 40,
        tankTempC: 3.5,
        dumpShare: 0,
        coolerWorking: true,
        calvingDue: { dueDay: 250, dueYearIndex: 1 },
        lactationDay: 90,
        productUnits: 120,
        withdrawal: {
          ticksRemaining: 8,
          daysRemaining: 2,
          blocked: true,
          product: 'milk',
        },
        healthPct: 84,
      },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({
      id: 'H-1',
      species: 'dairy_cow',
      head: 40,
      tankTempC: 3.5,
      tankBand: 'cool',
      dumpShare: 0,
      coolerWorking: true,
      calvingDueDay: 250,
      calvingDueYearIndex: 1,
      lactationDay: 90,
      productUnits: 120,
      withdrawal: {
        ticksRemaining: 8,
        daysRemaining: 2,
        blocked: true,
        product: 'milk',
      },
      healthPct: 84,
    });
  });

  test('missing values stay undefined, never zero', () => {
    const rows = dairyHerdRows([{ id: 'H-2', speciesId: 'dairy_cow' }]);
    expect(rows).toHaveLength(1);
    const row = rows[0];
    expect(row?.tankTempC).toBeUndefined();
    expect(row?.tankBand).toBe('no-reading');
    expect(row?.dumpShare).toBeUndefined();
    expect(row?.coolerWorking).toBeUndefined();
    expect(row?.calvingDueDay).toBeUndefined();
    expect(row?.lactationDay).toBeUndefined();
    expect(row?.productUnits).toBeUndefined();
    expect(row?.withdrawal).toBeUndefined();
    expect(row?.healthPct).toBeUndefined();
    expect(row?.head).toBeUndefined();
  });

  test('keeps dairy-capable herds and drops the rest', () => {
    const rows = dairyHerdRows([
      { id: 'H-COW', species: 'cow', head: 10 },
      { id: 'H-TANK', tankTempC: 5 },
      { id: 'H-UDDER', udderHealth: 'ok' },
      { id: 'H-EGGS', speciesId: 'layer', productUnits: 30 },
      { id: 'H-BEEF', speciesId: 'beef_cow_calf' },
      { id: 'H-SHEEP', speciesId: 'sheep', head: 80 },
      { speciesId: 'dairy_cow' },
    ]);
    expect(rows.map((row) => row.id)).toEqual(['H-COW', 'H-TANK', 'H-UDDER']);
  });

  test('reads numeric strings and ignores non-finite values', () => {
    const rows = dairyHerdRows([
      {
        id: 'H-3',
        speciesId: 'dairy_cow',
        tankTempC: '7.5',
        dumpShare: Number.POSITIVE_INFINITY,
        coolerWorking: 'yes',
      },
    ]);
    expect(rows[0]?.tankTempC).toBe(7.5);
    expect(rows[0]?.tankBand).toBe('warm');
    expect(rows[0]?.dumpShare).toBeUndefined();
    expect(rows[0]?.coolerWorking).toBeUndefined();
  });

  test('ignores non-object entries', () => {
    expect(dairyHerdRows([null, 'herd', 3, undefined])).toEqual([]);
  });
});

describe('withdrawal', () => {
  test('is active for a block or a positive clock', () => {
    expect(withdrawalActive(undefined)).toBe(false);
    expect(withdrawalActive({ blocked: false })).toBe(false);
    expect(withdrawalActive({ blocked: true })).toBe(true);
    expect(withdrawalActive({ daysRemaining: 2 })).toBe(true);
    expect(withdrawalActive({ daysRemaining: 0 })).toBe(false);
    expect(withdrawalActive({ ticksRemaining: 4 })).toBe(true);
    expect(withdrawalActive({ ticksRemaining: 0, daysRemaining: 0 })).toBe(
      false,
    );
  });
});

describe('milk summary', () => {
  const rows = dairyHerdRows([
    {
      id: 'H-1',
      speciesId: 'dairy_cow',
      productUnits: 100,
      dumpShare: 0.04,
      coolerWorking: false,
      withdrawal: { daysRemaining: 3, blocked: true },
    },
    {
      id: 'H-2',
      speciesId: 'dairy_cow',
      productUnits: 50,
      dumpShare: 0,
      coolerWorking: true,
    },
    {
      id: 'H-3',
      speciesId: 'dairy_cow',
      dumpShare: 0.5,
      withdrawal: { blocked: false },
    },
  ]);

  test('totals units and names the herds in each bucket', () => {
    expect(milkSummary(rows)).toEqual({
      herdCount: 3,
      totalProductUnits: 150,
      productUnitsHerdIds: ['H-1', 'H-2'],
      dumpingHerdIds: ['H-1', 'H-3'],
      coolerDownHerdIds: ['H-1'],
      withdrawalHerdIds: ['H-1'],
    });
  });

  test('reports no total when no herd reports units', () => {
    const summary = milkSummary(
      dairyHerdRows([{ id: 'H-4', speciesId: 'cow' }]),
    );
    expect(summary.totalProductUnits).toBeUndefined();
    expect(summary.productUnitsHerdIds).toEqual([]);
    expect(summary.dumpingHerdIds).toEqual([]);
    expect(summary.coolerDownHerdIds).toEqual([]);
    expect(summary.withdrawalHerdIds).toEqual([]);
  });

  test('an empty herd list gives an empty summary', () => {
    expect(milkSummary([])).toEqual({
      herdCount: 0,
      productUnitsHerdIds: [],
      dumpingHerdIds: [],
      coolerDownHerdIds: [],
      withdrawalHerdIds: [],
    });
  });
});
