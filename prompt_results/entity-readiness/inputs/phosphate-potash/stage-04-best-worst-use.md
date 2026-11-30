# Stage 4 — Best and worst use

**Stage verdict:** Partial
**Findings:** F-I1, F-I2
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
- **Effective:** over-application is priced only through extra inventory and downstream penalties
- **Observable:** notices/ignoredArgs
- **Settled:** one posting
- **Repeatable:** second cycle guarded

## Fix / next step

Add a published max rate and engine-owned expiry for fertilizer products.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-I1`, `F-I2`. No runtime provider or full suite was run.
