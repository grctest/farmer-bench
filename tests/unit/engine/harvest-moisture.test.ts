/** Field harvest moisture. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  estimateFieldHarvestMoisturePct,
  estimateFieldHarvestMoistureWithHumidityPct,
  resolveAerationHumidity,
} from '../../../src/farmbench/engine/harvest-moisture.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#field harvest moisture]]
describe('field harvest moisture', () => {
  test('dries at the temperature-scaled rate on a rainless day', () => {
    const dryWeather = {
      ...dailyWeather('harvest-moisture-dry', 180),
      precipMm: 0,
      tMinC: 20,
      tMaxC: 20,
    };
    const moisture = estimateFieldHarvestMoisturePct({
      maturityMoisturePct: 32.5,
      drydownRatePctPerDay: 0.65,
      rewetPctPerMm: 0.4,
      baseTemperatureC: 10,
      weatherDays: [dryWeather],
    });

    expect(moisture).toBe(31.9);
  });

  test('rewets on rain without exceeding the field cap', () => {
    const rainyWeather = {
      ...dailyWeather('harvest-moisture-rain', 181),
      precipMm: 20,
      tMinC: 20,
      tMaxC: 20,
    };
    const moisture = estimateFieldHarvestMoisturePct({
      maturityMoisturePct: 34,
      drydownRatePctPerDay: 1,
      rewetPctPerMm: 0.4,
      baseTemperatureC: 10,
      weatherDays: [rainyWeather],
    });

    expect(moisture).toBe(35);
  });

  test('does not dry on rainless days below the crop base temperature', () => {
    const coldDay = {
      ...dailyWeather('harvest-moisture-cold', 1),
      precipMm: 0,
      tMinC: 0,
      tMaxC: 0,
    };
    const moisture = estimateFieldHarvestMoisturePct({
      maturityMoisturePct: 30,
      drydownRatePctPerDay: 1,
      rewetPctPerMm: 1,
      baseTemperatureC: 10,
      weatherDays: [coldDay],
    });

    expect(moisture).toBe(30);
  });

  test('rejects invalid rates and temperatures', () => {
    expect(() =>
      estimateFieldHarvestMoisturePct({
        maturityMoisturePct: 30,
        drydownRatePctPerDay: -1,
        rewetPctPerMm: 1,
        baseTemperatureC: 10,
        weatherDays: [],
      }),
    ).toThrow(RangeError);
  });

  test('rejects out-of-range humidity on weather days', () => {
    const badDay = {
      ...dailyWeather('harvest-moisture-humidity', 180),
      precipMm: 0,
      tMinC: 20,
      tMaxC: 20,
      relativeHumidityPct: 120,
    };
    expect(() =>
      estimateFieldHarvestMoisturePct({
        maturityMoisturePct: 30,
        drydownRatePctPerDay: 1,
        rewetPctPerMm: 1,
        baseTemperatureC: 10,
        weatherDays: [badDay],
      }),
    ).toThrow(RangeError);
    expect(() =>
      estimateFieldHarvestMoistureWithHumidityPct({
        maturityMoisturePct: 30,
        drydownRatePctPerDay: 1,
        rewetPctPerMm: 1,
        baseTemperatureC: 10,
        weatherDays: [badDay],
        relativeHumidityPct: [120],
      }),
    ).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#humidity-driven drydown (VPD path)]]
describe('humidity-driven drydown (VPD path)', () => {
  const base = {
    maturityMoisturePct: 32.5,
    drydownRatePctPerDay: 0.65,
    rewetPctPerMm: 0.4,
    baseTemperatureC: 10,
  };

  test('dry air dries faster than humid air on identical rainless days', () => {
    const day = {
      ...dailyWeather('harvest-humidity-contrast', 200),
      precipMm: 0,
      tMinC: 22,
      tMaxC: 22,
    };
    const dry = estimateFieldHarvestMoistureWithHumidityPct({
      ...base,
      weatherDays: [day],
      relativeHumidityPct: [35],
    });
    const humid = estimateFieldHarvestMoistureWithHumidityPct({
      ...base,
      weatherDays: [day],
      relativeHumidityPct: [90],
    });
    expect(dry).toBeLessThan(humid);
    expect(humid).toBeLessThanOrEqual(base.maturityMoisturePct);
  });

  test('dry-air humidity approximates the neutral-VPD estimator', () => {
    const day = {
      ...dailyWeather('harvest-humidity-neutral', 200),
      precipMm: 0,
      tMinC: 20,
      tMaxC: 20,
    };
    const neutral = estimateFieldHarvestMoisturePct({
      ...base,
      weatherDays: [day],
    });
    // VPD(20 C, 50%) ~= 1.17 kPa -> factor ~0.78; neutral assumes 1.0, so the
    // humidity path dries slightly less on the same day.
    const atFifty = estimateFieldHarvestMoistureWithHumidityPct({
      ...base,
      weatherDays: [day],
      relativeHumidityPct: [50],
    });
    expect(atFifty).toBeGreaterThan(neutral);
    expect(atFifty - neutral).toBeLessThan(0.3);
  });

  test('rain still pauses drying and rewets under the humidity path', () => {
    const rainy = {
      ...dailyWeather('harvest-humidity-rain', 200),
      precipMm: 10,
      tMinC: 20,
      tMaxC: 20,
    };
    const moisture = estimateFieldHarvestMoistureWithHumidityPct({
      maturityMoisturePct: 30,
      drydownRatePctPerDay: 1,
      rewetPctPerMm: 0.4,
      baseTemperatureC: 10,
      weatherDays: [rainy],
      relativeHumidityPct: [95],
    });
    expect(moisture).toBe(34);
  });

  test('series length must match the weather days', () => {
    const day = dailyWeather('harvest-humidity-length', 200);
    expect(() =>
      estimateFieldHarvestMoistureWithHumidityPct({
        ...base,
        weatherDays: [day],
        relativeHumidityPct: [50, 60],
      }),
    ).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#aeration humidity source (M7-19)]]
describe('aeration humidity source (M7-19)', () => {
  test('caller RH wins, then weather RH, then neutral', () => {
    expect(
      resolveAerationHumidity({
        callerRelativeHumidityPct: 55,
        weatherRelativeHumidityPct: 80,
      }),
    ).toEqual({ relativeHumidityPct: 55, source: 'caller' });
    expect(resolveAerationHumidity({ weatherRelativeHumidityPct: 80 })).toEqual(
      {
        relativeHumidityPct: 80,
        source: 'weather',
      },
    );
    expect(resolveAerationHumidity({})).toEqual({
      relativeHumidityPct: 65,
      source: 'neutral',
    });
    expect(() =>
      resolveAerationHumidity({ callerRelativeHumidityPct: 140 }),
    ).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(estimateFieldHarvestMoisturePct).not.toBeAny();
expectTypeOf(estimateFieldHarvestMoistureWithHumidityPct).not.toBeAny();
expectTypeOf(resolveAerationHumidity).not.toBeAny();
