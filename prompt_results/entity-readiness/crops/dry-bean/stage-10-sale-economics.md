# Stage 10 — Sale economics by quality grade

**Stage question:** Do every dry-bean outlet (spot elevator, co-op contract, direct CSA, food hub) apply the same grade/dock truth, forbid caller price overrides, charge freight/shrink/moisture, and handle a lot with no signed buyer through the 0.8 fallback without minting money?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `sell_spot`, `sell_direct`, contract tools |
| Reachable | PASS | source-verified | spot, direct CSA and food hub list dry bean |
| Executed | PASS (source) | source-verified | handlers consume lots and post cash |
| Effective | PASS | source-verified | grade, docks, fallback all price |
| Observable & recoverable | PASS | source-verified | refusal codes and fallback alert |
| Settled & durable | PASS | source-verified | once-only income stamp |
| Repeatable & economical | NOT VERIFIABLE | source-verified | no run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Base 35¢/lb spot reference | `catalog/data/crops/dry_bean.json` (`base_price`) | source-verified | PASS |
| Shared grade table | `engine/grade-discounts.ts:21-70`; `market-sale-paths.ts:368` | source-verified | PASS |
| Shared settled price | `engine/market-sale-paths.ts:474` | source-verified | PASS |
| Direct channel uses settled price | `tools/registry/market-channels.ts:1080` | source-verified | PASS |
| Caller price ignored at spot | `tools/registry/markets-tool-sell-spot.ts` (`CALLER_PRICING_IGNORED`) | source-verified | PASS |
| Dry-bean dock rows applied | `engine/crop-quality.ts:2190-2230`; `market-sale-paths.ts:661-670` | source-verified | PASS |
| Co-op, CSA, food hub list dry bean | `catalog/data/markets/markets.json:54`, `:86`, `:163` | source-verified | PASS |
| Food-grade programme terms | `engine/specialty-contracts.ts:803-830` (`food_grade_dry_bean`) | source-verified | PASS |
| No-buyer fallback (dry bean is non-strict) | `engine/timing-curves.ts:1061`, `:1069-1073`; `market-sale-paths.ts:572-577` | source-verified | PASS |
| Fallback applied to lot value | `engine/crop-completion-harvest.ts:736-746`, `:1367-1371`; `engine/observe.ts:473` | source-verified | PASS |
| Elevator outlet reachable | `catalog/data/markets/markets.json:30` vs `tools/registry/logistics.ts:963` | source-verified | **FAIL** (non-bu refused) |

## Trace

`sell_spot`/`sell_direct`/contract tools → schemas → handler resolves lot and channel → `settledLotPriceCents` (grade, docks, severe gate, contract mode) → `sellSpotLot`/`recordBuyerSale` → cash/crop-sales ledger entry + inventory consumption → once-only income stamp → NAV → invariants.

## Source-verified specifics

- Dry bean is in `CONTRACT_DISCOUNTED_CROPS` but not `CONTRACT_SALE_STRICT_CROPS`, so an unsigned lot sells at the 0.8 fallback rather than being refused; this matches the prompt and the harvest report.
- A `CONTRACT_FALLBACK_APPLIED` observation is emitted for a lot harvested without an open contract (`observe.ts:466-490`).
- Moisture >22%, splits >10% or FM >6% refuse the lot to zero payable.

## Gaps

- **DB-07 (Low):** the elevator channel lists `dry_bean`, but `haul_load` refuses non-`bu` lots, so that outlet is unreachable for a pound lot. Spot/direct remain available.
- Economic viability is not established from source; the reference gross is a stale illustration.
