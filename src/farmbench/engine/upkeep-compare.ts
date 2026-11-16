/**
 * T8 upkeep comparator (observer only).
 *
 * Compares two upkeep ledgers through the consumed upkeep.ts maths
 * (never re-implemented here): per-category debt totals, coarse levels,
 * and a single total-divergence scalar.
 *
 * Formula:
 *   totalsA = upkeepDebtByCategory(a); totalsB = upkeepDebtByCategory(b)
 *   delta[cat] = totalsA[cat] - totalsB[cat]
 *   totalDivergence = sum |delta[cat]| (debt points)
 *   levelChanged[cat] = upkeepDebtLevel(totalsA[cat]) !== upkeepDebtLevel(totalsB[cat])
 */
import {
  UPKEEP_CATEGORIES,
  type UpkeepCategory,
  type UpkeepDebtLevel,
  type UpkeepItem,
  upkeepDebtByCategory,
  upkeepDebtLevel,
} from './upkeep.ts';

/** Structured upkeep comparison exchanged between upkeep compare callers. */
export interface UpkeepComparison {
  readonly deltaByCategory: Record<UpkeepCategory, number>;
  readonly totalDivergence: number;
  readonly levelsA: Record<UpkeepCategory, UpkeepDebtLevel>;
  readonly levelsB: Record<UpkeepCategory, UpkeepDebtLevel>;
  readonly levelChanged: Record<UpkeepCategory, boolean>;
}

// @lat: [[engine-support#Engine support utilities#Commerce and friction]]
/** Compares two upkeep ledgers (empty arrays mean "no ledger"). */
export function compareUpkeepLedgers(
  a: readonly UpkeepItem[],
  b: readonly UpkeepItem[],
): UpkeepComparison {
  const totalsA = upkeepDebtByCategory(a);
  const totalsB = upkeepDebtByCategory(b);
  const deltaByCategory = Object.fromEntries(
    UPKEEP_CATEGORIES.map((category) => [
      category,
      totalsA[category] - totalsB[category],
    ]),
  ) as Record<UpkeepCategory, number>;
  const totalDivergence = UPKEEP_CATEGORIES.reduce(
    (total, category) => total + Math.abs(deltaByCategory[category]),
    0,
  );
  const levelsA = Object.fromEntries(
    UPKEEP_CATEGORIES.map((category) => [
      category,
      upkeepDebtLevel(totalsA[category]),
    ]),
  ) as Record<UpkeepCategory, UpkeepDebtLevel>;
  const levelsB = Object.fromEntries(
    UPKEEP_CATEGORIES.map((category) => [
      category,
      upkeepDebtLevel(totalsB[category]),
    ]),
  ) as Record<UpkeepCategory, UpkeepDebtLevel>;
  const levelChanged = Object.fromEntries(
    UPKEEP_CATEGORIES.map((category) => [
      category,
      levelsA[category] !== levelsB[category],
    ]),
  ) as Record<UpkeepCategory, boolean>;
  return {
    deltaByCategory,
    totalDivergence,
    levelsA,
    levelsB,
    levelChanged,
  };
}

/** Total deferred debt points across a ledger (convenience roll-up). */
export function totalUpkeepDebtPoints(items: readonly UpkeepItem[]): number {
  const totals = upkeepDebtByCategory(items);
  return UPKEEP_CATEGORIES.reduce(
    (total, category) => total + totals[category],
    0,
  );
}
