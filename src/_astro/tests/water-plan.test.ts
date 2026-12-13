import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  capacityStatus,
  droughtBand,
  irrigationEstimate,
  rightRenewal,
  sensorConfidence,
  stageWindow,
  waterSources,
  winterisation,
  winterisationChecklist,
  zoneFactors,
} from '../src/game/water-plan.ts';

function record(
  kind: string,
  id: string,
  fields: Readonly<Record<string, string | number | boolean>> = {},
  extra: Partial<EntityRecordView> = {},
): EntityRecordView {
  return { kind, id, fields, ...extra };
}

describe('waterSources', () => {
  test('maps wells, river rights and pivots from scalar fields', () => {
    const rows = waterSources([
      record('right', 'WR-F1', {
        sourceType: 'well',
        annualLimitMl: 25,
        acres: 40,
        expiresYearIndex: 4,
        energyCostCentsPerKwh: 12,
        status: 'active',
      }),
      record('well', 'WELL-F1', { capacityLpm: 3000, condition: 90 }),
      record(
        'machine',
        'M-1',
        { equipmentId: 'irrigation_pivot', pivotUniformityPct: 88 },
        { label: 'Pivot' },
      ),
      record('right', 'WR-F2', {
        sourceType: 'surface',
        annualLimitMl: 10,
        reliability: 0.75,
      }),
      record('fence', 'FENCE-1', { condition: 80 }),
    ]);

    expect(rows.map((row) => row.id).sort()).toEqual([
      'M-1',
      'WELL-F1',
      'WR-F1',
      'WR-F2',
    ]);
    const well = rows.find((row) => row.id === 'WELL-F1');
    expect(well?.kind).toBe('well');
    expect(well?.lpm).toBe(3000);
    const right = rows.find((row) => row.id === 'WR-F1');
    expect(right?.kind).toBe('well');
    expect(right?.annualMl).toBe(25);
    expect(right?.centsPerKwh).toBe(12);
    expect(right?.status).toBe('active');
    expect(right?.acres).toBe(40);
    expect(right?.expiryYear).toBe(4);
    const river = rows.find((row) => row.id === 'WR-F2');
    expect(river?.kind).toBe('river');
    expect(river?.reliabilityPct).toBe(75);
    expect(rows.find((row) => row.id === 'M-1')?.kind).toBe('pivot');
  });

  test('returns nothing when no record looks like a water source', () => {
    expect(waterSources([record('worker', 'W-1', { skill: 70 })])).toEqual([]);
  });
});

describe('capacityStatus', () => {
  test('sums used and limit values and derives the percentage and remainder', () => {
    expect(
      capacityStatus([{ waterBudget: { usedMl: 4, annualLimitMl: 10 } }]),
    ).toEqual({ usedMl: 4, limitMl: 10, usedPct: 40, leftMl: 6 });
  });

  test('aggregates nested right rows', () => {
    expect(
      capacityStatus([
        { rights: [{ annualLimitMl: 20, usedMl: 5 }] },
        { annualLimitMl: 10, usedMl: 5 },
      ]),
    ).toEqual({ usedMl: 10, limitMl: 30, usedPct: 33.3, leftMl: 20 });
  });

  test('keeps partial values when only one side is present', () => {
    expect(capacityStatus([{ usedMl: 2 }])).toEqual({ usedMl: 2 });
    expect(capacityStatus([{ remainingMl: 3 }])).toEqual({ leftMl: 3 });
    expect(capacityStatus([{ remainingLitres: 999 }])).toEqual({});
    expect(capacityStatus([])).toEqual({});
  });
});

describe('irrigationEstimate', () => {
  test('computes volume, hours, energy and cost from full input', () => {
    const estimate = irrigationEstimate({
      mm: 12,
      acres: 10,
      lpm: 1000,
      kwhPerMl: 1.8,
      centsPerKwh: 12,
    });
    expect(estimate.litres).toBeCloseTo(485_622.770688, 3);
    expect(estimate.hours).toBeCloseTo(8.0937, 3);
    expect(estimate.kwh).toBeCloseTo(0.8741, 3);
    expect(estimate.costCents).toBe(10);
  });

  test('only computes what the present values allow', () => {
    const partial = irrigationEstimate({ mm: 1, acres: 1 });
    expect(partial.litres).toBeCloseTo(4046.8564224, 3);
    expect(partial.hours).toBeUndefined();
    expect(partial.kwh).toBeUndefined();
    expect(partial.costCents).toBeUndefined();
    expect(irrigationEstimate({ mm: 12 })).toEqual({});
    expect(irrigationEstimate({ lpm: 1000 })).toEqual({});
    expect(irrigationEstimate({ centsPerKwh: 12 })).toEqual({});
  });
});

describe('stageWindow', () => {
  test('is empty when the field reports nothing', () => {
    expect(stageWindow({})).toEqual({});
  });

  test('reads the stage and window days', () => {
    expect(stageWindow({ stage: 'flowering', stageWindowDays: 5 })).toEqual({
      stage: 'flowering',
      windowDays: 5,
    });
  });

  test('reads a nested stage and the irrigation advice note', () => {
    const window = stageWindow({
      crop: { stage: 'grain fill' },
      waterBudget: {
        irrigationWindowAdvice: {
          weight: 1.4,
          inPeakWindow: true,
          peakStages: ['grain fill'],
        },
      },
    });
    expect(window.stage).toBe('grain fill');
    expect(window.note).toContain('peak');
    expect(window.note).toContain('1.4');
  });
});

describe('winterisation', () => {
  test('lists frost rows and warns on a burst', () => {
    const status = winterisation([
      record('field', 'F-1', { burstUntilDay: 312, repairCostCents: 65000 }),
      record('field', 'F-2', {
        winterised: false,
        dueDay: 280,
        daysLeft: 12,
        status: 'not winterised',
      }),
      record('fence', 'FENCE-1', { condition: 70 }),
    ]);
    expect(status.burst).toBe(true);
    expect(status.warning).toContain('Burst');
    expect(status.warning).toContain('F-1');
    expect(status.warning).toContain('650');
    expect(status.rows).toEqual([
      {
        id: 'F-2',
        dueDay: 280,
        daysLeft: 12,
        status: 'not winterised',
      },
    ]);
  });

  test('reports no burst when nothing is flagged', () => {
    expect(winterisation([])).toEqual({ rows: [], burst: false });
  });
});

describe('rightRenewal', () => {
  test('reads renewal facts from present right fields only', () => {
    expect(
      rightRenewal([
        record('right', 'WR-F1', {
          annualLimitMl: 25,
          usedMl: 5,
          acres: 40,
          expiresYearIndex: 4,
          expiresDay: 120,
          daysUntil: 30,
          renewalFeeCents: 12_000,
        }),
        record('right', 'WR-F2', { rightId: 'R-9', acres: 10 }),
      ]),
    ).toEqual([
      {
        id: 'WR-F1',
        acres: 40,
        expiresYear: 4,
        expiresDay: 120,
        daysLeft: 30,
        remainingMl: 20,
        renewalFeeCents: 12_000,
      },
      { id: 'WR-F2', rightId: 'R-9', acres: 10 },
    ]);
  });

  test('omits rights with no renewal data and non-right records', () => {
    expect(rightRenewal([])).toEqual([]);
    expect(rightRenewal([record('worker', 'W-1', { skill: 70 })])).toEqual([]);
    expect(rightRenewal([record('right', 'WR-2', {})])).toEqual([]);
  });
});

describe('winterisationChecklist', () => {
  test('lists boolean-ish winter items and ignores year/day numbers', () => {
    const checklist = winterisationChecklist([
      {
        id: 'F-1',
        winterised: true,
        drainPurged: false,
        purgeLines: 'done',
        insulatePipes: 1,
        blowoutDone: 'pending',
        winterisedYearIndex: 1,
        winterisedDay: 280,
      },
      { id: 'F-2', condition: 80 },
    ]);
    expect(checklist.rows).toEqual([
      { id: 'F-1', item: 'winterised', done: true },
      { id: 'F-1', item: 'drainPurged', done: false },
      { id: 'F-1', item: 'purgeLines', done: true },
      { id: 'F-1', item: 'insulatePipes', done: true },
      { id: 'F-1', item: 'blowoutDone', done: false },
    ]);
    expect(checklist.repairWindow).toBeUndefined();
  });

  test('reads nested checklist items and the repair window', () => {
    const checklist = winterisationChecklist([
      {
        id: 'F-3',
        winterisation: { drainDone: true, purgeDone: false },
        burstDaysLeft: 12,
        burstCostEstimateCents: 65_000,
      },
    ]);
    expect(checklist.rows).toEqual([
      { id: 'F-3', item: 'drainDone', done: true },
      { id: 'F-3', item: 'purgeDone', done: false },
    ]);
    expect(checklist.repairWindow).toEqual({
      daysLeft: 12,
      burstCostCents: 65_000,
    });
  });

  test('is empty when nothing is reported', () => {
    expect(winterisationChecklist([])).toEqual({ rows: [] });
    expect(winterisationChecklist([{ id: 'F-4' }])).toEqual({ rows: [] });
  });
});

describe('zoneFactors', () => {
  test('keeps only the factors a field reports', () => {
    expect(
      zoneFactors([
        {
          id: 'F-1',
          soilWaterMm: 34,
          etDeficitFactor: 0.8,
          waterBudget: { kc: 1.1, stageWeightMm: 12 },
        },
        { id: 'F-2', waterStressKy: 0.8 },
      ]),
    ).toEqual([
      {
        fieldId: 'F-1',
        kc: 1.1,
        stressPct: 20,
        soilWaterMm: 34,
        stageWeightMm: 12,
      },
    ]);
  });

  test('is empty with no fields or no numeric factors', () => {
    expect(zoneFactors([])).toEqual([]);
    expect(zoneFactors([{ id: 'F-3', trafficable: true }])).toEqual([]);
  });
});

describe('sensorConfidence', () => {
  test('normalises confidence and keeps present readings only', () => {
    expect(
      sensorConfidence([
        record('sensor', 'S-1', {
          accuracy: 0.82,
          lastReadingDay: 12,
          active: true,
        }),
        record('sensor', 'S-2', { confidencePct: 64, status: 'outage' }),
        record('sensor', 'S-3', {}),
      ]),
    ).toEqual([
      {
        sensorId: 'S-1',
        confidencePct: 82,
        lastReadDay: 12,
        status: 'active',
      },
      { sensorId: 'S-2', confidencePct: 64, status: 'outage' },
      { sensorId: 'S-3' },
    ]);
  });

  test('ignores records that are not sensors', () => {
    expect(sensorConfidence([])).toEqual([]);
    expect(sensorConfidence([record('worker', 'W-1', { skill: 70 })])).toEqual(
      [],
    );
  });
});

describe('droughtBand', () => {
  test('turns a drought severity into a percent of normal', () => {
    expect(droughtBand([{ waterBudget: { droughtSeverity: 0.4 } }])).toEqual({
      pctOfNormal: 60,
      source: 'droughtSeverity',
      tone: 'warning',
    });
  });

  test('prefers an explicit percent of normal', () => {
    expect(droughtBand([{ pctOfNormal: 82 }])).toEqual({
      pctOfNormal: 82,
      source: 'pctOfNormal',
      tone: 'success',
    });
  });

  test('is muted with no drought field', () => {
    expect(droughtBand([])).toEqual({ tone: 'muted' });
  });
});
