/** Acceptance regressions for the flower field zones entity-readiness findings (FFZ-03, FFZ-08, FFZ-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import * as cropZonesModule from '../../../src/farmbench/engine/crop-zones.ts';
import {
  advanceAllZones,
  type ZoneWithCrop,
} from '../../../src/farmbench/engine/crop-zones.ts';
import * as fieldZonesModule from '../../../src/farmbench/engine/field-zones.ts';
import { createFlowerCuttingState } from '../../../src/farmbench/engine/flower-contract.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  type DailyWeather,
  ZONE_WEATHER_FROST_OFFSET_LIMIT_C,
  ZONE_WEATHER_PRECIP_FACTOR_LIMIT,
  ZONE_WEATHER_TEMP_OFFSET_LIMIT_C,
  zoneWeatherForZone,
  zoneWeatherOffsetForZone,
} from '../../../src/farmbench/engine/weather.ts';
import { planHarvestFanout } from '../../../src/farmbench/engine/zone-fanout.ts';
import { zoneFlowerCutReadout } from '../../../src/farmbench/engine/zone-observability.ts';

const catalog = await loadCatalogBundle();

function baseWeather(): DailyWeather {
  return {
    day: 100,
    tMinC: 6,
    tMaxC: 18,
    precipMm: 4,
    et0Mm: 3,
    solarMj: 20,
    windMs: 2,
    windDirectionDeg: 90,
    relativeHumidityPct: 65,
    isWetDay: true,
  };
}

function matureCornZone(id: string, overrides: Record<string, unknown> = {}) {
  const stand = createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: 1000,
    plantingDay: 120,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 180,
    yieldUnit: 'bushel',
  });
  return {
    id,
    acres: 10,
    cropId: 'corn',
    cropStand: { ...stand, stage: 'mature', gddAccrued: 1000 },
    ...overrides,
  } as unknown as ZoneWithCrop;
}

describe('FFZ-03 per-zone weather seam', () => {
  test('zone offsets are deterministic, bounded and differ per zone', () => {
    const first = zoneWeatherOffsetForZone('Z-01');
    const again = zoneWeatherOffsetForZone('Z-01');
    const second = zoneWeatherOffsetForZone('Z-02');
    expect(again).toEqual(first);
    expect(Math.abs(first.tMinOffsetC)).toBeLessThanOrEqual(
      ZONE_WEATHER_TEMP_OFFSET_LIMIT_C +
        ZONE_WEATHER_FROST_OFFSET_LIMIT_C +
        0.05,
    );
    expect(Math.abs(first.tMaxOffsetC)).toBeLessThanOrEqual(
      ZONE_WEATHER_TEMP_OFFSET_LIMIT_C +
        ZONE_WEATHER_FROST_OFFSET_LIMIT_C +
        0.05,
    );
    expect(Math.abs(first.frostOffsetC)).toBeLessThanOrEqual(
      ZONE_WEATHER_FROST_OFFSET_LIMIT_C + 0.05,
    );
    expect(Math.abs(first.precipFactor - 1)).toBeLessThanOrEqual(
      ZONE_WEATHER_PRECIP_FACTOR_LIMIT + 0.001,
    );
    expect(first).not.toEqual(second);
  });

  test('two zones receive distinct weather and distinct GDD from one field day', () => {
    const weather = baseWeather();
    const zoneAWeather = zoneWeatherForZone(weather, 'Z-01');
    const zoneBWeather = zoneWeatherForZone(weather, 'Z-02');
    expect(zoneAWeather.tMinC).not.toBe(zoneBWeather.tMinC);

    const zones = [matureCornZone('Z-01'), matureCornZone('Z-02')];
    const advanced = advanceAllZones(zones, {
      day: 100,
      yearIndex: 0,
      phase: 'morning',
      tMinC: weather.tMinC,
      tMaxC: weather.tMaxC,
      weatherForZone: (zone) => {
        const zoneWeather = zoneWeatherForZone(weather, zone.id);
        return { tMinC: zoneWeather.tMinC, tMaxC: zoneWeather.tMaxC };
      },
    });
    expect(advanced[0]?.cropStand?.gddAccrued).not.toBe(
      advanced[1]?.cropStand?.gddAccrued,
    );
  });

  test('planHarvestFanout blocks only the non-trafficable zone', () => {
    const zones = [
      matureCornZone('Z-01', { trafficable: false }),
      matureCornZone('Z-02', { trafficable: true }),
    ];
    const lines = planHarvestFanout(
      zones,
      ['Z-01', 'Z-02'],
      200,
      0,
      undefined,
      (zone) => zone.trafficable !== false,
    );
    expect(lines[0]?.ok).toBe(false);
    expect(lines[0]?.code).toBe('FIELD_NOT_TRAFFICABLE');
    expect(lines[1]?.ok).toBe(true);
  });
});

describe('FFZ-03 per-zone trafficability persisted by the agronomy tick', () => {
  test('a frozen zone is not trafficable while a warm neighbour is', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const frozen = { ...createSoil('loam'), temperatureC: 0 };
    const warm = { ...createSoil('loam'), temperatureC: 15 };
    const zoned = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? ({
              ...candidate,
              zones: [
                { id: 'Z-01', acres: candidate.acres / 2 },
                { id: 'Z-02', acres: candidate.acres / 2 },
              ],
              zoneSoils: { 'Z-01': frozen, 'Z-02': warm },
            } as unknown as typeof candidate)
          : candidate,
      ),
    } satisfies FarmState;
    const next = runTick(
      zoned,
      [createAgronomySystem(10)],
      { seed: 'flower-zone-trafficability' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const zones = next.fields.find(
      (candidate) => candidate.id === field.id,
    )?.zones;
    const z01 = zones?.find((zone) => zone.id === 'Z-01');
    const z02 = zones?.find((zone) => zone.id === 'Z-02');
    expect(z01?.trafficable).toBe(false);
    expect(z02?.trafficable).toBe(true);
  }, 30_000);
});

describe('FFZ-10 zone soil advances with the daily water flux', () => {
  test('a zoned field advances both zones’ own water pools', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const startSoil = createSoil('loam');
    const zoned = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? ({
              ...candidate,
              zones: [
                { id: 'Z-01', acres: candidate.acres / 2 },
                { id: 'Z-02', acres: candidate.acres / 2 },
              ],
              zoneSoils: { 'Z-01': startSoil, 'Z-02': startSoil },
            } as unknown as typeof candidate)
          : candidate,
      ),
    } satisfies FarmState;
    let current = zoned;
    const agronomy = createAgronomySystem(10);
    for (let index = 0; index < 4; index += 1) {
      current = runTick(
        current,
        [agronomy],
        { seed: 'flower-zone-soil-flux' },
        undefined,
        { allowPartialSystems: true, validate: false },
      );
    }
    const zoneSoils = current.fields.find(
      (candidate) => candidate.id === field.id,
    )?.zoneSoils;
    expect(zoneSoils?.['Z-01']?.waterMm).not.toBeCloseTo(startSoil.waterMm, 6);
    expect(zoneSoils?.['Z-02']?.waterMm).toBeCloseTo(
      zoneSoils?.['Z-01']?.waterMm ?? Number.NaN,
      6,
    );
  }, 30_000);
});

describe('FFZ-08 dead duplicate zone helpers are gone', () => {
  test('the live authority is the only zone history weather helper', () => {
    expect('appendZonedHistory' in fieldZonesModule).toBe(false);
    expect('mergeZonedHistoryToField' in fieldZonesModule).toBe(false);
    expect('microclimateForField' in cropZonesModule).toBe(false);
    expect(typeof cropZonesModule.appendZoneHistory).toBe('function');
    expect(typeof fieldZonesModule.describeFieldZones).toBe('function');
  });
});

function flowerCuttingState(cutsThisYear: number) {
  return {
    ...createFlowerCuttingState({
      expectedCutsPerYear: 4,
      windows: [{ start: { month: 6, day: 1 }, end: { month: 9, day: 30 } }],
      yearIndex: 0,
      day: 90,
    }),
    cutsThisYear,
  };
}

function flowerZone(id: string, cutsThisYear: number) {
  const stand = createCropStand({
    cropId: 'cut_flowers',
    baseTempC: 5,
    upperTempC: 30,
    gddTarget: 650,
    plantingDay: 100,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 12000,
    yieldUnit: 'bunch/ac',
    flowerCutting: flowerCuttingState(cutsThisYear),
  });
  return {
    id,
    acres: 5,
    cropId: 'cut_flowers',
    cropStand: { ...stand, stage: 'flowering' },
  } as unknown as ZoneWithCrop;
}

describe('FFZ-04 zone flower readout', () => {
  test('zoneFlowerCutReadout publishes cut count, expected cuts, grade and enabling tool', () => {
    const state = { inventory: [] } as unknown as FarmState;
    const readout = zoneFlowerCutReadout(
      state,
      { id: 'F-001', zones: [{ id: 'Z-01' }] },
      'Z-01',
      flowerCuttingState(2),
    );
    expect(readout?.cutCount).toBe(2);
    expect(readout?.expectedCuts).toBe(4);
    expect(readout?.bunchYield).toBe(0);
    expect(readout?.latestGrade).toBeNull();
    expect(readout?.enablingTool).toBe('harvest_field');
  });
});

describe('FFZ-05 cross-zone repeat-cut parity invariant', () => {
  function zonedState(zones: readonly ZoneWithCrop[]): FarmState {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    return {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? ({
              ...candidate,
              zones,
              zoneSoils: {
                'Z-01': createSoil('loam'),
                'Z-02': createSoil('loam'),
              },
            } as unknown as typeof candidate)
          : candidate,
      ),
    };
  }

  test('unequal cut counts without a skip record fail the invariant', () => {
    const state = zonedState([flowerZone('Z-01', 2), flowerZone('Z-02', 1)]);
    expect(() => assertStateInvariants(state)).toThrow(/parity mismatch/);
  });

  test('a persisted skip record explains the lagging zone', () => {
    const lagging = {
      ...flowerZone('Z-02', 1),
      flowerCutSkip: {
        yearIndex: 0,
        cut: 2,
        code: 'ZONE_NOT_MATURE',
        detail: 'zone still at planted',
      },
    } as unknown as ZoneWithCrop;
    const state = zonedState([flowerZone('Z-01', 2), lagging]);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });
});
