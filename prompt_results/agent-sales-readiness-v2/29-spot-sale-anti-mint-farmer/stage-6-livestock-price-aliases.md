# Stage 6 — Livestock price aliases

Design intent: `compliance-trade#Certifications` and `marketing-channels#Direct channels` require caller-supplied prices to be rejected across every sale alias.

**Status: livestock aliases hard-rejected; finished-good aliases only reported. (source-verified)**

`PRODUCT_PRICE_ARGS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:176`) is checked in the product sale at `:389-402` and returns `INVALID_SALE` with `reason:'product price is catalog-controlled'` — a caller cannot smuggle a price through a livestock sale alias. `REJECTED_PRICE_ARG_KEYS` (`tools/input-schema-fallbacks.ts:257-267`) unions this set with the spot aliases for schema generation.

`FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:97-104`) is weaker: `sell_product` scans those keys and only echoes them in `ignoredArgs` at `:685`; the catalog price still settles.

**Finding (medium, source-verified):** inconsistent rejection semantics — `PRODUCT_PRICE_ARGS` and `IGNORED_SALE_PRICE_ARGS` hard-fail while `FINISHED_GOOD_PRICE_ARGS` silently ignores. Fix: return `INVALID_SALE`/`CALLER_PRICING_IGNORED` from `sell_product` when a finished-good price alias is present, and drop those keys from the generated schema.

Live chain: `PRODUCT_PRICE_ARGS` (`:176`) → product sale (`:390-402`); `FINISHED_GOOD_PRICE_ARGS` (`markets.ts:97`) → `sell_product` (`:685`).
