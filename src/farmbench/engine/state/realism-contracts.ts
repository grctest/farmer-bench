/** Frozen realism contracts (frozen contracts — read-only; changes via RFC). */
import type { SpatialCellM } from './advanced-systems-state.ts';

/**
 * Sub-field agronomic unit (field zones owner). 1..6 per field in realism_v1;
 * a legacy field maps logically to one zone covering field.acres.
 */
export interface ZoneState {
  readonly id: string;
  /** Zone acres; sum(zones) <= field.acres, remainder is headland/unworked. */
  readonly acres: number;
  readonly soilClass?: string;
  readonly slopePct?: number;
  readonly drainageClass?: 'poor' | 'moderate' | 'good' | 'excessive';
  /** Relative yield potential 0..200 (100 = field average). */
  readonly yieldPotentialPct?: number;
  readonly cropId?: string;
  readonly parentZoneId?: string;
  readonly weedSeedbank?: number;
  readonly sprayDamage?: number;
  readonly pestLevel?: number;
  readonly diseaseLevel?: number;
  readonly lastScoutedYearIndex?: number;
  readonly lastScoutedDay?: number;
  /** Per-operation completion 0..100 (work-order coverage owner). */
  readonly progress?: Readonly<Record<string, number>>;
  readonly prescriptionId?: string;
}

/** Raster grid reference for a field (spatial simulation owner). */
export interface GridRef {
  readonly fieldId: string;
  readonly cellM: SpatialCellM;
  readonly originEastingM: number;
  readonly originNorthingM: number;
  readonly widthCells: number;
  readonly heightCells: number;
  /** Chunk edge in cells (default 64). */
  readonly chunkCells: number;
}

/**
 * Per-pass work coverage over a grid chunk (work-order coverage owner).
 * Logical contract only; hot paths use SoA typed arrays (parallel execution).
 */
export interface CoverageMask {
  readonly gridFieldId: string;
  readonly chunkId: string;
  readonly passId: string;
  /** Sorted covered cell indices within the chunk. */
  readonly appliedCells: readonly number[];
  /** Coverage 0..100. */
  readonly coveragePct: number;
}

/** One pen/subgroup aggregate (livestock owner). */
export interface CohortState {
  readonly id: string;
  readonly herdId: string;
  readonly housingId?: string;
  readonly rationId?: string;
  readonly ageClass?: string;
  readonly head: number;
  readonly avgWeightKg?: number;
  readonly healthPct?: number;
  /** Bounded member ids; paginated in observations. */
  readonly animalIds?: readonly string[];
}

/** One animal's tracked state (livestock owner). */
export interface AnimalState {
  readonly id: string;
  readonly herdId: string;
  readonly cohortId?: string;
  readonly tag?: string;
  readonly sex?: 'male' | 'female' | 'unknown';
  readonly ageDays?: number;
  readonly weightKg?: number;
  readonly bodyConditionScore?: number;
  readonly sireId?: string;
  readonly damId?: string;
  readonly healthStatus?:
    | 'healthy'
    | 'exposed'
    | 'infected'
    | 'treated'
    | 'recovered'
    | 'dead';
  readonly diseaseId?: string;
  readonly injuryId?: string;
  readonly withdrawalUntilYearIndex?: number;
  readonly withdrawalUntilDay?: number;
  readonly lactationDay?: number;
  readonly milkLbDay?: number;
  readonly scc?: number;
  readonly status?: 'active' | 'sold' | 'dead' | 'culled';
}
