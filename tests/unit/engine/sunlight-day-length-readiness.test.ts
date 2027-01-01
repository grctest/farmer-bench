/** Environmental readiness: sunlight / day-length farmer defects (F-01..F-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { daylightHoursForRunDay } from '../../../src/farmbench/core/calendar.ts';
import { quarterlyCropGdd } from '../../../src/farmbench/engine/agronomy.ts';
import {
  advanceZoneTick,
  plantZone,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createCropStand,
  gddForDay,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function standFor(cropId: string, extra: Record<string, unknown> = {}) {
  return {
    ...createCropStand({
      cropId,
      baseTempC: cropId === 'winter_wheat' ? 0 : 4,
      upperTempC: cropId === 'winter_wheat' ? 25 : 28,
      gddTarget: cropId === 'winter_wheat' ? 1650 : 1100,
      plantingDay: 25,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 100,
      yieldUnit: 'bu',
      ...extra,
    }),
    stage: 'vegetative' as const,
  };
}

describe('sunlight/day-length readiness fixes', () => {
  test('F-02 day length and solar are phased to the crop-year calendar', () => {
    // June solstice (run day 113) is the long day; December is the short day.
    expect(daylightHoursForRunDay(113)).toBeGreaterThan(14.5);
    expect(daylightHoursForRunDay(296)).toBeLessThan(9.5);
    expect(daylightHoursForRunDay(1)).toBeGreaterThan(10);
    // Solar peaks in June, not September.
    expect(dailyWeather('1', 113).solarMj).toBeGreaterThan(
      dailyWeather('1', 185).solarMj,
    );
    expect(dailyWeather('1', 296).solarMj).toBeLessThan(
      dailyWeather('1', 185).solarMj,
    );
  });

  test('F-03 solar scaling reaches day-neutral whole-field and zoned stands', () => {
    const corn = standFor('corn');
    const sunny = quarterlyCropGdd(
      corn,
      12,
      28,
      113,
      20,
      0,
      { seed: '1', solarMj: 25 },
      0,
    );
    const dim = quarterlyCropGdd(
      corn,
      12,
      28,
      113,
      20,
      0,
      { seed: '1', solarMj: 5 },
      0,
    );
    expect(sunny).toBeGreaterThan(dim);

    const zone = {
      id: 'Z-1',
      acres: 10,
      cropStand: standFor('corn'),
    };
    const withSolar = advanceZoneTick(zone, {
      day: 113,
      yearIndex: 0,
      phase: 'morning',
      tMinC: 12,
      tMaxC: 28,
      solarMj: 25,
    });
    const withoutSolar = advanceZoneTick(zone, {
      day: 113,
      yearIndex: 0,
      phase: 'morning',
      tMinC: 12,
      tMaxC: 28,
    });
    expect(withSolar.cropStand?.gddAccrued).toBeGreaterThan(
      withoutSolar.cropStand?.gddAccrued ?? 0,
    );
  });

  test('F-04 zoned long-day stands can be accelerated above thermal GDD', () => {
    const wheat = standFor('winter_wheat', { vernalizationHours: 600 });
    const zone = { id: 'Z-W', acres: 10, cropStand: wheat };
    const thermal = gddForDay(0, 12, 26, 25);
    const advanced = advanceZoneTick(zone, {
      day: 113,
      yearIndex: 0,
      phase: 'morning',
      tMinC: 12,
      tMaxC: 26,
      solarMj: 15.3,
    });
    expect(advanced.cropStand?.gddAccrued ?? 0).toBeGreaterThan(thermal);
  });

  test('F-10 zoned stand carries the catalog vernalization flag', () => {
    const zones = [{ id: 'Z-1', acres: 10, cropStand: undefined as never }];
    const planted = plantZone(zones as never, {
      fieldId: 'F-1',
      zoneId: 'Z-1',
      cropId: 'barley',
      day: 25,
      yearIndex: 0,
      zoneAcres: 10,
      soilTempC: 12,
      catalogMaxYield: 95,
      vernalizationIncluded: true,
    });
    expect(planted[0]?.cropStand?.vernalizationIncluded).toBe(true);
  });

  test('F-07 winter wheat seed is priced per pound and affordable', () => {
    const crop = catalog.crops.crops.find((c) => c.id === 'winter_wheat');
    const product = catalog.products.products.find(
      (p) => p.id === 'seed-winter_wheat',
    );
    expect(crop?.planting.seed_rates[0]?.unit).toBe('lb/ac');
    expect(product?.base_price.unit).toBe('lb');
    const costCents = (crop?.planting.seed_rates[0]?.quantity ?? 0) * 20 * 30;
    expect(costCents).toBeLessThan(100_000);
  });

  test('F-11/F-06 get_crop_guide accepts crop alias and publishes light data', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const guide = (await invokeTool(session, 'get_crop_guide', {
      crop: 'barley',
    })) as {
      code: string;
      data: {
        photoperiod?: { responseClass?: string };
        vernalization?: unknown;
      };
    };
    expect(guide.code).toBe('OK');
    expect(guide.data.photoperiod?.responseClass).toBe('long_day');
    expect(guide.data.vernalization).toBeNull();
  });

  test('F-06 orientation tools expose latitude, day length and solar', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const status = (await invokeTool(session, 'get_field_status', {
      include_zones: false,
    })) as {
      code: string;
      data: {
        fields?: {
          latitudeDeg?: number;
          dayLengthHours?: number;
          solarMjToday?: number;
        }[];
      };
    };
    expect(status.code).toBe('OK');
    const field = status.data.fields?.[0];
    expect(field?.latitudeDeg).toBe(42.03);
    expect(field?.dayLengthHours).toBeGreaterThan(10);
    expect(typeof field?.solarMjToday).toBe('number');

    const climate = (await invokeTool(session, 'get_climate', {})) as {
      code: string;
      data: { latitudeDeg?: number; dayLengthHours?: number; solarMj?: number };
    };
    expect(climate.code).toBe('OK');
    expect(climate.data.latitudeDeg).toBe(42.03);
    expect(climate.data.dayLengthHours).toBeGreaterThan(10);
    expect(typeof climate.data.solarMj).toBe('number');
  });

  test('F-01 long-day spring barley can mature and be harvested in-year', () => {
    const crop = catalog.crops.crops.find((c) => c.id === 'barley');
    expect(crop?.gdd.photoperiod_response).toBe('long_day');
    let gdd = 0;
    let matureDay: number | null = null;
    const stand = standFor('barley', {
      photoperiodResponseClass: 'long_day',
      plantingDay: 25,
    });
    for (let day = 25; day <= 365; day += 1) {
      const weather = dailyWeather('1', day);
      for (let tick = 0; tick < 4; tick += 1) {
        gdd += quarterlyCropGdd(
          stand as never,
          weather.tMinC,
          weather.tMaxC,
          day,
          12,
          0,
          { seed: '1', solarMj: weather.solarMj },
          0,
        );
      }
      if (matureDay === null && gdd >= 1100 * 0.95) matureDay = day;
    }
    expect(matureDay).not.toBeNull();
    // Harvest window for barley opens on day 127 (July 5).
    expect(matureDay as number).toBeLessThan(127);
  });
});
