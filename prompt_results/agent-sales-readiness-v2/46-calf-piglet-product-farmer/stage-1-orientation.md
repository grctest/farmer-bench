# Stage 1 — Orientation

Before selling young stock the agent must be able to see saleable animals, their product ids, quotes and enabling tools. The 2026 observation surface is much richer than in v1 — `buildObservation` now attaches a `sales` slice — but that slice is grain-centric: a minted `beef-calf` lot appears with a `sell_spot` enabling hint rather than `sell_product`, and no herd field carries a young-stock product id or catalog price.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`) attaches `salesView` from `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:310-376`) whenever a saleable seam exists; `SalesObservation` declares `saleableLots`, `auctions`, `culls`, `disposal`, `assetSales` and `buyerStanding` (`observe.ts:639-700`). [[lat.md/tools#Observations]]
- `HerdObservation` is enriched by `herdDecisionProjection` (`src/farmbench/engine/observe-alerts.ts:1335-1397`) with welfare score/premium, genetics record counts, condition score, `readyForMarket`, withdrawal ticks and `standstill.daysRemaining` — so a freshly bought calf cohort's six-day standstill is now visible before the agent tries to process it.
- Minted inventory lots (including `beef-calf` and `pork` lots from `process_livestock`) are projected into `sales.saleableLots` with `quantity`, `unit`, `grade` and an `enablingTool` (`observe-views.ts:320-376`).
- `get_action_capacity` and the four-phase clock remain live; `sell_product` is callable in M/A/E (`src/farmbench/tools/registry/markets.ts:526-532`; [[lat.md/simulation#Phase clock]]).

## What is broken or missing for an AI agent

- **Wrong enabling tool for livestock products.** `saleableLots` always sets `enablingTool:'sell_spot'` (`observe-views.ts:374`) and computes a market-price quote from `state.market.pricesCents[lot.productId]` (`:327-335`). A `beef-calf` lot has no crop market price, so its displayed `netQuoteCentsPerUnit` is 1 (the `Math.max(1, …)` floor at `:330`) and the hint points at a grain tool that will reject the lot.
- **No young-stock product id on the herd.** `herdDecisionProjection` (`:1362-1396`) exposes welfare/genetics/nutrition/mineral/withdrawal/standstill but no `saleableProductIds`, `catalogPriceCents`, or `cullCandidates` for calf/piglet cohorts. The agent must guess `beef-calf` from the prompt.
- **`profit-opportunities` has no selling hint for this chain.** The livestock opportunity is `livestock_processing → send_to_processing` (`src/farmbench/engine/profit-opportunities.ts:151-153,361`); there is no `process_livestock → sell_product` opportunity, so the two-step mint-then-sell chain is not advertised.
- The `sell_product` fallback schema (`input-schema-fallbacks.json#tools.sell_product`) exposes `product`/`qty`, so a tool-calling agent can only act once it already knows the catalog ids.

## How to fix

- Branch `buildSalesObservationSlices` on lot category: for `product.category === 'livestock'`, quote from `product.base_price.amount_cents` and set `enablingTool:'sell_product'`; keep the grain path for crop lots.
- Add `saleableProductIds`, `catalogPriceCents`, `catalogPriceUnit` and `standstillDaysRemaining` to `herdDecisionProjection` from `animal.products` and `arrivalStandstill`.
- Add a `youngstock_product_sale` opportunity with `enablingTool:'process_livestock'` and a `sell_product` follow-on carrying the minted `lotId`.

## Evidence

Source-verified: `observe.ts:639-700,1179-1249`; `observe-views.ts:310-376,320-374`; `observe-alerts.ts:1335-1397`; `profit-opportunities.ts:151-153,361`; `markets.ts:526-532`. No runtime probe was reproducible (EIO on `bun` and `src/**` imports); see F-09.
