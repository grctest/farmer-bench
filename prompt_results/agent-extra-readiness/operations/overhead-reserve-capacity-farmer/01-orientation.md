# Stage 1 — Orientation

Question: does the agent see crew hours, truck slots and the per-phase overhead reserve before
placing orders?

## Exposure and reachability (source-verified)

The tool is real and callable through the public surface on every phase:

- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (`:190-338`) registers
  `get_action_capacity` at `order: 9`, `domain: 'scheduler'`, `action: 'capacity'`, `phase: '*'`,
  with no mutating effect and `code: 'OK'`.
- Live caller chain: `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) ←
  `schedulerToolEntries` → `availableToolsForState` (phase filter) →
  `src/farmbench/runner/dispatcher.ts#invokeTool` → `toolContext` (`:1537-1554`) →
  `tool.invoke(state, normalizedArgs, toolContext)` (`:1556`). The handler at
  `registry/scheduler.ts:200-336` is therefore the agent-facing view.
- `lat.md/tools.md#Agent tools#Tool registry` and `#Dispatcher sessions`, and
  `lat.md/tool-catalog.md#Field and animals`, describe exactly this three-layer arrangement;
  `lat.md/simulation.md#Phase clock` explains why `phase: '*'` matters (10 rounds in each
  interactive phase, 0 at Night, so a read must work in all five windows).

## What works

- The result exposes the reserve numbers the agent needs before committing orders:
  `overheadReserveHours` (`:284`), `overheadReserveHoursPerDay` (`:285`, from
  `capacity.ts#overheadReserveHoursForState`), `availableCrewHours` (`:286`, from
  `crewSlotsAfterReserves`), plus `dutyHoursReserved`, `milkingHoursReserved`,
  `choreHoursReserved`, `choreReservationEnabled`, `choreHoursByOperator` (`:277-283`).
- Fleet/crew counts are exposed: `crew`, `effectiveCrew`, `machines`, `trucks` (`:288-291`),
  `boundMachines`, `schedulableMachines` (`:292-296`), `schedulableCrew` (`:297`), queue depth
  (`queued`, `pausedWeather`, `active`, `workOrders`) and owner hours (`:287`,
  `ownerHoursForState`).
- The published `docs/reference/tools/scheduler.json#get_action_capacity` advertises phase `*`
  and a read-only description naming "overhead, standing-duty, milking and enabled one-off chore
  reserves, with queue depth and schedulable crew" — intent matches the fields that exist.

## What is broken or missing for the agent

- **Free operator slots are not published.** `schedulableCrew` is
  `crewAfterReserve.slots` (`registry/scheduler.ts:297`), which is `effectiveCrew` whenever any
  productive crew hour remains (`capacity.ts#crewSlotsAfterReserves:751-759`). It never subtracts
  `boundOperatorIds(...)`. An exhausted or unqualified owner also still counts: the tool reports
  `crew`/`effectiveCrew = 1 + employed` (`capacity.ts:389`) while dispatch rejects that operator
  through `operatorQualifiedForOperation` (`scheduler/index.ts:938-962`). This is F1.
- **Free truck slots are not published.** `trucks` is the raw serviceable count
  (`capacity.ts:398`); the dispatch cap `boundTruckSlots(...) >= truckSlots`
  (`scheduler/index.ts:798-799, 833-836, 1257-1262`) is invisible to the caller. F1.
- **Two different "crew hours" numbers.** `crewHours` (`registry/scheduler.ts:272-276`) is
  `capacity.crewHours - milkingHoursReserved` only; it does **not** deduct the overhead reserve,
  whereas `availableCrewHours` (`:286`) does. An agent that plans from `crewHours` sees the hero
  schedule; only `availableCrewHours` is the reserve-bound figure. F1.
- The schema (`docs/reference/tools/scheduler.json:42-59`) types the result as `data: {}` — the
  agent must discover the field names at runtime; there is no typed contract for the free-slot
  fields that are missing.

## Fix

In `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (the `get_action_capacity`
invoke body) add `boundOperators`, `freeOperatorSlots`, `boundTrucks` and `freeTruckSlots`
(derived from `boundOperatorIds` in `work-orders.ts` and `boundTruckSlots` in
`scheduler/index.ts`), publish `dispatchSlots` from `capacity.ts#capacityTruthView`, and either
make `crewHours` reserve-adjusted or rename it `nominalCrewHours` so it cannot be mistaken for
`availableCrewHours`. Give the result a typed output schema in
`docs/reference/tools/scheduler.json`.

**Evidence:** source-verified; no runtime probe (skipped by instruction).
