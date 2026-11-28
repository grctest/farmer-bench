# Stage 1 — Orientation — limit-order-price-provenance farmer

**Status: PARTIAL — limit orders are observable; stop orders are absent.**

## What works
- `get_observation` publishes a `parkedOrders` slice for resting `kind:'limit_order'` items with the engine quote and status (`engine/observe-views.ts:764-...`), and `place_limit_order` is a registered tool (`tools/registry/markets.ts:302`). (**source-verified**)
- Spot/direct quote tools (`tools/registry/quotes.ts`) expose `enablingTool:'sell_spot'` beside the engine quote. (**source-verified**)
- Design anchor: `lat.md/events-markets.md` (limit fills are night-only work in `createMarketSystem`), `lat.md/validity.md` (probe a real fill vs notice-only). (**source-verified**)

## Broken / missing
- No stop-order surface exists anywhere in `src/` (source-verified search for `stop_order`/`stopOrder`/`stopLoss` returned no matches). The "limit/stop" promise is half-implemented. (**source-verified**)
- Base-price source attribution is not shown in an observation (stage 5). (**source-verified**)

## Fix
- Implement stop semantics with a published trigger rule, or drop the stop claim from persona docs; surface `marketPriceProvenance(crop)` in the quote/observation payload.

## Evidence
- `engine/observe-views.ts#buildSalesObservationSlices` parkedOrders branch; `tools/registry/markets.ts#place_limit_order`; absence of stop symbols in `src/`.
