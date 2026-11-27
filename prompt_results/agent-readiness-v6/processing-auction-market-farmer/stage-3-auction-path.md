# Stage 3 — Auction path (fully functional)

Auction uses integer head scope, seeded bids and a reserve, engine-owned commission/yardage/shrink, ignores caller economics and returns non-destructive `AUCTION_UNSOLD`.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=auction` (`tools/livestock/registry-livestock-depth.ts:345-405`) |
| Reachable | Pass | source-verified | livestock domain, phase M/A/E |
| Executed | Pass | source-verified | `auctionSale` (`engine/livestock-processing.ts:472`) |
| Effective | Pass | source-verified | `auctionFeeSchedule` (:335) repeat-seller loyalty/premium channel; `AUCTION_BID_SPREAD_FRACTION=0.16` (:36); seeded `auctionBidsForState`; immediate cash posting |
| Observable | Pass | source-verified | `auctionIgnoredArgs` reports caller economics as ignored |
| Settled | Pass | source-verified | head/value removal only after a sale; `removeHeadAndValue` + sale movement |
| Repeatable | Pass | source-verified | `AUCTION_UNSOLD` returns before any mutation |

## Trace

Caller keys `bidSpreadFraction`, `reserveCentsPerHead`, `commissionBps`, `yardageCentsPerHead`, `shrinkPct` are collected into `auctionIgnoredArgs` and cannot change the payout. `auctionSale({head, bids, reserveCentsPerHead, commissionBps, yardageCentsPerHead, shrinkPct, transportPayoutMultiplier})` returns `sold:false` → `AUCTION_UNSOLD` with no state change. Comparison against processor net proceeds is left to the agent; both are published.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Caller economics ignored | source-verified | `registry-livestock-depth.ts:353-358,375-384` |
| Unsold non-destructive | source-verified | :386-389 precedes removal at :390+ |

No finding at this stage. No runtime probe.
