/** Grain drying. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  binEntryAllowed,
  dryingCostCents,
  estimateDrying,
  grainNightShrinkLoss,
  PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
  planDryerBatch,
  safeStorageMoisture,
  storageDecayBu,
  wetBinSpoilageBu,
} from '../../../src/farmbench/engine/drying.ts';
import { grainQualityDecayBu } from '../../../src/farmbench/engine/storage-logistics.ts';

// @lat: [[unit-engine#Engine unit tests#grain drying]]
describe('grain drying', () => {
  test('preserves dry matter while shrinking wet bushels to target moisture', () => {
    const estimate = estimateDrying(100, 20, 15, 8);
    expect(estimate.outputQuantityBu).toBeCloseTo(80 / 0.85, 10);
    expect(estimate.shrinkBushels).toBeCloseTo(
      100 - estimate.outputQuantityBu,
      10,
    );
    expect(estimate.outputQuantityBu * 0.85).toBeCloseTo(80, 10);
    expect(estimate.moisturePointsRemoved).toBe(5);
    expect(estimate.dryingCostCents).toBe(4_000);
    expect(estimate.dryingHours).toBe(0.2);
    expect(estimate.fuelGallons).toBe(10);
  });

  test('does not charge or shrink grain already at safe moisture', () => {
    const estimate = estimateDrying(100, 14, 15, 8);
    expect(estimate.outputQuantityBu).toBe(100);
    expect(estimate.shrinkBushels).toBe(0);
    expect(estimate.targetMoisturePct).toBe(14);
    expect(estimate.dryingCostCents).toBe(0);
    expect(estimate.dryingHours).toBe(0);
    expect(estimate.fuelGallons).toBe(0);
  });

  test('allows empty lots and validates drying inputs', () => {
    expect(estimateDrying(0, 20, 15, 8).outputQuantityBu).toBe(0);
    expect(() => estimateDrying(-1, 20, 15, 8)).toThrow(RangeError);
    expect(() => estimateDrying(10, 101, 15, 8)).toThrow(RangeError);
    expect(() => estimateDrying(10, 20, 15, -1)).toThrow(RangeError);
    expect(() => estimateDrying(10, 14, 15, -1)).toThrow(RangeError);
    expect(() => estimateDrying(1e308, 100, 0, 8)).toThrow(RangeError);
  });

  test('rejects invalid drying cost, storage moisture, and spoilage inputs', () => {
    expect(() => dryingCostCents(10, 1.5, 1)).toThrow(RangeError);
    expect(() => safeStorageMoisture(-1, 15)).toThrow(RangeError);
    expect(() => wetBinSpoilageBu(100, 2, 1.1)).toThrow(RangeError);
  });

  test('dryer batch plan caps one operating window at throughput x hours', () => {
    expect(PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR).toBe(500);
    const dryer = { capacityBuPerHour: 500, fuelLitresPerBu: 0.02 };
    const within = planDryerBatch(1_000, 20, 15, dryer, 10);
    expect(within).toMatchObject({
      requestedBu: 1_000,
      acceptedBu: 1_000,
      overflowBu: 0,
    });
    const over = planDryerBatch(10_000, 20, 15, dryer, 10);
    expect(over).toMatchObject({
      requestedBu: 10_000,
      acceptedBu: 5_000,
      overflowBu: 5_000,
    });
    expect(over.dryingHours).toBe(10);
    expect(over.fuelLitres).toBe(5_000 * 5 * 0.02);
    expect(() =>
      planDryerBatch(
        100,
        20,
        15,
        { capacityBuPerHour: 0, fuelLitresPerBu: 0 },
        10,
      ),
    ).toThrow(RangeError);
    expect(() => planDryerBatch(100, 20, 15, dryer, -1)).toThrow(RangeError);
  });

  test('storageDecayBu delegates to the storage-logistics decay', () => {
    for (const [quantity, days, rate, prep] of [
      [1_000, 10, 0.01, 1],
      [1_000, 10, 0.01, 0.6],
      [501, 1, 0.001, 1],
      [0, 5, 0.01, 1],
    ] as const) {
      expect(storageDecayBu(quantity, days, rate, prep)).toBe(
        grainQualityDecayBu(quantity, days, rate, prep),
      );
    }
    expect(storageDecayBu(1_000, 10, 0.01)).toBe(
      grainQualityDecayBu(1_000, 10, 0.01),
    );
    expect(() => storageDecayBu(100, 2, 0.01, -1)).toThrow(RangeError);
  });

  test('a staged wet lot is priced by wet holding, not open air', () => {
    const lot = {
      id: 'L-WET',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 500_000,
      moisturePct: 19,
      wetHoldingHours: 12,
      wetHoldingLimitHours: 72,
    };
    const staged = grainNightShrinkLoss({
      lot,
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: true,
    });
    const binned = grainNightShrinkLoss({
      lot,
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
    });
    expect(staged.loss).toBe(binned.loss);
    expect(staged.loss).toBe(wetBinSpoilageBu(1_000, 12, 0.001, 1));
    const { wetHoldingLimitHours: _limit, ...unclocked } = lot;
    expect(staged.loss).toBeGreaterThan(
      grainNightShrinkLoss({
        lot: unclocked,
        prepMultiplier: 1,
        moistureSpreadPct: 0,
        stagedOutdoor: true,
      }).loss,
    );
  });

  test('bin entry gate requires oxygen, sound grain, harness and observer', () => {
    expect(binEntryAllowed(20.5, false, true, true)).toEqual({
      allowed: true,
      reasons: [],
    });
    const denied = binEntryAllowed(18, true, false, false);
    expect(denied.allowed).toBe(false);
    expect(denied.reasons).toContain('oxygen below 19.5%');
    expect(denied.reasons).toContain(
      'crusted or bridged grain must be broken externally',
    );
    expect(denied.reasons).toContain('safety harness required');
    expect(denied.reasons).toContain('standby observer required');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR).not.toBeAny();
expectTypeOf(binEntryAllowed).not.toBeAny();
expectTypeOf(dryingCostCents).not.toBeAny();
expectTypeOf(estimateDrying).not.toBeAny();
expectTypeOf(grainQualityDecayBu).not.toBeAny();
expectTypeOf(planDryerBatch).not.toBeAny();
expectTypeOf(safeStorageMoisture).not.toBeAny();
expectTypeOf(storageDecayBu).not.toBeAny();
expectTypeOf(wetBinSpoilageBu).not.toBeAny();
