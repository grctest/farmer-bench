# Verification — live animal auction farmer

## Fixed evidence setup

- Seed: 42 (brief default; persona suggests `--seed 1`)
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

| Claim | Read | Result |
|---|---|---|
| Auction action is routed | registry-livestock.ts:409; registry-livestock-depth.ts:267 | Yes |
| Bid ladder is live and state-derived | livestock-processing.ts:1191; registry-livestock-depth.ts:403 | Yes |
| `auctionBidsFromPrice` has no internal caller | livestock-processing.ts:1178 | **Wrong - invalidated in the enhancement pass:** called at tools/registry/quotes.ts:574 |
| Reserve fraction is consumed | registry-livestock-depth.ts:88, :410 | Yes |
| Base commission is consumed | livestock-processing.ts:47, :548; registry-livestock-depth.ts:376 | Yes |
| Commission/shrink/yardage reduce cash | livestock-processing.ts:589-643, :747-754 | Yes |
| Reserve failure leaves state unchanged | livestock-processing.ts:728-746; registry-livestock-depth.ts:421-427 | Yes (F43-2) |
| Caller reserve/price/fee args ignored | registry-livestock-depth.ts:384-390 | Yes (F43-1) |

## What could not be verified

- Actual dispatcher acceptance and cash/head deltas for met vs failed auctions (no probe authorized).
- 365-day economic outcome.
- Whether a reserve failure is reachable for a given seed (source-derived only).

## Evidence-class summary

- source-verified: all wiring claims and all five findings.
- committed-artifact: [[lat.md/livestock]], [[lat.md/livestock-systems]], [[lat.md/events-markets]], [[lat.md/marketing-channels]], [[lat.md/tool-plumbing]].
- runtime-probed: none.
- historical: none relied upon.

## Commands/queries used

Read-only file reads and scoped content searches under `src/farmbench` and `lat.md` (`auctionSale`, `auctionBidsForState`, `auctionBidsFromPrice`, `AUCTION_BASE_COMMISSION_BPS`, `AUCTION_RESERVE_FRACTION`, `manageLivestockDepth`, `MANAGE_LIVESTOCK_ACTIONS`). No bash, no test runner, no model provider, no lat CLI.

## Enhancement pass

Re-verified against current source on 2026-12-08; runtime not re-probed.

| Claim | Query / read | Result |
|---|---|---|
| Caller reserve/fee args ignored | read registry-livestock-depth.ts:384-411 | Reproduced (F43-1) |
| Reserve failure records no loss | read livestock-processing.ts:677-769; registry-livestock-depth.ts:421-427 | Reproduced (F43-2) |
| `auctionBidsFromPrice` caller chain | content search in `src` | **Called at quotes.ts:574 - F43-3 invalidated** |
| Reserve fraction private | read registry-livestock-depth.ts:88, :409-411, :472-497 | Reproduced (F43-4) |
| Action enum omits `auction` | read registry-livestock.ts:3361-3392; content search `MANAGE_LIVESTOCK_ACTIONS` | Reproduced, no consumer (F43-5) |
| Commission/shrink/yardage reduce cash | read livestock-processing.ts:589-643, :747-754; registry-livestock-depth.ts:447-460 | Reproduced |

Grep/read queries used: `auctionSale`, `auctionBidsForState`, `auctionBidsFromPrice`, `auctionSpreadFractionForState`, `AUCTION_RESERVE_FRACTION`, `MANAGE_LIVESTOCK_ACTIONS`.

Evidence-class summary for this pass: source-verified for every re-checked claim; committed-artifact none newly relied on; runtime-probed none (no probe authorized).

What could not be re-verified: dispatcher acceptance and cash/head deltas for met vs failed auctions, the 365-day outcome, and reserve-failure reachability for a given seed.
