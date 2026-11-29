# Stage 1 — Identity and catalog

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| fertilizer-p2o5 / -k2o catalog | `catalog/data/products/fertilizer.json / catalog/products.ts` | source-verified |
| Conversion helpers | `soil.ts#p2o5KgHaToElementalPKgHa / #k2oKgHaToElementalKKgHa` | source-verified |

## Complete trace

- **Exposed:** order_input + fertilize work orders
- **Reachable:** catalog product + cash
- **Executed:** state-derived price/unit
- **Effective:** P/K conversion applied
- **Observable:** status
- **Settled:** one posting
- **Repeatable:** catalog-backed

## Fix / next step

No fix required.
