# Stage 4 — Price profile state

`createMarketState` must carry flower base price and volatility from catalog provenance, not only from hard-coded `DEFAULT_PRICE_PROFILES` literals. The loading mechanism exists; the flower row and its provenance do not.

## What works

- `createMarketState(basePricesCents, provenance)` (`markets.ts:294-334`) starts from `DEFAULT_PRICE_PROFILES` (`:298-300`), overlays any supplied base prices with validation (`:301-316`), initializes `pricesCents` from the profiles (`:317-322`), and attaches provenance per crop (`:323-327`).
- `marketPriceProvenance(state, crop)` (`:340-348`) reports the stored provenance or the documented fallback.
- The comment at `:176-179` states live runs override literals from the crop catalog, which carries `provenance.economics`; `sunflower.json:99-102` is an example of a sourced economics provenance row.
- Volatility is a shared constant (`COMMON_DAILY_VOLATILITY = 0.006`, `CROP_DAILY_VOLATILITY = 0.012`, `:286-287`), not a per-crop catalog field.

## What is broken or missing for an AI agent

- `BASE_PRICES_CENTS` (`:181-187`) and `DEFAULT_PRICE_PROFILES` (`:194-274`) contain no flower row; `sunflower` is at `:227-231` with a **bushel-denominated 2,000¢** literal, while the catalog `sunflower.json:64-68` says 25¢ per `lb`. There is no `sunflower_flowers` row at all.
- `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:277-284`) is `sourceId: 'code-literal:markets.ts#BASE_PRICES_CENTS'`, `confidence: 'low'`; any flower price added without a catalog row would inherit that low-confidence fallback (`:325-326`).
- Volatility is not per-crop provenance, so a holiday-flower volatility band cannot be sourced.
- No catalog `sunflower_flowers` crop file exists, so `createMarketState` receives no flower base price from a caller.

## How to fix

1. Add a `sunflower_flowers` crop catalog record with a bunch base price and `provenance.economics` entry, and a matching `DEFAULT_PRICE_PROFILES` row (or rely on the overlay at `:301-316`).
2. Add a per-crop volatility band to the profile and register it in `catalog/provisional.ts#PROVISIONAL_REGISTER`.
3. Publish `marketPriceProvenance` per crop in a read tool so an agent can see whether a quote is sourced or fallback.

## Evidence

- `src/farmbench/engine/markets.ts:176-187,194-274,277-284,294-348`; `catalog/data/crops/sunflower.json:64-68,99-102`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('catalog_list', { domain: 'crops' })` and grep for `sunflower_flowers`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-verified absence. [[lat.md/catalog-domains#Products, markets, and finance]]
