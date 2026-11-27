# Stage 6 — Sale and profit

**Question:** Do all honey channels enforce holds/standing/capacity, reject caller prices, post cash/receivable once, and can a fixed-seed 365-day apiary year be reconciled and repeated?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `sell_product` honey path calls `honeyTradeBlocked` | `src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 419–421 | source-verified | Pass |
| Spot/direct/neighbour/contract channels call `apiarySaleBlocked` | `tools/registry/markets.ts:727`, `tools/registry/market-channels.ts:731`, `engine/community.ts:336` | source-verified | Pass |
| Single buyer-standing accessor | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` line 81; `buyerStandingBlock` line 129 | source-verified | Pass |
| State-derived honey quality/grade; caller price keys ignored | `registry-livestock-sales.ts` honey grade logic and `PRODUCT_PRICE_ARGS` (`lat.md/tool-plumbing.md:23`) | source-verified | Pass |
| Oversupply/carryover path live | `src/farmbench/engine/bees.ts#resolveHoneyOversupply` line 394; `registry-apiary-upkeep.ts:304` | source-verified | Pass |
| Invariants and NAV | `engine/state/invariants-livestock.ts#assertApiaryContracts` line 514; `engine/ledger.ts#postLedgerEntry` line 141; `engine/scoring.ts#scoreFarmRun` line 968 | source-verified | Pass |
| Apiary-only seed margin | Not probed | not re-probed | Open |

## Trace

- **Public tools:** `sell_product` (spot/auction/processor channels), `manage_bees action:offers/accept_contract`, storage/carryover tools, `get_nav_breakdown`.
- **Handler:** `sellLivestockProduct` exempts honey from head write-down (`NON_ANIMAL_LIVESTOCK_PRODUCTS`), applies `honeyTradeBlocked`, quality multiplier and buyer standing, posts cash/receivable once.
- **Engine mutation:** inventory decrement, cash/receivable posting, standing record, carryover storage state.
- **Night caller:** market Night settlement and apiary storage passes.
- **Observation:** lot holds, buyer standing, `get_food_safety_status`, sale result `ignoredArgs`.
- **Ledger/NAV:** one posting; honey inventory removed, cash/receivable added; colony value in NAV.

## What works

Every honey outlet consulted in source (`sell_product`, spot, direct/neighbour, community) calls the shared withdrawal/withholding gate before moving cash or inventory, so a held lot cannot be sold through a different channel. Caller prices and grades cannot upgrade a lot. Oversupply is a real storage/carryover seam, not a notice.

## What is broken or missing

**Economic viability is unverified for an apiary-only persona.** No seed-specific margin is published, and no dispatcher probe was run. Buyer-channel capacity and standing can silently reduce realized price; `inspect_contracts` does not show the standing-adjusted quote before sale. A second harvest/sale cycle is structurally supported but not runtime-verified.

## Fix

Add a seed-1 apiary-only driver with two harvest/sale cycles and an asserted positive NAV delta; add `standingAdjustedQuoteCents` and `channelCapacityLb` to offer/sale previews.

## Regression scenarios

- **Positive:** harvest then `sell_product honey_extracted` posts one cash entry at the state-derived quote with no head write-down.
- **Negative:** sell honey inside a treatment withdrawal → identical refusal at every channel, inventory and cash unchanged.
