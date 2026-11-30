# Stage 5 — Interaction with the enterprise

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Soil → yield | `soil.ts#applyNutrients / #applyLime + yield.ts` | source-verified |

## Complete trace

- **Exposed:** n/a
- **Reachable:** correct crop/window
- **Executed:** nutrient/pH pools updated
- **Effective:** yield/quality reads persisted soil
- **Observable:** scouting/soil status
- **Settled:** no separate posting
- **Repeatable:** state persists

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
