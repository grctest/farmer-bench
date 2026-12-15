import { describe, expect, test } from 'bun:test';
import {
  growthBand,
  growthBarClass,
  growthLabel,
  growthProgress,
} from '../src/game/growth-stage.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#growth-stage]]
describe('growth stage', () => {
  test('maps engine stage words onto bands, most advanced first', () => {
    expect(growthBand('maturity')).toBe('ready');
    expect(growthBand('ready to harvest')).toBe('ready');
    expect(growthBand('grain fill')).toBe('maturing');
    expect(growthBand('flowering')).toBe('flowering');
    expect(growthBand('tasseling')).toBe('flowering');
    expect(growthBand('vegetative V6')).toBe('growing');
    expect(growthBand('emergence')).toBe('emerged');
    expect(growthBand('planted')).toBe('seeded');
  });

  test('a flowering stage that also names a vegetative code stays flowering', () => {
    expect(growthBand('flowering V12')).toBe('flowering');
  });

  test('an unknown stage is left unbounded instead of guessed', () => {
    expect(growthBand('quiescent')).toBeUndefined();
    expect(growthBand(undefined)).toBeUndefined();
  });

  test('progress increases through the season and ends at 100', () => {
    const order = ['seeded', 'emerged', 'growing', 'flowering', 'maturing', 'ready'] as const;
    const values = order.map((band) => growthProgress(band));
    expect(values).toEqual([...values].sort((left, right) => left - right));
    expect(growthProgress('ready')).toBe(100);
  });

  test('labels and bar colours exist for every band', () => {
    expect(growthLabel('ready')).toBe('Ready to harvest');
    expect(growthBarClass('ready')).toContain('success');
    expect(growthBarClass('growing')).toContain('chart');
  });
});
