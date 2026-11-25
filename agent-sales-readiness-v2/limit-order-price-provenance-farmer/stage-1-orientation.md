# Stage 1 — Orientation

Before placing an order, the agent should see resting limit orders, the engine quote they cross, and the source of the base price behind that quote. The first two are now exposed through the observation slice; price provenance is stored in market state but published by no tool, so the provenance half of orientation remains blind.

## What works

- `SalesObservation.parkedOrders` (`src/farmbench/engine/observe.ts:646-655`) lists parked limit orders with `id`, `cropId`, `quantity`, `limitCents`, `dueDay`, `engineQuoteCents`, `crossing` and `enablingTool: 'place_limit_order'`, built at `src/farmbench/engine/observe-views.ts:465-479`. [[lat.md/tool-domains#Registry groups]]
- `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1324-1360`) returns live `spotPriceCents` from `marketPrice`, forward offers and buyer delivery slots for every catalog crop.
- `marketPriceProvenance` exists (`src/farmbench/engine/markets.ts:326-335`) and market state carries a `priceProvenance` map (`:310-318`), so the data is present in state.

## What is broken or missing for an AI agent

- **F-02 — provenance is not observable.** `marketPriceProvenance` has no caller outside its definition, and no tool in `src/farmbench/tools/**` references `priceProvenance`; `get_market_offers` returns the raw quote with no `sourceId`/`confidence`. An agent cannot answer "where did this base price come from?" through the tool surface. [[lat.md/catalog-domains#Registers and realism data]]
- **F-04 — no stop-order surface.** There is no `place_stop_order` tool; the only parked-order rows are `kind === 'limit_order'` (`market-system.ts:926`).
- The `crossing` boolean is computed from the current quote (`observe-views.ts:472-474`) but not from a forecast path, so the agent cannot judge future fill odds.

## How to fix

- Add `priceProvenance` (sourceId, sourceLabel, confidence, citation) to `get_market_offers` and to the `parkedOrders` row by calling `marketPriceProvenance(state, crop)`.
- If stop orders are in scope, register a `place_stop_order` tool with the same parked-queue shape and a distinct `kind`, plus a night fill branch in `settleLimitOrdersNight`.

## Evidence

Source-verified: `observe.ts:646-655`; `observe-views.ts:465-479`; `observe.ts:1324-1360`; `markets.ts:310-335`; `market-system.ts:926`. Runtime probe unavailable (EIO), see folder README.
