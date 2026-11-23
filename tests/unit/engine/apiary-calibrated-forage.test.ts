/** Calibrated forage weather: the apiary tick flies on temperature/wind/rain. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { forageIndex } from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  createApiarySystem,
  updateColony,
} from '../../../src/farmbench/engine/bees.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#calibrated forage weather in the apiary tick]]
describe('calibrated forage weather in the apiary tick', () => {
  test('light rain no longer grounds every forager', () => {
    const seed = 'forage-cal-2';
    const day =
      Array.from({ length: 181 }, (_, index) => 60 + index).find(
        (candidate) => {
          const rain = dailyWeather(seed, candidate).precipMm;
          return rain > 0 && rain <= 5;
        },
      ) ?? 220;
    const wx = dailyWeather(seed, day);
    // Light rain: the old rain-only proxy grounded the colony outright.
    expect(wx.precipMm).toBeGreaterThan(0);
    expect(wx.precipMm).toBeLessThanOrEqual(5);
    const calibrated = forageIndex({
      tMaxC: wx.tMaxC,
      tMinC: wx.tMinC,
      windMs: wx.windMs,
      precipMm: wx.precipMm,
      blooming: true,
    });
    expect(calibrated).toBeGreaterThan(0);

    const colony = {
      id: 'B-001',
      healthPct: 80,
      population: 20_000,
      honeyKg: 10,
      miteLevel: 0.1,
    };
    const expected = updateColony(colony, {
      nectarFlow: catalog.apiary.colony.daily_nectar_flow_kg / 4,
      miteGrowth: catalog.apiary.colony.daily_mite_growth / 4,
      mortalityRate: catalog.apiary.colony.daily_mortality_rate / 4,
      forageWeather: calibrated,
    }).honeyKg;

    const initial = buildStartingState(catalog);
    const apiarySystem = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        annual_queen_failure_probability: 0,
      },
    });
    const state = {
      ...initial,
      apiary: [{ colony, valueCents: 25_000 }],
    };
    const next = apiarySystem.run(state, {
      completedClock: { yearIndex: 0, day, phase: 'morning', ticks: 879 },
      seed,
    });
    const honeyKg = next.apiary[0]?.colony.honeyKg ?? 0;
    // Foragers flew in the light rain: honey beats the grounded proxy.
    expect(honeyKg).toBeGreaterThan(10);
    expect(honeyKg).toBeCloseTo(expected, 9);
  });

  test('driving rain still grounds the colony', () => {
    const seed = 'forage-cal-test';
    const day =
      Array.from({ length: 181 }, (_, index) => 60 + index).find(
        (candidate) => dailyWeather(seed, candidate).precipMm > 5,
      ) ?? 100;
    const wx = dailyWeather(seed, day);
    expect(wx.precipMm).toBeGreaterThan(5);
    expect(
      forageIndex({
        tMaxC: wx.tMaxC,
        tMinC: wx.tMinC,
        windMs: wx.windMs,
        precipMm: wx.precipMm,
        blooming: true,
      }),
    ).toBe(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createApiarySystem).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(forageIndex).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(updateColony).not.toBeAny();
