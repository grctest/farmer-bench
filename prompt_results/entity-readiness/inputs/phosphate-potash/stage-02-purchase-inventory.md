# Stage 2 — Purchase and inventory

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Catalog price/units | `catalog/products.ts#loadProductCatalog / input-market.ts` | source-verified |
| Ledger idempotency | `input-market.ts (delivery-lot guard)` | source-verified |

## Complete trace

- **Exposed:** `order_input` tool
- **Reachable:** cash + catalog product
- **Executed:** debits cash once and adds integer units
- **Effective:** inventory grows
- **Observable:** market/status tools
- **Settled:** single posting
- **Repeatable:** duplicate delivery guarded

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
