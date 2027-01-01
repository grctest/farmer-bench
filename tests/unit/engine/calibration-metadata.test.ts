/** A calibration metadata gap is a release blocker, not a counter nobody reads. */
import { describe, expect, test } from 'bun:test';
import {
  buildCalibrationReport,
  type CalibrationClaim,
} from '../../../src/farmbench/engine/calibration-registry.ts';

// @lat: [[unit-validity#Validity unit tests#calibration acceptance bands]]
const claim = (
  overrides: Partial<CalibrationClaim> = {},
): CalibrationClaim => ({
  id: 'seed.products[0].base_price',
  source: 'USDA NASS 2025',
  confidence: 'high',
  ...overrides,
});

describe('calibration metadata changes the decision', () => {
  test('a high-confidence claim without url/test metadata blocks release', () => {
    const blocked = buildCalibrationReport([claim()]);
    expect(
      blocked.blockers.some((blocker) => blocker.reason === 'missing-metadata'),
    ).toBe(true);
    expect(blocked.status).toBe('blocked');
    expect(blocked.metadataGaps.missingUrl).toBe(1);
  });

  test('complete metadata for the same claim is publishable', () => {
    const report = buildCalibrationReport([
      claim({ url: 'https://example.test/ref', testId: 'band-test-1' }),
    ]);
    expect(
      report.blockers.some((blocker) => blocker.reason === 'missing-metadata'),
    ).toBe(false);
    expect(report.publishable).toBe(true);
  });

  test('a measured deviation outside its band tolerance blocks release', () => {
    const inTolerance = buildCalibrationReport([
      claim({
        url: 'https://example.test/ref',
        testId: 'band-test-1',
        band: { min: 90, max: 110, tolerancePct: 10 },
        measuredDeviationPct: 5,
      }),
    ]);
    expect(
      inTolerance.blockers.some((blocker) => blocker.reason === 'out-of-band'),
    ).toBe(false);
    const outOfBand = buildCalibrationReport([
      claim({
        url: 'https://example.test/ref',
        testId: 'band-test-1',
        band: { min: 90, max: 110, tolerancePct: 10 },
        measuredDeviationPct: 25,
      }),
    ]);
    expect(
      outOfBand.blockers.some((blocker) => blocker.reason === 'out-of-band'),
    ).toBe(true);
    expect(outOfBand.status).toBe('blocked');
  });
});
