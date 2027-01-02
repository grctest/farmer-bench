/** Frozen realism contracts (frozen contracts — read-only; changes via RFC). */
import type { SpatialCellM } from './advanced-systems-state.ts';

// @lat: [[state-seams#State seams#Realism contracts]]
/**
 * Sub-field agronomic unit (field zones owner). 1..6 per field, always
 * materialized in the single realism mode.
 *
 * REALISM (D, RFC 0003): per-zone crop truth folded verbatim from
 * `ZoneCropExtension` — zones are now always present, with no legacy omission.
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
  /** REALISM (D, RFC 0003): per-zone stand + planting/management truth. */
  readonly cropStand?: import('../phenology.ts').CropStand;
  readonly plantingDay?: number;
  readonly plantingYear?: number;
  /** 0.2..1.5, 1 = catalog rate; transplant batches may be scaled below 0.2. */
  readonly populationFactor?: number;
  /** True when the population factor is a cell-scaled transplant stand. */
  readonly transplantScaled?: boolean;
  readonly seedSkuId?: string;
  readonly seedLotId?: string;
  /** 0.15..1.0. */
  readonly rowSpacingM?: number;
  /** > 0 when built by the strip builder. */
  readonly stripWidthM?: number;
  /** Adjacent intercrop strip. */
  readonly companionZoneId?: string;
  readonly standStatus?: 'active' | 'failed' | 'terminated' | 'fallow';
  /** Per-zone workability from the zone's own soil, settled each tick. */
  readonly trafficable?: boolean;
  readonly pesticidePhiUntilDay?: number;
  readonly pesticidePhiUntilYear?: number;
  readonly soilTempCAtPlant?: number;
  /** Persisted explanation for an intentional missed flower cut on this zone. */
  readonly flowerCutSkip?: {
    readonly yearIndex: number;
    readonly cut: number;
    readonly code: string;
    readonly detail?: string;
  };
  readonly priorCropHistory?: readonly {
    readonly cropId: string;
    readonly yearIndex: number;
    readonly yieldPerAcre?: number;
    readonly nitrogenCreditLbAc?: number;
  }[];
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

/** One pen/subgroup aggregate (livestock owner); always materialized in the single realism mode. */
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
  /** Age in days, retained at the simulation's quarter-day tick resolution. */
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
  /** Absolute tick authority for per-animal withdrawal expiry. */
  readonly withdrawalUntilTick?: number;
  readonly lactationDay?: number;
  readonly milkLbDay?: number;
  readonly scc?: number;
  readonly milkFatPct?: number;
  readonly milkProteinPct?: number;
  readonly saleBlocked?: boolean;
  readonly lastMilkedYearIndex?: number;
  readonly lastMilkedDay?: number;
  readonly status?: 'active' | 'sold' | 'dead' | 'culled';
}
