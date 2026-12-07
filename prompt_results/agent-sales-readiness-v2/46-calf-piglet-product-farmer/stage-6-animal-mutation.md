# Stage 6 — Animal mutation

Does the sale remove the correct animals from the correct species cohort?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Inventory decrement | `registry-livestock-sales.ts` (1162-1201) | source-verified | Works |
| Head-removal guard | 1203-1253 (only matching cull product) | source-verified | Works |
| Head removal | 1313-1342 `removeHeadAndValue` | source-verified | Works |
| Species cohort chosen | 1246-1252 by `productSpecies` | source-verified | Works |

## Trace

The sale always consumes inventory lots of the exact product/unit. Live head is removed only when the sold product is the species' *cull* product (`CULL_PRODUCT_BY_SPECIES`); a young-stock product like `piglet` (swine cull product is `pork`) does not silently cull a herd. When it does remove head, it finds the herd of the mapped species with enough head and removes through `removeHeadAndValue`.

## Agent view

- **Works:** no cross-species removal; a young-stock lot sale cannot silently cull the breeding herd.
- **Broken:** nothing.
- **Fix:** none.
