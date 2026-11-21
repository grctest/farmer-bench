/** Lender, insurance, contracts, compliance, farm programs and cooperative equity and patronage. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { filingPenaltyCents } from '../../../src/farmbench/engine/compliance.ts';
import { coopEquityValueCents } from '../../../src/farmbench/engine/coop.ts';
import { fsaPaymentCents } from '../../../src/farmbench/engine/fsa.ts';
import {
  borrowingBaseCents,
  covenantBreached,
} from '../../../src/farmbench/engine/lender.ts';
import {
  coinsurancePayoutCents,
  nonCropPremiumCents,
} from '../../../src/farmbench/engine/non-crop-insurance.ts';
import {
  contaminationDowngrade,
  contractSettlementCents,
} from '../../../src/farmbench/engine/specialty-contracts.ts';

// @lat: [[unit-engine#Engine unit tests#extended-systems finance advanced]]
describe('extended-systems finance advanced', () => {
  test('lender, insurance, contracts, compliance, fsa, coop', () => {
    expect(borrowingBaseCents(1000, 500, 0.2)).toBe(1200);
    expect(covenantBreached(1000, 100, 8)).toBe(true);
    expect(nonCropPremiumCents(10000, 0.05)).toBe(500);
    expect(coinsurancePayoutCents(1000, 800, 1000)).toBe(800);
    expect(contractSettlementCents(10, 500, 100)).toBe(4900);
    expect(contaminationDowngrade('grade_1', true)).toBe('grade_1_downgraded');
    expect(filingPenaltyCents(3, 100, 500)).toBe(300);
    expect(fsaPaymentCents(20, 1000, true)).toBe(20000);
    expect(coopEquityValueCents(1000, 0.2)).toBe(800);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(borrowingBaseCents).not.toBeAny();
expectTypeOf(coinsurancePayoutCents).not.toBeAny();
expectTypeOf(contaminationDowngrade).not.toBeAny();
expectTypeOf(contractSettlementCents).not.toBeAny();
expectTypeOf(coopEquityValueCents).not.toBeAny();
expectTypeOf(covenantBreached).not.toBeAny();
expectTypeOf(filingPenaltyCents).not.toBeAny();
expectTypeOf(fsaPaymentCents).not.toBeAny();
expectTypeOf(nonCropPremiumCents).not.toBeAny();
