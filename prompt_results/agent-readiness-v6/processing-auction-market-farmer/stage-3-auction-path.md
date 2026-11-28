# Stage 3 — Auction path (Fully functional)

`manage_livestock action=auction` uses integer head scope, seeded bids/reserve, engine fees and immediate cash, with caller price clamped.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | auction action in `livestockToolEntries` |
| Executed | Pass | source-verified | `auctionSale` (`engine/livestock-processing.ts`), `auctionFeeSchedule`, `AUCTION_BID_SPREAD_FRACTION`, seeded draw |
| Effective | Pass | source-verified | commission/yardage/shrink engine-derived; caller price rejected/clamped; immediate cash posting |
| Recoverable | Pass | source-verified | `AUCTION_UNSOLD` code with non-destructive rollback |

## Trace

Auction economics cannot be caller-forged; transport welfare is checked; proceeds are comparable to processor net. No current-source gap found in this stage.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Engine-derived auction fees | source-verified | `livestock-processing.ts#auctionFeeSchedule`, `#auctionSale` |

No open finding. No runtime probe.
