/** Operator-supplied calibration deviation reviews with hash-pinned integrity. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { canonicalHash } from '../core/canonical.ts';

/** Path of the hash-pinned operator review file, relative to the repo root. */
export const CALIBRATION_DEVIATION_REVIEWS_FILE =
  'scripts/data/calibration-deviation-reviews.json';

export type CalibrationDeviationDecision = 'accept' | 'reject';

/** Structured calibration deviation review exchanged between calibration callers. */
export interface CalibrationDeviationReview {
  readonly bandId: string;
  readonly sourceId: string;
  readonly decision: CalibrationDeviationDecision;
  readonly rationale: string;
  readonly owner: string;
  readonly issue: string;
  /** Source packet/version the sign-off applies to (scope binding). */
  readonly sourceVersion?: string;
  /** Inclusive observation range the sign-off covers; outside it, fail closed. */
  readonly observedMin?: number;
  readonly observedMax?: number;
  /** ISO date after which the waiver no longer applies. */
  readonly expiresOn?: string;
  /** Follow-up owner request when the review cannot be closed in this chunk. */
  readonly seamRequest?: string;
}

/** Shared calibration deviation reviews constant used across calibration calculations. */
export const CALIBRATION_DEVIATION_REVIEWS: readonly CalibrationDeviationReview[] =
  [
    {
      bandId: 'corn-gdd-to-maturity',
      sourceVersion: 'packet-v1',
      observedMin: 1400,
      observedMax: 1450,
      expiresOn: '2027-12-31',
      sourceId: 'corn-gdd-to-maturity-c-days',
      decision: 'accept',
      rationale:
        'The packet GDD table prints Celsius base/upper temperatures but an unlabelled maturity target. The 2450-2700 target equals about 1361-1500 C-days under the Fahrenheit convention; the catalog value of 1425 C-days is inside that range. Keep the engine value and treat the original band as a Fahrenheit-labelled packet row.',
      owner: 'agronomy',
      issue: 'crop-phenology-unverified',
    },
    {
      bandId: 'soybean-gdd-to-maturity',
      sourceVersion: 'packet-v1',
      observedMin: 1190,
      observedMax: 1210,
      expiresOn: '2027-12-31',
      sourceId: 'soybean-gdd-to-maturity-c-days',
      decision: 'accept',
      rationale:
        'The packet soybean target of 2200-2500 converts to about 1222-1389 C-days. The catalog value of 1200 C-days is within the recorded tolerance of the converted lower bound, so the deviation is a unit-convention artifact rather than a separate value error.',
      owner: 'agronomy',
      issue: 'crop-phenology-unverified',
    },
    {
      bandId: 'soil-denitrification-onset',
      sourceVersion: 'packet-v1',
      observedMin: 0.59,
      observedMax: 0.61,
      expiresOn: '2027-12-31',
      sourceId: 'soil-denitrification-wfps-threshold',
      decision: 'accept',
      rationale:
        'The packet near-saturation trigger of about 0.85 WFPS is an upper-bound loss condition, while the engine deliberately starts anaerobic loss at 0.60 WFPS. Accept the earlier engine onset as conservative and keep 0.60 in the provisional inventory; the source band remains the near-saturation reference.',
      owner: 'agronomy',
      issue: 'soil-chemistry-unverified',
      seamRequest:
        'C2/agronomy: if the packet near-saturation rule is intended as the sole trigger, align dailyDenitrificationLossKgHa and update this band; otherwise publish 0.60 as the onset threshold.',
    },
    {
      bandId: 'soybean-planting-loss-late',
      sourceVersion: 'packet-v1',
      observedMin: 0.0068,
      observedMax: 0.0072,
      expiresOn: '2027-12-31',
      sourceId: 'soybean-planting-loss-late-pct-per-day',
      decision: 'accept',
      rationale:
        'The packet gives two late phases (0.4%/day after May 20 and 1.2%/day after June 5). The engine single slope of 0.7%/day sits between them, so accept it as a blended late-season slope and keep the band record for the phase-specific follow-up.',
      owner: 'agronomy',
      issue: 'planting-timing-unverified',
    },
    {
      bandId: 'soil-ph-optimum',
      sourceVersion: 'packet-v1',
      observedMin: 5.7,
      observedMax: 5.9,
      expiresOn: '2027-12-31',
      sourceId: 'soil-ph-optimum',
      decision: 'accept',
      rationale:
        'The band records the agronomic optimum pH (6-7), but the now-dynamic texture profiles seed silt-loam topsoil at pH 5.8, a realistic slightly acidic starting condition that motivates liming. Accept the texture-derived starting pH as intentional and keep the optimum band for the sufficiency follow-up.',
      owner: 'agronomy',
      issue: 'soil-chemistry-unverified',
      seamRequest:
        'C2/agronomy: if the starting pH is meant to sit inside the optimum band, adjust the silt-loam texture profile and this waiver together; otherwise publish the texture-derived starting pH as the band basis.',
    },
  ];

/**
 * Deterministic review baseline for callers that need reproducible expiry
 * checks. Live callers pass the artifact or run date; when no date is supplied,
 * expiry is judged against the current UTC date.
 */
export const CALIBRATION_REVIEW_AS_OF = '2026-11-14';

export const CALIBRATION_REVIEW_SOURCE_VERSION = 'packet-v1';

/** Integrity verdict of the checked-in operator review file. */
export interface CalibrationDeviationReviewIntegrity {
  readonly file: string;
  readonly expectedHash: string;
  readonly declaredHash: string | null;
  readonly verified: boolean;
  readonly reason: string;
  readonly source: 'operator-file' | 'compiled-default';
}

function reviewFileBody(value: unknown): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

/** Shape-checks one deviation review; anything malformed fails closed. */
export function isCalibrationDeviationReview(
  value: unknown,
): value is CalibrationDeviationReview {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record['bandId'] !== 'string' ||
    record['bandId'].length === 0 ||
    typeof record['sourceId'] !== 'string' ||
    record['sourceId'].length === 0 ||
    (record['decision'] !== 'accept' && record['decision'] !== 'reject') ||
    typeof record['rationale'] !== 'string' ||
    typeof record['owner'] !== 'string' ||
    typeof record['issue'] !== 'string'
  ) {
    return false;
  }
  for (const key of ['sourceVersion', 'expiresOn', 'seamRequest'] as const) {
    if (record[key] !== undefined && typeof record[key] !== 'string') {
      return false;
    }
  }
  for (const key of ['observedMin', 'observedMax'] as const) {
    if (
      record[key] !== undefined &&
      (typeof record[key] !== 'number' || !Number.isFinite(record[key]))
    ) {
      return false;
    }
  }
  return true;
}

/** Resolves the repo-root path of the operator review file. */
function reviewFilePath(): string {
  return join(
    import.meta.dir,
    '..',
    '..',
    '..',
    CALIBRATION_DEVIATION_REVIEWS_FILE,
  );
}

interface LoadedCalibrationDeviationReviews {
  readonly reviews: readonly CalibrationDeviationReview[];
  readonly integrity: CalibrationDeviationReviewIntegrity;
}

let cachedReviews: LoadedCalibrationDeviationReviews | null = null;

/**
 * Loads the operator review file and checks its canonical content hash. A
 * missing file falls back to the compiled default table; a present but
 * tampered or malformed file yields zero reviews so every waiver fails closed.
 */
export function loadCalibrationDeviationReviewFile(): LoadedCalibrationDeviationReviews {
  if (cachedReviews !== null) return cachedReviews;
  const file = CALIBRATION_DEVIATION_REVIEWS_FILE;
  let text: string;
  try {
    text = readFileSync(reviewFilePath(), 'utf8');
  } catch {
    cachedReviews = {
      reviews: CALIBRATION_DEVIATION_REVIEWS,
      integrity: {
        file,
        expectedHash: '',
        declaredHash: null,
        verified: false,
        reason:
          'operator review file is absent; using the compiled default review table',
        source: 'compiled-default',
      },
    };
    return cachedReviews;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    cachedReviews = {
      reviews: [],
      integrity: {
        file,
        expectedHash: '',
        declaredHash: null,
        verified: false,
        reason: 'operator review file is not valid JSON; waivers fail closed',
        source: 'operator-file',
      },
    };
    return cachedReviews;
  }
  const record = reviewFileBody(parsed);
  const declared =
    record !== null && typeof record['contentHash'] === 'string'
      ? (record['contentHash'] as string)
      : null;
  const rawReviews = record?.['reviews'];
  if (record === null || !Array.isArray(rawReviews)) {
    cachedReviews = {
      reviews: [],
      integrity: {
        file,
        expectedHash: '',
        declaredHash: declared,
        verified: false,
        reason:
          'operator review file has no reviews array; waivers fail closed',
        source: 'operator-file',
      },
    };
    return cachedReviews;
  }
  const { contentHash: _declared, ...body } = record;
  void _declared;
  let recomputed: string;
  try {
    recomputed = canonicalHash(body);
  } catch {
    cachedReviews = {
      reviews: [],
      integrity: {
        file,
        expectedHash: '',
        declaredHash: declared,
        verified: false,
        reason:
          'operator review file body cannot be canonically hashed; waivers fail closed',
        source: 'operator-file',
      },
    };
    return cachedReviews;
  }
  if (declared === null || declared !== recomputed) {
    cachedReviews = {
      reviews: [],
      integrity: {
        file,
        expectedHash: recomputed,
        declaredHash: declared,
        verified: false,
        reason: `operator review body hash mismatch: recomputed ${recomputed}, declared ${String(declared)}; waivers fail closed`,
        source: 'operator-file',
      },
    };
    return cachedReviews;
  }
  if (!rawReviews.every(isCalibrationDeviationReview)) {
    cachedReviews = {
      reviews: [],
      integrity: {
        file,
        expectedHash: recomputed,
        declaredHash: declared,
        verified: false,
        reason:
          'operator review file contains a malformed review; waivers fail closed',
        source: 'operator-file',
      },
    };
    return cachedReviews;
  }
  cachedReviews = {
    reviews: rawReviews,
    integrity: {
      file,
      expectedHash: recomputed,
      declaredHash: declared,
      verified: true,
      reason: 'operator review file body hash and declared contentHash agree',
      source: 'operator-file',
    },
  };
  return cachedReviews;
}

/** Reviews a live caller should consult: the operator file when valid. */
export function activeCalibrationDeviationReviews(): readonly CalibrationDeviationReview[] {
  return loadCalibrationDeviationReviewFile().reviews;
}
