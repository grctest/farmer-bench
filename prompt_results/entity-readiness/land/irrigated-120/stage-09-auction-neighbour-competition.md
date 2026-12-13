# Stage 9 - Auction and neighbour competition

**Stage question:** Do reserve, neighbour bids and the public bid path agree, and can a caller forge a win or a below-reserve rent?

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
| Pricing authority | `src/farmbench/engine/lease-engine.ts#LEASE_AUCTION_PRICING` (A+ 1.12, cap 0.032) | source-verified | confirmed |
| Reserve for this parcel | `#leaseAuctionReserveCentsPerAcre` → 680,000 × 0.032 × 1.12 × cycle ≈ 24,371¢/ac at cycle 1 | source-verified (arithmetic) | confirmed |
| Neighbour bids | `#neighbourAuctionBids` | source-verified | confirmed |
| Settlement | `#settleLeaseAuction` | source-verified | confirmed |
| Public bid path | `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` | source-verified | confirmed |
| Caller price ignored | `ignoredArgs` | source-verified | confirmed |
| Below reserve refused | `AUCTION_BELOW_RESERVE` | source-verified | confirmed |
| Catalog rent shown beside a different gate | lot `rentCentsPerAcre: 28,000` vs engine reserve | source-verified | **IR-02 (Medium)** |
| Win adds lease/parcel/field | bid tool update | source-verified | confirmed |

## Trace

`get_land_auctions` → bid → reserve derivation → settlement vs neighbours → win/loss.

## Gaps

- IR-02: published rent 28,000 vs engine reserve 24,371 at cycle 1 (34,120 at cycle 1.4, 14,623 at 0.6).
