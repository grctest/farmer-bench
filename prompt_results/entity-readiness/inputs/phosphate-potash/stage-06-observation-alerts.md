# Stage 6 — Observation and alerts

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Observation | `observe.ts#buildObservation` | source-verified |

## Complete trace

- **Exposed:** status/scouting tools
- **Reachable:** inventory/field state
- **Executed:** read-only projections
- **Effective:** rate/window disclosed
- **Observable:** next enabling tool disclosed
- **Settled:** n/a
- **Repeatable:** n/a

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
