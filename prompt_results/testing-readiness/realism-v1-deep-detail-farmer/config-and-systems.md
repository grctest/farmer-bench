# Configuration, ruleset, and system order

Docs: `lat.md/architecture.md#Rulesets and comparability`; `lat.md/simulation.md#Tick ordering`.
Source: `src/farmbench/engine/run-config.ts`, `tick.ts`, `systems.ts`.

## Observed (source-verified)

- One ruleset: `resolveRunConfig` always resolves `rulesetId: 'realism_v1'`; there is no ruleset or compounding switch in `RunConfigSelection` (`lat.md/architecture.md#Rulesets and comparability`).
- `SPATIAL_DEFAULTS` is `cellM: 1, zonesEnabled: true, gridEnabled: true` (run-config.ts:82-86). `resolveSpatialConfig` admits only 1/5/10 m and throws `RangeError` otherwise (112-126); `resolveLivestockDetail` admits `herd|cohort|individual` and defaults to `individual` (128-140).
- `CANONICAL_SYSTEM_ORDER` (tick.ts:26-43) has sixteen slots: clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation. `clock` is advanced by `runTick`; `scoring` and `observation` are reporting passes with no factory.
- `assertSameSystemSet` (tick.ts:127-147) compares names only and throws on any missing or extra system; `validateSystemOrder` (149+) rejects unknown/duplicate/out-of-order systems before any state changes.
- `runTick` advances the clock first and hands the pre-advance clock to systems as `completedClock`, so a system prices the phase that just closed.
- `gridTickEnabled` (grid-tick.ts:545-550) is now purely data-presence based (`gridRef` and `zones` on a field), with no `standard` ruleset branch - consistent with the single realism mode, and keeps seam-absent states byte-identical.

## Verdict

**Guarded**: a divergent system set throws rather than silently changing physics; invalid cell sizes and detail levels are rejected; the ruleset cannot be switched.
