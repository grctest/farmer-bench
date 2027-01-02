/**
 * Shared structure NAV basis helpers: the full-condition basis, the condition
 * write-down and the net carried value. Kept in a leaf module so both
 * `scoring.ts` and the block removal preview quote the same carried basis
 * without introducing a module cycle.
 */
import type { FarmState } from './state/types.ts';

export type StructureWithBasis = FarmState['structures'][number] & {
  readonly fullResaleValueCents?: number;
};

function clampBounded(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

/** Full-condition resale basis owned by the asset record. */
export function structureNavBasisCents(structure: StructureWithBasis): number {
  const full = structure.fullResaleValueCents;
  if (typeof full === 'number' && Number.isFinite(full) && full >= 0) {
    return Math.round(full);
  }
  return clampBounded(
    structure.resaleValueCents,
    0,
    Number.MAX_SAFE_INTEGER,
    0,
  );
}

/** Single condition write-down from the full-condition basis. */
export function structureWriteDownCents(structure: StructureWithBasis): number {
  const resale = clampBounded(
    structure.resaleValueCents,
    0,
    Number.MAX_SAFE_INTEGER,
    0,
  );
  const full = structure.fullResaleValueCents;
  // Without a stamped full-condition basis `structureNavBasisCents` already
  // carries the condition-scaled resale, so a second condition write-down
  // would count the same wear twice. A structure at condition 0 is worthless
  // at the sale authority, though, so it writes off its whole resale.
  if (typeof full !== 'number' || !Number.isFinite(full) || full < 0) {
    return clampBounded(structure.condition, 0, 100, 100) <= 0
      ? -Math.round(resale)
      : 0;
  }
  return Math.round(resale) - Math.round(full);
}

/**
 * Net NAV a structure carries: its full-condition basis less the condition
 * write-down, i.e. the same value `environmentalQualityBreakdown` adds to the
 * structures bucket. A block structure (never a pond or energy site) quotes its
 * removal basis from this rather than from the undamaged full basis.
 */
export function structureCarriedNavCents(
  structure: StructureWithBasis,
): number {
  return Math.max(
    0,
    structureNavBasisCents(structure) + structureWriteDownCents(structure),
  );
}
