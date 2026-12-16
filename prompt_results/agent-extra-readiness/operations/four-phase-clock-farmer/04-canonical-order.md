# Stage 4 — Canonical order

Question: is `CANONICAL_SYSTEM_ORDER` the order systems are really invoked each tick?

## What works

- **source-verified** `src/farmbench/engine/tick.ts:26` lists sixteen slots
  (clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery,
  labor, markets, supplyShocks, competitors, finance, scoring, observation).
- **source-verified** `runTick` (tick.ts:104-148) advances the clock, then iterates the caller's
  `systems` array in array order. `validateSystemOrder` (tick.ts:~180) rejects unknown,
  duplicate, `clock`-named and out-of-order systems using `SYSTEM_INDEX` built from the
  constant, and `assertSameSystemSet` rejects missing/extra names when `expected` is supplied.
- **source-verified** `engine/facade.ts#endPhase` resolves systems via
  `engine/systems.ts#createStandardSystems` and expected names via `standardSystemNames`, so the
  production path is asserted against the constant.
- **source-verified** `clock` is advanced by `runTick` itself and `scoring`/`observation` are
  reporting slots without factories (documented in `simulation.md`), so the constant is a full
  name contract, not the literal iteration list.

## Gaps

None found: order divergence throws before any state changes.

## Fix

None.
