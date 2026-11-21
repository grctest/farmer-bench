/** Scripted whole-farm run. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  runScriptedFarmYear,
  runScriptedFarmYears,
} from '../../../src/farmbench/runner/scripted.ts';

// @lat: [[unit-runner#Runner unit tests#scripted whole-farm run]]
describe('scripted whole-farm run', () => {
  test('completes a full farm year deterministically', async () => {
    const firstRun = await runScriptedFarmYear('runner-seed-1');
    const secondRun = await runScriptedFarmYear('runner-seed-1');
    expect(firstRun.ticks).toBe(1460);
    expect(firstRun.completedYears).toBe(1);
    expect(firstRun.harvestedCropLots).toBe(1);
    expect(firstRun.harvestedCropQuantity).toBeGreaterThanOrEqual(0);
    if (firstRun.harvestedCropQuantity === 0) {
      expect(firstRun.soldCropLots).toBe(0);
      expect(firstRun.rejectedCropLots).toBe(0);
      expect(firstRun.cropSaleRevenueCents).toBe(0);
    } else {
      expect(firstRun.soldCropLots + firstRun.rejectedCropLots).toBe(1);
      if (firstRun.rejectedCropLots === 0) {
        expect(firstRun.cropSaleRevenueCents).toBeGreaterThan(0);
      } else {
        expect(firstRun.cropSaleRevenueCents).toBe(0);
      }
    }
    expect(firstRun.feedOrdersPlaced).toBeGreaterThan(0);
    expect(firstRun.feedCostsCents).toBeGreaterThan(0);
    expect(firstRun.collectedEggLots).toBeGreaterThan(0);
    expect(firstRun.livestockSalesRevenueCents).toBeGreaterThan(0);
    expect(firstRun.layerHead).toBe(60);
    expect(firstRun.layerHealthPct).toBeGreaterThanOrEqual(0);
    expect(firstRun.layerHealthPct).toBeLessThanOrEqual(100);
    expect(firstRun.finalHash).toBe(secondRun.finalHash);
    expect(firstRun.navCents).toBe(secondRun.navCents);
    expect(firstRun.score.profitCents).toBe(
      firstRun.score.terminal.total - firstRun.score.opening.total,
    );
    expect(firstRun.score.outcome).toBe('completed');
  }, 90_000);

  test('different seeds produce different hashes', async () => {
    const firstRun = await runScriptedFarmYear('runner-seed-1');
    const secondRun = await runScriptedFarmYear('runner-seed-2');
    expect(firstRun.finalHash).not.toBe(secondRun.finalHash);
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

  test('the optional all-fields mode rotates across starting fields', async () => {
    const first = await runScriptedFarmYears(
      'runner-all-fields-seed',
      2,
      'dispatcher',
      undefined,
      { allFields: true },
    );
    const second = await runScriptedFarmYears(
      'runner-all-fields-seed',
      2,
      'dispatcher',
      undefined,
      { allFields: true },
    );
    expect(first.completedYears).toBe(2);
    expect(first.score.outcome).toBe('completed');
    expect(first.harvestedCropLots).toBe(2);
    expect(second.finalHash).toBe(first.finalHash);
    expect(second.navCents).toBe(first.navCents);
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
    expect(result.layerHealthPct).toBeGreaterThanOrEqual(0);
    expect(result.layerHealthPct).toBeLessThanOrEqual(100);
    expect(Number.isFinite(result.navCents)).toBe(true);
    expect(result.score.terminal.total).toBe(result.navCents);
    expect(result.score.outcome).toBe('completed');
  }, 180_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(runScriptedFarmYear).not.toBeAny();
expectTypeOf(runScriptedFarmYears).not.toBeAny();
