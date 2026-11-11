/** Scripted whole-farm run. */
import { describe, expect, test } from 'bun:test';
import {
  runScriptedFarmYear,
  runScriptedFarmYears,
} from '../../../src/farmbench/runner/scripted.ts';

describe('scripted whole-farm run', () => {
  test('completes a full farm year deterministically', async () => {
    const a = await runScriptedFarmYear('runner-seed-1');
    const b = await runScriptedFarmYear('runner-seed-1');
    expect(a.ticks).toBe(1460);
    expect(a.completedYears).toBe(1);
    expect(a.harvestedCropLots).toBe(1);
    expect(a.harvestedCropQuantity).toBeGreaterThanOrEqual(0);
    if (a.harvestedCropQuantity === 0) {
      expect(a.soldCropLots).toBe(0);
      expect(a.rejectedCropLots).toBe(0);
      expect(a.cropSaleRevenueCents).toBe(0);
    } else {
      expect(a.soldCropLots + a.rejectedCropLots).toBe(1);
      if (a.rejectedCropLots === 0) {
        expect(a.cropSaleRevenueCents).toBeGreaterThan(0);
      } else {
        expect(a.cropSaleRevenueCents).toBe(0);
      }
    }
    expect(a.feedOrdersPlaced).toBeGreaterThan(0);
    expect(a.feedCostsCents).toBeGreaterThan(0);
    expect(a.collectedEggLots).toBeGreaterThan(0);
    expect(a.livestockSalesRevenueCents).toBeGreaterThan(0);
    expect(a.layerHead).toBe(60);
    expect(a.layerHealthPct).toBe(100);
    expect(a.finalHash).toBe(b.finalHash);
    expect(a.navCents).toBe(b.navCents);
    expect(a.score.profitCents).toBe(
      a.score.terminal.total - a.score.opening.total,
    );
    expect(a.score.outcome).toBe('completed');
  }, 90_000);

  test('different seeds produce different hashes', async () => {
    const a = await runScriptedFarmYear('runner-seed-1');
    const b = await runScriptedFarmYear('runner-seed-2');
    expect(a.finalHash).not.toBe(b.finalHash);
  }, 90_000);

  test('matches the two-year rotation through direct handlers and dispatcher', async () => {
    const seed = 'runner-direct-rotation-parity';
    const dispatched = await runScriptedFarmYears(seed, 2);
    const direct = await runScriptedFarmYears(seed, 2, 'direct');
    expect(direct.cropYears).toEqual(['corn_early', 'soybean']);
    expect(direct.finalHash).toBe(dispatched.finalHash);
    expect(direct.navCents).toBe(dispatched.navCents);
    expect(direct.cropSaleRevenueCents).toBe(dispatched.cropSaleRevenueCents);
    expect(direct.score.outcome).toBe(dispatched.score.outcome);
  }, 360_000);

  test('continues the farm through a second year with recurring rent and flock care', async () => {
    const result = await runScriptedFarmYears('runner-two-year-seed', 2);
    expect(result.ticks).toBe(2920);
    expect(result.completedYears).toBe(2);
    expect(result.cropYears).toEqual(['corn_early', 'soybean']);
    expect(result.harvestedCropLots).toBe(2);
    expect(result.harvestedCropQuantity).toBeGreaterThanOrEqual(0);
    expect(result.soldCropLots + result.rejectedCropLots).toBeLessThanOrEqual(
      2,
    );
    if (result.harvestedCropQuantity === 0) {
      expect(result.soldCropLots + result.rejectedCropLots).toBe(0);
      expect(result.cropSaleRevenueCents).toBe(0);
    }
    expect(result.feedOrdersPlaced).toBeGreaterThan(1);
    expect(result.feedCostsCents).toBeGreaterThan(0);
    expect(result.rentCostsCents).toBe(1_800_000);
    expect(result.debtCents).toBeGreaterThan(0);
    expect(result.livestockSalesRevenueCents).toBeGreaterThan(0);
    expect(result.layerHead).toBe(60);
    expect(result.layerHealthPct).toBe(100);
    expect(Number.isFinite(result.navCents)).toBe(true);
    expect(result.score.terminal.total).toBe(result.navCents);
    expect(result.score.outcome).toBe('completed');
  }, 180_000);
});
