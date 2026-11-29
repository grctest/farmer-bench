# Stage 1 — Identity and catalog

**Stage verdict:** Partial (premise drift)
**Findings:** F-L0
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| soil_amendment.json#lime | `catalog/data/products/soil_amendment.json 5-20` | source-verified |
| Catalog loader | `catalog/products.ts#loadProductCatalog` | source-verified |

## Complete trace

- **Exposed:** order_input + lime work order
- **Reachable:** catalog product + cash
- **Executed:** state-derived 3,500c/t price; unit conversion unresolved (F-L0)
- **Effective:** pH response published
- **Observable:** status
- **Settled:** one posting
- **Repeatable:** catalog-backed

## Fix / next step

Correct the "only catalog soil amendment" premise and resolve the ton conversion.
