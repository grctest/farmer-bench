# Stage 2 — Event rolling

The event system must actually roll a seeded `price_spike` in a default run and be wired into the tick.

## What works

- `price_spike` is in the shipped catalog with `annual_probability:0.2`, `duration_ticks:1`, `affected_systems:['markets']` (`catalog/data/events/events.json:31-39`).
- `[src/farmbench/engine/events.ts#createEventSystem]` (`events.ts:231-313`) iterates every catalog event each phase tick, derives `tickProbability = 1-(1-annualProbability)^(1/1460)` (`:248-255`) and draws phase-addressed `uniform(seed,'events',day,rngPhaseCoordinate(...),0)` (`:274-285`); heat-dome/theft are special-cased but price_spike is not.
- It is wired through `events: run.catalog.events` in `systems.ts:162-164` and the dispatcher session options (`dispatcher.ts:392`), and `events` precedes `markets` in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-40`). `[[lat.md/events-markets#Markets and risks#Events]]`

## What is broken or missing for an AI agent

- The parallel hard-coded `rollEvents`/`EVENT_CATALOG` path (`events.ts:114-152`) is still **dead code** — only re-exported by public barrels (`public/engine-misc.ts:59`, `public/engine.ts:776`), never called in production. A published "roll events" seam suggests behaviour that does not exist.
- `duration_ticks:1` means a rolled spike is active for exactly one tick; the phase-addressed roll spreads triggers across all four phases, so most rolls are not on an evening tool phase (Stage 4/6).

## How to fix

- Remove or route the dead `rollEvents` helper through `createEventSystem`; document the 1-tick window and consider a longer `duration_ticks` so the agent has a realistic chance to perceive and sell into the spike.

## Evidence

- `events.json:31-39`; `events.ts:114-152,231-313`; `systems.ts:162-164`; `dispatcher.ts:392`; `tick.ts:26-40`; `public/engine-misc.ts:59`, `public/engine.ts:776`.
- `[[lat.md/simulation#Determinism]]`; probe unrun (EIO) — roll path verified by source caller chain.
