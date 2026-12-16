/** Final engine acceptance: the neutral grade-discount table is the only table. */
import { describe, expect, test } from 'bun:test';
import {
  canonicalGradeDiscountRate,
  CANONICAL_GRADE_DISCOUNTS as ELEVATOR_CANONICAL,
} from '../../../src/farmbench/engine/elevator.ts';
import {
  CANONICAL_GRADE_DISCOUNTS,
  DEFAULT_GRADE_DISCOUNT,
  GRADE_DISCOUNTS,
} from '../../../src/farmbench/engine/grade-discounts.ts';
import {
  gradeDiscountFromPriceCents,
  GRADE_DISCOUNTS as MARKET_GRADE_DISCOUNTS,
  qualityAdjustedPriceCents,
} from '../../../src/farmbench/engine/market-sale-paths.ts';

// @lat: [[unit-engine#Engine unit tests#finaleng audit-fix acceptance]]
describe('finaleng neutral grade-discount module', () => {
  test('every consumer forwards the exact canonical table object', () => {
    expect(CANONICAL_GRADE_DISCOUNTS).toBe(GRADE_DISCOUNTS);
    expect(ELEVATOR_CANONICAL).toBe(GRADE_DISCOUNTS);
    expect(MARKET_GRADE_DISCOUNTS).toBe(GRADE_DISCOUNTS);
    expect(DEFAULT_GRADE_DISCOUNT).toBe(0.05);
  });

  test('published grades carry their haircuts and unknown grades a safe floor', () => {
    expect(GRADE_DISCOUNTS['malting']).toBe(0);
    expect(GRADE_DISCOUNTS['A']).toBe(0);
    expect(GRADE_DISCOUNTS['US No. 2']).toBe(0.02);
    expect(GRADE_DISCOUNTS['feed']).toBe(0.12);
    expect(GRADE_DISCOUNTS['sprout_damaged']).toBe(0.25);
    expect(GRADE_DISCOUNTS['heat_damaged']).toBe(0.3);
    expect(canonicalGradeDiscountRate('unknown_grade')).toBe(
      DEFAULT_GRADE_DISCOUNT,
    );
  });

  test('settlement helpers price from the same table', () => {
    expect(gradeDiscountFromPriceCents('US No. 2', 1000, 10)).toBe(200);
    expect(gradeDiscountFromPriceCents('unknown_grade', 1000, 10)).toBe(500);
    expect(qualityAdjustedPriceCents(1000, 'US No. 2')).toBe(980);
    expect(qualityAdjustedPriceCents(1000, 'malting')).toBe(1000);
  });
});
