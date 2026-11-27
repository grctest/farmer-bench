# Stage 7 — Throughput check

More orders must actually dispatch and settle after capacity growth, not merely a larger displayed number.

## Intent (docs)

`lat.md/scheduler.md#Scheduling loop` says `createSchedulerSystem` wraps `runScheduler` and settles fuel/wear and crop gates; `lat.md/scheduler.md#Carry-over and resume` covers work beyond available slots.

## Source-verified

- `runScheduler` uses the derived resources to compute `availableSlots` from machines/operators (`scheduler/index.ts:701-707`) and requeues active orders with `phase_capacity` when slots hit zero (`:709-713`). A larger `serviceable.length` therefore raises `availableSlots` directly and lets more active orders advance in the same phase.
- Queued dispatch uses `bookingCrewSlots` from `phaseCapacity` (`:693-700`, `:1089-1094`); more employed crew raises `crewHours` (`capacity.ts:320-322`) and hence slots, subject to reserve holds.
- Settlement is via `effects` applied by `createSchedulerSystem` (fuel, wear, crop-completion gates) registered in the canonical system set (`engine/systems.ts:173-184`) and run by `runTick` (`tick.ts:99-101`). Requeued orders remain in `state.workOrders` for later phases.
- `get_action_capacity` reports `idleMachineSlots`/`idleCrew` from the same derivation (`tools/registry/scheduler.ts:188-210`), so display and dispatch cannot diverge numerically.

## Verdict

**Functional in source.** Capacity expansion propagates to slot math and then to dispatch/settlement. No measured before/after count is claimed because no probe was run.
