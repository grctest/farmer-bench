import { describe, expect, test } from 'bun:test';
import {
  effectiveHives,
  forageWeatherFactor,
  pollinationFactor,
} from '../../../src/farmbench/engine/bees.ts';

describe('pollination', () => {
  test('counts each colony once, scaled by health', () => {
    expect(
      effectiveHives([
        {
          colony: {
            id: 'B-001',
            healthPct: 80,
            population: 25_000,
            honeyKg: 0,
            miteLevel: 0,
          },
          valueCents: 0,
        },
      ]),
    ).toBe(0.8);
  });

  test('applies crop-specific coverage and sensitivity bounds', () => {
    const pumpkin = {
      cropId: 'pumpkin',
      acres: 1,
      forageWeather: 1,
    };
    expect(pollinationFactor({ ...pumpkin, effectiveHives: 0 })).toBeCloseTo(
      0.85,
    );
    expect(pollinationFactor({ ...pumpkin, effectiveHives: 1 })).toBeCloseTo(
      1.15,
    );
    expect(
      pollinationFactor({
        ...pumpkin,
        cropId: 'soybean',
        effectiveHives: 0,
      }),
    ).toBeCloseTo(0.9625);
    expect(
      pollinationFactor({
        ...pumpkin,
        cropId: 'corn',
        effectiveHives: 0,
      }),
    ).toBe(1);
  });

  test('uses the provisional rain-only forage factor', () => {
    expect(forageWeatherFactor(0)).toBe(1);
    expect(forageWeatherFactor(0.1)).toBe(0);
    expect(() => forageWeatherFactor(-1)).toThrow(RangeError);
  });
});
