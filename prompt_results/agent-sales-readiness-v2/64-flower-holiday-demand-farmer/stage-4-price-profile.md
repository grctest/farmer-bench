# Stage 4 - Price profile state

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Literal fallback profiles | `DEFAULT_PRICE_PROFILES` includes flower rows | `src/farmbench/engine/markets.ts:285`, `:382` | source-verified |
| Literal base-price map has no flower row | `BASE_PRICES_CENTS` is grain-only | `src/farmbench/engine/markets.ts:232` | source-verified |
| Catalog base prices applied | `createMarketState(marketBasePrices, ...)` | `src/farmbench/engine/scenario.ts:638`, `:776` | source-verified |
| Catalog flower price | `cut_flowers` 650 c/bunch, `sunflower_flowers` 900 c/bunch | `src/farmbench/catalog/data/crops/cut_flowers.json:44`; `src/farmbench/catalog/data/crops/sunflower_flowers.json:43` | source-verified |
| Provenance from catalog | `catalog:${crop.id}#provenance.economics` | `src/farmbench/engine/scenario.ts:657` | source-verified |
| Fallback provenance | code-literal, low confidence | `src/farmbench/engine/markets.ts:397` | source-verified |
| Provenance reader | `marketPriceProvenance` | `src/farmbench/engine/markets.ts:460` | source-verified |

## Trace

`createMarketState` starts from `DEFAULT_PRICE_PROFILES`, then overrides each base price supplied by the caller. The standard scenario passes every catalog crop base price (including flowers) with catalog provenance, so a live run uses the catalog 650/900 c per bunch and the catalog confidence, not the literals. The literals remain the fallback for no-catalog paths.

## What works

Flower base price comes from the catalog in a normal run, and provenance is reportable. (Correction, enhancement pass: volatility is not catalog data - `MarketPriceProfile` has no volatility field and `stepMarketPrices` uses the code constants `COMMON_DAILY_VOLATILITY`/`CROP_DAILY_VOLATILITY` at `markets.ts:406-407` for every crop.)

## What is broken

Nothing functional. The prompt's premise that there is no flower profile and only hard-coded literals is stale (F64-3).

## Fix

None required; optionally add flower rows to `BASE_PRICES_CENTS` so the literal fallback matches the catalog.
