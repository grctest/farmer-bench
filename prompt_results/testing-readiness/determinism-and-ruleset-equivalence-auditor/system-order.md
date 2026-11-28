# System order

Checks that `runTick` throws on a divergent system set rather than silently changing physics.

## Documented intent
- `lat.md/simulation.md#Tick ordering`, `lat.md/architecture.md`: exact system-set guard on every tick.

## Current source
- `runTick(state, systems = [], context = {}, expected?, options?)` calls `assertSameSystemSet` only when `expected !== undefined`, then always calls `validateSystemOrder`. `[source-verified]` (`engine/tick.ts:80–95`).
- Production callers pass `expectedSystems` from the session. `[source-verified]` (`runner/dispatcher.ts` session construction).

## Finding
- **DA-1 (still open, Medium):** the exact-set rejection is optional at the API seam; docs state it unqualified. No live divergence observed because production callers supply `expected`. `[source-verified]`.

## Verdict
Production guard: **pass**. Contract sharpness: **gap**.
