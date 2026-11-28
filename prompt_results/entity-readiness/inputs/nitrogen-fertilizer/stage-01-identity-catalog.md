# Stage 01 — Identity and catalog (nitrogen fertilizer)

**Intent.** `fertilizer-n` is a validated catalog product with state-derived price, units and provenance.

| Gate | Current source | Result |
|---|---|---|
| Catalog | `fertilizer.json` products = [fertilizer-n, fertilizer-p2o5, fertilizer-k2o]; `products.ts#loadProductCatalog` validates entries | Pass |
| Engine identity | `fertilizer.ts#isFertilizerProductId` (17-21) via `FERTILIZER_PRODUCTS` map; `#isNitrogenFertilizerProductId` (24-29) | Pass |
| Price/units | from catalog/`input-market.ts`, not caller; work order requires `category==='fertilizer'` and `unit==='lb'` (926-940) | Pass |

**Evidence matrix:** catalog id [source-verified Pass]; isFertilizerProductId [source-verified Pass]; state-derived price [source-verified Pass]; caller price ignored [source-verified Pass].

**Findings:** none. **Regression:** + valid product + quantity dispatches; - unknown product/non-lb unit -> `UNKNOWN_ID`/`VALIDATION_ERROR`.
