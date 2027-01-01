/**
 * Herd care state (split from `types.ts` for the 1,250-line file-size gate).
 * Pure move with re-exports; no behavior change (POST hardening).
 */

import type { SimClock } from '../clock.ts';
// @lat: [[state-seams#State seams#Herds, community, and compliance]]
/** Feed-quality reading retained for ration checks and reports. */
export interface HerdFeedQualityState {
  /** Overall usable-feed share 0..1. */
  readonly qualityScore: number;
  readonly crudeProteinPct?: number;
  readonly digestibilityPct?: number;
  readonly sourceId?: string;
  readonly testedYearIndex?: number;
  readonly testedDay?: number;
}

/** Water-quality reading and frozen share retained for husbandry checks. */
export interface HerdWaterQualityState {
  /** Drinkable share after nitrate/salinity discount, 0..1. */
  readonly qualityScore: number;
  /** Frozen share of the water reserve, 0..1. */
  readonly frozenFraction: number;
  readonly nitratePpm?: number;
  readonly salinityPpt?: number;
  readonly heated?: boolean;
  /** Drinker spaces available at fill time (trough/flow sizing). */
  readonly troughSpaces?: number;
  /** Peak flow available at fill time (L/min). */
  readonly flowLpm?: number;
  readonly testedYearIndex?: number;
  readonly testedDay?: number;
}

/** One premises movement or identity event for a herd. */
export interface HerdMovementRecordState {
  readonly id: string;
  readonly kind:
    | 'purchase'
    | 'sale'
    | 'processing'
    | 'transfer'
    | 'birth'
    | 'death';
  readonly head: number;
  readonly counterpartyId?: string;
  readonly premisesId?: string;
  readonly certificateId?: string;
  readonly yearIndex: number;
  readonly day: number;
  /** Clock tick that wrote the row, when known (sale-withdrawal invariant). */
  readonly tick?: number;
  readonly note?: string;
  /** Absolute disposal stamp written when a `dispose` care duty clears this death. */
  readonly disposedYearIndex?: number;
  readonly disposedDay?: number;
  /** Per-head movement ledger (livestock); absent = whole-group move. Paginated. */
  readonly animalIds?: readonly string[];
  /** Deterministic settlement replay key for a live-head sale row. */
  readonly settlementTicketId?: string;
}

/** Colostrum reserve and newborn-handling status for a herd. */
export interface HerdColostrumState {
  readonly reserveL?: number;
  readonly calvesFed?: number;
  readonly calvesMissed?: number;
  readonly lastFedYearIndex?: number;
  readonly lastFedDay?: number;
  readonly lastBirthYearIndex?: number;
  readonly lastBirthDay?: number;
}

/** Mineral supplement inventory and current deficiency flags. */
export interface HerdMineralState {
  readonly inventoryKg?: number;
  readonly lastSupplementedYearIndex?: number;
  readonly lastSupplementedDay?: number;
  /** Mineral SKU of the most recent supplement, for copper provenance. */
  readonly lastProductId?: string;
  readonly deficiencyFlags?: readonly string[];
}

/** Structured herd disease state exchanged between herd care state callers. */
export interface HerdDiseaseState {
  readonly pathogen: string;
  /** Severity 0..1; higher reduces output and raises mortality. */
  readonly severity: number;
  readonly daysRemaining: number;
  /** Positive-test quarantine blocks milk/meat sales until cleared. */
  readonly quarantined: boolean;
  /** HPAI poultry surveillance radius published by the calibrated response. */
  readonly controlZoneMiles?: number;
  /** Swine trace-back standstill radius published by the calibrated response. */
  readonly standstillRadiusMiles?: number;
}

/** Structured herd vaccination record exchanged between herd care state callers. */
export interface HerdVaccinationRecord {
  readonly pathogen: string;
  readonly yearIndex: number;
  readonly day: number;
  /** Day on which immunity lapses. */
  readonly expiresDay: number;
  readonly expiresYearIndex: number;
  /** Cold-chain-scaled protection 0..1 stamped at administration. */
  readonly efficacy?: number;
}

/** A single recorded husbandry action in a herd's bounded care log. */
export interface CareTaskRecord {
  readonly task: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: SimClock['phase'];
}

/** Bounded duty-of-care ledger for one herd. */
export interface HerdCareState {
  readonly lastFedYearIndex?: number;
  readonly lastFedDay?: number;
  readonly lastWaterCheckYearIndex?: number;
  readonly lastWaterCheckDay?: number;
  readonly lastBeddingYearIndex?: number;
  readonly lastBeddingDay?: number;
  readonly lastVetYearIndex?: number;
  readonly lastVetDay?: number;
  /** Dated hoof/foot-trim care record so `careStatus` observes the chore. */
  readonly lastFootTrimYearIndex?: number;
  readonly lastFootTrimDay?: number;
  readonly lastInspectionYearIndex?: number;
  readonly lastInspectionDay?: number;
  /** Last shearing (sheep tick relief seam; informational only). */
  readonly lastShearYearIndex?: number;
  readonly lastShearDay?: number;
  readonly recentTasks: readonly CareTaskRecord[];
}
