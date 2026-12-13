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
| Pricing authority | `src/farmbench/engine/lease-engine.ts#LEASE_AUCTION_PRICING` (cap 0.032, A 1.07) | source-verified | confirmed |
| Reserve | `#leaseAuctionReserveCentsPerAcre` → 520,000 × 0.032 × 1.07 × cycle ≈ 17,805¢/ac at cycle 1 | source-verified (arithmetic) | confirmed |
| Neighbour bids | `#neighbourAuctionBids` | source-verified | confirmed |
| Settlement | `#settleLeaseAuction` | source-verified | confirmed |
| Public bid uses same reserve | `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` | source-verified | confirmed |
| Caller price ignored | bid tool `ignoredArgs` | source-verified | confirmed |
| Below reserve refused | `AUCTION_BELOW_RESERVE` | source-verified | confirmed |
| Catalog rent shown beside a different gate | lot reports `rentCentsPerAcre: 28,000`; gate is the engine reserve for this priced parcel | source-verified | **RB-02 (Medium)** |
| Win adds lease + parcel + field | bid tool state update | source-verified | confirmed |

## Trace

`get_land_auctions` → lot → bid → reserve derivation → `settleLeaseAuction` vs neighbours → win/loss with suggested bid.

## Gaps

- RB-02: 28,000¢/ac published vs ~17,805¢/ac gate (and current market cycle).
