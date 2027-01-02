/** Neighbour and reputation state.
 *
 * Purpose: owns NeighbourState and ReputationState. Relationships are not assets.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

// @lat: [[state-seams#State seams#Herds, community, and compliance]]
export type NeighbourKind =
  | 'farm'
  | 'beekeeper'
  | 'town'
  | 'coop'
  | 'food_bank'
  | 'water_body';

/**
 * A neighbour or community organisation. Standing is a 0..100 integer and is
 * deliberately *not* valued as an asset in NAV.
 */
export interface NeighbourState {
  readonly id: string;
  readonly name: string;
  readonly kind: NeighbourKind;
  readonly acres: number;
  readonly cropId?: string;
  readonly distanceKm: number;
  readonly bearing: 'north' | 'south' | 'east' | 'west';
  readonly sensitiveCrop: boolean;
  readonly waterBody: boolean;
  readonly standing: number;
  readonly complaints: number;
  readonly lastInteractionYearIndex?: number;
  readonly lastInteractionDay?: number;
}

/** One bounded per-event reputation record, newest-first. */
export interface ReputationEvent {
  readonly id: string;
  readonly delta: number;
  readonly reason: string;
  readonly yearIndex: number;
  readonly day: number;
}

/** One counterparty's reputation record. Scores are bounded integers 0..100. */
export interface CounterpartyReputationState {
  readonly score: number;
  readonly defaults: number;
  readonly violations: number;
  readonly lastUpdateYearIndex: number;
  readonly lastUpdateDay: number;
  readonly lastReason: string;
  /**
   * Reputation points withheld by recorded contract defaults that a granted
   * appeal will restore exactly, so an appeal cannot lift a counterparty
   * above its pre-default score.
   */
  readonly defaultPenaltyPoints?: number;
  /**
   * Cumulative settled sale revenue that drives milestone sale reputation, so
   * splitting one lot into many partial tickets cannot farm the score.
   */
  readonly saleRevenueCents?: number;
  /** Absolute day on which the daily sale-reputation cap was last applied. */
  readonly lastSaleGainYearIndex?: number;
  readonly lastSaleGainDay?: number;
  /** Sale-reputation points already granted on that day (capped). */
  readonly lastSaleGainPoints?: number;
  /**
   * Accumulated welfare head-band units (ten units = one standing point), so
   * splitting a delivery into many one-head tickets cannot farm the trust band.
   */
  readonly welfareGainUnits?: number;
  /** Absolute day on which the daily welfare-reputation cap was last applied. */
  readonly lastWelfareGainYearIndex?: number;
  readonly lastWelfareGainDay?: number;
  /** Welfare-reputation points already granted on that day (capped). */
  readonly lastWelfareGainPoints?: number;
  /** Bounded newest-first per-event standing history. */
  readonly events?: readonly ReputationEvent[];
}

/** One per-day regulator violation hit, keyed by violation kind. */
export interface ViolationHitMark {
  readonly day: number;
  readonly hit: number;
}

/** Reputation graph keyed by a stable counterparty id. */
export interface ReputationState {
  readonly counterparties: Record<string, CounterpartyReputationState>;
  /**
   * Per-day regulator violation marks keyed by kind, so the second writer of
   * one missed obligation cannot apply a second hit on the same run day.
   */
  readonly violationMarks?: Readonly<Record<string, ViolationHitMark>>;
}

/**
 * Published daily intake ceiling (units) for the food-bank donation outlet.
 * Purpose: bounds how much product the outlet accepts per crop day so repeated
 * calls cannot grant unlimited standing from one window. Owner: engine/state.
 * Sync: provisional estimate; changing it changes the documented capacity and
 * the Night reset target together.
 */
export const FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1_000;

/** Published interactive phases in which the food bank accepts donations. */
export const FOOD_BANK_INTAKE_PHASES: readonly string[] = [
  'morning',
  'afternoon',
  'evening',
];

/**
 * One durable donation receipt, rejecting a replayed transfer even when the
 * caller varies quantity or amount. `transferId` is engine-derived, never caller
 * supplied, and receipts survive the Night reset.
 */
export interface DonationRecord {
  readonly transferId: string;
  readonly neighbourId: string;
  readonly lotId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly productId?: string;
  readonly quantity?: number;
  readonly amountCents?: number;
  readonly standingGain: number;
}

/**
 * Food-bank intake capacity, replay-safe receipts and the donation NAV neutralizer
 * in persisted state: `remainingUnits` resets each Night while transfer history and
 * lot hold stamps survive, and every gift re-checks the consumption gate.
 *
 * `donations` keeps only the most recent `FOOD_BANK_RECEIPT_WINDOW` receipts (the
 * replay window). `donationCount` is the lifetime high-water total so the bounded
 * history could never look like the whole of the farm's giving.
 */
export interface FoodBankIntakeState {
  readonly dailyCapUnits: number;
  readonly remainingUnits: number;
  /**
   * Per-outlet remaining units for the day, keyed by neighbour id. Each
   * donation counterparty (the food bank, the town) has its own allowance, so
   * one outlet exhausting its window cannot close another. Absent keys (and an
   * absent map) mean the outlet still has the full daily cap.
   */
  readonly remainingUnitsByNeighbour?: Readonly<Record<string, number>>;
  readonly resetYearIndex: number;
  readonly resetDay: number;
  readonly donationStandingPoints: Readonly<Record<string, number>>;
  readonly donations: readonly DonationRecord[];
  readonly donationCount?: number;
}

/** Most recent donation receipts kept in state for replay detection. */
export const FOOD_BANK_RECEIPT_WINDOW = 500;

/**
 * One persisted advance notice a neighbour received before a spray pass.
 * Purpose: a reliable pre-spray notification is a real relationship record
 * that discounts drift-complaint odds, not a caller-supplied flag.
 * Owner: community state. Sync: written by `notify_neighbour`, read by the
 * spray drift complaint loop and the drift-risk readout.
 */
export interface NeighbourNotificationState {
  readonly id: string;
  readonly neighbourId: string;
  readonly fieldId?: string;
  readonly cropId?: string;
  readonly yearIndex: number;
  readonly day: number;
}

/** Days after the notice day that a neighbour remains notified for a spray. */
export const NEIGHBOUR_NOTIFICATION_WINDOW_DAYS = 7;
