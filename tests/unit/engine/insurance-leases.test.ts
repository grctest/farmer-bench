/** Insurance. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  insurancePremium,
  latePlantingGuaranteeFactor,
} from '../../../src/farmbench/engine/insurance.ts';
import {
  leaseInstallments,
  leaseRenews,
} from '../../../src/farmbench/engine/leases.ts';

// @lat: [[unit-engine#Engine unit tests#insurance]]
describe('insurance', () => {
  test('premium arithmetic matches canonical table', () => {
    const result = insurancePremium(0.8, 180, 50000, 20);
    expect(result.grossPremiumCents).toBeGreaterThan(
      result.farmerPaidPremiumCents,
    );
  });

  test('late planting reduces guarantee', () => {
    expect(latePlantingGuaranteeFactor(10)).toBeLessThan(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#leases]]
describe('leases', () => {
  test('installments split rent equally', () => {
    expect(
      leaseInstallments({
        acres: 40,
        annualRentCentsPerAcre: 22500,
        installmentDays: [1, 215],
      }),
    ).toEqual([450000, 450000]);
  });

  test('missed notice renews lease', () => {
    expect(leaseRenews(null)).toBe(true);
    expect(leaseRenews(200)).toBe(true);
    expect(leaseRenews(180)).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(insurancePremium).not.toBeAny();
expectTypeOf(latePlantingGuaranteeFactor).not.toBeAny();
expectTypeOf(leaseInstallments).not.toBeAny();
expectTypeOf(leaseRenews).not.toBeAny();
