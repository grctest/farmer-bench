/**
 * Storage state (split from `types.ts` for the 1,250-line file-size gate).
 * Pure move with re-exports; no behavior change (POST hardening).
 */
import type { QualityGrade, SeedLotState } from './foundation-seams.ts';

// @lat: [[state-seams#State seams#Field and records]]
/** Structured structure state exchanged between storage state callers. */
export interface StructureState {
  id: string;
  name: string;
  capacity: number;
  capacityUnit: string;
  condition: number;
  resaleValueCents: number;
  /**
   * T4 bin-prep ritual (optional, bounded, JSON-safe plain numbers/booleans).
   * Absent = never prepped (unprepped multiplier 1.0); canonical JSON omits
   * absent keys so legacy hashes are unchanged.
   */
  lastBinPrepYearIndex?: number;
  lastBinPrepDay?: number;
  binBaited?: boolean;
}

/** Structured inventory lot state exchanged between storage state callers. */
export interface InventoryLotState {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
  valueCents: number;
  /** Foundation seam (02): seed-lot identity; undefined means ungraded bulk. */
  readonly seedLot?: SeedLotState;
  /** Foundation seam (02): named lot id minted at order time. */
  readonly seedLotId?: string;
  storageStructureId?: string;
  wetHoldingHours?: number;
  wetHoldingLimitHours?: number;
  moisturePct?: number | null;
  testWeight?: number | null;
  grade?: string | null;
  /** Foundation seam (06): explicit degrade ladder for settlement. */
  readonly qualityGrade?: QualityGrade;
  harvestReport?: import('../harvest.ts').CropHarvestReport;
  /** Crop-specific quality and storage state retained with the lot. */
  storageQuality?: InventoryStorageQualityState;
  readonly sourceHerdId?: string;
  readonly headAlreadyRemoved?: number;
  readonly quarantined?: boolean;
  readonly origin?: {
    readonly herdId: string;
    readonly day: number;
    readonly yearIndex: number;
  };
  readonly processedFromLotId?: string;
  readonly testedRfv?: number;
  readonly lotHoldUntilTick?: number | undefined;
}

/** Crop-specific handling and storage state for an inventory lot. */
export interface InventoryStorageQualityState {
  /** Crop the quality record belongs to; must match the lot's product. */
  readonly cropId?: string;
  /** Curing/holding days completed before storage. */
  readonly curingDays?: number;
  /** Storability index 0..1 (potato/root crops); higher holds longer. */
  readonly storability?: number;
  /** Cumulative storage loss share 0..1. */
  readonly storageLossPct?: number;
  /** Sugar content share 0..1 (sugar beet). */
  readonly sugarContentPct?: number;
  /** Tare/soil share 0..1 (sugar beet). */
  readonly tarePct?: number;
  /** First day the lot entered storage. */
  readonly storedYearIndex?: number;
  readonly storedDay?: number;
}
