/** Lease rights, supplier disruption, payment terms and unpriced owner labour. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  supplierConstrainedQuantity,
  supplierQuotedUnitPriceCents,
  supplierRequiresCashOnDelivery,
} from '../../../src/farmbench/engine/input-market.ts';
import {
  OWNER_LABOR_COST_CENTS_PER_HOUR,
  ownerLaborCostCents,
  ownerWorkOutcome,
} from '../../../src/farmbench/engine/labor.ts';
import {
  createLeaseAgreement,
  LEASE_TERM_END_DAY,
  LEASE_TERM_START_DAY,
  leaseNoticeSchedule,
  leaseRentDueToday,
  leaseRightsForTerm,
  remainingContractedLeaseRentCents,
} from '../../../src/farmbench/engine/lease-engine.ts';

// @lat: [[unit-engine#Engine unit tests#recurring lease rights and contracted rent]]
describe('recurring lease rights and contracted rent', () => {
  test('timely notice ends continuation without removing contracted rights', () => {
    const lease = createLeaseAgreement({
      leaseId: 'L-1',
      acres: 40,
      annualRentCentsPerAcre: 22500,
    });
    const timely = leaseRightsForTerm(lease, 0, 180);
    expect(timely).toMatchObject({
      yearIndex: 0,
      startDay: LEASE_TERM_START_DAY,
      endDay: LEASE_TERM_END_DAY,
      possessionThroughTerm: true,
      continuesNextTerm: false,
    });
    const missed = leaseRightsForTerm(lease, 1, null);
    expect(missed.continuesNextTerm).toBe(true);
    expect(leaseNoticeSchedule(3)).toEqual([185, 185, 185]);
  });

  test('rent due and remaining balances stay within the current contract', () => {
    const lease = createLeaseAgreement({
      leaseId: 'L-1',
      acres: 40,
      annualRentCentsPerAcre: 22500,
    });
    expect(leaseRentDueToday(lease, 1)).toBe(450000);
    expect(leaseRentDueToday(lease, 215)).toBe(450000);
    expect(leaseRentDueToday(lease, 100)).toBe(0);
    expect(remainingContractedLeaseRentCents(lease, 100, [false, false])).toBe(
      900000,
    );
    expect(remainingContractedLeaseRentCents(lease, 220, [true, false])).toBe(
      450000,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#supplier disruption and payment terms]]
describe('supplier disruption and payment terms', () => {
  test('quotes combine index and shock multipliers', () => {
    expect(supplierQuotedUnitPriceCents(1000, 110, false, 0)).toBe(1100);
    expect(supplierQuotedUnitPriceCents(1000, 110, true, 10)).toBe(1210);
    expect(() => supplierQuotedUnitPriceCents(1000, 0, false, 0)).toThrow(
      RangeError,
    );
  });

  test('disruption reduces fulfilled quantity below physical stock', () => {
    expect(supplierConstrainedQuantity(10, 12, 100)).toBe(10);
    expect(supplierConstrainedQuantity(10, 12, 50)).toBe(5);
    expect(supplierConstrainedQuantity(0, 4, 100)).toBe(0);
  });

  test('cash-on-delivery follows the published rating floor', () => {
    expect(supplierRequiresCashOnDelivery('A', 'C')).toBe(false);
    expect(supplierRequiresCashOnDelivery('B', 'C')).toBe(false);
    expect(supplierRequiresCashOnDelivery('C', 'C')).toBe(true);
    expect(supplierRequiresCashOnDelivery('D', 'C')).toBe(true);
    expect(supplierRequiresCashOnDelivery('D', null)).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#owner labour remains unpriced]]
describe('owner labour remains unpriced', () => {
  test('owner hours post no ledger cost and never terminate the owner', () => {
    expect(OWNER_LABOR_COST_CENTS_PER_HOUR).toBe(0);
    expect(ownerLaborCostCents(12)).toBe(0);
    expect(ownerWorkOutcome(12)).toEqual({
      hoursWorked: 12,
      costCents: 0,
      retired: false,
      deceased: false,
    });
    expect(() => ownerLaborCostCents(-1)).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(LEASE_TERM_END_DAY).not.toBeAny();
expectTypeOf(LEASE_TERM_START_DAY).not.toBeAny();
expectTypeOf(OWNER_LABOR_COST_CENTS_PER_HOUR).not.toBeAny();
expectTypeOf(createLeaseAgreement).not.toBeAny();
expectTypeOf(leaseNoticeSchedule).not.toBeAny();
expectTypeOf(leaseRentDueToday).not.toBeAny();
expectTypeOf(leaseRightsForTerm).not.toBeAny();
expectTypeOf(ownerLaborCostCents).not.toBeAny();
expectTypeOf(ownerWorkOutcome).not.toBeAny();
expectTypeOf(remainingContractedLeaseRentCents).not.toBeAny();
expectTypeOf(supplierConstrainedQuantity).not.toBeAny();
expectTypeOf(supplierQuotedUnitPriceCents).not.toBeAny();
expectTypeOf(supplierRequiresCashOnDelivery).not.toBeAny();
