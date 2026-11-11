/** Field harvest moisture. */
import { describe, expect, test } from 'bun:test';
import { estimateFieldHarvestMoisturePct } from '../../../src/farmbench/engine/harvest-moisture.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';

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
});
