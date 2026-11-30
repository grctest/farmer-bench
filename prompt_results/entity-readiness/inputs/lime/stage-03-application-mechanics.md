# Stage 3 — Application mechanics

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| pH response | `soil.ts#applyLime 668-680 / #phQualityFactor 690-697` | source-verified |
| Rate guard | `tools/registry-work-order-lime.ts 50-63` | source-verified |
| Live completion | `crop-operations.ts 435-438 / 1468+` | source-verified |

## Complete trace

- **Exposed:** lime work order
- **Reachable:** inventory + field
- **Executed:** rate bounded to (0,10] t/ac
- **Effective:** surface pass credits 30% now; later tillage takes full credit
- **Observable:** status
- **Settled:** one posting
- **Repeatable:** state persists

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `fertilizer.ts`, `ledger.ts`, `scoring.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
