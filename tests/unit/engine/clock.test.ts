import { describe, expect, test } from 'bun:test';
import {
  advancePhase,
  initialClock,
  PHASES,
} from '../../../src/farmbench/engine/clock.ts';

describe('simulation clock', () => {
  test('advances through all four phase-end ticks', () => {
    let clock = initialClock();
    const visited = [clock.phase];
    for (let index = 0; index < PHASES.length; index += 1) {
      clock = advancePhase(clock);
      visited.push(clock.phase);
    }

    expect(visited).toEqual([
      'morning',
      'afternoon',
      'evening',
      'night',
      'morning',
    ]);
    expect(clock.day).toBe(2);
    expect(clock.ticks).toBe(4);
  });

  test('rolls from day 365 into the next crop year', () => {
    const clock = advancePhase({
      yearIndex: 0,
      day: 365,
      phase: 'night',
      ticks: 1459,
    });
    expect(clock).toEqual({
      yearIndex: 1,
      day: 1,
      phase: 'morning',
      ticks: 1460,
    });
  });

  test('rejects invalid clock state', () => {
    expect(() =>
      advancePhase({ yearIndex: 0, day: 366, phase: 'night', ticks: 0 }),
    ).toThrow(RangeError);
  });
});
