# Stage 4 — Base prices — limit-order-price-provenance farmer

**Status: PARTIAL — live base prices are catalog-sourced; literals remain a documented fallback.**

## What works
- `BASE_PRICES_CENTS` (`engine/markets.ts:194-200`) and `DEFAULT_PRICE_PROFILES` (`:247-...`) are documented fallbacks for no-catalog/tool paths; their comment says live runs override them from the crop catalog. (**source-verified**)
- `createMarketState(basePricesCents, provenance)` (`:376-416`) overrides profile bases from supplied catalog values and builds a `priceProvenance` map; `scenario.ts:446-464,557` supplies `catalog:<crop>#provenance.economics` with confidence and citation. (**source-verified**)
- Design anchor: `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` (catalogs are the data contract for prices). (**source-verified**)

## Broken / missing
- The fallback path still uses hard-coded literals with a self-citation (`MARKET_BASE_PRICE_FALLBACK_PROVENANCE`, `markets.ts:358-366`), so a no-catalog run reports `code-literal:markets.ts#BASE_PRICES_CENTS` rather than a catalog source. (**source-verified**)

## Fix
- Register the fallback literals in the catalog registers (stage 5) or remove no-catalog price paths from scored runs.

## Evidence
- `engine/markets.ts#BASE_PRICES_CENTS`, `#DEFAULT_PRICE_PROFILES`, `#createMarketState`, `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE`; `engine/scenario.ts` market creation block.
