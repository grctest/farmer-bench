# Findings and fixes — overhead reserve / capacity farmer

Severity-ranked. Every finding names the live caller chain or the fixed-seed
probe that observed it.

## F1 (high) — `get_action_capacity.schedulableCrew` never nets bound operators

- **Where:** `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
  → `get_action_capacity` invoke:
  `schedulableCrew: crewAfterReserve.slots` and
  `schedulableBindableCrew: ... (resources.bindableCrew ?? effectiveCrew)`.
  `crewAfterReserve.slots` (`src/farmbench/engine/scheduler/capacity.ts#crewSlotsAfterReserves`)
  is `crewHours > 0 ? effectiveCrew : 0` — raw crew, never operator bindings.
  Dispatch, by contrast, uses
  `availableSlotsFor(effectiveResources, usedMachineIds.size, usedOperatorIds.size, bookingCrewSlots)`
  (`src/farmbench/engine/scheduler/index.ts#runScheduler`), and
  `activateOperationWorkOrder` gates on
  `boundOperatorIds(otherOrders).length >= schedulableCrew`
  (`src/farmbench/tools/registry-work-order-activation.ts` ~line 1159).
- **Observed:** `probes/probe-02-overload-and-net.seed1.out` Part A — after
  `WO-001` binds `row_crop_tractor_150` + `W-owner`,
  `get_action_capacity.schedulableCrew = 1` while
  `capacityTruthView.dispatchSlots = 0`.
- **Impact:** the agent is told a free operator slot exists when none does;
  it retries `activate_work_order` and gets `OPERATOR_BUSY` / `phase_capacity`.
- **Fix:** in the `get_action_capacity` invoke, import `boundOperatorIds` from
  `../../engine/scheduler/work-orders.ts` and compute
  `const usedOperators = boundOperatorIds(state.workOrders).length;` then
  publish `schedulableCrew: Math.max(0, crewAfterReserve.slots - usedOperators)`
  and `schedulableBindableCrew: crewAfterReserve.crewHours > 0 ?
  Math.max(0, (resources.bindableCrew ?? effectiveCrew) - usedOperators) : 0`.
  Keep `crew: effectiveCrew` and add `boundOperators: usedOperators` so the raw
  and net values are both readable.

## F2 (high) — `get_action_capacity` never nets bound truck slots

- **Where:** `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
  returns `trucks: resources.trucks` (fleet count) and no bound/free truck
  field. Dispatch enforces
  `boundTruckSlots(workingOrders, state) >= truckSlots`
  (`src/farmbench/engine/scheduler/index.ts#boundTruckSlots`, both the active
  loop and the queued-promotion loop). The observation slice already computes
  `truckSlotsBound` / `truckSlotsFree` in
  `src/farmbench/engine/observe-views.ts` (~line 7928).
- **Observed:** `probes/probe-03-truck-slots.seed1.out` — one bound truck:
  `get_action_capacity.trucks = 1`; observation
  `truckSlots / truckSlotsBound / truckSlotsFree = 1 / 1 / 0`; a second queued
  haul is held `queued`.
- **Impact:** the tool surface disagrees with the observation and with
  dispatch: an agent scheduling a second haul sees a free truck that cannot
  dispatch.
- **Fix:** in the `get_action_capacity` invoke import `boundTruckSlots` from
  `../../engine/scheduler/index.ts` and return
  `truckSlots: resources.trucks`,
  `truckSlotsBound: boundTruckSlots(state.workOrders, state)`,
  `truckSlotsFree: Math.max(0, resources.trucks - truckSlotsBound)` (reuse the
  observation's exact formula in `observe-views.ts`).

## F3 (medium) — `schedulableCrewSlots` is a dead helper that disagrees with live dispatch

- **Where:** `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`
  returns `max(1, effectiveCrew - 1)` when `reserveHoursPerDay > 0`. It is
  re-exported from `src/farmbench/public/engine.ts` and
  `src/farmbench/public/engine-operations.ts`, but has **no caller in `src/`**
  — only `tests/unit/engine/task-assignments.test.ts` and
  `tests/unit/engine/p2-capacity-night-controls.test.ts`. The live slot
  authority is `crewSlotsAfterReserves` (`capacity.ts`), called by
  `createSchedulerSystem`, `activateOperationWorkOrder`, `get_action_capacity`
  and `capacityTruthView`.
- **Observed:** `probes/probe-05-schedulable-helper-vs-dispatch.seed1.out` —
  crew 3 with reserve 2.36 h: helper returns 2, live dispatch slots = 3.
- **Docs:** `lat.md/scheduler.md#Capacity` states "`availableCrewHours` and
  `schedulableCrewSlots` convert resources into schedulable slots" — the live
  path uses neither (it uses `crewSlotsAfterReserves`).
- **Fix:** delete `schedulableCrewSlots` and its barrel exports (or make it a
  thin wrapper over `crewSlotsAfterReserves` on a real state), and update
  `lat.md/scheduler.md#Capacity` to name `crewSlotsAfterReserves` as the slot
  converter.

## F4 (medium) — the binding truth `dispatchSlots` is never surfaced to the agent

- **Where:** `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView`
  computes `dispatchSlots` via `availableSlotsFor(resources,
  boundMachineIds(state.workOrders).length, boundOperatorIds(state.workOrders).length,
  afterReserves.slots)`. Its only live caller is `capacityWithChoreReserve`
  (`capacity.ts`), which reads `.choreReserveHours` only. No tool result or
  observation field publishes `dispatchSlots`.
- **Impact:** nothing in the public surface tells the agent how many orders
  can actually bind this phase.
- **Fix:** return `dispatchSlots` from `get_action_capacity` (call
  `capacityTruthView(state, context?.catalog?.equipment)` and add
  `dispatchSlots: truth.dispatchSlots`), or compute it inline with
  `availableSlotsFor` so the values cannot drift.

## F5 (low) — `get_action_capacity.crewHours` is pre-reserve while the description promises post-reserve capacity

- **Where:** `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
  description: "Return current phase capacity after overhead, standing-duty,
  milking and enabled one-off chore reserves…"; the returned
  `crewHours: Math.max(0, capacity.crewHours - milkingHoursReserved)` is the
  raw phase crew hours minus milking only. The reserve-adjusted figure is a
  separate field, `availableCrewHours`.
- **Observed:** `probes/probe-01-orientation-and-reserve.seed1.out` —
  `crewHours: 6`, `availableCrewHours: 5.66`, `overheadReserveHours: 1.36`.
- **Fix:** rename `crewHours` to `phaseCrewHours` (or subtract the overhead
  reserve too) and name `availableCrewHours` in the description, so an agent
  cannot read `crewHours` as the usable budget.

## Verified non-findings

- `overheadReserveHoursForState` is live and deducted per phase
  (`probes/probe-01`).
- `availableCrewHours` has a live caller chain
  (`crewHoursAfterReserves` → `crewSlotsAfterReserves`; plus
  `herdWorkPhaseHours` → `herdWorkCompletionGate`).
- `DEFAULT_CAPACITY_RESOURCES` is overridden by live state
  (`probes/probe-06`).
- Overload queues: `probes/probe-02` Part B (1 active / 3 queued).
- Truck slots are enforced in dispatch and double-booking is refused
  (`probes/probe-03`, `machineCapabilityVerdict`).
## Implementation status (post-fix verification, 2026-12-31)

All five findings are now implemented and verified. The original audit evidence
above is left intact; fresh evidence is in the `*.postfix.seed1.out` probe
outputs and `tests/unit/engine/overhead-reserve-capacity-regression.test.ts`.

### F1 (high) — `get_action_capacity.schedulableCrew` never nets bound operators

- **Status:** Implemented and verified.
- **Files / symbols:**
  `src/farmbench/tools/registry/scheduler.ts` (`schedulerToolEntries` →
  `get_action_capacity` invoke).
- **Change:** the bound-operator set now matches `orderHoldsOperator` (active,
  reserved and operator-paused only; weather/zone-blocked pauses release the
  hand). `schedulableCrew` is `max(0, crewAfterReserve.slots - boundOperators)`
  and `schedulableBindableCrew` is `max(0, bindableCrew - boundOperators)` when
  productive crew hours remain. `dispatchSlots` and `bindingConstraint` use the
  same net count. `boundOperators` remains published alongside raw `crew`.
- **Intentional behaviour change:** `boundOperators` no longer counts
  `paused_weather` / `paused_zone_blocked` orders (matching dispatch) and
  `schedulableCrew` reports free operator slots rather than raw crew.
- **Evidence:**
  `probes/probe-07-postfix-surface.seed1.out` `afterBind`:
  `schedulableCrew: 0`, `boundOperators: 1`, `dispatchSlots: 0`
  (`truthDispatchSlots: 0`). `probes/probe-02-overload-and-net.postfix.seed1.out`
  shows `schedulableCrew: 0` after the bind. Regression test
  `tests/unit/engine/overhead-reserve-capacity-regression.test.ts` (F1 block,
  including a `paused_weather` case) passes.

### F2 (high) — `get_action_capacity` never nets bound truck slots

- **Status:** Implemented and verified.
- **Files / symbols:**
  `src/farmbench/tools/registry/scheduler.ts` (`get_action_capacity` invoke
  imports `boundTruckSlots` from `engine/scheduler/index.ts`).
- **Change:** the tool now returns `truckSlots` (fleet), `truckSlotsBound`
  (`boundTruckSlots(state.workOrders, state)`) and
  `truckSlotsFree = max(0, truckSlots - truckSlotsBound)`, matching the
  observation capacity slice and dispatch.
- **Evidence:** `probes/probe-07-postfix-surface.seed1.out` `truckBound`:
  `truckSlots: 1`, `truckSlotsBound: 1`, `truckSlotsFree: 0`,
  `boundTruckSlots: 1`. Regression test F2 block passes and matches
  `buildObservation` `truckSlotsBound`/`truckSlotsFree`.

### F3 (medium) — `schedulableCrewSlots` dead helper / divergent arithmetic

- **Status:** Implemented and verified.
- **Files / symbols:**
  `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` (current
  tree wrapper over `availableCrewHours`), documented in
  `lat.md/scheduler.md#Capacity` as a pure wrapper over the same budget.
- **Change / verification:** the helper now uses the same reserve arithmetic
  as dispatch: an eight-hour crew shift whose hours are consumed by the daily
  reserve returns 0, otherwise it returns the full squad. Its output matches
  `crewSlotsAfterReserves` and `availableSlotsFor` on the seed-1 three-crew
  fixture.
- **Evidence:** `probes/probe-05-schedulable-helper-vs-dispatch.postfix.seed1.out`:
  `schedulableCrewSlots: 3`, `crewSlotsAfterReserves.slots: 3`,
  `dispatchSlots: 3`. Regression test F3 block passes; existing
  `tests/unit/engine/chore-capacity-bypass-regression.test.ts` F3 tests pass.

### F4 (medium) — the binding truth `dispatchSlots` is never surfaced

- **Status:** Implemented and verified.
- **Files / symbols:**
  `src/farmbench/tools/registry/scheduler.ts` (`get_action_capacity` returns
  `dispatchSlots` via `availableSlotsFor`).
- **Evidence:** `probes/probe-07-postfix-surface.seed1.out` fresh
  `dispatchSlots: 1` and after-bind `dispatchSlots: 0` equals
  `capacityTruthView.dispatchSlots`. Regression test F4 block passes.

### F5 (low) — `get_action_capacity.crewHours` pre-reserve vs description

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/tools/registry/scheduler.ts`
  (`get_action_capacity` description and result fields `phaseCrewHours` /
  `crewHours`).
- **Change:** added `phaseCrewHours` as the explicit raw phase-hour field
  (`crewHours` kept as the identical legacy alias to avoid breaking callers),
  and rewrote the tool description to state that `crewHours`/`phaseCrewHours`
  are raw after milking only while `availableCrewHours` is the post-reserve
  budget and `schedulableCrew`/`truckSlotsFree`/`dispatchSlots` are the net
  binding figures.
- **Evidence:** `probes/probe-07-postfix-surface.seed1.out` `fresh`
  (`crewHours: 6`, `phaseCrewHours: 6`, `availableCrewHours: 5.66`,
  `overheadReserveHours: 1.36`). Regression test F5 block passes.

### Verification commands (2026-12-31)

```
bun test tests/unit/engine/overhead-reserve-capacity-regression.test.ts
  -> 6 pass, 0 fail
bun test tests/unit/engine/chore-capacity-bypass-regression.test.ts
  -> 9 pass, 0 fail
bunx biome check src/farmbench/tools/registry/scheduler.ts \
  src/farmbench/engine/scheduler/capacity.ts \
  tests/unit/engine/overhead-reserve-capacity-regression.test.ts
  -> exit 0 (3 pre-existing noShadow warnings on unrelated lines)
bun probe-07-postfix-surface.seed1.ts   # -> probe-07-postfix-surface.seed1.out
bun probe-01..03,05 single-seed re-runs # -> *.postfix.seed1.out (byte-identical)
```

No golden or reference artifacts were regenerated; the report notes the
comparability impact in [verification.md](verification.md).
