/** Equipment acquisition, market sale paths, storage logistics and machine calibration adjustments. */
import { describe, expect, test } from 'bun:test';
import {
  calibrationAdjustmentCents,
  uncalibratedRatePenalty,
} from '../../../src/farmbench/engine/calibration.ts';
import {
  contractorHireCents,
  leaseMachineCostCents,
} from '../../../src/farmbench/engine/equipment-acquisition.ts';
import {
  deferredPaymentDay,
  salePathSettlementCents,
} from '../../../src/farmbench/engine/market-sale-paths.ts';
import {
  elevatorQueueWaitMinutes,
  storageCapacityAvailable,
  truckLoads,
} from '../../../src/farmbench/engine/storage-logistics.ts';

describe('extended-systems additional systems', () => {
  test('equipment, market paths, storage, calibration', () => {
    expect(leaseMachineCostCents(1000, 3)).toBe(3000);
    expect(contractorHireCents(10, 50)).toBe(500);
    expect(salePathSettlementCents(10, 500, 25, 100)).toBe(5150);
    expect(deferredPaymentDay(10, 30)).toBe(40);
    expect(truckLoads(100, 30)).toBe(4);
    expect(elevatorQueueWaitMinutes(100, 50)).toBe(120);
    expect(storageCapacityAvailable(80, 100)).toBe(20);
    expect(calibrationAdjustmentCents(1000, 1.1)).toBe(1100);
    expect(uncalibratedRatePenalty(1000, 0.1)).toBe(100);
  });
});
