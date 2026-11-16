/** Operational rule helpers. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  autoResumeAllowed,
  forcedTreatmentCondemnsLot,
  forceMajeureGranted,
  transactionRoundTripLossCents,
  wasteCollectionDue,
  workOrderResumePriority,
} from '../../../src/farmbench/engine/operational-rule-helpers.ts';

// @lat: [[unit-engine#Engine unit tests#operational rule helpers]]
describe('operational rule helpers', () => {
  test('helpers', () => {
    expect(workOrderResumePriority([1, 3, 2])).toBe(3);
    expect(autoResumeAllowed('weather', true)).toBe(true);
    expect(autoResumeAllowed('operator', true)).toBe(false);
    expect(transactionRoundTripLossCents(100, 90, 5)).toBe(15);
    expect(forceMajeureGranted(5, 5, true)).toBe(true);
    expect(forceMajeureGranted(5, 5, false)).toBe(false);
    expect(forcedTreatmentCondemnsLot(true)).toBe(true);
    expect(wasteCollectionDue(2, 3)).toBe(false);
    expect(wasteCollectionDue(3, 3)).toBe(true);
    expect(wasteCollectionDue(4, 3)).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(autoResumeAllowed).not.toBeAny();
expectTypeOf(forceMajeureGranted).not.toBeAny();
expectTypeOf(forcedTreatmentCondemnsLot).not.toBeAny();
expectTypeOf(transactionRoundTripLossCents).not.toBeAny();
expectTypeOf(wasteCollectionDue).not.toBeAny();
expectTypeOf(workOrderResumePriority).not.toBeAny();
