# Findings and fixes — seam-ordering farmer

Severity ranks: HIGH = breaks the lens guarantee on the live path; MEDIUM = observable gap that hides the break; LOW = documentation/clarity only.

## HIGH-1 — Scheduler consumes prior-tick trafficability

`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (lines 26–43) places `scheduler` at index 3 and `agronomy` at index 4; `src/farmbench/engine/systems.ts#createStandardSystems` keeps the same order (173–191); `src/farmbench/engine/tick.ts#runTick` iterates the array verbatim (99–101). `src/farmbench/engine/scheduler/index.ts#runScheduler` reads `field.trafficable` at 827, 1072, 1432, 1490; `src/farmbench/engine/agronomy.ts#createAgronomySystem` writes it at 1058 in the later slot. Live caller chain: `tools/registry/clock.ts#end_phase` → `runner/phase-advance.ts:105` → `engine/facade.ts#endPhase:317` → `engine/tick.ts#runTick:99-101` → `scheduler/index.ts#createSchedulerSystem:1844` → `runScheduler:827`.

**Fix**: export a pure `trafficabilityForField(state, field, clock, seed)` from `agronomy.ts` (factoring lines 956–970) and call it from `runScheduler`'s four gate sites using `completedClock`. This preserves slot order and golden hashes while making the consumer fresh. If reordering is preferred instead, move `agronomy` before `scheduler` in both `tick.ts#CANONICAL_SYSTEM_ORDER` and `systems.ts#createStandardSystems`, then regenerate `docs/reference/scripted-year-baseline.json`.

## MEDIUM-1 — No disclosure of which tick produced the observed trafficability

`get_fields` (`tools/registry/observe.ts#observeToolEntries`, order 1) publishes `trafficable` with no source-tick stamp; `Observation.fields` (`engine/observe.ts#FieldObservation`) has the same gap. The agent cannot detect the one-tick lag from any public view.

**Fix**: add optional `trafficableAsOfTick` to `FieldObservation` and populate it in the field projection inside `engine/observe.ts#buildObservation`, sourced from the field's last agronomy write (a new optional seam key or the current tick when agronomy just ran).

## MEDIUM-2 — `resumeWeatherPausedOrders` cannot self-heal the lag

`src/farmbench/engine/scheduler/index.ts#resumeWeatherPausedOrders` (1328–…) re-validates resume gates inside the scheduler slot, so it also sees `V_{T-1}`. A field that becomes trafficable in T cannot resume in T.

**Fix**: route its trafficability check through the same `trafficabilityForField` helper; keep `observedConditionsForOrder` (566–589) for soil/weather-only gates.

## LOW-1 — Doc intent vs live order not stated

`lat.md/simulation.md#Tick ordering` describes a fixed canonical order but never says agronomy follows scheduler. A reader can assume producer-before-consumer.

**Fix**: add one sentence to that section naming the actual relative order and the shared-helper mitigation. (This prompt forbids modifying `lat.md/`; recorded here as a documentation fix for the owning agent.)

## Non-findings (verified working)

- `runTick` is the single live tick driver; order validation is unconditional (source-verified).
- `assertSameSystemSet` has a live caller chain (`facade.ts#endPhase` → `runTick:87-89`) and compares exact name sets.
- Agronomy writes a real state mutation each tick; scheduler pauses real work orders — neither is advisory-only.
- RNG and canonical hashing make replays deterministic; the bug is semantic staleness, not non-determinism (source-verified; full-year hash replay not run).
