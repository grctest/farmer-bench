# Stage 4 — Best and worst use

**Stage verdict:** Functional (rate bounded)
**Findings:** F-I5
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Efficacy/loss curves | `nutrient-timing.ts / soil.ts` | source-verified |
| Guard checks | `registry-work-orders.ts / registry-work-order-lime.ts` | source-verified |

## Complete trace

- **Exposed:** application work order
- **Reachable:** inventory + field
- **Executed:** rate/timing/window guards
- **Effective:** surface pass books 30% now and a later tillage pass takes full credit
- **Observable:** notices/ignoredArgs
- **Settled:** one posting
- **Repeatable:** second cycle guarded

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `fertilizer.ts`, `ledger.ts`, `scoring.ts`. Open finding(s) carried here: `F-I5`. No runtime provider or full suite was run.
