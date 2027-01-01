/** Deviation-review scope enforcement across V8, the report and the agent surface. */
import '../../../src/farmbench/engine/elevator.ts';
import { describe, expect, test } from 'bun:test';
import { buildCalibrationRelease } from '../../../scripts/calibration-report.ts';
import { listTools } from '../../../src/farmbench/tools/registry.ts';
import {
  CALIBRATION_BANDS,
  CALIBRATION_DEVIATION_REVIEWS,
  CALIBRATION_REVIEW_AS_OF,
  calibrationEvidence,
  evaluateCalibrationBand,
  loadCalibrationDeviationReviewFile,
} from '../../../src/farmbench/validity/calibration.ts';
import { calibrationRunEvidence } from '../../../src/farmbench/validity/calibration-run.ts';
import { waiverAccepted } from '../../../src/farmbench/validity/gates.ts';

// @lat: [[unit-validity#Validity unit tests#waivers are scoped, expiring, and fail closed]]
describe('calibration waiver scope', () => {
  const band = CALIBRATION_BANDS.find(
    (candidate) => candidate.id === 'soil-ph-optimum',
  );
  if (band === undefined) throw new Error('soil-ph-optimum band is missing');
  const deviation = evaluateCalibrationBand(band, {
    id: band.id,
    value: 5.8,
    unit: band.unit,
  });
  const evidence = calibrationEvidence(
    [deviation],
    CALIBRATION_DEVIATION_REVIEWS,
    '2026-12-29',
  );
  const metric = evidence.metrics[0];
  if (metric === undefined) throw new Error('calibration metric is missing');

  test('V8 judges waiver expiry against the later of artifact date and today', () => {
    expect(waiverAccepted(metric, '2026-12-29')).toBe(true);
    expect(waiverAccepted(metric, '2028-01-01')).toBe(false);
    // A stale artifact cannot keep an already-expired review green.
    const expired = { ...metric, expiresOn: '2026-01-01' };
    expect(waiverAccepted(expired, '2026-12-29')).toBe(false);
  });

  test('V8 rejects an unparseable artifact date', () => {
    expect(
      waiverAccepted({ ...metric, asOf: 'not-a-date' }, '2026-12-29'),
    ).toBe(false);
  });

  test('operator review file is hash-pinned and verified', () => {
    const loaded = loadCalibrationDeviationReviewFile();
    expect(loaded.integrity.verified).toBe(true);
    expect(loaded.integrity.source).toBe('operator-file');
    expect(loaded.reviews.length).toBe(CALIBRATION_DEVIATION_REVIEWS.length);
    expect(loaded.reviews.map((review) => review.bandId).sort()).toEqual(
      CALIBRATION_DEVIATION_REVIEWS.map((review) => review.bandId).sort(),
    );
  });

  test('the release report pins the review baseline and honours --as-of', () => {
    const defaultReport = buildCalibrationRelease(['--report-only']);
    // The pinned baseline is a floor; wall-clock expiry still applies.
    expect(defaultReport.reviewAsOf >= CALIBRATION_REVIEW_AS_OF).toBe(true);
    expect(defaultReport.reviewFileIntegrity.verified).toBe(true);
    const pinned = buildCalibrationRelease([
      '--report-only',
      '--as-of',
      '2028-01-01',
    ]);
    expect(pinned.reviewAsOf).toBe('2028-01-01');
    // An expired waiver date rejects every documented deviation.
    expect(pinned.evidence.accepted).toEqual([]);
    expect(pinned.evidence.rejected).toContain('soil-ph-optimum');
  });

  test('a run carries calibration band evidence in the V8 metric shape', () => {
    const run = calibrationRunEvidence('2026-12-29');
    expect(run.total).toBe(CALIBRATION_BANDS.length);
    expect(run.metrics).toHaveLength(CALIBRATION_BANDS.length);
    expect(run.acceptanceGate.ok).toBe(false);
    expect(run.accepted).toEqual([
      'soil-ph-optimum',
      'soybean-planting-loss-late',
    ]);
    expect(run.rejected).toContain('waterlogging-onset');
    expect(run.reviewFile.verified).toBe(true);
  });

  test('the agent can read the calibration bands and review rules', () => {
    const tool = listTools().find(
      (candidate) => candidate.name === 'get_calibration_bands',
    );
    expect(tool).toBeDefined();
    expect(tool?.readOnly).toBe(true);
    expect(tool?.description).toContain('deviation-review scope');
  });
});
