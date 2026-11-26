/** Land-auction and rent-renegotiation state.
 *
 * Purpose: owns LandAuctionState and its lot/renegotiation records.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

// @lat: [[state-seams#State seams#Herds, community, and compliance]]
export interface LandAuctionLotState {
  readonly id: string;
  readonly parcelId: string;
  readonly kind: 'sale' | 'rent' | 'renewal';
  readonly acres: number;
  readonly openingBidCents: number;
  readonly currentBidCents?: number;
  readonly currentBidder?: string;
  readonly reservePriceCents?: number;
  readonly rentCentsPerAcre?: number;
  readonly opensYearIndex: number;
  readonly opensDay: number;
  readonly closesYearIndex: number;
  readonly closesDay: number;
  readonly status: 'open' | 'closed' | 'won' | 'lost' | 'withdrawn';
}

/** One rent-renegotiation request against an existing lease. */
export interface RentRenegotiationState {
  readonly id: string;
  readonly leaseId: string;
  readonly requestedYearIndex: number;
  readonly requestedDay: number;
  readonly currentRentCents: number;
  readonly proposedRentCents: number;
  readonly status: 'pending' | 'accepted' | 'refused' | 'expired';
  readonly decidedYearIndex?: number;
  readonly decidedDay?: number;
  /** Absolute crop-year coordinate by which a pending decision must be made. */
  readonly decisionDueYearIndex?: number;
  readonly decisionDueDay?: number;
}

/** Land auction and rent-renegotiation state. */
export interface LandAuctionState {
  readonly lots?: readonly LandAuctionLotState[];
  readonly renegotiations?: readonly RentRenegotiationState[];
  readonly lastAuctionYearIndex?: number;
  readonly lastAuctionDay?: number;
}
