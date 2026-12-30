# System-set construction

## Scope

Trace `createStandardSystems` and `standardSystemNames`; is the tick system list fixed regardless
of how many domains are active?

## What the code does

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` is the fixed 16-slot order
  (`clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery,
  labor, markets, supplyShocks, competitors, finance, scoring, observation`).
- `src/farmbench/engine/systems.ts#standardSystemNames(options)` and
  `createStandardSystems(options)` are **option-driven**, not domain-driven. Conditional slots
  are keyed on option presence: `events`, `animals` (livestock), `apiary`, `supplyShocks`,
  `competitors`. They never call `activeDomains`.
- The facade (`facade.ts:307-319`) and dispatcher (`dispatcher.ts:447-480`) pass a fixed option
  set that always includes `animals: run.catalog.animals`, `apiary: run.catalog.apiary`,
  `events: run.catalog.events`, plus `catalogSystemOptions(...)` (equipment, diesel, supplyShocks,
  ecosystem programs, certifications, climate) and `competitors` when the catalog has them.
  Therefore the assembled set is identical before and after domain growth.

## Probe (seed `"1"`)

- Dispatcher `session.systems` and `session.expectedSystems` both contain the same 13 names
  (`climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor,
  markets, supplyShocks, competitors, finance`) before and after `manage_bees establish` and
  after two `end_phase` ticks (probe A).
- Engine probe B: `standardSystemNames(options)` equal for base and grown states
  (`namesEqual = true`), `createStandardSystems` equal (`builtEqual = true`), and the built set
  matches the names (`buildMatchesNames = true`).

## Drift risk: the observation fallback (F2)

`src/farmbench/engine/observe.ts#observedSystemNames` (lines 5198-5211) rebuilds an
`options` object from live state — adding `animals` only when `state.livestock.length > 0` and
`apiary` only when `state.apiary.length > 0`, and omitting `competitors` entirely. Any
`buildObservation(state)` call that does not pass `systemNames` (the dashboard, play, Elysia turn
context and replay paths) therefore publishes a **domain-dependent** `systems` list that is also
incomplete relative to the real tick set. This does not change what `runTick` runs, but it makes
the observation disagree with the contract a reader expects.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **fixed for the tick path**; **drifts in the non-dispatcher observation fallback**.

