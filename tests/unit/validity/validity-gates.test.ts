import { describe, expect, test } from 'bun:test';
import { runScriptedCropYear } from '../../../src/farmbench/runner/scripted.ts';

describe('M13 validity gates', () => {
  test('V1: scripted runs complete without engine errors across seeds', async () => {
    for (const seed of ['v1', 'v2', 'v3']) {
      const result = await runScriptedCropYear(`validity-${seed}`);
      expect(result.ticks).toBe(1460);
      expect(Number.isFinite(result.navCents)).toBe(true);
    }
  });

  test('V2: determinism across repeated runs', async () => {
    const a = await runScriptedCropYear('det-a');
    const b = await runScriptedCropYear('det-a');
    expect(a.finalHash).toBe(b.finalHash);
    expect(a.navCents).toBe(b.navCents);
  });
});
