/**
 * Cross-checks the calibration band set against the required source constants
 * so a new low-confidence catalog row cannot silently ship without a band or
 * a recorded exclusion.
 */
import { REQUIRED_SOURCE_CONSTANT_IDS } from '../catalog/source-register.ts';
import type { CalibrationBand } from './calibration.ts';

/** Source constants accepted without a numeric band, with an explicit reason. */
export interface CalibrationSourceExclusion {
  readonly sourceId: string;
  readonly reason: string;
}

/** Shared calibration source exclusions constant used across calibration coverage calculations. */
export const CALIBRATION_SOURCE_EXCLUSIONS: readonly CalibrationSourceExclusion[] =
  [
    {
      sourceId: 'floor-priced-seed-cost-share',
      reason:
        'ledger-floor fallback; the share is the fallback itself rather than an independently observable quantity.',
    },
    {
      sourceId: 'driver-nav-band-ratio',
      reason:
        'Driver NAV bands are evaluated by the lifecycle driver suite, not by a single calibration observation.',
    },
    {
      sourceId: 'mature-soybean-moisture-model',
      reason:
        'Non-numeric model assumption used when humidity is unavailable; no scalar acceptance band applies.',
    },
    {
      sourceId: 'enterprise-scope-all',
      reason:
        'Structural whole-enterprise scope token; no scalar acceptance band applies.',
    },
  ];

/** Structured calibration source coverage exchanged between calibration coverage callers. */
export interface CalibrationSourceCoverage {
  readonly required: number;
  readonly banded: number;
  readonly excluded: number;
  readonly missing: readonly string[];
  readonly unknownExclusions: readonly string[];
  readonly redundantExclusions: readonly string[];
}

// @lat: [[validity-evidence#Validity evidence#Coverage and methodology#Coverage registers and calibration bands]]
/**
 * Cross-checks the band set against the required source constants so a new
 * low-confidence catalog row cannot silently ship without a band or a recorded
 * exclusion.
 */
export function summarizeCalibrationSourceCoverage(
  bands: readonly CalibrationBand[],
  requiredConstantIds: readonly string[] = REQUIRED_SOURCE_CONSTANT_IDS,
  exclusions: readonly CalibrationSourceExclusion[] = CALIBRATION_SOURCE_EXCLUSIONS,
): CalibrationSourceCoverage {
  const bandSourceIds = new Set(bands.map((band) => band.sourceId));
  const exclusionSourceIds = new Set(
    exclusions.map((exclusion) => exclusion.sourceId),
  );
  const required = new Set(requiredConstantIds);
  const missing = requiredConstantIds.filter(
    (id) => !bandSourceIds.has(id) && !exclusionSourceIds.has(id),
  );
  const unknownExclusions = exclusions
    .map((exclusion) => exclusion.sourceId)
    .filter((id) => !required.has(id));
  const redundantExclusions = exclusions
    .map((exclusion) => exclusion.sourceId)
    .filter((id) => bandSourceIds.has(id));
  return {
    required: requiredConstantIds.length,
    banded: requiredConstantIds.filter((id) => bandSourceIds.has(id)).length,
    excluded: requiredConstantIds.filter(
      (id) => !bandSourceIds.has(id) && exclusionSourceIds.has(id),
    ).length,
    missing,
    unknownExclusions,
    redundantExclusions,
  };
}

/**
 * Problem lines for a source-band coverage readout; empty when it is complete.
 * Purpose: the throwing assertion and the release report share one list.
 */
export function calibrationSourceBandCoverageProblems(
  coverage: CalibrationSourceCoverage,
): readonly string[] {
  return [
    ...coverage.missing.map((id) => `missing bands or exclusions: ${id}`),
    ...coverage.unknownExclusions.map(
      (id) => `unknown source exclusions: ${id}`,
    ),
    ...coverage.redundantExclusions.map(
      (id) => `excluded sources still have bands: ${id}`,
    ),
  ];
}

/** Fails when any required source constant lacks a band or explicit exclusion. */
export function assertCalibrationSourceCoverage(
  bands: readonly CalibrationBand[],
  requiredConstantIds: readonly string[] = REQUIRED_SOURCE_CONSTANT_IDS,
  exclusions: readonly CalibrationSourceExclusion[] = CALIBRATION_SOURCE_EXCLUSIONS,
): void {
  const coverage = summarizeCalibrationSourceCoverage(
    bands,
    requiredConstantIds,
    exclusions,
  );
  const problems = calibrationSourceBandCoverageProblems(coverage);
  if (problems.length > 0) {
    throw new TypeError(
      `calibration source coverage is incomplete: ${problems.join('; ')}`,
    );
  }
}
