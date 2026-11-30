# Stage 7 — Failure modes and recovery

**Stage verdict:** Partial
**Findings:** F-I1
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

Remove caller-controlled expiry override.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-I1`. No runtime provider or full suite was run.
