/** Maps a season run's modeled values onto the V8 calibration metric shape. */
import {
  CALIBRATION_BANDS,
  type CalibrationAcceptanceGate,
  type CalibrationBandDisposition,
  calibrationAcceptanceGate,
  calibrationEvidence,
  calibrationReviewAsOf,
  evaluateCalibrationBands,
  loadCalibrationDeviationReviewFile,
  summarizeCalibrationBands,
} from './calibration.ts';
import { buildDefaultCalibrationObservations } from './calibration-observations.ts';

/** Compact calibration evidence carried by a season run result. */
export interface CalibrationRunEvidence {
  readonly asOf: string;
  readonly total: number;
  readonly pass: number;
  readonly documented: number;
  readonly missing: number;
  readonly incompatible: number;
  readonly acceptanceGate: {
    readonly ok: boolean;
    readonly status: CalibrationAcceptanceGate['status'];
    readonly reason: string;
    readonly blockers: readonly string[];
  };
  readonly accepted: readonly string[];
  readonly rejected: readonly string[];
  readonly metrics: readonly {
    readonly id: string;
    readonly observed: number | null;
    readonly unit: string;
    readonly disposition: CalibrationBandDisposition;
    readonly withinBand: boolean;
    readonly waived: boolean;
    readonly sourceId: string;
    readonly asOf: string;
    readonly decision?: 'accept' | 'reject';
    readonly expiresOn?: string;
  }[];
  readonly reviewFile: ReturnType<
    typeof loadCalibrationDeviationReviewFile
  >['integrity'];
}

/**
 * Evaluates every published calibration band against the run's modeled values
 * and returns the V8 metric shape plus the fail-closed acceptance verdict.
 * A season result can therefore carry observable waiver-scope evidence instead
 * of the release report being the only place bands are evaluated.
 */
export function calibrationRunEvidence(
  asOf: string = calibrationReviewAsOf(),
): CalibrationRunEvidence {
  const observations = buildDefaultCalibrationObservations();
  const results = evaluateCalibrationBands(CALIBRATION_BANDS, observations);
  const reviewFile = loadCalibrationDeviationReviewFile();
  const gate = calibrationAcceptanceGate(results, reviewFile.reviews, asOf);
  const evidence = calibrationEvidence(results, reviewFile.reviews, asOf);
  const summary = summarizeCalibrationBands(results);
  return {
    asOf,
    total: summary.total,
    pass: summary.pass,
    documented: summary.documented,
    missing: summary.missing,
    incompatible: summary.incompatible,
    acceptanceGate: {
      ok: gate.ok,
      status: gate.status,
      reason: gate.reason,
      blockers: gate.blockers,
    },
    accepted: evidence.accepted,
    rejected: evidence.rejected,
    metrics: evidence.metrics,
    reviewFile: reviewFile.integrity,
  };
}
