# Stage 01 — Identity and catalog (lime)

**Intent.** `lime` is a validated catalog soil amendment with state-derived price and units.

| Gate | Current source | Result |
|---|---|---|
| Catalog | `soil_amendment.json` has five products including `lime`; `base_price` 3500c/`t` with unresolved conversion note | F-L0 |
| Engine identity | `products.ts#loadProductCatalog` validates; `isFertilizerProductId` does not apply (correct) | Pass |
| Price/units | from catalog/`input-market.ts`, not caller; unit `'t'` conversion unresolved | F-L0 |

**Evidence matrix:** five amendments [source-verified F-L0]; lime row + unit note [source-verified F-L0]; state-derived price [source-verified Pass].

**Findings:** F-L0 (Medium). The prompt's "only amendment" premise is stale; this is a source-verified correction. **Regression:** + resolved ton conversion debits published price; - unresolvable unit rejected.
