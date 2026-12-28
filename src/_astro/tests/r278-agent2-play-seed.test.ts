/** Round-278 agent-2 sweep: seeded play controls are bounded and can roll a seed. */
import { describe, expect, test } from 'bun:test';
import {
  clampSeed,
  randomSeed,
  SEED_MAX_LENGTH,
} from '../src/game/play-seed.ts';

describe('play screen seed helpers', () => {
  test('clampSeed trims and bounds a typed seed', () => {
    expect(clampSeed('  abc  ')).toBe('abc');
    const long = 'x'.repeat(100);
    expect(clampSeed(long)).toHaveLength(SEED_MAX_LENGTH);
  });

  test('randomSeed is non-empty and within the bound', () => {
    const rolled = randomSeed();
    expect(rolled.length).toBeGreaterThan(0);
    expect(rolled.length).toBeLessThanOrEqual(SEED_MAX_LENGTH);
  });
});
