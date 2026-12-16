/** Crop-insurance claim workflow: 72-hour notice, adjuster hold, documents. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  CROP_ADJUSTER_HOLD_DAYS,
  CROP_CLAIM_NOTICE_DAYS,
  createInsurancePolicy,
  cropClaimReadiness,
  reportCropLossNotice,
} from '../../../src/farmbench/engine/insurance-engine.ts';

// @lat: [[unit-engine#Engine unit tests#insurance-claims]]
function policy() {
  return createInsurancePolicy({
    policyId: 'POL-CLAIM',
    coverageLevel: 0.8,
    unitStructure: 'basic',
    fields: ['F-001'],
    insuredAcres: 40,
    aph: 180,
    projectedPriceCents: 460,
    subsidyPct: 0.48,
    premiumRate: 0.078,
    cropId: 'corn',
  });
}

describe('crop-insurance claim workflow', () => {
  test('timely documented reports clear the adjuster hold', () => {
    const reported = reportCropLossNotice(
      policy(),
      { lossDay: 300, reportedDay: 301, documentsComplete: true },
      0,
    );
    expect(reported.claimNoticeMet).toBe(true);
    expect(reported.adjusterHoldUntilDay).toBe(301 + CROP_ADJUSTER_HOLD_DAYS);
    expect(reported.claimDocumentsComplete).toBe(true);
    expect(cropClaimReadiness(reported, 0, 300).reason).toBe('adjuster_hold');
    expect(cropClaimReadiness(reported, 0, 308)).toEqual({
      ready: true,
      reason: 'ready',
    });
  });

  test('late reports, missing documents and missing claims block settlement', () => {
    const late = reportCropLossNotice(
      policy(),
      {
        lossDay: 300,
        reportedDay: 300 + CROP_CLAIM_NOTICE_DAYS + 1,
        documentsComplete: true,
      },
      0,
    );
    expect(cropClaimReadiness(late, 0, 365)).toEqual({
      ready: false,
      reason: 'late_notice',
    });

    const undocumented = reportCropLossNotice(
      policy(),
      { lossDay: 300, reportedDay: 301, documentsComplete: false },
      0,
    );
    expect(cropClaimReadiness(undocumented, 0, 365)).toEqual({
      ready: false,
      reason: 'missing_documents',
    });
    expect(cropClaimReadiness(policy(), 0, 365)).toEqual({
      ready: false,
      reason: 'no_claim',
    });
  });

  test('loss and report days are validated', () => {
    expect(() =>
      reportCropLossNotice(
        policy(),
        { lossDay: 0, reportedDay: 1, documentsComplete: true },
        0,
      ),
    ).toThrow(RangeError);
    expect(() =>
      reportCropLossNotice(
        policy(),
        { lossDay: 301, reportedDay: 300, documentsComplete: true },
        0,
      ),
    ).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CROP_ADJUSTER_HOLD_DAYS).not.toBeAny();
expectTypeOf(CROP_CLAIM_NOTICE_DAYS).not.toBeAny();
expectTypeOf(createInsurancePolicy).not.toBeAny();
expectTypeOf(cropClaimReadiness).not.toBeAny();
expectTypeOf(reportCropLossNotice).not.toBeAny();
