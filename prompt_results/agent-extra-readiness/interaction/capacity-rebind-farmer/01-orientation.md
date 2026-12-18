# Stage 1 — Orientation

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none (fixed-seed probe skipped).

Question: before any purchase, can the agent observe current capacity resources,
dispatch slots and idle capacity through the public tool surface?

## What works

- **`get_action_capacity` is registered and reachable.** It is a `*` phase scheduler
  tool at `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
  (order 9, `scheduler.ts:190-336`), installed into the registry at
  `src/farmbench/tools/registry.ts:152`. Its payload publishes `windowHours`,
  `crewHours`, `availableCrewHours`, `overheadReserveHours`,
  `choreHoursReserved`, `crew`, `machines`, `trucks`, `boundMachines`,
  `schedulableMachines`, `schedulableCrew`, queue depth and owner-hours status
  (`scheduler.ts:265-334`).
- **The dispatcher derives capacity for every tool call, not once at boot.**
  `src/farmbench/runner/dispatcher.ts:1537-1542` builds `toolContext.capacityResources`
  from `capacityResourcesForState(session.run.state, session.capacityResources)` on
  each invocation, so handlers see live resources.
- **The observation carries a capacity slice.**
  `src/farmbench/engine/observe.ts#Observation.capacity` (`observe.ts:2715-2722`)
  is filled at `src/farmbench/engine/observe-views.ts:5323-5336` with
  `active`, `queued`, `paused`, `machineSlots`, `crewSlots` and
  `serviceableTrucks`, all from `capacityResourcesForState(state)` and live
  work-order/fleet state.
- **The agent is pointed at the enabling purchase/hiring tools before investing.**
  `src/farmbench/engine/labour-management.ts#crewStrategyHint` (`labour-management.ts:153-164`)
  is surfaced as `observation.crewHint` (`observe.ts:4379`); with no hands it reads
  `crew: 0 hired; a solo run is viable — hire_worker and delegation are optional`.
  `buy_machine` and `hire_worker` are registered through `machineryToolEntries`
  and `laborToolEntries` (`registry.ts:189-190`), and schema fallbacks expose
  their argument surfaces (`src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`,
  `#COMMON_TOOL_ARG_KEYS`, `hire_worker` keys in `input-schema-fallbacks.json`).

## What is broken or missing

- **No explicit idle/dispatch-slot signal on the observation.** The board shows raw
  `machineSlots`/`crewSlots` and active/queued/paused counts, but not the number of
  slots dispatch can actually bind right now. `capacityTruthView`'s `dispatchSlots`
  (`capacity.ts:1031, 1057-1062`) exists but is never exposed to a tool (finding M1).
- **No per-asset attribution.** The agent sees totals, not which machine/hand
  contributes which slot, nor why a bought-but-undelivered unit contributes zero
  (finding M2).
- **Contractor capacity is not distinguished from dispatch capacity.**
  `hire_contractor` books a separate physical pool (`contractor-capacity.ts`), not
  scheduler slots; neither the tool description nor the observation labels the
  difference, so "hire crew" is ambiguous to the agent (finding L5).

## Fix

1. Add `dispatchSlots`, `idleMachineSlots` and `idleCrewSlots` to
   `get_action_capacity`'s `data` payload, sourced from
   `capacity.ts#capacityTruthView` (`src/farmbench/tools/registry/scheduler.ts`,
   `scheduler.ts:265-334`).
2. Add a `contributions`/`excluded` breakdown to `CapacityTruthView` and to the
   observation `capacity` slice (`observe-views.ts:5323-5336`) with machine id,
   worker id, delivered/grounded/out-of-service state and reason.
3. State in the `hire_contractor` tool description that contractor crew-days do
   not change dispatch slots (`src/farmbench/tools/registry/machinery/hire-contractor.ts:207-208`).
