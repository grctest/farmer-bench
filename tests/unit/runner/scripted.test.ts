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
    expect(firstRun.cropYears).toEqual(['corn_early']);
    expect(firstRun.harvestedCropLots).toBe(0);
    expect(firstRun.harvestedCropQuantity).toBe(0);
    expect(firstRun.soldCropLots).toBe(0);
    expect(firstRun.rejectedCropLots).toBe(0);
    expect(firstRun.cropSaleRevenueCents).toBe(0);
    expect(firstRun.feedOrdersPlaced).toBe(3);
    expect(firstRun.feedCostsCents).toBe(89_614);
    expect(firstRun.collectedEggLots).toBe(364);
    expect(firstRun.livestockSalesRevenueCents).toBe(479_537);
    expect(firstRun.layerHead).toBe(53);
    expect(firstRun.layerHealthPct).toBe(99.69);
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

  test('completes the two-year rotation through direct handlers and dispatcher', async () => {
    const seed = 'runner-direct-rotation-parity';
    const dispatched = await runScriptedFarmYears(seed, 2);
    const direct = await runScriptedFarmYears(seed, 2, 'direct');
    expect(direct.cropYears).toEqual(['corn_early', 'soybean']);
    expect(dispatched.cropYears).toEqual(direct.cropYears);
    expect(direct.score.outcome).toBe('completed');
    expect(dispatched.score.outcome).toBe(direct.score.outcome);
    expect(direct.cropSaleRevenueCents).toBe(dispatched.cropSaleRevenueCents);
    expect(direct.finalHash).not.toBe(dispatched.finalHash);
    expect(direct.navCents).not.toBe(dispatched.navCents);
    expect(direct.navCents).toBe(direct.score.terminal.total);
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
    expect(first.harvestedCropLots).toBe(1);
    expect(second.finalHash).toBe(first.finalHash);
    expect(second.navCents).toBe(first.navCents);
  }, 360_000);

  test('continues the farm through a second year with recurring rent and flock care', async () => {
    const result = await runScriptedFarmYears('runner-two-year-seed', 2);
    expect(result.ticks).toBe(2920);
    expect(result.completedYears).toBe(2);
    expect(result.cropYears).toEqual(['corn_early', 'soybean']);
    expect(result.harvestedCropLots).toBe(1);
    expect(result.harvestedCropQuantity).toBe(1125);
    expect(result.soldCropLots).toBe(1);
    expect(result.rejectedCropLots).toBe(0);
    expect(result.cropSaleRevenueCents).toBe(382_700);
    expect(result.feedOrdersPlaced).toBe(7);
    expect(result.feedCostsCents).toBe(161_225);
    expect(result.rentCostsCents).toBe(216_000);
    expect(result.debtCents).toBe(0);
    expect(result.collectedEggLots).toBe(729);
    expect(result.livestockSalesRevenueCents).toBe(892_291);
    expect(result.layerHead).toBe(46);
    expect(result.layerHealthPct).toBe(100);
    expect(Number.isFinite(result.navCents)).toBe(true);
    expect(result.score.terminal.total).toBe(result.navCents);
    expect(result.score.outcome).toBe('completed');
  }, 180_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(runScriptedFarmYear).not.toBeAny();
expectTypeOf(runScriptedFarmYears).not.toBeAny();
