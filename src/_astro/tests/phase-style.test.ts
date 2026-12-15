import { describe, expect, test } from 'bun:test';
import {
  phaseGradient,
  phaseGlyph,
  seasonLabel,
} from '../src/game/phase-style.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#phase-style]]
describe('phase style', () => {
  test('gives a gradient and a glyph for every phase', () => {
    for (const phase of ['morning', 'afternoon', 'evening', 'night']) {
      expect(phaseGradient(phase)).toContain('from-');
      expect(phaseGlyph(phase)).not.toBe('·');
    }
    expect(phaseGradient('unknown')).toContain('muted');
    expect(phaseGlyph('unknown')).toBe('·');
  });

  test('turns meteorological season codes into words', () => {
    expect(seasonLabel('MAM')).toBe('Spring');
    expect(seasonLabel('JJA')).toBe('Summer');
    expect(seasonLabel('SON')).toBe('Fall');
    expect(seasonLabel('DJF')).toBe('Winter');
    expect(seasonLabel('spring')).toBe('Spring');
    expect(seasonLabel('autumn')).toBe('Fall');
    expect(seasonLabel('monsoon')).toBe('monsoon');
    expect(seasonLabel(undefined)).toBeUndefined();
  });
});
