# Stage 7 — Throughput check

Do more orders actually dispatch and settle after a purchase, not merely display a larger number?

## Intent (docs)

`lat.md/scheduler.md#Scheduling loop`: chosen orders are bound, progressed and completed through the work-order lifecycle.

## Source-verified

- `scheduler/index.ts#runScheduler:620-695` derives `effectiveResources` from state, computes `phaseCapacity` (`:695`), binds orders to machines/operators, posts fuel/wear and completes work; `assertStateInvariants(next)` at `:1268`. **[source-verified]**
- `get_action_capacity` reports slots from the same `capacityResourcesForState`, so display and dispatch cannot diverge for machines/trucks. **[source-verified]**

## Verdict

**Works at the mechanism level.** A newly delivered, serviceable machine increases `machineHours` and therefore dispatchable slots. No full fixed-seed before/after dispatch count was captured (no `bun`), so this verdict is source-verified plus helper-probed, not a claimed transcript.
