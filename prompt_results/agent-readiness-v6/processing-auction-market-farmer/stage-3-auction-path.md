# Stage 3 - Auction path

Does `manage_livestock action=auction` enforce integer head scope, seeded bids and reserve, commission/yardage/shrink, transport welfare, caller-price rejection and immediate cash posting, and can it be compared with processor net proceeds?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | one `auction` action |
| Reachable | Pass | sale gate runs before the sale |
| Executed | Pass | `auctionSale` with seeded `auctionBidsForState` |
| Effective | Pass | fees/reserve/shrink engine-owned |
| Observable/recoverable | Pass | `AUCTION_UNSOLD`/reserve-not-met are non-destructive |
| Settled/durable | Pass | cash posted once through the ledger |
| Repeatable | Pass | deterministic per seed |

## Trace

- **Tool/schema:** `manage_livestock action=auction` (head scope, optional `animalIds`).
- **Registration/availability:** `manageLivestockDepth` (`auction` at `:267`).
- **Handler:** auction branch `:267-500`.
- **Engine mutation:** `auctionSale`; head/value removal; ledger posting.
- **Scheduler/Night caller:** synchronous; no Night re-settlement.
- **Persisted state/invariants:** herd head/value, movement row, cash.
- **Observation/alert:** result reports settlement breakdown.
- **Ledger/NAV:** `cullSettlementCents` (commission+yardage, shrink as spread).
- **Source symbols:** `src/farmbench/engine/livestock-processing.ts#auctionSale` (`:677`), `#auctionFeeSchedule` (`:540`), `#AUCTION_BID_SPREAD_FRACTION` (0.16); `src/farmbench/tools/livestock/registry-livestock-depth.ts#AUCTION_RESERVE_FRACTION` (0.85), `#AUCTION_SHRINK_PCT` (2.5) at `:87-88`, used `:376-418`.
- **Evidence class:** source-verified.

## Assessment

Functional. The reserve is 0.85x welfare-adjusted book value and shrink 2.5%, both engine constants; caller bid/reserve/commission/shrink values are echoed as ignored (`auctionIgnoredArgs`). Bids come from `auctionBidsForState`, so a caller cannot set the price. A lot that misses reserve returns `sold:false` without removing head.
