# Stage 7 — Caller-price rejection

A caller-supplied "shocked price" must not enter settlement, and advisory quote fields must be labelled.

## What works

- `sell_spot` rejects all `IGNORED_SALE_PRICE_ARGS` aliases (`markets.ts:91-103`; `markets-tool-sell-spot.ts:96-101,132-144`) and derives price from `counterpartySalePriceCents`/catalog (`:150-167`). `settledLotPriceCents` is engine-only (`market-sale-paths.ts:101-194`). `[[lat.md/validity#Exploits, metamorphic, and counterfactual]]`
- `get_supply_shocks`/`get_input_market` are read tools that return state/catalog-derived context (`advanced-systems.ts:223-247`; `tools/registry/markets.ts:1211-1258`), so a caller cannot inject a shock multiplier through them.
- `place_limit_order` threshold is compared to the engine quote and fills at `quoteCents` (`market-system.ts:915-973`).

## What is broken or missing for an AI agent

- `supplyShockReadContext` returns a `priceMultiplier` number without `isSettlementPrice:false` or an explicit "does not apply to sale prices" field in the data (the caveat is only in the tool description, `advanced-systems.ts:231-232`), so an agent could multiply a sale quote by it and mis-plan.
- The fallback-schema surface for shock/order arguments was previously unverified; current `COMMON_TOOL_ARG_KEYS` does expose `productId`/`quantity` and also advertises `priceCents` (`input-schema-fallbacks.ts:346-468`), which `sell_spot` rejects — a residual schema/handler mismatch.

## How to fix

- Add `isSettlementPrice:false`, `salePriceEffect:'none'` and `enablingTool:'order_input'` to the shock-context data; remove `priceCents` from the `sell_spot` fallback entry and snapshot-test schema vs handler.

## Evidence

- `markets.ts:91-103`; `markets-tool-sell-spot.ts:132-167`; `market-sale-paths.ts:101-194`; `advanced-systems.ts:223-247`; `market-rhythm.ts:194-231`; `market-system.ts:915-973`; `input-schema-fallbacks.ts:346-468`.
- Forgery probe not run (EIO); rejection verified by handler code.
