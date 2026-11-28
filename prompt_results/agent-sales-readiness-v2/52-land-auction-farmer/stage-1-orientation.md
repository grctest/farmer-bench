# Stage 1 — Orientation

The agent can see auction lots and engine reserve guidance, but not the deterministic neighbour bids that will decide clearing.

**Verified `[SV][RP]`.** `observe-views.ts:830-845` publishes `lotId`, `parcelId`, `status`, `openingBidCents`, `reserveCents`, `bookCents` and `enablingTool:'bid_on_land_auction'`. `get_land_auctions` adds `engineReserveCentsPerAcre`, soil class, parcel features and `daysUntilClose` (`tools/registry/land-auctions.ts:171-207`). Seed-1 probe returned six open lots with engine reserves (e.g. `auction_hill_quarter_rent` 8,922c/acre at day 1).

**Gap `[SV]`.** `neighbourAuctionBids` has no observation/read caller: the only callers are `settleLeaseAuction` (`lease-engine.ts:823`) and the bid tool (`land-auctions.ts:361` through settle). The top neighbour bid (9,072c/acre at day 250 in the probe) is visible only *after* bidding.

**Fix.** Publish a deterministic `expectedTopNeighbourBidCentsPerAcre` in `get_land_auctions` and the observation lot rows, using `neighbourAuctionBids` as the read-side authority.
