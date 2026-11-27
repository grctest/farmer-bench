# Stage 4 — Price profile state

The price-profile state must carry catalog-provenance base prices and volatility rather than silent hard-coded constants, or the "calibrated path" is unproven.

## What works

- `[src/farmbench/engine/markets.ts#createMarketState]` (`markets.ts:280-320`) accepts `basePricesCents` and a `provenance` map, validates each base as a positive safe integer, fills missing profiles from `DEFAULT_PRICE_PROFILES`, and attaches `priceProvenance` per crop (`:309-313`).
- `[src/farmbench/engine/scenario.ts#buildStartingState]` (`scenario.ts:376-403`) derives both from `catalog.crops.crops` (`base_price.amount_cents`, `provenance.economics`) and passes them at `:494`, so a normal run's base prices have a `catalog:<crop>#provenance.economics` source id. `[[lat.md/catalog-domains#Products, markets, and finance]]`

## What is broken or missing for an AI agent

- The suspect seam is only half-closed: `src/farmbench/catalog/markets.ts#loadMarketCatalog` (`catalog/markets.ts:13-58`) loads channels only; `MarketCatalogSchema` has no `pricing` section. Volatility, reversion, pulse days and premium/discount sizes remain unregistered literals (`markets.ts:272-276`, `:180-260`), and `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:262-270`) is the silent fallback for no-argument `createMarketState()` calls (`market-system.ts:149` is one such call). `[[lat.md/catalog-domains#Registers and realism data]]`
- v1 claimed the constants were absent from *both* registers; current source does attach provenance to catalog-driven base prices, but the model parameters that shape the path are still unprovenanced.

## How to fix

- Add `pricing` to `MarketCatalogSchema`/`markets.json`, run `assertProvisionalCoverage`/`assertSourceRegister` over every constant, and thread it through `[src/farmbench/engine/systems.ts#catalogSystemOptions]` into `createMarketState`; remove or make explicit the no-argument fallbacks.

## Evidence

- `markets.ts:167-276,280-320`; `scenario.ts:376-403,494`; `catalog/markets.ts:13-58`; `market-system.ts:149`.
- Probe unrun (EIO). Provenance is verified by caller chain, not runtime.
