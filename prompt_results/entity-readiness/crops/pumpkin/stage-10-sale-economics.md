# Stage 10 — Sale economics by quality grade

**Stage question:** Do every pumpkin outlet apply the same grade haircuts and settled price, forbid caller price/grade overrides, dock lower grades and over-held lots, and enforce the contract prerequisite consistently with what the agent is told?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `sell_spot`, `sell_direct`, `sell_product`, contract tools |
| Reachable | PASS | source-verified | direct and spot channels list pumpkin |
| Executed | PASS (source) | source-verified | sale handlers consume lots and post cash |
| Effective | PARTIAL | source-verified | grade pricing works, but strict contract gate contradicts published guidance |
| Observable & recoverable | PARTIAL | source-verified | refusal codes actionable; guidance says fallback exists when it does not |
| Settled & durable | PASS | source-verified | once-only income stamp and ledger post |
| Repeatable & economical | NOT VERIFIABLE | source-verified | no run; stale reference price |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Base price 4¢/lb | `src/farmbench/catalog/data/crops/pumpkin.json` (`base_price`) | source-verified | PASS |
| One grade table for every outlet | `src/farmbench/engine/grade-discounts.ts:21-70`, `market-sale-paths.ts:368` | source-verified | PASS |
| Settled price is the shared choke point | `src/farmbench/engine/market-sale-paths.ts:474` (`settledLotPriceCents`) | source-verified | PASS |
| Caller price/grade is ignored at spot | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`CALLER_PRICING_IGNORED`, `ignoredPriceArgs`) | source-verified | PASS |
| Direct channel uses the settled price | `src/farmbench/tools/registry/market-channels.ts:1080` | source-verified | PASS |
| Pumpkin channels include direct/CSA/food hub | `src/farmbench/catalog/data/markets/markets.json:68`, `:81`, `:161` | source-verified | PASS |
| Fresh-pumpkin programme has its own documents and 1¢/lb premium | `src/farmbench/engine/specialty-contracts.ts:895-925` | source-verified | PASS |
| Pumpkin contract is strict at sale | `src/farmbench/engine/timing-curves.ts:1069-1073` (`CONTRACT_SALE_STRICT_CROPS`), `market-sale-paths.ts:572-577` | source-verified | PASS (gate) |
| Guidance says a no-buyer lot still sells at 0.8x and is "not a hard gate" | `src/farmbench/tools/registry/observability.ts:810-813`, `:1935` | source-verified | **CONTRADICTION** |
| Harvest books the 0.8 fallback factor | `src/farmbench/engine/crop-completion-harvest.ts:736-746`, `:1367-1371` | source-verified | PASS (but unrealisable for strict crops) |
| Elevator channel is reachable for pumpkin | `catalog/data/markets/markets.json:29` vs `tools/registry/logistics.ts:963` | source-verified | **FAIL** (non-bu refused) |

## Trace

`sell_spot` / `sell_direct` / `sell_product` → registry schemas → handler resolves lot and channel → `settledLotPriceCents` (grade table, lot-carried docks, contract mode) → `sellSpotLot`/`recordBuyerSale` → cash/crop-sales ledger entry + inventory consumption → income stamp prevents a second post → `get_nav_breakdown` → inventory/ledger invariants.

## Source-verified specifics

- `sell_spot` converts the per-bushel market quote to the lot's per-pound catalog unit (`markets-tool-sell-spot.ts:425-446`), so a pumpkin lot is not paid a bushel quote per pound.
- Produce lots are exempted from the mycotoxin index at spot because fruit water is not grain moisture (`markets-tool-sell-spot.ts:568-570`).
- Grade discounts include `immature: 0.2`, `chilled: 0.25`, `rotted: 0.4` (`grade-discounts.ts`).

## Gaps

- **PK-01 (High):** `contractSaleMode` returns `no_contract` for pumpkin without an open buyer, and `settledLotPriceCents` turns that into a refusal, while `get_crop_guide`/`get_field_status` say the crop is "harvestable and saleable at the 0.8x spot/feed fallback (no hard gate)". The agent is told a fallback exists that the sale path will not honour.
- **PK-08 (Low):** the elevator channel lists pumpkin, but `haul_load` refuses non-`bu` lots, so that outlet cannot be reached with a pumpkin lot.
- Economic viability is not established from source; the catalog gross is a stale illustration.
