# Stage 4 - Base prices and catalog provenance

Do `BASE_PRICES_CENTS` and `DEFAULT_PRICE_PROFILES` come from catalog provenance or hard-coded literals?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Fallback base prices are literals | `BASE_PRICES_CENTS` `src/farmbench/engine/markets.ts:227-238` | source-verified | Literals |
| Default profiles are literals | `DEFAULT_PRICE_PROFILES` `markets.ts:280-394` | source-verified | Literals |
| A live run overrides them from the crop catalog | `src/farmbench/engine/scenario.ts:638-665`, `:776` | source-verified | Pass |
| Provenance is recorded per crop | `scenario.ts:647-665`; `createMarketState` `markets.ts:443-452` | source-verified | Pass |
| Provenance is readable by the agent | `marketPriceProvenance` `markets.ts:460-468`; `observe-views.ts:860` | source-verified | Pass |
| Fallback provenance is accurate for every crop | `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` `markets.ts:396-404` | source-verified | **Fail** (cites a table missing most crops) |

## Trace

- Catalog authority: `catalog.crops.crops[].base_price.amount_cents` with `provenance.economics.confidence`.
- Assembly: `scenario.ts` maps `marketCrop(id) -> amount_cents` and `sourceId: catalog:<crop>#provenance.economics`.
- Market state: `createMarketState(basePricesCents, provenance)` overwrites each profile's `basePriceCents` and records provenance, defaulting to the code-literal fallback (`markets.ts:421-447`).

## What works

In a normal run the base price is catalog-derived and attributed. The literals are a documented fallback for no-catalog/tool paths, not the live authority.

## What is broken

`DEFAULT_PRICE_PROFILES` contains base prices for many crops (sorghum, sunflower, alfalfa, hay, livestock, flowers...) that are absent from `BASE_PRICES_CENTS`, yet every one is attributed to `code-literal:markets.ts#BASE_PRICES_CENTS`. The provenance is therefore overstated for most fallback crops.

## How to fix

Either move every literal base price into `BASE_PRICES_CENTS` (so the citation is true) or make the fallback provenance per-crop and cite the actual profile literal.
