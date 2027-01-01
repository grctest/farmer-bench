/** Lists, validates and submits operator calibration deviation reviews. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { canonicalHash } from '../src/farmbench/core/canonical.ts';
import {
  CALIBRATION_BANDS,
  CALIBRATION_REVIEW_SOURCE_VERSION,
  type CalibrationDeviationReview,
  loadCalibrationDeviationReviewFile,
} from '../src/farmbench/validity/calibration.ts';
import {
  CALIBRATION_DEVIATION_REVIEWS_FILE,
  isCalibrationDeviationReview,
} from '../src/farmbench/validity/calibration-reviews.ts';

const ROOT = join(import.meta.dir, '..');
const REVIEWS_PATH = join(ROOT, CALIBRATION_DEVIATION_REVIEWS_FILE);

function validateReview(review: CalibrationDeviationReview): string[] {
  const problems: string[] = [];
  if (!isCalibrationDeviationReview(review)) {
    return ['review does not match the CalibrationDeviationReview shape'];
  }
  const band = CALIBRATION_BANDS.find((item) => item.id === review.bandId);
  if (band === undefined) {
    problems.push(`unknown bandId: ${review.bandId}`);
  } else if (band.sourceId !== review.sourceId) {
    problems.push(
      `sourceId ${review.sourceId} does not match band sourceId ${band.sourceId}`,
    );
  }
  if (review.sourceVersion !== CALIBRATION_REVIEW_SOURCE_VERSION) {
    problems.push(
      `sourceVersion must be ${CALIBRATION_REVIEW_SOURCE_VERSION}, got ${String(review.sourceVersion)}`,
    );
  }
  if (
    review.observedMin === undefined ||
    review.observedMax === undefined ||
    review.observedMin > review.observedMax
  ) {
    problems.push(
      'observedMin and observedMax are required and observedMin must be <= observedMax',
    );
  }
  if (
    review.expiresOn === undefined ||
    Number.isNaN(Date.parse(review.expiresOn))
  ) {
    problems.push('expiresOn must be a parseable ISO date');
  }
  return problems;
}

function readReviews(): readonly CalibrationDeviationReview[] {
  return loadCalibrationDeviationReviewFile().reviews;
}

function writeReviews(reviews: readonly CalibrationDeviationReview[]): string {
  const body = {
    schemaVersion: 1,
    evidenceKind: 'calibration-deviation-reviews',
    notice:
      'Operator-supplied calibration deviation reviews. Hash-pinned; edit through calibration:review, never by hand.',
    reviews,
  };
  const contentHash = canonicalHash(body);
  writeFileSync(
    REVIEWS_PATH,
    JSON.stringify({ ...body, contentHash }, null, 2) + '\n',
    'utf8',
  );
  return contentHash;
}

function parseReview(source: string): unknown {
  const trimmed = source.trim();
  if (trimmed.startsWith('@')) {
    return JSON.parse(readFileSync(trimmed.slice(1), 'utf8'));
  }
  if (trimmed.endsWith('.json')) {
    return JSON.parse(readFileSync(trimmed, 'utf8'));
  }
  return JSON.parse(trimmed);
}

function main(argv: readonly string[]): number {
  const command = argv[0] ?? '--list';
  if (command === '--list') {
    const loaded = loadCalibrationDeviationReviewFile();
    console.log(
      JSON.stringify(
        {
          integrity: loaded.integrity,
          reviews: loaded.reviews,
          bands: CALIBRATION_BANDS.map((band) => ({
            id: band.id,
            sourceId: band.sourceId,
            min: band.min,
            max: band.max,
            unit: band.unit,
          })),
        },
        null,
        2,
      ),
    );
    return 0;
  }
  if (command === '--validate' || command === '--submit') {
    const source = argv[1];
    if (source === undefined) {
      console.error(`${command} requires a JSON string or path`);
      return 2;
    }
    let parsed: unknown;
    try {
      parsed = parseReview(source);
    } catch (error) {
      console.error(
        `invalid review JSON: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 2;
    }
    const candidate = (
      Array.isArray(parsed) ? parsed[0] : parsed
    ) as CalibrationDeviationReview;
    const problems = validateReview(candidate);
    if (problems.length > 0) {
      console.error(JSON.stringify({ accepted: false, problems }, null, 2));
      return 1;
    }
    if (command === '--validate') {
      console.log(
        JSON.stringify({ accepted: true, review: candidate }, null, 2),
      );
      return 0;
    }
    const existing = new Set(readReviews().map((review) => review.bandId));
    const next = [
      ...readReviews().filter((review) => review.bandId !== candidate.bandId),
      candidate,
    ];
    const contentHash = writeReviews(next);
    console.log(
      JSON.stringify(
        {
          accepted: true,
          file: CALIBRATION_DEVIATION_REVIEWS_FILE,
          contentHash,
          replaced: existing.has(candidate.bandId),
          bandId: candidate.bandId,
        },
        null,
        2,
      ),
    );
    return 0;
  }
  if (command === '--remove') {
    const bandId = argv[1];
    if (bandId === undefined) {
      console.error('--remove requires a bandId');
      return 2;
    }
    const before = readReviews();
    const next = before.filter((review) => review.bandId !== bandId);
    if (next.length === before.length) {
      console.error(`no review registered for band ${bandId}`);
      return 1;
    }
    const contentHash = writeReviews(next);
    console.log(JSON.stringify({ removed: bandId, contentHash }, null, 2));
    return 0;
  }
  console.error(
    'usage: calibration-review [--list|--validate <json>|--submit <json>|--remove <bandId>]',
  );
  return 2;
}

if (import.meta.main) {
  process.exit(main(process.argv.slice(2)));
}
