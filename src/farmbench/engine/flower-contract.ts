/** Canonical identity, units, grades, and readiness rules for ornamental flowers. */

import { FLOWER_CROP_IDS, type FlowerCropId } from '../catalog/schemas.ts';
import { runDayFromCalendarDate } from '../core/calendar.ts';

// @lat: [[flowers#Ornamental flower enterprise#Catalog identity and units]]
export type { FlowerCropId };
export { FLOWER_CROP_IDS };

/**
 * Handling class for ornamental inventory. Purpose: distinguishes perishable
 * cut stems from food produce and grain so storage, grading, and sales cannot
 * silently apply grain moisture or human-consumption rules. Owner:
 * engine/flower-contract.ts. Sync: must be present in catalog and persisted
 * storage-quality handling-class unions.
 */
export const FLOWER_HANDLING_CLASS = 'ornamental';

/**
 * Canonical sale unit for cut-flower bunches. Purpose: florist sales are count
 * based, not bushel or weight based, while nutrient and residue paths convert
 * through catalog net weight. Owner: engine/flower-contract.ts. Sync: catalog
 * yield and price units must be `bunch/ac` and `bunch`.
 */
export const FLOWER_SALE_UNIT = 'bunch';
export const FLOWER_YIELD_UNIT = 'bunch/ac';

/**
 * Published florist grade ladder. Purpose: one ordered ladder for harvest
 * grading, storage downgrades, and settlement haircuts. Owner:
 * engine/flower-contract.ts. Sync: every grade must appear in GRADE_DISCOUNTS.
 */
export const FLOWER_GRADES = [
  'florist_a',
  'florist_b',
  'florist_c',
  'cull',
] as const;
export type FlowerGrade = (typeof FLOWER_GRADES)[number];

/**
 * True when a grade string belongs to the florist ladder.
 */
export function isFlowerGrade(grade: string | null | undefined): boolean {
  return (
    grade !== null &&
    grade !== undefined &&
    (FLOWER_GRADES as readonly string[]).includes(grade)
  );
}

/** Resolves the sale grade for a persisted flower lot: every outlet must price
 * from the persisted grade (stamped lot grade, else the flower-quality
 * snapshot) — never a caller label or grain default — flooring to `cull`. */
export function persistedFlowerSaleGrade(lot: {
  readonly grade?: string | null;
  readonly storageQuality?: {
    readonly flowerQuality?: { readonly grade?: string | null } | null;
  } | null;
}): FlowerGrade {
  const labels = [lot.grade, lot.storageQuality?.flowerQuality?.grade].filter(
    (grade): grade is string =>
      typeof grade === 'string' && isFlowerGrade(grade),
  );
  if (labels.length === 0) return 'cull';
  // A lot may carry both a stamped label and a decayed snapshot: the worst
  // grade is the honest sale grade, never the best label.
  return labels.reduce((worst, label) =>
    FLOWER_GRADES.indexOf(label as FlowerGrade) >
    FLOWER_GRADES.indexOf(worst as FlowerGrade)
      ? (label as FlowerGrade)
      : (worst as FlowerGrade),
  ) as FlowerGrade;
}

/**
 * Canonical stems per bunch by flower crop. Purpose: labor and grade rules need
 * a stable bunch composition. Owner: engine/flower-contract.ts. Sync: mirrored
 * by the handling catalog's `stems_per_unit` rows.
 */
export const FLOWER_STEMS_PER_BUNCH: Readonly<Record<FlowerCropId, number>> = {
  cut_flowers: 10,
  sunflower_flowers: 8,
};

/**
 * Whole bunches in a stem count for one flower crop, rounding down to whole
 * marketable bunches. Purpose: the prompt teaches "1,240 stems -> 40 bunches"
 * but lots settle in bunches, so the conversion must be engine-owned and
 * exact rather than a player-side guess.
 */
export function bunchesFromStems(cropId: FlowerCropId, stems: number): number {
  if (!Number.isFinite(stems) || stems < 0) {
    throw new RangeError('flower stems must be finite and non-negative');
  }
  const perBunch = FLOWER_STEMS_PER_BUNCH[cropId];
  return Math.floor(stems / perBunch);
}

/** Stems represented by a whole-bunch lot count, the inverse teaching number. */
export function stemsFromBunches(
  cropId: FlowerCropId,
  bunches: number,
): number {
  if (!Number.isFinite(bunches) || bunches < 0) {
    throw new RangeError('flower bunches must be finite and non-negative');
  }
  return Math.floor(bunches) * FLOWER_STEMS_PER_BUNCH[cropId];
}

/**
 * Net mass used to convert bunch counts for nutrient, residue, and cooling
 * math. Purpose: mass-based subsystems must not treat a bunch as a bushel or a
 * ton. Owner: engine/flower-contract.ts. Sync: mirrored by the handling
 * catalog's `net_weight_lb_per_unit` rows.
 */
export const FLOWER_NET_WEIGHT_LB_PER_BUNCH: Readonly<
  Record<FlowerCropId, number>
> = {
  cut_flowers: 0.8,
  sunflower_flowers: 1.2,
};

/**
 * True when an id belongs to the ornamental flower enterprise.
 */
export function isFlowerCropId(cropId: string): cropId is FlowerCropId {
  return (FLOWER_CROP_IDS as readonly string[]).includes(cropId);
}

/**
 * True when a lot is an ornamental lot, from product id or storage class.
 */
export function isFlowerLot(lot: {
  readonly productId?: string;
  readonly storageQuality?: { readonly handlingClass?: string | null } | null;
}): boolean {
  return (
    (lot.productId !== undefined && isFlowerCropId(lot.productId)) ||
    lot.storageQuality?.handlingClass === FLOWER_HANDLING_CLASS
  );
}

/**
 * Net pounds for a flower bunch count.
 */
export function flowerBunchesToPounds(cropId: string, bunches: number): number {
  if (!isFlowerCropId(cropId)) {
    throw new TypeError(`crop ${cropId} has no bunch net-weight contract`);
  }
  if (!Number.isFinite(bunches) || bunches < 0) {
    throw new RangeError('flower bunch count must be non-negative and finite');
  }
  const netWeightLb = FLOWER_NET_WEIGHT_LB_PER_BUNCH[cropId] ?? 0;
  if (!Number.isFinite(netWeightLb) || netWeightLb <= 0) {
    throw new TypeError(`crop ${cropId} has an invalid bunch net weight`);
  }
  return bunches * netWeightLb;
}

/** Calendar date window in catalog form. */
export interface FlowerCutWindow {
  readonly start: { readonly month: number; readonly day: number };
  readonly end: { readonly month: number; readonly day: number };
}

/**
 * True when a run day is inside at least one declared cut window. Purpose:
 * repeat-cut flowers must be cut only in their catalog windows, including for
 * zoned fields. Owner: engine/flower-contract.ts. Sync: windows come from the
 * crop catalog `cutting.windows` contract.
 */
export function flowerCutWindowAllows(
  day: number,
  windows: readonly FlowerCutWindow[],
): boolean {
  return windows.some((window) => {
    const start = runDayFromCalendarDate(window.start.month, window.start.day);
    const end = runDayFromCalendarDate(window.end.month, window.end.day);
    return day >= start && day <= end;
  });
}

/**
 * Readiness contract for a repeat-cut flower cycle. Purpose: whole-field and
 * zoned harvest paths share one gate so a bud-stage or exhausted stand cannot
 * be cut as a florist bunch. Owner: engine/flower-contract.ts. Sync: uses
 * catalog cutting plans and persisted stand cut counters.
 */
export function flowerHarvestReady(input: {
  readonly stage: string;
  readonly cutsThisYear: number;
  readonly expectedCutsPerYear: number;
  readonly day: number;
  readonly windows: readonly FlowerCutWindow[];
}): boolean {
  return (
    input.stage === 'flowering' &&
    input.cutsThisYear < input.expectedCutsPerYear &&
    flowerCutWindowAllows(input.day, input.windows)
  );
}

/**
 * Persisted repeat-cut cycle state for a flower stand. Purpose: the whole-field
 * and zoned paths must count cuts identically across resets and year boundary.
 * Owner: engine/flower-contract.ts. Sync: stored on crop stands and field-zone
 * stands; validated by state invariants.
 */
/**
 * Why a repeat-cut flower stand is not ready to cut. Purpose: a bare
 * `CROP_NOT_MATURE` leaves the agent guessing whether the stand is at the wrong
 * stage, outside a catalog window, or out of cuts; this names the specific
 * refusal and the next window open day. Owner: engine/flower-contract.ts.
 */
export type FlowerCutRefusalReason =
  | { readonly reason: 'STAGE' }
  | { readonly reason: 'CUT_CYCLE_EXHAUSTED' }
  | {
      readonly reason: 'OUTSIDE_CUT_WINDOW';
      readonly nextWindowDay?: number;
    };

export function flowerCutRefusalReason(input: {
  readonly stage: string;
  readonly cutsThisYear: number;
  readonly expectedCutsPerYear: number;
  readonly day: number;
  readonly windows: readonly FlowerCutWindow[];
}): FlowerCutRefusalReason | undefined {
  if (input.stage !== 'flowering') return { reason: 'STAGE' };
  if (input.cutsThisYear >= input.expectedCutsPerYear) {
    return { reason: 'CUT_CYCLE_EXHAUSTED' };
  }
  if (flowerCutWindowAllows(input.day, input.windows)) return undefined;
  const nextWindowDay = input.windows
    .map((window) =>
      runDayFromCalendarDate(window.start.month, window.start.day),
    )
    .filter((startDay) => startDay > input.day)
    .sort((left, right) => left - right)[0];
  return {
    reason: 'OUTSIDE_CUT_WINDOW',
    ...(nextWindowDay === undefined ? {} : { nextWindowDay }),
  };
}

export interface FlowerCuttingState {
  readonly expectedCutsPerYear: number;
  readonly maturityStage: 'flowering';
  readonly windows: readonly FlowerCutWindow[];
  readonly cutsThisYear: number;
  readonly cycleStartYearIndex: number;
  readonly cycleStartDay: number;
}

/**
 * Builds initial cut-cycle state from the catalog plan.
 */
export function createFlowerCuttingState(input: {
  readonly expectedCutsPerYear: number;
  readonly windows: readonly FlowerCutWindow[];
  readonly yearIndex: number;
  readonly day: number;
}): FlowerCuttingState {
  if (
    !Number.isInteger(input.expectedCutsPerYear) ||
    input.expectedCutsPerYear < 1
  ) {
    throw new RangeError('expected flower cuts must be a positive integer');
  }
  if (input.windows.length === 0) {
    throw new RangeError('flower cutting plan needs at least one cut window');
  }
  return {
    expectedCutsPerYear: input.expectedCutsPerYear,
    maturityStage: 'flowering',
    windows: input.windows,
    cutsThisYear: 0,
    cycleStartYearIndex: input.yearIndex,
    cycleStartDay: input.day,
  };
}
