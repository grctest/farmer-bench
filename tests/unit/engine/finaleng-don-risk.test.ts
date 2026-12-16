/** Final engine acceptance: field DON risk composes with storage mould risk. */
import { describe, expect, test } from 'bun:test';
import {
  donAdjustedMycotoxinRisk,
  MALTING_DON_REJECT_RISK_PCT,
  maltingBarleyQuality,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  effectiveGradeForLot,
  mycotoxinRiskIndex,
} from '../../../src/farmbench/engine/drying.ts';

// @lat: [[unit-engine#Engine unit tests#finaleng audit-fix acceptance]]
describe('finaleng DON risk composition', () => {
  test('field risk is a floor that never inflates a clean lot', () => {
    expect(donAdjustedMycotoxinRisk(20, 80)).toBe(80);
    expect(donAdjustedMycotoxinRisk(80, 20)).toBe(80);
    expect(donAdjustedMycotoxinRisk(20, undefined)).toBe(20);
    expect(donAdjustedMycotoxinRisk(20, Number.NaN)).toBe(20);
    expect(donAdjustedMycotoxinRisk(30, -10)).toBe(30);
    expect(donAdjustedMycotoxinRisk(-5, 40)).toBe(40);
    expect(donAdjustedMycotoxinRisk(10, 200)).toBe(100);
    expect(() => donAdjustedMycotoxinRisk(Number.NaN, 20)).toThrow(RangeError);
  });

  test('the storage index carries a cool-bin field risk without a wet bin', () => {
    expect(mycotoxinRiskIndex(12, 15, 0, { donRiskPct: 75 })).toBe(75);
    expect(mycotoxinRiskIndex(12, 15, 0)).toBe(0);
    const wet = mycotoxinRiskIndex(20, 30, 48);
    expect(mycotoxinRiskIndex(20, 30, 48, { donRiskPct: 10 })).toBe(wet);
    expect(mycotoxinRiskIndex(15, 12, 1, { donRiskPct: 95 })).toBe(95);
  });

  test('a high DON lot is graded sample even without wet-holding hours', () => {
    const cleanLot = {
      productId: 'barley',
      grade: 'malting',
      moisturePct: 12,
      wetHoldingHours: 0,
      grainTemperatureC: 15,
    };
    expect(effectiveGradeForLot({ ...cleanLot, donRiskPct: 80 })).toBe(
      'sample',
    );
    expect(effectiveGradeForLot(cleanLot)).toBe('malting');
  });

  test('malting acceptance rejects DON at the published threshold', () => {
    const good = {
      proteinPct: 11,
      moisturePct: 12,
      germinationPct: 96,
      cumulativeQuality: 0.9,
    };
    expect(maltingBarleyQuality({ ...good, donRiskPct: 10 }).accepted).toBe(
      true,
    );
    expect(
      maltingBarleyQuality({
        ...good,
        donRiskPct: MALTING_DON_REJECT_RISK_PCT,
      }).accepted,
    ).toBe(false);
    expect(
      maltingBarleyQuality({ ...good, fusariumRejected: true }).accepted,
    ).toBe(false);
  });
});
