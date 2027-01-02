// @lat: [[flowers#Ornamental flower enterprise#Quality, storage, and postharvest]]
/**
 * Neutral, dependency-free home for the canonical grade-haircut table, so a
 * settlement cannot read a half-initialised table. `GRADE_DISCOUNTS` and
 * `CANONICAL_GRADE_DISCOUNTS` must be the same object; other modules only
 * forward these bindings.
 */

/**
 * Published grade haircuts as a share of the reference price, covering every
 * emitted grade so a graded lot always prices differently from a feed lot.
 * This is the one table every grade-discount helper reads; keep every emitted
 * grade present and do not restate this data in another module.
 */
export const GRADE_DISCOUNTS: Readonly<Record<string, number>> = {
  // Beef carcass ladder. Provisional rates mirror already-published haircuts
  // (A / US No. 2 / B / C) so the graded-carcass outlet prices by grade
  // without inventing a new calibrated economics table.
  prime: 0,
  choice: 0.02,
  select: 0.1,
  standard: 0.28,
  'US No. 1': 0,
  'US No. 2': 0.02,
  'US No. 3': 0.05,
  grade_1: 0,
  malting: 0,
  A: 0,
  // Finished-good processing grades emitted by the value-added lines. A
  // processed lot is already priced by its engine register quote, so its grade
  // label must not take the unknown-grade haircut on top; these are provisional
  // par entries until a calibrated finished-good ladder exists.
  artisan: 0,
  preserved: 0,
  frozen: 0,
  cured: 0,
  // Finished flower-line profile grades stamped when the raw bunch carried no
  // florist label. They are already priced by the engine register quote, so
  // they stay at par instead of taking the 5% unknown-grade default.
  bouquet: 0,
  wreath: 0,
  dried: 0,
  // Published housing grade label: a verified free-range egg pays the
  // housing premium, not a generic unknown-grade haircut.
  'free-range A': 0,
  'high moisture': 0.12,
  'light test weight': 0.08,
  feed: 0.12,
  B: 0.1,
  C: 0.28,
  smoke_damaged: 0.35,
  processing: 0.6,
  sample: 0.15,
  // Wet-harvest wheat germination loss: below sample but above US No. 3 so
  // a sprouted lot prices differently from an ordinary low-grade lot.
  sprout_damaged: 0.25,
  // Overheated dryer lots: heat-split grain prices below US No. 3 and sample,
  // matching the `heat_damaged` label stamped by the storage dry_batch path.
  heat_damaged: 0.3,
  // Fresh-market fruit grades emitted by the produce harvest and cool-holding
  // seams. Provisional haircuts keep immature, chilled and rotted lots below a
  // sound fresh-market lot without inventing a calibrated price series.
  immature: 0.2,
  chilled: 0.25,
  rotted: 0.4,
  // Florist ladder for ornamental bunches. Provisional haircuts keep a graded
  // premium bunch at par and step monotonically down to a cull, so a vase-life
  // downgrade prices differently without inventing a calibrated flower series.
  florist_a: 0,
  florist_b: 0.08,
  florist_c: 0.22,
  cull: 0.65,
};

/**
 * Safe haircut for an unrecognised grade: treat it as slightly suspect.
 * Purpose: defensive floor for grades the published table does not list.
 * Owner: engine/grade-discounts.ts. Sync: shared by every grade-rate helper;
 * keep in step with GRADE_DISCOUNTS when the table gains new grades.
 */
export const DEFAULT_GRADE_DISCOUNT = 0.05;

/**
 * Potato-specific grade ladder. The shared US No. 2 haircut (2%) is too shallow
 * for a fresh-market potato where a No. 2 lot is visibly discounted; this
 * ladder keeps US No. 1 at par while giving the downgrade a real economic
 * spread. Purpose: `settledLotPriceCents` reads the crop-aware rate so a
 * US No. 2 potato lot settles at least 10% below US No. 1 without changing the
 * shared grain ladder. Owner: engine/grade-discounts.ts.
 */
export const POTATO_GRADE_DISCOUNTS: Readonly<Record<string, number>> = {
  'US No. 1': 0,
  'US No. 2': 0.1,
  sample: 0.25,
};

/**
 * Grade haircut resolution with an optional crop override. Purpose: one helper
 * for settlement, quotes and the crop guide so a crop-specific ladder cannot
 * drift between the settlement path and the published guide.
 * Owner: engine/grade-discounts.ts.
 */
export function gradeDiscountRateForCrop(
  cropId: string | undefined,
  grade: string,
): number {
  if (cropId === 'potato') {
    const potatoRate = POTATO_GRADE_DISCOUNTS[grade];
    if (potatoRate !== undefined) return potatoRate;
  }
  return GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT;
}

/**
 * The single canonical grade-to-haircut table shared by every grain path.
 * Purpose: the identity-checked object the settlement helpers and quotes
 * readout compare, so no path can drift to a second discounted table.
 * Owner: engine/grade-discounts.ts. Sync: identical object to GRADE_DISCOUNTS;
 * elevator and market-sale-paths only forward this binding to consumers.
 */
export const CANONICAL_GRADE_DISCOUNTS: Readonly<Record<string, number>> =
  GRADE_DISCOUNTS;

/**
 * One resolved grade haircut. Purpose: settlement must be able to say whether
 * the rate came from the named table or from the unknown-grade default instead
 * of silently applying 5%.
 */
export interface GradeDiscountResolution {
  readonly grade: string;
  readonly rate: number;
  readonly known: boolean;
}

/** Resolves a grade to its haircut and whether the table named it. */
export function gradeDiscountResolution(
  grade: string,
): GradeDiscountResolution {
  const rate = GRADE_DISCOUNTS[grade];
  return rate === undefined
    ? { grade, rate: DEFAULT_GRADE_DISCOUNT, known: false }
    : { grade, rate, known: true };
}

/** The named-grade ladder, worst haircut first, for player-facing readouts. */
export function gradeDiscountLadder(): readonly {
  readonly grade: string;
  readonly rate: number;
}[] {
  return Object.entries(GRADE_DISCOUNTS)
    .map(([grade, rate]) => ({ grade, rate }))
    .sort(
      (left, right) =>
        right.rate - left.rate ||
        (left.grade < right.grade ? -1 : left.grade > right.grade ? 1 : 0),
    );
}

/**
 * Worst (most discounted) grade among the candidates. Purpose: when several
 * quality sources each name a grade, the lot must settle on the lowest one,
 * not the first non-null source. Ties keep the earliest candidate so the
 * choice stays deterministic.
 */
export function worstGrade(
  grades: readonly (string | null | undefined)[],
): string | null {
  let worst: string | null = null;
  let worstDiscount = -1;
  for (const grade of grades) {
    if (typeof grade !== 'string' || grade.length === 0) continue;
    const discount = GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT;
    if (discount > worstDiscount) {
      worst = grade;
      worstDiscount = discount;
    }
  }
  return worst;
}
