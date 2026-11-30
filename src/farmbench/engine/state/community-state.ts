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

/** One counterparty's reputation record. Scores are bounded integers 0..100. */
export interface CounterpartyReputationState {
  readonly score: number;
  readonly defaults: number;
  readonly violations: number;
  readonly lastUpdateYearIndex: number;
  readonly lastUpdateDay: number;
  readonly lastReason: string;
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
 * One durable donation receipt.
 * Purpose: lets the handler reject a replayed transfer even when the caller
 * varies `quantity`/`amount`, which changes the dispatcher dedup key.
 * Owner: engine/state. Sync: `transferId` is engine-derived from the clock and
 * a per-day sequence, never accepted from the caller. Receipts survive the
 * Night reset (`resetFoodBankIntake` preserves `donations`), so a replayed
 * transfer id stays rejected across crop days.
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
 * Food-bank intake capacity, replay-safe receipts and donation NAV neutralizer.
 * Purpose: keeps counter-party capacity and the "donations do not book NAV"
 * promise in persisted state instead of caller arguments. Owner: engine/state.
 * Sync: `remainingUnits` resets each Night; `donationStandingPoints` accumulates
 * standing awarded by donations and is subtracted by scoring before pricing.
 * `donations` (transfer-id history) survive the reset, and lot hold stamps
 * (inventory `lotHoldUntilTick`) are never touched by it — the reset only
 * restores the daily window. Every gift still re-checks the shared
 * consumption gate before inventory moves.
 */
export interface FoodBankIntakeState {
  readonly dailyCapUnits: number;
  readonly remainingUnits: number;
  readonly resetYearIndex: number;
  readonly resetDay: number;
  readonly donationStandingPoints: Readonly<Record<string, number>>;
  readonly donations: readonly DonationRecord[];
}
