# Stage 9 - Auction and neighbour competition

**Stage question:** Do the auction reserve, neighbour bids and public bid path agree on one reserve and soil class, and can a caller forge a win or a below-reserve rent?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Auction pricing table | `src/farmbench/engine/lease-engine.ts#LEASE_AUCTION_PRICING` (line 732) | source-verified | confirmed |
| Soil rent multiplier values A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82 | `#LEASE_AUCTION_PRICING.soilRentMultiplier`; private alias `SOIL_RENT_MULTIPLIER` (line 749) | source-verified | confirmed |
| Cap rate 0.032 | `LEASE_AUCTION_PRICING.auctionCapRate` (private alias `AUCTION_CAP_RATE`) | source-verified | confirmed |
| Commodity cycle 0.6-1.4 | `LEASE_AUCTION_PRICING.commodityCycleMin/Max` (`#commodityCycleIndex`) | source-verified | confirmed |
| Reserve derives from purchase price, soil class and cycle | `#leaseAuctionReserveCentsPerAcre` (~791) | source-verified | confirmed |
| Neighbour bids are deterministic from standing/distance/kind | `#neighbourAuctionBids` (~842) | source-verified | confirmed |
| Auction settlement compares bid to reserve and top neighbour | `#settleLeaseAuction` (~909) | source-verified | confirmed |
| Public bid path uses the same reserve | `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` (~380-450) | source-verified | confirmed |
| Caller price arguments are ignored | bid tool `ignoredArgs` (`priceCents`, `purchasePriceCents`, `salePriceCents`) | source-verified | confirmed |
| Below-reserve bids are refused | bid tool `AUCTION_BELOW_RESERVE` | source-verified | confirmed |
| Outbid by neighbours is refused | bid tool `AUCTION_OUTBID` with suggested bid | source-verified | confirmed |
| Rent lot catalog rent is not always the gate | bid tool: for a parcel with a purchase price the engine reserve wins; the lot still reports `rentCentsPerAcre: 28,000` | source-verified | **HP-02 (Medium)** |
| Winning a rent lot adds lease, parcel and field | bid tool (state update ~530-575) | source-verified | confirmed |

## Trace

`get_land_auctions` → lot with opening bid, published rent, engine quote, neighbour preview → `bid_on_land_auction{auctionId, bidCentsPerAcre}` → reserve derivation (rent: catalog or engine; sale: catalog reserve) → `settleLeaseAuction` against deterministic neighbour bids → win adds lease + parcel + field; loss returns the top neighbour and a suggested bid.

## Gaps

- HP-02: the same lot can show `rentCentsPerAcre: 28000` while a bid below the engine reserve is refused (for parcels with a purchase price), and the current lease is 22,500¢/ac. The response should state which rent is authoritative or suppress the catalog rent when the engine reserve gates.
