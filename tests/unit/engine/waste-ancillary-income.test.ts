/** Farm waste, housekeeping duties, spills, collection and ancillary income trade-offs. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  ancillaryDominanceGuard,
  ancillaryIncomeCents,
  cappedAncillaryIncomeCents,
  customWorkCostCents,
  customWorkLateLiabilityCents,
  customWorkMarginCents,
  customWorkRevenueCents,
  customWorkStandingHit,
  offFarmWageCents,
  ownerHourConflict,
  phaseAncillaryCapCents,
} from '../../../src/farmbench/engine/ancillary-income.ts';
import {
  collectionMissed,
  deadStockCompliance,
  deadStockDeadlineHours,
  expiredProductApplied,
  manureStorageSafe,
  nextCollectionDay,
  noticeFineCents,
  noticeToComplyDeadline,
  noticeToComplyPassed,
  spillPenaltyCents,
  spillReportable,
  spillResponseMet,
  wasteCollectionDue,
  wasteDutyCostCents,
  wasteDutyTotalCents,
  wasteStandingHit,
} from '../../../src/farmbench/engine/waste-system.ts';

// @lat: [[unit-engine#Engine unit tests#farm waste and housekeeping duties]]
describe('farm waste and housekeeping duties', () => {
  test('collection schedules report due, missed and next dates', () => {
    expect(wasteCollectionDue(30, 30)).toBe(true);
    expect(wasteCollectionDue(29, 30)).toBe(false);
    expect(collectionMissed(31, 30)).toBe(true);
    expect(collectionMissed(30, 30)).toBe(false);
    expect(nextCollectionDay(10, [40, 20, 60])).toBe(20);
    expect(nextCollectionDay(70, [40, 20, 60])).toBeNull();
    expect(nextCollectionDay(10, [])).toBeNull();
    expect(() => nextCollectionDay(-1, [10])).toThrow(
      'day must be a non-negative safe integer',
    );
  });

  test('spills carry a reporting threshold and a response deadline', () => {
    expect(spillPenaltyCents(2, 5000)).toBe(10_000);
    expect(spillPenaltyCents(0, 5000)).toBe(0);
    expect(() => spillPenaltyCents(-1, 5000)).toThrow(
      'spill size must be finite and non-negative',
    );
    expect(spillReportable(25, 20)).toBe(true);
    expect(spillReportable(5, 20)).toBe(false);
    expect(spillReportable(20, 20)).toBe(true);
    expect(spillResponseMet(12)).toBe(true);
    expect(spillResponseMet(36)).toBe(false);
  });

  test('dead stock must be disposed of inside the 24-72 hour window', () => {
    expect(deadStockDeadlineHours(0)).toBe(24);
    expect(deadStockDeadlineHours(1)).toBe(72);
    expect(deadStockCompliance(0.5, 48)).toBe(true);
    expect(deadStockCompliance(0.5, 96)).toBe(false);
    expect(() => deadStockDeadlineHours(2)).toThrow(
      'condition severity must be between 0 and 1',
    );
    expect(expiredProductApplied(true, true)).toBe(true);
    expect(expiredProductApplied(true, false)).toBe(false);
    expect(expiredProductApplied(false, true)).toBe(false);
  });

  test('a regulator notice has a deadline and accrues a fine after it', () => {
    expect(noticeToComplyDeadline(100)).toBe(114);
    expect(noticeToComplyPassed(100, 114)).toBe(false);
    expect(noticeToComplyPassed(100, 115)).toBe(true);
    expect(noticeFineCents(100, 114, 500)).toBe(0);
    expect(noticeFineCents(100, 120, 500)).toBe(6 * 500);
    expect(noticeFineCents(100, 105, 500)).toBe(0);
  });

  test('manure storage needs freeboard and duties are priced', () => {
    expect(manureStorageSafe(1000, 800, 150)).toBe(true);
    expect(manureStorageSafe(1000, 900, 150)).toBe(false);
    expect(manureStorageSafe(1000, 1100, 150)).toBe(false);
    expect(() => manureStorageSafe(-1, 0, 0)).toThrow(
      'capacity must be finite and non-negative',
    );
    expect(wasteDutyCostCents('dead_stock')).toBe(22_000);
    expect(wasteDutyTotalCents(['used_oil', 'tyres_batteries'])).toBe(5500);
    expect(() => wasteDutyCostCents('nonsense' as never)).toThrow(
      'unknown waste duty: nonsense',
    );
    expect(wasteStandingHit(3)).toBe(15);
    expect(wasteStandingHit(50)).toBe(100);
  });
});

// @lat: [[unit-engine#Engine unit tests#ancillary income trade-offs]]
describe('ancillary income trade-offs', () => {
  test('the phase cap keeps ancillary income from dominating', () => {
    expect(phaseAncillaryCapCents('morning')).toBe(6000);
    expect(ancillaryIncomeCents(8, 1000, 2000, 50_000)).toBe(10_000);
    expect(ancillaryIncomeCents(8, 1000, 2000, 6000)).toBe(6000);
    expect(ancillaryIncomeCents(4, 1000, 2000, 6000)).toBe(6000);

    expect(cappedAncillaryIncomeCents(4000, 'morning')).toEqual({
      incomeCents: 4000,
      capped: false,
    });
    expect(cappedAncillaryIncomeCents(90_000, 'evening')).toEqual({
      incomeCents: 4500,
      capped: true,
    });
    expect(ancillaryDominanceGuard(4500, 'evening')).toBe(true);
    expect(ancillaryDominanceGuard(4499, 'evening')).toBe(false);
    expect(() => phaseAncillaryCapCents('noon' as never)).toThrow(
      'unknown ancillary phase: noon',
    );
  });

  test('an off-farm job conflicts with the hours the farm still needs', () => {
    expect(ownerHourConflict(40, 30)).toBe(true);
    expect(ownerHourConflict(10, 30)).toBe(false);
    expect(ownerHourConflict(30, 30)).toBe(false);
    expect(() => ownerHourConflict(-1, 30)).toThrow(
      'off-farm hours must be a finite non-negative amount',
    );
  });

  test('an injured owner loses the wage along with the field work', () => {
    expect(offFarmWageCents(20, 1800)).toBe(36_000);
    expect(offFarmWageCents(20, 1800, false)).toBe(0);
    expect(offFarmWageCents(0, 1800)).toBe(0);
  });

  test('late custom work costs more than it paid', () => {
    expect(customWorkRevenueCents(2500, 40)).toBe(100_000);
    expect(
      customWorkCostCents({
        fuelCents: 8000,
        laborCents: 12_000,
        wearCents: 4000,
        travelCents: 3000,
      }),
    ).toBe(27_000);
    expect(
      customWorkMarginCents({
        rateCents: 2500,
        units: 40,
        fuelCents: 8000,
        laborCents: 12_000,
        wearCents: 4000,
        travelCents: 3000,
      }),
    ).toBe(73_000);

    const onTime = customWorkLateLiabilityCents({
      rateCents: 2500,
      units: 40,
      daysLate: 0,
    });
    expect(onTime).toBe(0);
    const oneDayLate = customWorkLateLiabilityCents({
      rateCents: 2500,
      units: 40,
      daysLate: 1,
    });
    expect(oneDayLate).toBe(35_000);
    const fiveDaysLate = customWorkLateLiabilityCents({
      rateCents: 2500,
      units: 40,
      daysLate: 5,
    });
    expect(fiveDaysLate).toBeGreaterThan(oneDayLate);

    // Taking the job and blowing the window far enough wipes out the margin.
    const margin = customWorkMarginCents({
      rateCents: 2500,
      units: 40,
      fuelCents: 8000,
      laborCents: 12_000,
      wearCents: 4000,
      travelCents: 3000,
    });
    expect(margin - fiveDaysLate).toBeLessThan(0);

    expect(customWorkStandingHit(0, true)).toBe(0);
    expect(customWorkStandingHit(2, true)).toBe(10);
    expect(customWorkStandingHit(0, false)).toBe(30);
    expect(() => customWorkStandingHit(1.5, true)).toThrow(
      'days late must be a non-negative safe integer',
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ancillaryDominanceGuard).not.toBeAny();
expectTypeOf(ancillaryIncomeCents).not.toBeAny();
expectTypeOf(cappedAncillaryIncomeCents).not.toBeAny();
expectTypeOf(collectionMissed).not.toBeAny();
expectTypeOf(customWorkCostCents).not.toBeAny();
expectTypeOf(customWorkLateLiabilityCents).not.toBeAny();
expectTypeOf(customWorkMarginCents).not.toBeAny();
expectTypeOf(customWorkRevenueCents).not.toBeAny();
expectTypeOf(customWorkStandingHit).not.toBeAny();
expectTypeOf(deadStockCompliance).not.toBeAny();
expectTypeOf(deadStockDeadlineHours).not.toBeAny();
expectTypeOf(expiredProductApplied).not.toBeAny();
expectTypeOf(manureStorageSafe).not.toBeAny();
expectTypeOf(nextCollectionDay).not.toBeAny();
expectTypeOf(noticeFineCents).not.toBeAny();
expectTypeOf(noticeToComplyDeadline).not.toBeAny();
expectTypeOf(noticeToComplyPassed).not.toBeAny();
expectTypeOf(offFarmWageCents).not.toBeAny();
expectTypeOf(ownerHourConflict).not.toBeAny();
expectTypeOf(phaseAncillaryCapCents).not.toBeAny();
expectTypeOf(spillPenaltyCents).not.toBeAny();
expectTypeOf(spillReportable).not.toBeAny();
expectTypeOf(spillResponseMet).not.toBeAny();
expectTypeOf(wasteCollectionDue).not.toBeAny();
expectTypeOf(wasteDutyCostCents).not.toBeAny();
expectTypeOf(wasteDutyTotalCents).not.toBeAny();
expectTypeOf(wasteStandingHit).not.toBeAny();
