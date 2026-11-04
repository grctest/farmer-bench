import { describe, expect, test } from 'bun:test';
import {
  dailyWeather,
  weatherYear,
} from '../../../src/farmbench/engine/weather.ts';

describe('weather generator', () => {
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
});
