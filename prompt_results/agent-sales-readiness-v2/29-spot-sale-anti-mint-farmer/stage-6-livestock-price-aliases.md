# Stage 6 — Livestock price aliases

**Status: livestock aliases hard-rejected; finished-good aliases only reported.**

`PRODUCT_PRICE_ARGS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:176-185`) lists `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg`. The catalog-controlled product sale checks every key at `:389-402` and returns `INVALID_SALE` with `reason:'product price is catalog-controlled'` — the caller cannot smuggle a price into a livestock sale alias. `REJECTED_PRICE_ARG_KEYS` (`tools/input-schema-fallbacks.ts:257-267`) unions this set with the spot aliases for schema generation.

`FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:97-104`) is weaker: `sell_product` scans those keys and only reports them in `ignoredArgs` (`:685`). The catalog price still settles, so no mint occurs, but the caller is not told that the price was refused.

**Finding (medium, source-verified):** inconsistent rejection semantics across sale aliases — `PRODUCT_PRICE_ARGS` and `IGNORED_SALE_PRICE_ARGS` hard-fail, while `FINISHED_GOOD_PRICE_ARGS` silently ignores. An agent can believe its finished-good price was accepted. Fix: make `sell_product` return `INVALID_SALE` with `rejectionCode:'CALLER_PRICING_IGNORED'` (matching `markets-tool-sell-spot.ts:187-199`) when a `FINISHED_GOOD_PRICE_ARGS` key is present, and remove those keys from the generated schema.

Live-caller chain: `PRODUCT_PRICE_ARGS` (`:176`) → product sale handler (`:390-402`); `FINISHED_GOOD_PRICE_ARGS` (`markets.ts:97`) → `sell_product` (`:685`). Source-verified, not runtime-probed.
