import { describe, expect, test } from 'bun:test';
import { runScriptedCropYear } from '../../../src/farmbench/runner/scripted.ts';

describe('scripted crops-only run', () => {
  test('completes a full crop year deterministically', async () => {
    const a = await runScriptedCropYear('runner-seed-1');
    const b = await runScriptedCropYear('runner-seed-1');
    expect(a.ticks).toBe(1460);
    expect(a.harvestedCropLots).toBe(1);
    expect(a.harvestedCropQuantity).toBe(0);
    expect(a.soldCropLots).toBe(0);
    expect(a.cropSaleRevenueCents).toBe(0);
    expect(a.finalHash).toBe(b.finalHash);
    expect(a.navCents).toBe(b.navCents);
  });

  test('different seeds produce different hashes', async () => {
    const a = await runScriptedCropYear('runner-seed-1');
    const b = await runScriptedCropYear('runner-seed-2');
    expect(a.finalHash).not.toBe(b.finalHash);
  });
});
