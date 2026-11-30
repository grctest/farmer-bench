# Stage 1 — Identity and catalog

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| fertilizer-n catalog | `catalog/data/products/fertilizer.json / catalog/products.ts` | source-verified |
| Live product/id helpers | `fertilizer.ts#isFertilizerProductId / #fertilizerNutrientApplication` | source-verified |

## Complete trace

- **Exposed:** order_input + fertilize work orders
- **Reachable:** catalog product + cash
- **Executed:** state-derived price/unit; caller price ignored
- **Effective:** N moves to soil pool
- **Observable:** catalog/market status
- **Settled:** one posting
- **Repeatable:** catalog-backed identity

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `EXPIRED_PRODUCT`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
