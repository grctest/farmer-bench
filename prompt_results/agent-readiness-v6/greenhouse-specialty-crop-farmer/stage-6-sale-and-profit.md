# Stage 6 — Sale and profit

**Question:** Do `sell_direct`, `sell_spot` (where unit-eligible), speciality and marketing contracts enforce channel/certification/delivery gates, receivables and a fixed-seed payback of structure/line capital and energy?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `sell_direct` / specialty / marketing contract tools registered | `tools/registry/market-channels.ts#marketChannelsToolEntries` line 137; `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` line 396; `tools/registry/markets.ts#marketsToolEntries` line 216 | source-verified | Pass |
| Grade-table/lot-value pricing with caller price ignored | `markets-specialty.ts:1285–1320`; `market-sale-paths.ts#settledLotPriceCents` line 205 | source-verified | Pass |
| Buyer standing / capacity gates | `engine/buyer-standing.ts#getBuyerStanding` line 81, `#buyerStandingBlock` line 129 | source-verified | Pass |
| Contracts are state-valid/dated | `markets-specialty.ts#specialtyContractDeadlines` line 130; v2 contract fix | source-verified | Pass |
| Ledger and NAV include structure capital/receivables | `engine/ledger.ts#postLedgerEntry` line 141; `engine/scoring.ts#scoreFarmRun` line 968; `assertGreenhouseState` | source-verified | Pass |
| Fixed-seed protected-cultivation payback | Not probed; no persona margin published | not re-probed | Open |

## Trace

- **Public tools:** `sell_direct`, `sell_spot`, `sign_specialty_contract`/`settle_specialty_contract`, `sign_marketing_contract`, `get_nav_breakdown`.
- **Handler:** each channel checks lot unit eligibility, standing/capacity, certification/identity and delivery window, then posts cash or a receivable once at `settledLotPriceCents`.
- **Engine mutation:** inventory decrement, cash/receivable posting, buyer standing, contract settlement state.
- **Night caller:** market system settles due contracts/receivables; finance Night posts obligations.
- **Observation:** sale result with `ignoredArgs`; contract deadlines in named deadlines; NAV breakdown shows structure value.
- **Ledger/NAV:** one posting per sale; structures carry condition-scaled resale value; energy costs reduce cash.

## What works

Every accepted outlet uses the same engine price authority and buyer-standing gate; caller price marks cannot inflate a specialty sale. Contracts are dated and state-valid, and receivables post once.

## What is broken or missing

**Economic viability is unverified.** No seed-specific margin shows that structure capital, postharvest line capital and nightly energy are repaid within 365 days. The published reference is a mixed crop-and-layer artifact and is unprofitable on seed 1. A second crop/postharvest cycle is structurally supported but not runtime-verified.

## Fix

Add a seed-1 protected-cultivation driver with two crop cycles, structure and line capital, and an asserted positive NAV delta; publish an `estimatedPaybackDays` figure in `get_profit_levers` labelled as a catalog estimate.

## Regression scenarios

- **Positive:** two high-value crop cycles repaid structure+line capital and energy, with one cash/receivable posting per sale and NAV including structure resale.
- **Negative:** a suspended buyer or failed identity gate blocks the specialty sale at every outlet with `BUYER_SUSPENDED`/`IDENTITY_GATES_FAILED` and no cash movement.
