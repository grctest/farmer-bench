import { describe, expect, test } from 'bun:test';
import {
  dailyWeather,
  fieldWeather,
  forecastWeather,
  weatherMonthForRunDay,
  weatherYear,
} from '../../../src/farmbench/engine/weather.ts';

describe('weather generator', () => {
  test('maps run days to March-through-February weather normals', () => {
    expect([1, 32, 276, 307, 338, 365].map(weatherMonthForRunDay)).toEqual([
      3, 4, 12, 1, 2, 2,
    ]);
  });

  test('is deterministic for the same seed and day', () => {
    const a = dailyWeather('seed-1', 100);
    const b = dailyWeather('seed-1', 100);
    expect(a).toEqual(b);
  });

  test('differs across seeds', () => {
    const a = dailyWeather('seed-1', 100);
    const b = dailyWeather('seed-2', 100);
    expect(a).not.toEqual(b);
  });

  test('covers all 365 days with valid ranges', () => {
    const year = weatherYear('seed-1');
    expect(year).toHaveLength(365);
    for (const day of year) {
      expect(day.tMaxC).toBeGreaterThan(day.tMinC);
      expect(day.precipMm).toBeGreaterThanOrEqual(0);
      expect(day.et0Mm).toBeGreaterThan(0);
    }
  });

  test('summer is warmer than winter on average', () => {
    const year = weatherYear('seed-1');
    const winter = year.slice(0, 30).reduce((s, d) => s + d.tMaxC, 0) / 30;
    const summer = year.slice(150, 180).reduce((s, d) => s + d.tMaxC, 0) / 30;
    expect(summer).toBeGreaterThan(winter);
  });

  test('rejects invalid days', () => {
    expect(() => dailyWeather('s', 0)).toThrow(RangeError);
    expect(() => dailyWeather('s', 366)).toThrow(RangeError);
  });

  test('forecasts are deterministic, horizon-sensitive, and target-addressed', () => {
    const sameForecast = forecastWeather('forecast-test', 120, 4, 116);
    expect(sameForecast).toEqual(forecastWeather('forecast-test', 120, 4, 116));
    expect(forecastWeather('forecast-test', 120, 0, 120)).not.toEqual(
      sameForecast,
    );

    const errorsByHorizon = (horizon: number) =>
      Array.from({ length: 64 }, (_, index) => {
        const seed = `forecast-seed-${index}`;
        const forecast = forecastWeather(seed, 120, horizon, 120 - horizon);
        return Math.abs(forecast.tMaxC - dailyWeather(seed, 120).tMaxC);
      });
    const meanError = (errors: number[]) =>
      errors.reduce((sum, error) => sum + error, 0) / errors.length;
    expect(meanError(errorsByHorizon(7))).toBeGreaterThan(
      meanError(errorsByHorizon(0)),
    );
    expect(
      forecastWeather('forecast-test', 120, 1, 119).tMaxC -
        dailyWeather('forecast-test', 120).tMaxC,
    ).not.toBe(
      forecastWeather('forecast-test', 121, 2, 119).tMaxC -
        dailyWeather('forecast-test', 121).tMaxC,
    );
  });

  test('rejects invalid forecast windows', () => {
    expect(() => forecastWeather('seed', 120, 8)).toThrow(RangeError);
    expect(() => forecastWeather('seed', 120, 1, 120)).toThrow(RangeError);
  });

  test('field weather is deterministic and specific to the field', () => {
    const regional = dailyWeather('spatial-test', 120);
    const first = fieldWeather(regional, 'spatial-test', 'F-001', 120);
    expect(first).toEqual(fieldWeather(regional, 'spatial-test', 'F-001', 120));
    expect(first).not.toEqual(
      fieldWeather(regional, 'spatial-test', 'F-002', 120),
    );
    expect(() => fieldWeather(regional, 'spatial-test', '', 120)).toThrow(
      RangeError,
    );
  });
});
