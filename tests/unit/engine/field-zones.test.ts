/** Agent A: field-zone roll-ups, builders, history, loader/invariant checks. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  appendZonedHistory,
  assertFieldZones,
  buildFieldZonesFromPlan,
  buildFieldZonesFromSamples,
  describeFieldZones,
  fieldZonesYieldFactor,
  headlandAcres,
  mergeZonedHistoryToField,
  rollupSoilWeighted,
  rollupZoneScalars,
  zoneAcresTotal,
  zoneHistoryKey,
} from '../../../src/farmbench/engine/field-zones.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const soilA = {
  ...createSoil('loam'),
  nitrogenKgHa: 100,
  phosphorusKgHa: 20,
  ph: 6.5,
};
const soilB = {
  ...createSoil('loam'),
  nitrogenKgHa: 200,
  phosphorusKgHa: 40,
  ph: 7.0,
};

// @lat: [[unit-engine#Engine unit tests#field-zones roll-ups]]
describe('field-zones roll-ups', () => {
  test('1-zone equals legacy (factor 1, soil identical, scalars exact)', () => {
    const zones = [
      {
        id: 'Z-01',
        acres: 40,
        yieldPotentialPct: 100,
        weedSeedbank: 0.3,
        pestLevel: 0.2,
      },
    ] as const;
    expect(fieldZonesYieldFactor([...zones])).toBe(1);
    expect(fieldZonesYieldFactor(undefined)).toBe(1);
    const rolled = rollupSoilWeighted([{ acres: 40, soil: soilA }]);
    expect(rolled).toEqual(soilA);
    const scalars = rollupZoneScalars([...zones]);
    expect(scalars.weedSeedbank).toBeCloseTo(0.3, 12);
    expect(scalars.pestLevel).toBeCloseTo(0.2, 12);
    expect(scalars.sprayDamage).toBeNull();
  });

  test('2-zone weighted roll-up matches hand computation', () => {
    // Hand check: N = (100*30 + 200*10)/40 = 125; P = (20*30+40*10)/40 = 25.
    const rolled = rollupSoilWeighted([
      { acres: 30, soil: soilA },
      { acres: 10, soil: soilB },
    ]);
    expect(rolled.nitrogenKgHa).toBeCloseTo(125, 10);
    expect(rolled.phosphorusKgHa).toBeCloseTo(25, 10);
    expect(rolled.ph).toBeCloseTo((6.5 * 30 + 7.0 * 10) / 40, 10);
    expect(rolled.texture).toBe('loam');
    expect(
      fieldZonesYieldFactor([
        { acres: 30, yieldPotentialPct: 80 },
        { acres: 10, yieldPotentialPct: 120 },
      ]),
    ).toBeCloseTo((80 * 30 + 120 * 10) / 40 / 100, 12);
    const scalars = rollupZoneScalars([
      { id: 'Z-01', acres: 30, weedSeedbank: 0.2 },
      { id: 'Z-02', acres: 10, weedSeedbank: 0.8 },
    ]);
    expect(scalars.weedSeedbank).toBeCloseTo((0.2 * 30 + 0.8 * 10) / 40, 12);
    expect(zoneAcresTotal([{ acres: 30 }, { acres: 10 }])).toBe(40);
    expect(headlandAcres(40, [{ acres: 30 }, { acres: 10 }])).toBe(0);
    expect(headlandAcres(40, [{ acres: 30 }])).toBe(10);
  });

  test('over-acres and bad zones rejected (loader/invariant parity)', () => {
    expect(() =>
      assertFieldZones('F-001', 40, [
        { id: 'Z-01', acres: 30 },
        { id: 'Z-02', acres: 20 },
      ]),
    ).toThrow(/exceed field acres/);
    expect(() =>
      assertFieldZones('F-001', 40, [
        { id: 'Z-01', acres: 40, yieldPotentialPct: 201 },
      ]),
    ).toThrow(/invalid/);
    expect(() => assertFieldZones('F-001', 40, [])).toThrow(/1\.\.6/);
    expect(() =>
      assertFieldZones('F-001', 40, [
        { id: 'Z-01', acres: 10 },
        { id: 'Z-01', acres: 10 },
      ]),
    ).toThrow(/invalid/);
    // Valid: remainder is headland, not an error.
    expect(() =>
      assertFieldZones('F-001', 40, [{ id: 'Z-01', acres: 30 }]),
    ).not.toThrow();
  });
});

// @lat: [[unit-engine#Engine unit tests#field-zones builders]]
describe('field-zones builders', () => {
  const samples = [
    { phosphorusKgHa: 8, potassiumKgHa: 90, ph: 6.0 },
    { phosphorusKgHa: 10, potassiumKgHa: 95, ph: 6.2 },
    { phosphorusKgHa: 20, potassiumKgHa: 130, ph: 6.6 },
    { phosphorusKgHa: 30, potassiumKgHa: 150, ph: 6.8 },
  ];
  test('samples builder reuses quantile split; 1..6 zones, sum <= acres', () => {
    const zones = buildFieldZonesFromSamples({
      acres: 40,
      samples,
      maxZones: 2,
    });
    expect(zones.length).toBe(2);
    expect(zones[0]?.id).toBe('Z-01');
    const total = zoneAcresTotal(zones);
    expect(total).toBeLessThanOrEqual(40);
    expect(total).toBeGreaterThan(39.99);
    expect(() => assertFieldZones('F-001', 40, zones)).not.toThrow();
  });

  test('plan builder promotes template fields (drainage/slope/soil class)', () => {
    const zones = buildFieldZonesFromPlan({
      fieldAcres: 40,
      zones: [
        {
          id: 'Z-01',
          acres: 25,
          soilClass: 'B',
          slopePct: 1,
          drainageClass: 'good',
          yieldPotentialPct: 105,
        },
        {
          id: 'Z-02',
          acres: 10,
          soilClass: 'C',
          slopePct: 5,
          drainageClass: 'moderate',
          yieldPotentialPct: 92,
        },
      ],
    });
    expect(zones.length).toBe(2);
    expect(zones[0]?.drainageClass).toBe('good');
    expect(headlandAcres(40, zones)).toBeCloseTo(5, 9);
    expect(() =>
      buildFieldZonesFromPlan({
        fieldAcres: 40,
        zones: [{ id: 'Z-01', acres: 41 }],
      }),
    ).toThrow(/exceed field acres/);
  });
});

// @lat: [[unit-engine#Engine unit tests#field-zones history]]
describe('field-zones history', () => {
  test('(field,zone) keys isolate series; legacy merge keeps last 4', () => {
    expect(zoneHistoryKey('F-001', 'Z-01')).toBe('F-001:Z-01');
    let za = appendZonedHistory([], {
      zoneId: 'Z-01',
      cropId: 'corn',
      yearIndex: 0,
      yieldPerAcre: 180,
    });
    za = appendZonedHistory(za, {
      zoneId: 'Z-01',
      cropId: 'soybean',
      yearIndex: 1,
      yieldPerAcre: 55,
    });
    const zb = appendZonedHistory([], {
      zoneId: 'Z-02',
      cropId: 'corn',
      yearIndex: 1,
      yieldPerAcre: 150,
    });
    expect(za.length).toBe(2);
    const merged = mergeZonedHistoryToField([...za, ...zb]);
    expect(merged.length).toBe(2);
    expect(merged.map((record) => record.yearIndex)).toEqual([0, 1]);
    // Bounded: 5 appends keep the last 4 for the zone series.
    let long = za;
    for (let yearIndex = 2; yearIndex < 6; yearIndex += 1) {
      long = appendZonedHistory(long, {
        zoneId: 'Z-01',
        cropId: 'corn',
        yearIndex: yearIndex,
      });
    }
    expect(long.length).toBe(4);
    expect(long[0]?.yearIndex).toBe(2);
  });
});

// @lat: [[unit-engine#Engine unit tests#get_zones reader view]]
describe('get_zones reader view', () => {
  const base = {
    id: 'F-001',
    parcelId: 'P-01',
    acres: 40,
    widthM: 200,
    lengthM: 809,
    soilClass: 'B',
    trafficable: true,
    gddAccrued: 0,
    soil: createSoil('loam'),
  } as const;
  const state = {
    fields: [
      {
        ...base,
        zones: [
          { id: 'Z-01', acres: 30, yieldPotentialPct: 80 },
          { id: 'Z-02', acres: 10, yieldPotentialPct: 120 },
        ],
      },
    ],
  } as unknown as FarmState;

  test('real reader returns zones, shares, headland and factor', () => {
    const view = describeFieldZones(state);
    expect(view.fields.length).toBe(1);
    expect(view.fields[0]?.zoneCount).toBe(2);
    expect(view.fields[0]?.headlandAcres).toBe(0);
    expect(view.fields[0]?.yieldFactor).toBeCloseTo(0.9, 12);
    expect(view.fields[0]?.zones[0]?.sharePct).toBeCloseTo(75, 9);
    expect(describeFieldZones(state, 'F-001').fields.length).toBe(1);
    expect(describeFieldZones(state, 'NOPE').fields.length).toBe(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(appendZonedHistory).not.toBeAny();
expectTypeOf(assertFieldZones).not.toBeAny();
expectTypeOf(buildFieldZonesFromPlan).not.toBeAny();
expectTypeOf(buildFieldZonesFromSamples).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(describeFieldZones).not.toBeAny();
expectTypeOf(fieldZonesYieldFactor).not.toBeAny();
expectTypeOf(headlandAcres).not.toBeAny();
expectTypeOf(mergeZonedHistoryToField).not.toBeAny();
expectTypeOf(rollupSoilWeighted).not.toBeAny();
expectTypeOf(rollupZoneScalars).not.toBeAny();
expectTypeOf(zoneAcresTotal).not.toBeAny();
expectTypeOf(zoneHistoryKey).not.toBeAny();
