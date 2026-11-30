# Stage 7 — Failure modes and recovery

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Rejection codes | `registry-work-orders.ts / registry-work-order-lime.ts` | source-verified |

## Complete trace

- **Exposed:** work-order tool
- **Reachable:** all guards reachable
- **Executed:** rejections post nothing
- **Effective:** no minted effect on rejection
- **Observable:** specific codes
- **Settled:** no destructive side effect
- **Repeatable:** guards fail closed

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `fertilizer.ts`, `ledger.ts`, `scoring.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
