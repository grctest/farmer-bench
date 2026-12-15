import { describe, expect, test } from 'bun:test';
import { juiceClass, juiceLevel } from '../src/game/juice.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#juice]]
describe('juice policy', () => {
  test('guided farm defaults to level 2 and milestones reach 3', () => {
    expect(juiceLevel('guided')).toBe(2);
    expect(juiceLevel('guided', true)).toBe(3);
  });

  test('manual stays quiet and the cockpit stays quieter', () => {
    expect(juiceLevel('manual')).toBe(1);
    expect(juiceLevel('manual', true)).toBe(2);
    expect(juiceLevel('ai')).toBe(0);
    expect(juiceLevel('ai', true)).toBe(1);
  });

  test('classes grow with the level and kind', () => {
    expect(juiceClass(0, 'enter')).toBeUndefined();
    expect(juiceClass(1, 'attention')).toBeUndefined();
    expect(juiceClass(1, 'enter')).toBe('fb-rise');
    expect(juiceClass(2, 'attention')).toBe('fb-pulse-dot');
    expect(juiceClass(2, 'celebrate')).toBeUndefined();
    expect(juiceClass(3, 'celebrate')).toBe('fb-rise');
  });
});
