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
