/** Regression coverage for the zone-rollup readiness findings (F-02..F-04). */
import { describe, expect, test } from 'bun:test';
import {
  describeManagementZoneSeam,
  plantZone,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { zoneCropValues } from '../../../src/farmbench/engine/realism/zone-nav.ts';
import { buildGridRefForField } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { closeDayCell } from '../../../src/farmbench/engine/spatial/kernels.ts';
import { qDayForCell } from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { zoneGrowingLines } from '../../../src/farmbench/engine/zone-observability.ts';

function zonesFor(fieldId: string, acresList: readonly number[]) {
  // biome-ignore lint/suspicious/noExplicitAny: minimal zone fixture
  let zones: any = acresList.map((acres, index) => ({
    id: `Z-0${index + 1}`,
    acres,
    yieldPotentialPct: 100,
    soilClass: 'B',
  }));
  for (const zone of zones) {
    zones = plantZone(zones, {
      fieldId,
      zoneId: zone.id,
      cropId: 'winter_wheat',
      day: 1,
      yearIndex: 0,
      zoneAcres: zone.acres,
      soilTempC: 5,
      catalogMaxYield: 120,
      referencePriceCentsPerUnit: 500,
    });
  }
  // biome-ignore lint/suspicious/noExplicitAny: minimal zone fixture
  return zones.map((zone: any) =>
    zone.cropStand === undefined
      ? zone
      : {
          ...zone,
          cropStand: {
            ...zone.cropStand,
            gddAccrued: zone.cropStand.gddTarget / 2,
            biologicalYieldPerAcre: zone.cropStand.yieldPotentialPerAcre * 0.5,
          },
        },
  );
}

async function stateWithQuality(
  acresList: readonly number[],
  qDayByZone: Record<string, number>,
) {
  // biome-ignore lint/suspicious/noExplicitAny: partial fixture state
  const run: any = await createRun({ seed: 'zone-rollup-readiness' });
  const base = run.state;
  const field = base.fields[0];
  const zones = zonesFor(field.id, acresList);
  return {
    ...base,
    fields: [
      {
        ...field,
        zones,
        gridRef: buildGridRefForField({
          fieldId: field.id,
          widthM: field.widthM,
          lengthM: field.lengthM,
          cellM: 1,
        }),
      },
    ],
    gridQuality: {
      fields: {
        [field.id]: {
          qDay: 1,
          qDayByZone,
          yearIndex: 0,
          day: 1,
          checksum: 'test',
        },
      },
    },
    // biome-ignore lint/suspicious/noExplicitAny: partial fixture state
  } as any;
}

describe('zone rollup readiness', () => {
  test('zone NAV lines apply the same grid quality factor as scored growingCrops', async () => {
    for (const qDayByZone of [
      { 'Z-01': 1, 'Z-02': 1 },
      { 'Z-01': 0.2, 'Z-02': 1 },
      { 'Z-01': 1, 'Z-02': 0.2 },
    ]) {
      const state = await stateWithQuality([30, 10], qDayByZone);
      const field = state.fields[0];
      const zoned = zoneCropValues(state, field);
      expect(zoned).not.toBeNull();
      const lines = zoneGrowingLines(state);
      expect(lines.totalCents).toBe(zoned?.growing);
      expect(lines.totalCents).toBe(computeNav(state).growingCrops);
      expect(lines.lines.reduce((sum, line) => sum + line.valueCents, 0)).toBe(
        computeNav(state).growingCrops,
      );
    }
  });

  test('lowering the large zone qDay moves NAV more than lowering the small zone', async () => {
    const flat = await stateWithQuality([30, 10], { 'Z-01': 1, 'Z-02': 1 });
    const bigLow = await stateWithQuality([30, 10], { 'Z-01': 0.2, 'Z-02': 1 });
    const smallLow = await stateWithQuality([30, 10], {
      'Z-01': 1,
      'Z-02': 0.2,
    });
    const flatNav = computeNav(flat).growingCrops;
    const bigDelta = computeNav(bigLow).growingCrops - flatNav;
    const smallDelta = computeNav(smallLow).growingCrops - flatNav;
    expect(bigDelta).toBeLessThan(0);
    expect(smallDelta).toBeLessThan(0);
    expect(Math.abs(bigDelta)).toBeGreaterThan(Math.abs(smallDelta));
  });

  test('observation projects the persisted grid quality seam', async () => {
    const state = await stateWithQuality([30, 10], {
      'Z-01': 0.3,
      'Z-02': 0.8,
    });
    const grid = buildObservation(state).grid ?? [];
    expect(grid).toHaveLength(1);
    expect(grid[0]).toMatchObject({
      fieldId: state.fields[0].id,
      qDay: 1,
      qDayByZone: { 'Z-01': 0.3, 'Z-02': 0.8 },
    });
  });

  test('management zone seam exposes the acreage-weighted scalar rollup', async () => {
    // biome-ignore lint/suspicious/noExplicitAny: partial fixture state
    const run: any = await createRun({ seed: 'zone-rollup-scalars' });
    const field = run.state.fields[0];
    const state = {
      ...run.state,
      fields: [
        {
          ...field,
          zones: [
            { id: 'Z-01', acres: 27, pestLevel: 0.2 },
            { id: 'Z-02', acres: 3, pestLevel: 1 },
          ],
        },
      ],
      // biome-ignore lint/suspicious/noExplicitAny: partial fixture state
    } as any;
    const described = describeManagementZoneSeam(state, field.id);
    expect(described.fields[0]?.scalars.pestLevel).toBeCloseTo(0.28, 6);
  });

  test('the live close delegates to the published qDayForCell helper', () => {
    const running: Record<string, number> = {};
    const weight: Record<string, number> = {};
    const samples = [
      {
        water: 0.8,
        nutrient: 0.9,
        thermal: 1,
        pest: 0.7,
        physical: 0.85,
        management: 0.95,
        gddTick: 1,
      },
      {
        water: 0.8,
        nutrient: 0.9,
        thermal: 0.4,
        pest: 0.7,
        physical: 0.85,
        management: 0.95,
        gddTick: 99,
      },
    ];
    for (const sample of samples) {
      for (const key of [
        'water',
        'nutrient',
        'thermal',
        'pest',
        'physical',
        'management',
      ] as const) {
        running[key] =
          (running[key] ?? 0) +
          sample[key] * (key === 'thermal' ? sample.gddTick : 1);
      }
      weight.plain = (weight.plain ?? 0) + 1;
      weight.thermal = (weight.thermal ?? 0) + sample.gddTick;
    }
    const close = closeDayCell(running, weight, {
      water: 0.25,
      nutrient: 0.2,
      thermal: 0.2,
      pest: 0.15,
      physical: 0.1,
      management: 0.1,
    });
    const accumulators = {
      water: 0.8,
      nutrient: 0.9,
      thermal: (1 * 1 + 0.4 * 99) / 100,
      pest: 0.7,
      physical: 0.85,
      management: 0.95,
    };
    expect(close).toBeCloseTo(qDayForCell(accumulators), 12);
  });
});
