# Stage 6 — Dispatch loop

`runScheduler` must call the sort/preempt/select helpers and settle the chosen orders, not merely report them.

## Intent (docs)

`lat.md/scheduler.md#Scheduling loop` says `createSchedulerSystem` wraps `runScheduler`, posts fuel/wear costs and gates crop completion.

## Source-verified chain

- `src/farmbench/engine/scheduler/index.ts#runScheduler:599-607` validates `fieldHours`/resources, recomputes `effectiveResources = capacityResourcesForState(state, resources, equipment)` (`:620-624`), resumes weather-paused orders (`:646-654`), sorts active orders (`:666-668`) and computes slot availability from machine/operator bindings (`:687-707`).
- Active orders that lack slots are requeued with reason `phase_capacity` (`:709-713`); otherwise they are advanced with hour/fatigue/trafficability gates. When a queued order cannot bind resources, `preemptQueuedOrder` is tried (`:1132-1159`).
- Queued orders are dispatched in the `while` loop at `:1063` using `selectNextQueuedOrder`; capability, haul and certification checks gate dispatch (`:1040-1057`, `:1098-1125`).
- Settlement: `effects` collected by `runScheduler` are applied by `createSchedulerSystem` (`scheduler/index.ts` factory, documented in `lat.md/scheduler.md#Scheduling loop`), which posts fuel and wear ledger costs and gates crop completion. The system is registered in the canonical tick set (`engine/systems.ts:173-184`) and invoked by `runTick` (`engine/tick.ts:99-101`).

## Verdict

**Functional.** The live loop calls all three helpers and chosen orders are advanced and settled through effects; no notice-only dispatch path exists.
