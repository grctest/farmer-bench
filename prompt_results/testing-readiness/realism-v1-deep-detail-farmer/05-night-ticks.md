# 05 — Night ticks and divergence guard

**Result: REACHABLE. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/simulation.md#Tick ordering`: one canonical order; a divergent system set throws rather than silently changing physics.

## Observed implementation

- `src/farmbench/engine/tick.ts:26-43` — `CANONICAL_SYSTEM_ORDER` has 16 slots (clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation).
- `src/farmbench/engine/tick.ts:80-105` — `runTick` advances the clock (`:95-98`), runs systems in array order (`:99-101`) and calls `assertStateInvariants` (`:102-104`).
- `src/farmbench/engine/tick.ts:87-90` — when `expected` is supplied, `assertSameSystemSet` and `validateSystemOrder` run first; the doc at `:74-79` states silent divergence is a comparability break and throws.
- `src/farmbench/engine/tick.ts:113-127` — `assertSameSystemSet` rejects missing/extra names (no subsets); `:129-149` rejects unknown, duplicate and out-of-order systems.
- `src/farmbench/engine/facade.ts:268+` — `endPhase` uses the cached standard system set keyed by catalog hash, competitors and ruleset (`:275-277`).

## Assessment

The divergence guard is explicit and throws. No probe was run to reproduce a divergence error.
