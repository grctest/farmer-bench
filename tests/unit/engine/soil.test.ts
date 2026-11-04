import { describe, expect, test } from 'bun:test';
import {
  createSoil,
  isTrafficable,
  updateSoil,
  waterStress,
} from '../../../src/farmbench/engine/soil.ts';

describe('soil model', () => {
  test('creates a profile with sane defaults', () => {
    const soil = createSoil('loam');
    expect(soil.texture).toBe('loam');
    expect(soil.fieldCapacityMm).toBe(200);
    expect(soil.wiltingPointMm).toBe(80);
    expect(soil.waterMm).toBeGreaterThan(soil.wiltingPointMm);
  });

  test('rain increases water and drainage caps at field capacity', () => {
    const soil = createSoil('loam');
    const wet = updateSoil(soil, { precipMm: 100, et0Mm: 2, airTempC: 20 });
    expect(wet.waterMm).toBeLessThanOrEqual(soil.fieldCapacityMm);
    expect(wet.waterMm).toBeGreaterThanOrEqual(soil.waterMm);
  });

  test('drought raises water stress', () => {
    const soil = createSoil('loam');
    const dry = updateSoil(soil, { precipMm: 0, et0Mm: 8, airTempC: 30 });
    const stress = waterStress(dry);
    expect(stress).toBeGreaterThan(waterStress(soil));
    expect(stress).toBeLessThanOrEqual(1);
  });

  test('frozen or saturated soil is not trafficable', () => {
    const frozen = { ...createSoil('loam'), temperatureC: 0 };
    expect(isTrafficable(frozen)).toBe(false);
    const saturated = { ...createSoil('loam'), waterMm: 199 };
    expect(isTrafficable(saturated)).toBe(false);
    const ok = createSoil('loam');
    expect(isTrafficable(ok)).toBe(true);
  });

  test('metamorphic: more rain never increases drought stress', () => {
    const soil = createSoil('clay');
    const dry = updateSoil(soil, { precipMm: 0, et0Mm: 6, airTempC: 25 });
    const wet = updateSoil(soil, { precipMm: 30, et0Mm: 6, airTempC: 25 });
    expect(waterStress(wet)).toBeLessThanOrEqual(waterStress(dry));
  });
});
