# Stage 1 — Orientation

**Question.** Do `get_machinery_status` and `get_action_capacity` show condition,
hours, `outOfService`, and fleet-derived slots, so an agent can plan around real
capacity?

**Docs consulted.** `lat.md/machinery-labor.md#Machinery wear` (wear/grounding is
state-derived, "the same numbers the observation layer publishes"),
`lat.md/scheduler.md#Capacity` ("`capacityResourcesForState` derives machines from
the delivered, serviceable fleet"; "get_action_capacity reports the same slots"),
`lat.md/scheduler.md#Crew capacity caveat`, `lat.md/tools.md#Observations`,
`lat.md/tool-catalog.md#Tool catalog#Observation and memory`.

## What works (source-verified)

- `get_machinery_status` is registered at order 43 in
  `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`. Its handler
  (`invoke`, lines 644–824) publishes, per machine: `condition`, `engineHours`,
  `outOfService`, `hoursUntilService`, `odometerKm`/`dueInKm`, `grounded`
  (`machineGrounded(machine)`, line 711), `delivered` (`machineDelivered`, line 712),
  `availableDay`/`availableYearIndex`, `readyTick`, `partsStatus`, `repairTimeDays`,
  `repairVendor`, `repairResumeWorkOrderIds`, `laidUp`/`layUpYearIndex`,
  `layUpDay`, `sprayerLayUp`, cold-start and fuel-reserve fields. Live caller chain:
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY` ← `machineryToolEntries` →
  `availableToolsForState`/`providerVisibleTools` →
  `src/farmbench/runner/dispatcher.ts#invokeTool`. So a text-only agent can read the
  exact state that gates capacity.
- `get_action_capacity` is registered at order 9 in
  `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`. Its handler
  (lines 200–335) calls `capacityResourcesForState` and returns `machines`,
  `trucks`, `boundMachines`, `schedulableMachines`, `crew`, `effectiveCrew`,
  `schedulableCrew`, `crewHours`, `availableCrewHours`, overhead/duty/milking/chore
  reserves, `queued`, `pausedOrders` and `ownerStatus`. Live caller chain:
  `schedulerToolEntries` → registry → dispatcher → handler →
  `capacity.ts#capacityResourcesForState`/`#capacityTruthView` siblings.
- `src/farmbench/engine/observe.ts#buildObservation` exposes
  `Observation.infrastructure.machines` (lines 3119–3131) with `condition`,
  `grounded`, `laidUp`, `readyTick`, `available` and an `enablingTool`, assembled by
  `src/farmbench/engine/observe-views.ts#projectAssetWatch` (lines 2544–2569),
  which marks each machine `blocked`/`degraded`/`ok` and names `repair_machine` as
  the enabling tool for non-ok assets. So observation, not just the status tool,
  carries the grounded/broken signal.

## What is broken or missing for the agent

- **F2 (Medium) — the slot count has no cause label.** `get_action_capacity` returns
  `machines`/`schedulableMachines` totals only (lines 290–296); `capacityTruthView`
  (`capacity.ts#capacityTruthView`, lines 1039–1083) returns `crewHours`,
  `choreReserveHours`, `slots`, `dispatchSlots` and an optional `governingConstraint`
  for one order — none of it says *which* machine was excluded or why.
  `capacity.ts#groundedMachineCountForState` (lines 147–152) has exactly one caller,
  `capacityResourcesForState` (line 380), and is not surfaced. An agent therefore
  sees a lower slot number after a breakdown with no machine-level explanation from
  the capacity surface alone (it must cross-reference `get_machinery_status`).
- **F6 (Low) — graded condition is invisible in the capacity readout.** The slot
  count is binary: a machine contributes a slot while `condition >= 40`, so decay
  from 100 to 41 does not change `get_action_capacity.machines`. The graded slowdown
  lives in `machinery.ts#machineWorkRateFactor`, consumed by
  `scheduler/index.ts#runScheduler` (line 1111) and `crop-operations.ts` (line 437),
  but that pace factor is not part of `get_action_capacity`. An agent optimizing
  purely on the capacity readout cannot see that a fleet is slowing before it
  grounds.

## How to fix

- Add `excludedMachines: { machineId, reason: 'grounded' | 'out_of_service' |
  'laid_up' | 'undelivered' }[]` and a `machineSlotArithmetic` object to the
  `get_action_capacity` data in `tools/registry/scheduler.ts#schedulerToolEntries`,
  sourced from the same `serviceable` filter in
  `engine/scheduler/capacity.ts#capacityResourcesForState` (reuse
  `groundedMachineCountForState`, `machineLaidUpForYear`, `machineDelivered`,
  `machine.outOfService`). Mirror the fields on `CapacityTruthView`.
- Add `minMachineWorkRateFactor`/`conditionBands` to `get_action_capacity` from
  `machinery.ts#machineWorkRateFactor` so the pre-grounding pace loss is explicit.

**Verdict for this stage:** orientation is functionally sufficient (the agent *can*
find grounded/broken machines and slots), but capacity cause-attribution and graded
pace are missing → F2, F6.
