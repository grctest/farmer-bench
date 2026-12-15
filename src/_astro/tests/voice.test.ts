import { describe, expect, test } from 'bun:test';
import { farmhandLine } from '../src/game/voice.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#voice]]
describe('farmhand voice', () => {
  test('is deterministic for a day and phase', () => {
    const first = farmhandLine({ day: 2, phase: 'morning' });
    expect(farmhandLine({ day: 2, phase: 'morning' })).toBe(first);
    expect(first.length).toBeGreaterThan(0);
  });

  test('falls back to morning for an unknown phase', () => {
    expect(farmhandLine({ day: 1, phase: 'reflection' })).toBe(
      farmhandLine({ day: 1, phase: 'morning' }),
    );
  });

  test('mentions money only when the delta is non-zero', () => {
    expect(
      farmhandLine({ day: 1, phase: 'night', cashDeltaCents: 500 }),
    ).toContain('Money came in');
    expect(
      farmhandLine({ day: 1, phase: 'night', cashDeltaCents: -500 }),
    ).toContain('We spent');
    expect(
      farmhandLine({ day: 1, phase: 'night', cashDeltaCents: 0 }),
    ).not.toContain('Money');
  });

  test('mentions mail first and adds the season colour', () => {
    expect(
      farmhandLine({ day: 1, phase: 'morning', newMessages: 2 }),
    ).toContain('mail');
    expect(
      farmhandLine({ day: 1, phase: 'morning', season: 'winter' }),
    ).toContain('Winter');
  });
});
