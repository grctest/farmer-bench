import { describe, expect, test } from 'bun:test';
import {
  autoResumeAllowed,
  forcedTreatmentCondemnsLot,
  forceMajeureGranted,
  transactionRoundTripLossCents,
  wasteCollectionDue,
  workOrderResumePriority,
} from '../../../src/farmbench/engine/m7-remaining.ts';

describe('m7 remaining', () => {
  test('helpers', () => {
    expect(workOrderResumePriority([1, 3, 2])).toBe(3);
    expect(autoResumeAllowed('weather', true)).toBe(true);
    expect(autoResumeAllowed('operator', true)).toBe(false);
    expect(transactionRoundTripLossCents(100, 90, 5)).toBe(15);
    expect(forceMajeureGranted(5, 5, true)).toBe(true);
    expect(forceMajeureGranted(5, 5, false)).toBe(false);
    expect(forcedTreatmentCondemnsLot(true)).toBe(true);
    expect(wasteCollectionDue(3, 3)).toBe(true);
  });
});
