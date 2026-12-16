# Stage 3 — Auction path

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does `manage_livestock action=auction` enforce integer head scope, seeded bids and reserve, commission/yardage/shrink, transport welfare, caller-price rejection and immediate cash?

## Trace

| Element | Value |
|---|---|
| Public tool | `manage_livestock action=auction` (`registry-livestock-depth.ts#manageLivestockDepth`) |
| Engine | `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule` (541), `#AUCTION_BID_SPREAD_FRACTION` (0.16), `#AUCTION_BASE_COMMISSION_BPS` (200), yardage 150 cents/head, `#cullSettlementCents` (590: `payoutMultiplier` once on `gross - fee - shrink`)
| Bid basis | `src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead` from live weight and condition
| Caller inputs | bid/reserve/commission/shrink are engine-owned and echoed as ignored
| Welfare | `transportWelfare` applies
| Persisted state | head/value removal, movements, cash
| Ledger/NAV | immediate cash posting; no receivable
| Invariant | `assertLivestock`, ledger agreement
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
