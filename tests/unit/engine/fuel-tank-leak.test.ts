/** A sub-litre tank weep is priced, never rounded away. */
import { describe, expect, test } from 'bun:test';
import {
  fuelTankLeakSettlement,
  tankLeakLossLitres,
} from '../../../src/farmbench/engine/fuel-pricing.ts';

// @lat: [[unit-engine#Engine unit tests#fuel tank leak litres]]
describe('fuel tank leak', () => {
  test('a sub-litre weep is not dropped', () => {
    expect(tankLeakLossLitres(39.9)).toBe(1);
    expect(fuelTankLeakSettlement(39.9)).toMatchObject({
      litresLost: 1,
      containmentCents: 850,
      cleanupCents: 1_200,
      restoredLitres: 1,
    });
    expect(tankLeakLossLitres(40)).toBe(0);
    expect(tankLeakLossLitres(0)).toBe(80);
  });
});
