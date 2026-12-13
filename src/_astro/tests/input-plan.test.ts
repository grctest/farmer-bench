import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  amendmentSlots,
  fuelLadder,
  labelChecks,
  nutrientGauges,
  phStatus,
  seedLots,
} from '../src/game/input-plan.ts';

function record(
  kind: string,
  id: string,
  fields?: Readonly<Record<string, string | number | boolean>>,
): EntityRecordView {
  return fields === undefined ? { kind, id } : { kind, id, fields };
}

describe('nutrient gauges', () => {
  test('reads N/P/K aliases and marks the band status', () => {
    const gauges = nutrientGauges([
      {
        fieldId: 'F-1',
        soil: {
          nitrateNitrogenKgHa: 20,
          phosphorusKgHa: 40,
          potassiumKgHa: 200,
        },
        nitrogenTargetLow: 30,
        nitrogenTargetHigh: 60,
      },
      { id: 'F-2', n: 80, nTargetLow: 30, nTargetHigh: 60 },
    ]);
    expect(gauges[0]).toEqual({
      id: 'F-1',
      n: 20,
      p: 40,
      k: 200,
      targetBand: { low: 30, high: 60 },
      status: 'low',
    });
    expect(gauges[1]).toEqual({
      id: 'F-2',
      n: 80,
      targetBand: { low: 30, high: 60 },
      status: 'high',
    });
  });

  test('omits status when no band is reported', () => {
    const [gauge] = nutrientGauges([{ id: 'F-1', nitrateNitrogenKgHa: 42 }]);
    expect(gauge).toEqual({ id: 'F-1', n: 42 });
    expect(gauge?.status).toBeUndefined();
  });
});

describe('pH status', () => {
  test('returns an empty object for fields with no pH data', () => {
    expect(phStatus([])).toEqual({});
    expect(phStatus([{ id: 'F-1' }, { id: 'F-2', acres: 40 }])).toEqual({});
  });

  test('keeps the reported pH and a lime lag note', () => {
    expect(
      phStatus([
        { id: 'F-1', ph: 6.2, limeStatus: 'applied_pending_incorporation' },
      ]),
    ).toEqual({ ph: 6.2, lagNote: 'Lime applied pending incorporation' });
  });

  test('never assumes a target', () => {
    expect(phStatus([{ id: 'F-1', ph: 5.9 }])).toEqual({ ph: 5.9 });
    expect(phStatus([{ id: 'F-1', ph: 5.9, phTarget: 6.5 }])).toEqual({
      ph: 5.9,
      target: 6.5,
    });
  });
});

describe('amendment slots', () => {
  test('builds slot text only when both values are present', () => {
    expect(
      amendmentSlots([record('amendmentSlots', 'A-1', { used: 3, cap: 6 })]),
    ).toEqual({ used: 3, cap: 6, text: '3 of 6 slots' });
    expect(
      amendmentSlots([record('field', 'F-1', { amendmentsUsed: 2 })]),
    ).toEqual({ used: 2 });
  });

  test('counts amendment records when no slot use is reported', () => {
    expect(
      amendmentSlots([
        record('amendment', 'AM-1', { amendmentId: 'compost' }),
        record('amendment', 'AM-2', { amendmentId: 'biochar' }),
      ]),
    ).toEqual({ used: 2 });
  });
});

describe('seed lots', () => {
  test('keeps only seed products and merges matching records', () => {
    const lots = seedLots(
      [
        { productId: 'seed-corn', name: 'Corn seed', category: 'seed' },
        { productId: 'diesel', name: 'Diesel', category: 'fuel' },
      ],
      [
        record('lot', 'L-1', {
          productId: 'seed-corn',
          quantity: 100,
          unit: 'seeds',
          valueCents: 5_000,
          expiresDay: 120,
        }),
        record('lot', 'L-2', {
          productId: 'seed-corn',
          quantity: 50,
          unit: 'seeds',
          valueCents: 2_500,
          expiresDay: 90,
        }),
        record('lot', 'L-3', {
          productId: 'diesel',
          quantity: 50,
          unit: 'L',
          valueCents: 6_000,
        }),
      ],
    );
    expect(lots).toEqual([
      {
        productId: 'seed-corn',
        name: 'Corn seed',
        quantity: 150,
        unit: 'seeds',
        valueCents: 7_500,
        expiry: 90,
      },
    ]);
  });
});

describe('label checks', () => {
  test('keeps only present label fields', () => {
    expect(
      labelChecks([
        record('pesticide', 'P-1', { phiDays: 21, bufferM: 15 }),
        record('pesticide', 'P-2', { resistanceMode: 'Group 2' }),
        record('worker', 'W-1', { skill: 70 }),
      ]),
    ).toEqual([
      { id: 'P-1', phiDays: 21, bufferM: 15 },
      { id: 'P-2', resistanceMode: 'Group 2' },
    ]);
  });
});

describe('fuel ladder', () => {
  test('maps reported diesel prices without inventing steps', () => {
    expect(
      fuelLadder(
        [record('lot', 'L-1', { productId: 'diesel', priceCents: 128 })],
        [
          { productId: 'diesel', priceCents: 125, changeCents: 3 },
          { productId: 'propane', priceCents: 90 },
          { productId: 'corn', priceCents: 450 },
        ],
      ),
    ).toEqual([
      { productId: 'diesel', priceCents: 125, changeCents: 3 },
      { productId: 'propane', priceCents: 90 },
    ]);
  });
});
