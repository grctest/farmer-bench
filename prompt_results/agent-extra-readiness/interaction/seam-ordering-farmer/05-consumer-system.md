# Stage 5 — Consumer system

Persona step: confirm what the scheduler reads and whether it is fresh.

## Source-verified consumer reads

`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (1844–2250) is the live `scheduler` TickSystem, assembled in `systems.ts#createStandardSystems:173-184`. It derives resources via `capacityResourcesForState` (1854), runs `runNightAutomations` at night (1856–1863), then dispatches through `runScheduler`.

`src/farmbench/engine/scheduler/index.ts#runScheduler` (599–…) reads the persisted field flag:
- line 827: `(!field.trafficable && !trafficOverrideFor(order))` pauses an active order as `weather` with reason `field not trafficable`;
- lines 1072, 1432, 1490 repeat the same predicate on other dispatch/resume paths;
- `trafficOverrideFor` (592–596) reads `order.trafficOverride`/`effectData.trafficOverride` only as an opt-out.

`observedConditionsForOrder` (566–589) independently recomputes soil temp/moisture and rain for resume gates, but it does **not** recompute trafficability; the trafficability gate still uses `field.trafficable`.

## What works / what is broken

- **Works**: the consumer is live and the gate is functional — an untrafficable field really pauses work orders and emits an actionable notice.
- **Broken**: it reads `state.fields[].trafficable` as delivered by the previous tick. `runScheduler` has no call into `createAgronomySystem`'s computation; `lat.md/scheduler.md#Scheduling loop` describes "gate crop completion" but does not state the one-tick lag.
- **Fix**: in `runScheduler`, replace the four `field.trafficable` reads with the shared `trafficabilityForField(...)` helper proposed in `04`, using `completedClock` and the same seed; keep `trafficOverrideFor` unchanged. This makes consumer and producer agree within one tick without changing slot order or hashes.
