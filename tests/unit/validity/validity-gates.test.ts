/** Validity gates: scripted runs complete, determinism holds and evidence is bounded. */
import { describe, expect, test } from 'bun:test';
import { runScriptedFarmYear } from '../../../src/farmbench/runner/scripted.ts';

describe('validity gates', () => {
  test('V1: scripted runs complete without engine errors across seeds', async () => {
    for (const seed of ['v1', 'v2', 'v3']) {
      const result = await runScriptedFarmYear(`validity-${seed}`);
      expect(result.ticks).toBe(1460);
      expect(Number.isFinite(result.navCents)).toBe(true);
    }
  }, 120_000);

  test('V2: determinism across repeated runs', async () => {
    const firstRun = await runScriptedFarmYear('det-a');
    const secondRun = await runScriptedFarmYear('det-a');
    expect(firstRun.finalHash).toBe(secondRun.finalHash);
    expect(firstRun.navCents).toBe(secondRun.navCents);
  }, 120_000);
});
