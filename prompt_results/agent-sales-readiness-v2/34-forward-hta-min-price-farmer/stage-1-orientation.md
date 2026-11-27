# Stage 1 — Orientation

The agent needs to see forward offers, all four variants and their fee bands before signing. **Partly ready:** `get_market_offers` exposes spot and forward prices, and `sign_marketing_contract` advertises the five types, but the published fee bands, variant quotes and grade haircuts are not in observation.

## What works

- `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1324`) returns spot and forward prices, and `sign_marketing_contract`'s description (`src/farmbench/tools/registry/markets.ts:282-283`) lists `forward`, `deferred_pay`, `hta`, `basis` and `min_price`.
- `contractFeeBandMenu()` (`src/farmbench/engine/marketing-contracts.ts:51-84`) is an engine-owned published menu derived from `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`).

## What is broken or missing for an AI agent

- **F-02:** `buildObservation` (`observe.ts:1179-1249`) has no `contractQuotes`, `feeBands`, `gradeDiscounts` or `counterpartyStanding` slice; `contractFeeBandMenu` has no tool caller, and `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts`) is not returned by any read tool. The `contract_sale` lever in `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:268`) carries low relevance. [[lat.md/tool-catalog#Observation and memory]]
- The agent cannot compare locked vs spot vs spread vs floor economically before signing, nor predict the grade haircut or fee actually charged.

## How to fix

1. Add `contractQuotes`, `feeBands` (from `contractFeeBandMenu()`), `gradeDiscounts` and `counterpartyStanding` to `get_market_offers`/`buildObservation` with `enablingTool:'sign_marketing_contract'`.
2. Raise the `contract_sale` opportunity relevance when an offer and deliverable inventory coexist. [[lat.md/events-markets#Contracts and futures]]

## Evidence

Source-verified: `observe.ts:1179-1249,1324`; `markets.ts:282-283`; `marketing-contracts.ts:51-84`; `calibrated-finance.ts:37-45`; `profit-opportunities.ts:268`. Fixed-seed probe unavailable (F-07). [[lat.md/marketing-channels#Forward contracts and collections]]
