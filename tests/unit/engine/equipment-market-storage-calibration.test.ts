/** Equipment acquisition, market sale paths, storage logistics and machine calibration adjustments. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  calibrationAdjustmentCents,
  uncalibratedRatePenalty,
} from '../../../src/farmbench/engine/calibration.ts';
import {
  contractorHireCents,
  leaseMachineCostCents,
} from '../../../src/farmbench/engine/equipment-acquisition.ts';
import {
  elevatorQueueWaitMinutes,
  grainHaulLoads,
  haulLoads,
  moveGrainLot,
  storageCapacityAvailable,
  transferGrainLot,
  truckLoads,
} from '../../../src/farmbench/engine/storage-logistics.ts';

// @lat: [[unit-engine#Engine unit tests#extended-systems additional systems]]
describe('extended-systems additional systems', () => {
  // NOTE: salePathSettlementCents/deferredPaymentDay assertions removed with
  // the deleted functions (zero callers; grade math lives in
  // qualityAdjustedPriceCents/gradeDiscountCents, still covered elsewhere).
  test('equipment, market paths, storage, calibration', () => {
    expect(leaseMachineCostCents(1000, 3)).toBe(3000);
    expect(contractorHireCents(10, 50)).toBe(500);
    expect(truckLoads(100, 30)).toBe(4);
    expect(elevatorQueueWaitMinutes(100, 50)).toBe(120);
    expect(storageCapacityAvailable(80, 100)).toBe(20);
    expect(calibrationAdjustmentCents(1000, 1.1)).toBe(1100);
    expect(uncalibratedRatePenalty(1000, 0.1)).toBe(100);
  });

  test('haulLoads stays wired as the deprecated truck-load helper', () => {
    expect(haulLoads(100, 30)).toBe(truckLoads(100, 30));
    expect(grainHaulLoads(100, 30)).toBe(haulLoads(100, 30));
    expect(() => haulLoads(100, 0)).toThrow(RangeError);
    expect(() => haulLoads(-1, 30)).toThrow(RangeError);
  });

  test('transferGrainLot moves lots only when the destination has room', () => {
    const inventory = [
      {
        id: 'L-A',
        productId: 'corn',
        quantity: 400,
        unit: 'bu',
        valueCents: 200_000,
        storageStructureId: 'BIN-A',
      },
      {
        id: 'L-B',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 50_000,
        storageStructureId: 'BIN-B',
      },
    ];
    const same = transferGrainLot(inventory, 'L-A', 'BIN-A', 1_000);
    expect(same).toBe(inventory);
    const moved = transferGrainLot(inventory, 'L-A', 'BIN-B', 1_000);
    expect(moved.find((lot) => lot.id === 'L-A')?.storageStructureId).toBe(
      'BIN-B',
    );
    expect(moved.find((lot) => lot.id === 'L-B')?.storageStructureId).toBe(
      'BIN-B',
    );
    expect(() => transferGrainLot(inventory, 'L-A', 'BIN-B', 400)).toThrow(
      'destination structure lacks capacity',
    );
    expect(moveGrainLot).toBe(transferGrainLot);
    expect(() =>
      transferGrainLot(inventory, 'MISSING', 'BIN-B', 1_000),
    ).toThrow('inventory lot does not exist');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(calibrationAdjustmentCents).not.toBeAny();
expectTypeOf(contractorHireCents).not.toBeAny();
expectTypeOf(elevatorQueueWaitMinutes).not.toBeAny();
expectTypeOf(grainHaulLoads).not.toBeAny();
expectTypeOf(haulLoads).not.toBeAny();
expectTypeOf(leaseMachineCostCents).not.toBeAny();
expectTypeOf(moveGrainLot).not.toBeAny();
expectTypeOf(storageCapacityAvailable).not.toBeAny();
expectTypeOf(transferGrainLot).not.toBeAny();
expectTypeOf(truckLoads).not.toBeAny();
expectTypeOf(uncalibratedRatePenalty).not.toBeAny();
