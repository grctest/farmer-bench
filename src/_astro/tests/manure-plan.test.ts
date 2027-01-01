import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  carryPreviewedArgs,
  compostStatus,
  fillWord,
  manurePlan,
  massStrip,
  mmpMeter,
  mmpStatus,
  nutrientPreview,
  penaltyNotices,
  setbackChecks,
  spreadWindow,
  storageGauges,
  windrowCards,
} from '../src/game/manure-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#manure-plan]]
const record = (
  overrides: Partial<EntityRecordView> & Pick<EntityRecordView, 'kind' | 'id'>,
): EntityRecordView => ({ ...overrides });

describe('carryPreviewedArgs', () => {
  test('carries snow cover and frozen ground under the tool names', () => {
    const carried = carryPreviewedArgs(
      ['field_id', 'snow_cover_cm', 'ground_frozen', 'water_class'],
      { snow: 12, ground_frozen: true, bufferSetbackM: 20 },
    );
    expect(carried).toEqual({ snow_cover_cm: 12, ground_frozen: true });
  });

  test('never relabels a setback distance into feet', () => {
    const carried = carryPreviewedArgs(
      ['permanent_vegetated_buffer_ft'],
      { bufferSetbackM: 30 },
    );
    expect(carried).toEqual({});
  });

  test('is empty when the tool exposes none of the previewed keys', () => {
    expect(carryPreviewedArgs(['field_id'], { snow: 3 })).toEqual({});
  });
});

describe('manure plan', () => {
  test('reads storage fill, days to full and overflow fine', () => {
    const [gauge] = storageGauges([
      record({
        kind: 'lagoon',
        id: 'LAG-1',
        fields: {
          storedVolume: 400,
          capacity: 500,
          unit: 'm3',
          daysToFull: 9,
          overflowFineCents: 24_000,
        },
      }),
    ]);
    expect(gauge?.fillPct).toBe(80);
    expect(gauge?.daysToFull).toBe(9);
    expect(gauge?.overflowFineCents).toBe(24_000);
    expect(gauge?.unit).toBe('m3');
  });

  test('reads MMP status and compost progress', () => {
    const records = [
      record({
        kind: 'permit',
        id: 'MMP-1',
        fields: {
          animalUnits: 420,
          animalUnitCap: 500,
          annualFeeCents: 15_000,
          deadlineDay: 30,
        },
      }),
      record({
        kind: 'compost',
        id: 'CMP-1',
        fields: { windrows: 12, turn: 2, turns: 3, curingDays: 18 },
      }),
    ];
    expect(mmpStatus(records)).toEqual({
      au: 420,
      auCap: 500,
      feeCents: 15_000,
      deadlineDay: 30,
    });
    expect(compostStatus(records)).toEqual({
      windrows: 12,
      turn: 2,
      turns: 3,
      curingDays: 18,
    });
  });

  test('nutrient preview only reports present values and labels estimates', () => {
    const rows = nutrientPreview({ tonnes: 10, n: 4, p: 2 });
    expect(rows.map((row) => row.label)).toEqual(['N', 'P2O5']);
    expect(rows[0]?.estimate).toBe(true);
    expect(rows[0]?.value).toContain('40 total');
  });

  test('setback checks compare against water and house rules', () => {
    const rows = setbackChecks({
      waterSetbackM: 20,
      houseSetbackM: 100,
    });
    expect(rows.find((row) => row.label === 'Water / stream')?.status).toBe(
      'warn',
    );
    expect(rows.find((row) => row.label === 'House')?.status).toBe('ok');
  });

  test('spread window only warns from present data', () => {
    expect(spreadWindow({})).toEqual([]);
    expect(
      spreadWindow({ snowCoverCm: 5, ground_frozen: true }).join(' '),
    ).toContain('Snow cover 5 cm');
    expect(spreadWindow({ ground_frozen: true }).join(' ')).toContain(
      'Ground is frozen',
    );
  });

  test('plans a spread with storage, MMP and deadline warnings', () => {
    const plan = manurePlan({
      fieldId: 'F-1',
      acres: 40,
      tonnes: 25,
      storage: { id: 'LAG-1', kind: 'lagoon', fillPct: 95 },
      mmp: { au: 420, auCap: 500, deadlineDay: 12 },
      currentDay: 5,
      nutrients: [{ label: 'N', value: '100 total', estimate: true }],
    });
    expect(plan.lines.map((line) => line.label)).toEqual([
      'Field',
      'Acres',
      'Amount',
      'Storage fill',
      'MMP',
      'Compliance deadline',
      'N',
    ]);
    expect(plan.warnings.join(' ')).toContain('nearly full');
    expect(plan.warnings.join(' ')).toContain('within 14 days');
  });

  test('blocks the spread when a setback is below its minimum', () => {
    const plan = manurePlan({
      fieldId: 'F-1',
      acres: 40,
      tonnes: 25,
      setbacks: [
        { label: 'Well', distanceM: 10, status: 'warn' },
        { label: 'Road', distanceM: 60, status: 'ok' },
      ],
    });
    expect(plan.blockedReason).toContain('Well setback');
    expect(plan.blockedReason).toContain('below the separation minimum');
  });
});

describe('manure hub readouts', () => {
  test('pairs every fill percentage with a word', () => {
    expect(fillWord(96)).toBe('full');
    expect(fillWord(80)).toBe('nearly full');
    expect(fillWord(55)).toBe('filling');
    expect(fillWord(10)).toBe('roomy');
  });

  test('the MMP meter uses the server threshold and never guesses AU', () => {
    expect(mmpMeter({}).band).toBe('unknown');
    expect(mmpMeter({}).sentence).toContain(
      'Animal units are not published in this desk',
    );
    const meter = mmpMeter({ au: 420, thresholdAu: 500 });
    expect(meter.band).toBe('exempt');
    expect(meter.pct).toBe(84);
    expect(meter.sentence).toContain('420 AU');
    expect(meter.sentence).toContain('500 AU threshold');
    expect(mmpMeter({ au: 620, thresholdAu: 500 }).band).toBe('required');
  });

  test('the mass strip itemizes the published ledger', () => {
    const rows = massStrip(
      {
        filledKg: 8000,
        appliedKg: 500,
        hauledKg: 300,
        windrowFeedKg: 400,
        clampLossKg: 20,
      },
      6700,
    );
    expect(rows.map((row) => row.label)).toEqual([
      'Filled in',
      'Applied out',
      'Hauled out',
      'Composted',
      'Clamp loss',
      'Stored now',
    ]);
    expect(massStrip(undefined)).toEqual([]);
  });

  test('penalty notices keep their published year and newest first', () => {
    const rows = penaltyNotices([
      {
        id: 'N-1',
        code: 'SPILL_PENALTY',
        message: 'Spill penalty charged',
        day: 10,
        yearIndex: 1,
      },
      {
        id: 'N-2',
        code: 'NOTICE_FINE',
        message: 'Notice fine charged',
        day: 300,
        yearIndex: 2,
      },
      {
        id: 'N-3',
        code: 'WASTE_INSPECTION',
        message: 'Inspection scheduled',
        day: 5,
        yearIndex: 2,
      },
      {
        id: 'N-4',
        code: 'NOTICE_FINE',
        message: 'Notice fine charged',
        day: 40,
        yearIndex: 2,
      },
    ]);
    expect(rows.map((row) => row.id)).toEqual(['N-2', 'N-4', 'N-1']);
    expect(rows.map((row) => row.yearIndex)).toEqual([2, 2, 1]);
    expect(penaltyNotices([])).toEqual([]);
  });
});

describe('compost windrow cards', () => {
  test('reads turn count, temperature and cure state from windrow records', () => {
    const [turning, curing, ready] = windrowCards(
      [
        record({
          kind: 'windrow',
          id: 'W-1',
          fields: {
            feedstockKg: 1200,
            turnCount: 1,
            temperatureC: 61.4,
            cured: false,
            lastTurnDay: 30,
          },
        }),
        record({
          kind: 'windrow',
          id: 'W-2',
          fields: { turnCount: 3, cured: false, lastTurnDay: 38 },
        }),
        record({
          kind: 'windrow',
          id: 'W-3',
          fields: { turnCount: 3, cured: true },
        }),
      ],
      40,
    );
    expect(turning).toMatchObject({
      id: 'W-1',
      feedstockKg: 1200,
      turnCount: 1,
      temperatureC: 61.4,
      daysSinceTurn: 10,
      turnDue: true,
      stage: 'turning',
    });
    expect(curing).toMatchObject({
      id: 'W-2',
      stage: 'curing',
      turnDue: false,
    });
    expect(ready).toMatchObject({ id: 'W-3', stage: 'ready', turnDue: false });
  });

  test('holds the turn prompt inside the seven-day interval', () => {
    const [card] = windrowCards(
      [
        record({
          kind: 'windrow',
          id: 'W-1',
          fields: { turnCount: 1, cured: false, lastTurnDay: 37 },
        }),
      ],
      40,
    );
    expect(card?.daysSinceTurn).toBe(3);
    expect(card?.turnDue).toBe(false);
  });

  test('reads the stable manureFacility kind as a storage gauge', () => {
    const [gauge] = storageGauges([
      record({
        kind: 'manureFacility',
        id: 'MF-1',
        fields: { capacityKg: 9000, levelKg: 7200 },
      }),
    ]);
    expect(gauge?.fillPct).toBe(80);
    expect(gauge?.capacity).toBe(9000);
  });

  test('labels the cure clock from the published built date', () => {
    const [card] = windrowCards(
      [
        record({
          kind: 'compostWindrow',
          id: 'W-1',
          fields: {
            builtYearIndex: 0,
            builtDay: 20,
            turnCount: 3,
            cured: false,
            finishedKg: 0,
          },
        }),
      ],
      40,
      0,
    );
    expect(card?.ageDays).toBe(20);
    expect(card?.cureDays).toBe(20);
    expect(card?.cureTargetDays).toBe(60);
    expect(card?.finishedKg).toBeUndefined();
    expect(card?.stage).toBe('curing');
  });

  test('ignores non-windrow records', () => {
    expect(
      windrowCards(
        [record({ kind: 'lagoon', id: 'LAG-1', fields: { turnCount: 1 } })],
        40,
      ),
    ).toEqual([]);
  });
});
