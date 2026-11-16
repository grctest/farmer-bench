/** Tax. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  fundsExhausted,
  programApproved,
} from '../../../src/farmbench/engine/programs.ts';
import {
  estimatedTaxDue,
  taxableIncome,
  underpaymentPenalty,
} from '../../../src/farmbench/engine/tax.ts';

// @lat: [[unit-engine#Engine unit tests#tax]]
describe('tax', () => {
  test('taxable income and estimated tax', () => {
    expect(
      taxableIncome({
        incomeCents: 1000,
        deductionsCents: 300,
        estimatedPaymentsCents: 0,
      }),
    ).toBe(700);
    expect(
      estimatedTaxDue(
        { incomeCents: 1000, deductionsCents: 300, estimatedPaymentsCents: 0 },
        2000,
      ),
    ).toBe(140);
  });

  test('underpayment penalty', () => {
    expect(underpaymentPenalty(100, 60, 500)).toBe(2);
  });
});

// @lat: [[unit-engine#Engine unit tests#programs]]
describe('programs', () => {
  test('approval requires eligibility, funds, and no stacking conflict', () => {
    expect(
      programApproved({
        programId: 'p',
        eligible: true,
        fundsRemainingPct: 10,
        stackingConflict: false,
      }),
    ).toBe(true);
    expect(
      programApproved({
        programId: 'p',
        eligible: true,
        fundsRemainingPct: 0,
        stackingConflict: false,
      }),
    ).toBe(false);
  });

  test('funds exhausted', () => {
    expect(fundsExhausted(0)).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(estimatedTaxDue).not.toBeAny();
expectTypeOf(fundsExhausted).not.toBeAny();
expectTypeOf(programApproved).not.toBeAny();
expectTypeOf(taxableIncome).not.toBeAny();
expectTypeOf(underpaymentPenalty).not.toBeAny();
