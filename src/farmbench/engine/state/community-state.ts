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
  /** Bounded newest-first per-event standing history. */
  readonly events?: readonly ReputationEvent[];
}

/** Reputation graph keyed by a stable counterparty id. */
export interface ReputationState {
  readonly counterparties: Record<string, CounterpartyReputationState>;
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
 */
export interface FoodBankIntakeState {
  readonly dailyCapUnits: number;
  readonly remainingUnits: number;
  readonly resetYearIndex: number;
  readonly resetDay: number;
  readonly donationStandingPoints: Readonly<Record<string, number>>;
  readonly donations: readonly DonationRecord[];
}
