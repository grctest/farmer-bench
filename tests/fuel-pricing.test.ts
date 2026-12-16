/** Fuel price floor, explicit tank overfill, and the burn-path reserve. */
import { describe, expect, test } from 'bun:test';
import {
  DIESEL_PRICE_CENTS_PER_L,
  fuelDeliveryCostCents,
} from '../src/farmbench/engine/fuel-pricing.ts';
import {
  FUEL_TANK_RESERVE_L,
  fuelBurnAgainstReserve,
  refuelTank,
  TANK_OVERFILL_CODE,
} from '../src/farmbench/engine/machinery.ts';

// @lat: [[unit-root#Top-level tests#fuel-pricing]]
describe('fuel delivery price floor', () => {
  test('the default quote stays above the floor after fee and bulk tier', () => {
    expect(fuelDeliveryCostCents(1000)).toBe(128_250);
    expect(fuelDeliveryCostCents(1000) / 1000).toBeGreaterThan(
      DIESEL_PRICE_CENTS_PER_L,
    );
  });

  test('a sub-floor caller price is clamped to the published floor', () => {
    expect(fuelDeliveryCostCents(1000, 50)).toBe(
      fuelDeliveryCostCents(1000, DIESEL_PRICE_CENTS_PER_L),
    );
    expect(fuelDeliveryCostCents(500, 0)).toBe(66_150);
    expect(fuelDeliveryCostCents(100, 10)).toBe(13_500);
  });

  test('an above-floor quote is honoured and invalid prices still refuse', () => {
    expect(fuelDeliveryCostCents(1000, 240)).toBe(242_250);
    expect(() => fuelDeliveryCostCents(10, -1)).toThrow(RangeError);
    expect(() => fuelDeliveryCostCents(10, Number.NaN)).toThrow(RangeError);
  });
});

describe('explicit tank overfill result', () => {
  test('the plain helper keeps its bounded numeric clamp', () => {
    expect(refuelTank(90, 20, 100)).toBe(100);
    expect(refuelTank(90, 20, 100, false)).toBe(100);
  });

  test('the detailed helper reports an overfill instead of silently clamping', () => {
    expect(TANK_OVERFILL_CODE).toBe('TANK_OVERFILL');
    expect(refuelTank(90, 20, 100, true)).toEqual({
      ok: false,
      code: TANK_OVERFILL_CODE,
      litres: 100,
      overflowL: 10,
    });
  });

  test('a fill within capacity is reported as a bounded success', () => {
    expect(refuelTank(90, 5, 100, true)).toEqual({
      ok: true,
      litres: 95,
      overflowL: 0,
    });
  });
});

describe('reserve is a burn-path invariant', () => {
  test('work burn never draws the tank below the reserve floor', () => {
    const draw = fuelBurnAgainstReserve(20, 30);
    expect(draw.appliedBurnL).toBe(15);
    expect(draw.tankAfterL).toBe(FUEL_TANK_RESERVE_L);
    expect(draw.dry).toBe(true);
  });

  test('a post-burn refill restores litres without exceeding capacity', () => {
    const draw = fuelBurnAgainstReserve(20, 30);
    expect(refuelTank(draw.tankAfterL, 30, 100, true)).toEqual({
      ok: true,
      litres: 35,
      overflowL: 0,
    });
  });
});
