/** Bounded field crop-history records used by rotation and carryover rules. */
import { ROTATION_INTERVAL_YEARS } from './crop-quality.ts';

export interface FieldHistoryRecord {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly yieldPerAcre?: number;
}

/** Appends a record, keeping only the most recent four seasons. */
export function withFieldHistory<
  T extends { readonly fieldHistory?: readonly FieldHistoryRecord[] },
>(field: T, cropId: string, yearIndex: number, yieldPerAcre: number): T {
  const history = [
    ...(field.fieldHistory ?? []),
    { cropId, yearIndex, yieldPerAcre },
  ].slice(-4);
  return { ...field, fieldHistory: history };
}

/** The recent crop sequence, oldest first (e.g. corn-soy-corn). */
export function cropHistorySequence(
  history: readonly FieldHistoryRecord[] | undefined,
): readonly string[] {
  return (history ?? []).map((record) => record.cropId);
}

/** Years since the crop last appeared, or null on new ground. */
export function yearsSinceHistoryCrop(
  history: readonly FieldHistoryRecord[] | undefined,
  cropId: string,
  currentYearIndex: number,
): number | null {
  let lastYear: number | null = null;
  for (const record of history ?? []) {
    if (
      record.cropId === cropId &&
      (lastYear === null || record.yearIndex > lastYear)
    ) {
      lastYear = record.yearIndex;
    }
  }
  if (lastYear === null) return null;
  return Math.max(0, currentYearIndex - lastYear);
}

/** Acceptance result for planting a crop after the recorded rotation. */
export interface RotationAcceptance {
  readonly accepted: boolean;
  readonly yearsSince: number | null;
  readonly requiredIntervalYears: number;
  readonly consecutiveYears: number;
  readonly reasons: readonly string[];
  /** Multiplier applied to yield quality when the rotation is tight. */
  readonly penaltyFactor: number;
}

/**
 * Checks a planting against the crop's published rotation interval. Planting
 * too soon is allowed (agent free will) but carries a disease/weed penalty;
 * only impossible records return accepted=false.
 */
export function rotationAcceptance(input: {
  readonly history: readonly FieldHistoryRecord[] | undefined;
  readonly cropId: string;
  readonly currentYearIndex: number;
  readonly intervalYears?: number;
}): RotationAcceptance {
  if (!Number.isInteger(input.currentYearIndex) || input.currentYearIndex < 0) {
    throw new RangeError('current year index must be a non-negative integer');
  }
  const requiredIntervalYears = Math.max(
    0,
    input.intervalYears ?? ROTATION_INTERVAL_YEARS[input.cropId] ?? 0,
  );
  const yearsSince = yearsSinceHistoryCrop(
    input.history,
    input.cropId,
    input.currentYearIndex,
  );
  let consecutiveYears = 0;
  const history = input.history ?? [];
  for (let index = history.length - 1; index >= 0; index -= 1) {
    if (history[index]?.cropId !== input.cropId) break;
    consecutiveYears += 1;
  }
  const reasons: string[] = [];
  if (yearsSince !== null && yearsSince < requiredIntervalYears) {
    reasons.push(
      `${input.cropId} should wait ${requiredIntervalYears} years; only ${yearsSince} elapsed`,
    );
  }
  if (consecutiveYears > 0) {
    reasons.push(
      `${input.cropId} on ${consecutiveYears + 1} consecutive seasons`,
    );
  }
  const intervalPenalty =
    yearsSince === null
      ? 0
      : Math.max(
          0,
          (requiredIntervalYears - yearsSince) / requiredIntervalYears,
        ) * 0.12;
  const consecutivePenalty = Math.min(0.15, consecutiveYears * 0.04);
  return {
    accepted: true,
    yearsSince,
    requiredIntervalYears,
    consecutiveYears,
    reasons,
    penaltyFactor: Math.max(0.7, 1 - intervalPenalty - consecutivePenalty),
  };
}

/** Crop diversity 0..1 across the bounded history; monoculture scores zero. */
export function rotationDiversityIndex(
  history: readonly FieldHistoryRecord[] | undefined,
): number {
  const records = history ?? [];
  if (records.length === 0) return 1;
  const distinct = new Set(records.map((record) => record.cropId)).size;
  return Math.max(
    0,
    Math.min(1, (distinct - 1) / Math.max(1, records.length - 1)),
  );
}
