/** Field-operation physics. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  fuelLitres,
  planOperation,
  progressAcres,
  wearHours,
} from '../../../src/farmbench/engine/physics.ts';

const field = { acres: 160, widthM: 402.3, lengthM: 1_610 };

// @lat: [[unit-engine#Engine unit tests#field-operation physics]]
describe('field-operation physics', () => {
  test('matches the canonical reference examples', () => {
    const planter6 = planOperation(field, {
      implementWidthM: 6,
      speedKmh: 6,
      baseEfficiency: 0.8,
    });
    expect(planter6.areaRateHaH).toBeCloseTo(2.88, 6);
    expect(planter6.areaRateAcH).toBeCloseTo(7.12, 2);
    expect(planter6.timeHours).toBeCloseTo(22.48, 2);

    const planter12 = planOperation(field, {
      implementWidthM: 12,
      speedKmh: 6,
      baseEfficiency: 0.8,
    });
    expect(planter12.areaRateHaH).toBeCloseTo(5.76, 6);
    expect(planter12.timeHours).toBeCloseTo(11.24, 2);

    const chisel12 = planOperation(field, {
      implementWidthM: 12,
      speedKmh: 8,
      baseEfficiency: 0.75,
    });
    expect(chisel12.areaRateHaH).toBeCloseTo(7.2, 6);
    expect(chisel12.timeHours).toBeCloseTo(8.99, 2);
  });

  test('counts one-way passes and applies night efficiency', () => {
    const day = planOperation(field, {
      implementWidthM: 6,
      speedKmh: 6,
      baseEfficiency: 0.8,
    });
    const night = planOperation(field, {
      implementWidthM: 6,
      speedKmh: 6,
      baseEfficiency: 0.8,
      night: true,
    });
    expect(day.passes).toBe(68);
    expect(night.fieldEfficiency).toBeCloseTo(0.68, 6);
    expect(night.timeHours).toBeGreaterThan(day.timeHours);
  });

  test('derives fuel, wear, and progress', () => {
    const plan = planOperation(field, {
      implementWidthM: 12,
      speedKmh: 8,
      baseEfficiency: 0.75,
    });
    expect(fuelLitres(plan, 20, 1.2)).toBeCloseTo(215.83, 1);
    expect(wearHours(plan, 1)).toBeCloseTo(plan.timeHours, 6);
    expect(progressAcres(plan, 2, 160)).toBeCloseTo(
      Math.min(160, 2 * plan.areaRateAcH),
      6,
    );
  });

  test('rejects non-finite or negative fuel and wear inputs', () => {
    const plan = planOperation(field, {
      implementWidthM: 12,
      speedKmh: 8,
      baseEfficiency: 0.75,
    });

    expect(() => fuelLitres(plan, Number.NaN)).toThrow(
      'fuel time, rate, and load factor must be non-negative finite numbers',
    );
    expect(() =>
      fuelLitres({ ...plan, timeHours: Number.POSITIVE_INFINITY }, 20),
    ).toThrow(
      'fuel time, rate, and load factor must be non-negative finite numbers',
    );
    expect(() => wearHours(plan, Number.NaN)).toThrow(
      'time and wear factor must be non-negative finite numbers',
    );
    expect(() => wearHours({ ...plan, timeHours: -1 })).toThrow(
      'time and wear factor must be non-negative finite numbers',
    );
  });

  test('rejects invalid planning and progress inputs', () => {
    const operation = {
      implementWidthM: 12,
      speedKmh: 8,
      baseEfficiency: 0.75,
    };
    const plan = planOperation(field, operation);

    expect(() =>
      planOperation({ ...field, acres: Number.NaN }, operation),
    ).toThrow('field and operation geometry must be finite and positive');
    expect(() =>
      planOperation(field, {
        ...operation,
        shapeFactor: Number.POSITIVE_INFINITY,
      }),
    ).toThrow('field and operation geometry must be finite and positive');
    expect(() =>
      planOperation(field, { ...operation, headlandTurnLengthKm: -1 }),
    ).toThrow('field and operation geometry must be finite and positive');
    expect(() => progressAcres(plan, Number.NaN, field.acres)).toThrow(
      'hours must be non-negative and acres and area rate must be finite and positive',
    );
    expect(() =>
      progressAcres(
        { ...plan, areaRateAcH: Number.POSITIVE_INFINITY },
        1,
        field.acres,
      ),
    ).toThrow(
      'hours must be non-negative and acres and area rate must be finite and positive',
    );
  });

  test('rejects fuel and wear calculations that overflow', () => {
    const plan = planOperation(field, {
      implementWidthM: 12,
      speedKmh: 8,
      baseEfficiency: 0.75,
    });
    const extremePlan = { ...plan, timeHours: Number.MAX_VALUE };

    expect(() => fuelLitres(extremePlan, 2)).toThrow(
      'calculated fuel must be finite',
    );
    expect(() => wearHours(extremePlan, 2)).toThrow(
      'calculated wear hours must be finite',
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(fuelLitres).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(progressAcres).not.toBeAny();
expectTypeOf(wearHours).not.toBeAny();
