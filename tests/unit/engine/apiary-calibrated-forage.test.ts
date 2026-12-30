/** Calibrated forage weather: the apiary tick flies on temperature/wind/rain. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  apiaryObservationProjection,
  FORAGE_CUT_NECTAR_WINDOW_DAYS,
  forageIndex,
  honeyGradeFromHiveState,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import type { ApiaryState } from '../../../src/farmbench/engine/bees.ts';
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

describe('canonical apiary observation projection', () => {
  function entry(
    colonyOverrides: Record<string, unknown> = {},
    stateOverrides: Record<string, unknown> = {},
  ): ApiaryState {
    return {
      colony: {
        id: 'B-001',
        healthPct: 90,
        population: 20_000,
        honeyKg: 10,
        miteLevel: 0.1,
        ...colonyOverrides,
      },
      valueCents: 25_000,
      ...stateOverrides,
    } as ApiaryState;
  }

  test('derives water stress and graded quality from persisted colony state', () => {
    const dry = apiaryObservationProjection(
      entry({ waterL: 0 }, { honeyMoisturePct: 21 }),
    );
    const watered = apiaryObservationProjection(
      entry({ waterL: 4 }, { honeyMoisturePct: 21 }),
    );
    expect(dry.waterStressed).toBe(true);
    expect(watered.waterStressed).toBe(false);
    expect(dry.waterL).toBe(0);
    expect(watered.waterL).toBe(4);
    expect(dry.honeyGrade).toEqual(
      honeyGradeFromHiveState({
        honeyMoisturePct: 21,
        healthPct: 90,
      }),
    );
    expect(dry.grade).toBe(dry.honeyGrade.grade);
  });

  test('derives the nectar cut blackout from the persisted cut window', () => {
    const hive = { ...entry(), forageDearthTicks: 29 };
    const field = {
      id: 'F-001',
      lastForageCutDay: 100,
      lastForageCutYearIndex: 0,
      cropStand: { cropId: 'canola', stage: 'flowering' },
    };
    const context = {
      entry: hive,
      fields: [field],
      clock: { yearIndex: 0, day: 120, ticks: 480 },
    };
    const blackedOut = apiaryObservationProjection(context);
    expect(blackedOut.nectarBlackout).toBe(true);
    expect(blackedOut.cutBlackoutUntilDay).toBe(
      100 + FORAGE_CUT_NECTAR_WINDOW_DAYS,
    );
    expect(blackedOut.cutBlackoutUntilYearIndex).toBe(0);
    expect(blackedOut.nectarWindow.enablingTool).toBe('manage_forage');
    expect(blackedOut.forageDearth).toBe(true);
    expect(
      apiaryObservationProjection({
        ...context,
        clock: {
          ...context.clock,
          day: 100 + FORAGE_CUT_NECTAR_WINDOW_DAYS + 1,
        },
      }).nectarBlackout,
    ).toBe(false);
    expect(apiaryObservationProjection(context)).toEqual(blackedOut);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(apiaryObservationProjection).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createApiarySystem).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(forageIndex).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(updateColony).not.toBeAny();
