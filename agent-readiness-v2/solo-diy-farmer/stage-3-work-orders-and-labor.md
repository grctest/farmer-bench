# Stage 3 — Work execution (work orders, owner operator, capacity, rounds)

## Intended behavior (lat.md)

`lat.md/scheduler.md#Work orders` says work orders are the single mutation path for field and livestock operations, advanced by a capacity-bounded scheduler; `#Scheduling loop` says it assigns qualified operators, honors daylight, and supports preemption; `#Supervisor hierarchy` says the farm starts with only the owner. `#Capacity` says crew, machines, and trucks bound how much work a phase can absorb, and `#Crew capacity caveat` says `capacityResourcesForState` derives slots from employed hands and the delivered fleet with `DEFAULT_CAPACITY_RESOURCES` as a floor, so `get_action_capacity` reports the same slots the scheduler can bind. `lat.md/simulation.md#Phase clock` says the three interactive phases have per-phase round limits.

## What works now

- `start_work_order`/`activate_work_order` bind `W-owner` as operator. The shipped scripted run planted and harvested with `operatorId: 'W-owner'` and no crew (verified: 1 harvested lot on seed 1). `verify_field`, `manage_*` chores, `end_phase`, `end_day`, `reflect` all work through the dispatcher with no employed-worker predicate.
- **Qualification gates are satisfiable without hired hands.** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:177-218` returns `!isOwnerUnavailable(...)` for `W-owner` (185-189); the spray/WPS certificate, haul skill floor, and CDL gates (196-216) apply only to hired hands. Impartial gates were live in the probe: a day-2 `plant_field` returned `FROST_RISK` with `requiresOverride: true` (real frost gate), matching the documented frost/soil-temperature gating in `lat.md/crops.md#Planting timing and weather losses`.
- FIXED since v1 — **capacity honesty**: `get_action_capacity` now derives resources from state via `capacityResourcesForState` (`src/farmbench/tools/registry/scheduler.ts:106-112`; `src/farmbench/engine/scheduler/capacity.ts:49-69`), reports the overhead reserve and machine/crew slots, and includes the live `ownerStatus` payload (175-178). Probe: 10 serviceable machines, reserve 1.36h, `availableCrewHours: 11.66`, `schedulableCrew: 1`.
- FIXED since v1 — **work-order honesty**: crop-work creation binds a runnable machine/operator or queues the order via `maybeActivateCropWorkOrder` → `queueWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1376,1445`) instead of charging seed for a `proposed` order that never runs; activation of an already-scheduled order is idempotent. Repairing a machine auto-resumes `paused_operator` breakdown orders (`src/farmbench/engine/scheduler/index.ts:795-854`).
- FIXED since v1 — **provider guidance**: the prompt cheat-sheet documents `machine_id`/`operator`, `activate_work_order(id, machineId, operatorId)`, machine-breakdown recovery, frost override, reflection blocks `end_phase`, and "batch reads; every round is charged (morning allows 5)" (`src/farmbench/providers/prompt.ts:91-95,100-119,213-221`).

## What is broken or missing now

1. **Round budget still silently closes the phase (S5).** `PHASE_WINDOWS` gives morning 5 / afternoon 4 / evening 4 rounds (`src/farmbench/engine/clock.ts:20-49`); `MAX_REFLECTION_ROUNDS = 3` and `MAX_ROUNDS_PER_DAY = 16` (52-58). `src/farmbench/runner/dispatcher.ts#closePhaseAtRoundLimit:528-587` calls `advanceInteractivePhase` as soon as `roundsUsed >= maxRounds`, and `invokeTool` (669-677) attaches the closure to the *normal successful envelope*. Probe (seed 1):

   ```
   call 3: phase=morning  phaseClosed=none
   call 5: phase=afternoon phaseClosed={"reason":"round_budget_exhausted",...}
   call 6: phase=afternoon phaseClosed=none
   ```

   The 5th call succeeds, so an agent that does not inspect the envelope's top-level `phaseClosed` simply loses its remaining morning actions. `invokeToolCore` (745-758) returns `ROUND_BUDGET_EXHAUSTED` only for a call after auto-close. Three interactive phases × 16 rounds/day were enough for the seed-1 scripted strategy (0 forced closures there), but the truncation risk is silent.
2. **Default capacity still reports two crew for one person, and owner hours are not enforced at activation (S4).** `DEFAULT_CAPACITY_RESOURCES.crew = 2` (`src/farmbench/engine/scheduler/capacity.ts:34-38`) is used as a floor: `capacityResourcesForState` computes `crew = Math.max(base.crew, 1 + employed)` (65), so with zero employed hands `effectiveCrew = 2` and morning `crewHours = 6 × 2 = 12` (probe-confirmed). `SUSTAINABLE_DAILY_HOURS = 10` / `REST_DAY_AFTER_DAYS = 7` (`src/farmbench/engine/wellbeing-system.ts:11,14`) are never enforced as a booking cap. The one-binding fleet and `schedulableCrewSlots` holding back one slot (capacity.ts:184-197) incidentally keep the solo loop functional, but the readout overstates one-person capacity.
3. **Reflection narrows the tool surface without telling the observation (S5/N1).** Probe: with `reflectionPhase === true`, `get_action_capacity` and `get_owner_status` returned `PHASE_NOT_ALLOWED`, `get_memory` returned `OK`, and `reflect` returned `PHASE_NOT_ALLOWED` because three rejected/OK reflection calls had already auto-closed reflection (`MAX_REFLECTION_ROUNDS = 3`). Rejected reflection calls still charge a round (`src/farmbench/runner/dispatcher.ts#rejectedToolEnvelope` with default `chargeRound: true`), so an agent that checks status during reflection can lock itself out of `reflect`.
4. **`end_day` on a quiet morning advances a second full day (N2).** `src/farmbench/runner/phase-controller.ts#closeDayIfReflecting:83-100` documents that the reflection flag is incidental and calling `end_day` on a quiet morning advances another day. Probe: day 2 morning → day 3 morning.

## Exact fixes

- `src/farmbench/runner/dispatcher.ts#closePhaseAtRoundLimit:528-587`: do not auto-close on the successful call. Return the result with `roundsLeft: 0` and a `phaseClosing: true` advisory; require an explicit `end_phase`. If auto-close stays, surface `phaseClosed` in `Observation` (stage 1 fix) and add a `roundsLeft === 1` high-severity advisory on every envelope.
- `src/farmbench/engine/clock.ts#PHASE_WINDOWS` / `dispatcher.ts#maxRoundsForPhase`: expose `rounds`/`maxRounds` in `Observation` so a long-horizon agent can budget reads and writes.
- `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES:34-38` + `capacityResourcesForState:49-69`: derive crew from `1 + employed` (owner always counts as one) rather than a hard-coded floor of 2 when reporting solo capacity; add `ownerHoursBudget`/`ownerHoursUsed` to `get_action_capacity` from `src/farmbench/engine/wellbeing-system.ts` and reject activation when remaining daily owner hours are below the operation's planned hours (`REST_DAY_RECOMMENDED` after 7 consecutive days).
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` reflection path: do not charge a round for rejected read-only calls during reflection, or exempt `reflect`/`get_owner_status` from the reflection round budget; add a `roundsLeft` hint to the reflection observation.
- `src/farmbench/runner/phase-controller.ts#closeDayIfReflecting:92-100`: add an `advanceOneDay` tool with explicit semantics, or make `end_day` reject outside reflection with `NOT_IN_REFLECTION` and a `skippedDay` preview.

Cross-reference: [findings-and-fixes.md](findings-and-fixes.md) (S4, S5, N1, N2), [stage-4](stage-4-daily-life.md).
