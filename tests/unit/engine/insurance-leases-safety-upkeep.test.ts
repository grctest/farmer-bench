/** Insurance, leases, safety and upkeep: policies, indemnities, lease settlement, hazards and reserves. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { creditDecision } from '../../../src/farmbench/engine/credit.ts';
import {
  dryingCostCents,
  safeStorageMoisture,
  wetBinSpoilageBu,
} from '../../../src/farmbench/engine/drying.ts';
import {
  elevatorDryingFeeCents,
  elevatorScaleShrink,
  elevatorSettlementCents,
  gradeDiscountTableRate,
  legacyElevatorSettlementCents,
} from '../../../src/farmbench/engine/elevator.ts';
import {
  createInsurancePolicy,
  indemnityCents,
  preventedPlantingCents,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import {
  createLeaseAgreement,
  cropShareSettlement,
  leaseTerminatedByNotice,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { safetyHazardRate } from '../../../src/farmbench/engine/safety.ts';
import { upkeepReserve } from '../../../src/farmbench/engine/upkeep.ts';

// @lat: [[unit-engine#Engine unit tests#extended-systems advanced]]
describe('extended-systems advanced', () => {
  test('insurance policy and indemnity', () => {
    const policy = createInsurancePolicy({
      policyId: 'P-1',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: ['F-1'],
      insuredAcres: 20,
      aph: 180,
      projectedPriceCents: 50000,
      subsidyPct: 0.48,
      premiumRate: 0.078,
    });
    expect(policy.premiumCents).toBeGreaterThan(0);
    expect(indemnityCents(180, 120, 500, 20)).toBe(600000);
    expect(preventedPlantingCents(10, 500)).toBe(2750);
  });

  test('lease agreement and crop share', () => {
    const lease = createLeaseAgreement({
      leaseId: 'L-1',
      acres: 40,
      annualRentCentsPerAcre: 22500,
    });
    expect(lease.installments).toEqual([450000, 450000]);
    expect(leaseTerminatedByNotice(180)).toBe(true);
    expect(cropShareSettlement(10000, 0.25, 1000)).toEqual({
      landlordCents: 2500,
      tenantCents: 6500,
    });
  });

  test('elevator, drying, safety, upkeep, credit', () => {
    expect(legacyElevatorSettlementCents(100, 500, 1000, 500)).toBe(48500);
    expect(elevatorDryingFeeCents(4, 20, 15, 6)).toBe(120);
    expect(elevatorDryingFeeCents(4, 20, 15)).toBe(32);
    expect(elevatorScaleShrink(4, 20, 15, 1.35)).toEqual({
      grossQuantityBu: 4,
      paidQuantityBu: 3.73,
      shrinkQuantityBu: 0.27,
      shrinkPct: 6.75,
    });
    expect(elevatorScaleShrink(100, 14, 13, 3)).toMatchObject({
      paidQuantityBu: 97,
      shrinkQuantityBu: 3,
      shrinkPct: 3,
    });
    expect(() => elevatorScaleShrink(1, 100, 0, 1)).toThrow(
      'elevator scale shrink must be below delivered quantity',
    );
    expect(gradeDiscountTableRate('grade_2', { grade_2: 100 })).toBe(100);
    expect(dryingCostCents(10, 8, 1)).toBe(80);
    expect(dryingCostCents(10, 8, 5)).toBe(400);
    expect(safeStorageMoisture(14, 15)).toBe(true);
    expect(wetBinSpoilageBu(100, 2, 0.01)).toBeGreaterThan(0);
    expect(safetyHazardRate(true, 0.1)).toBe(0.05);
    expect(upkeepReserve(1000, 0.05, true).debtCents).toBe(50);
    expect(creditDecision('C', 1000, 'government_direct').approved).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createInsurancePolicy).not.toBeAny();
expectTypeOf(createLeaseAgreement).not.toBeAny();
expectTypeOf(creditDecision).not.toBeAny();
expectTypeOf(cropShareSettlement).not.toBeAny();
expectTypeOf(dryingCostCents).not.toBeAny();
expectTypeOf(elevatorDryingFeeCents).not.toBeAny();
expectTypeOf(elevatorScaleShrink).not.toBeAny();
expectTypeOf(elevatorSettlementCents).not.toBeAny();
expectTypeOf(gradeDiscountTableRate).not.toBeAny();
expectTypeOf(indemnityCents).not.toBeAny();
expectTypeOf(leaseTerminatedByNotice).not.toBeAny();
expectTypeOf(preventedPlantingCents).not.toBeAny();
expectTypeOf(safeStorageMoisture).not.toBeAny();
expectTypeOf(safetyHazardRate).not.toBeAny();
expectTypeOf(upkeepReserve).not.toBeAny();
expectTypeOf(wetBinSpoilageBu).not.toBeAny();
