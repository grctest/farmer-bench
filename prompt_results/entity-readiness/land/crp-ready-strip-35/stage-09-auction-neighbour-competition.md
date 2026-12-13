# Stage 9 - Auction and neighbour competition

**Stage question:** Do the reserve, neighbour bids and public bid path agree, and can a caller forge a win or a below-reserve rent?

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
| Sale auction exists | `land-auctions/auctions.json` (`auction_crp_ready_sale`, reserve 6,300,000 = 180,000/ac) | source-verified | confirmed |
| Sale gate is the catalog reserve | `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` (sale branch) | source-verified | confirmed |
| Engine quote for a sale lot is rent capitalisation | `engineReserveCentsPerAcre` → `leaseAuctionReserveCentsPerAcre` (180,000 × 0.032 × 0.82 ≈ 8,922 at cycle 1) | source-verified (arithmetic) | **CR-01 (Medium)** |
| Neighbour bids deterministic | `src/farmbench/engine/lease-engine.ts#neighbourAuctionBids` | source-verified | confirmed |
| Settlement | `#settleLeaseAuction` | source-verified | confirmed |
| Caller price ignored | bid tool `ignoredArgs` | source-verified | confirmed |
| Below reserve refused | `AUCTION_BELOW_RESERVE` | source-verified | confirmed |
| Win adds parcel/field | bid tool state update | source-verified | confirmed |

## Trace

`get_land_auctions` → sale lot with catalog reserve and engine quote → bid ≥ reserve → settlement vs neighbours → win buys the parcel for cash.

## Gaps

- CR-01: the engine quote (rent capitalisation) is displayed for a sale lot whose gate is the sale reserve, so the two differ by ~20×.
