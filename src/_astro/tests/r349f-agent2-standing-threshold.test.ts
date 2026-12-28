/** Round-349f agent-2 sweep: the standing gauge names the next band threshold. */
import { describe, expect, test } from 'bun:test';
import {
  bandFor,
  nextBandThreshold,
} from '../src/game/counterparty-plan.ts';

describe('standing next-band threshold', () => {
  test('names the threshold that upgrades the band', () => {
    expect(nextBandThreshold(10)).toEqual({ at: 15, band: 'strained' });
    expect(nextBandThreshold(40)).toEqual({ at: 65, band: 'friendly' });
    expect(nextBandThreshold(70)).toEqual({ at: 85, band: 'ally' });
    expect(nextBandThreshold(90)).toBeUndefined();
  });

  test('the named band matches the band vocabulary at the threshold', () => {
    for (const score of [10, 25, 50, 70]) {
      const next = nextBandThreshold(score);
      if (next === undefined) continue;
      expect(bandFor(next.at)).toBe(next.band);
      expect(bandFor(next.at - 1)).not.toBe(next.band);
    }
  });
});
