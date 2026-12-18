# Stage 4 — Crew-hour slots

Question: does `availableCrewHours` bound how many operator slots bind in a phase?

## What works (source-verified)

- `capacity.ts#availableCrewHours` (`:598-610`) returns
  `max(0, capacity.crewHours - reserve * windowHours / 24)`, the reserve-adjusted hours for the
  phase. Live callers: `crewHoursAfterReserves` (`:622-628`),
  `registry/scheduler.ts#get_action_capacity:286` (published as `availableCrewHours`), and
  `herd-work.ts#herdWorkPhaseHours:225-228` (gates mustered herd work with
  `herdWorkCompletionGate:232-245`).
- `crewHoursAfterReserves` additionally subtracts the rostered/on-call claim
  (`workforce.ts#crewHoursAfterReserve:921-927`) and prorated parlor hours
  (`capacity.ts#parlorHoursForState:415-437`, `:629-639`).
- `crewSlotsAfterReserves` (`:751-759`) returns `slots = crewHours > 0 ? effectiveCrew : 0`, so a
  phase with no productive hours after reserves admits no slot. Callers:
  `registry/scheduler.ts:220-225`, `registry-work-order-activation.ts#activateOperationWorkOrder:1011-1016`,
  `scheduler/index.ts:709-716`, and `capacity.ts#capacityTruthView:1047-1052`.
- Slot count really is consumed: `scheduler/index.ts:782-788` computes
  `availableSlots = min(machines - usedMachines, bookingCrewSlots - usedOperators)`, and
  `:1193` decrements `remainingCrewHours` per progressed order; the per-order field-hour slice is
  `min(fieldHours, remainingCrewHours / max(1, availableSlots))` (`:838-841`).
- The activation gate honors the "zero productive hours" rule explicitly: crew saturation only
  queues when `schedulableCrew > 0` (`registry-work-order-activation.ts:1042-1046`), matching
  `lat.md/scheduler.md#Crew capacity caveat`.

## What is broken or missing

- **Slots are all-or-nothing.** `crewSlotsAfterReserves` keeps `slots = effectiveCrew` for any
  positive hour remainder, so two orders can bind even when only a fraction of one operator's
  hours remain; the bounded hours are recovered later by `remainingCrewHours` in dispatch, not at
  activation. The agent's `schedulableCrew` therefore overstates what can finish this phase.
- **The slot count includes operators dispatch will reject.** `effectiveCrew = 1 + employed`
  (`capacity.ts:389`) and `crewSlotsAfterReserves` does not filter by qualification, illness,
  injury, fatigue ≥ 90, or the 1.5× shift cap; dispatch does (`scheduler/index.ts:849-903`
  exhaustion pause, `:938-962` qualification, `operatorQualifiedForOperation`). The prior audit of
  the farm-owner persona recorded the same OWN-11 symptom; it is unchanged in this checkout.
  Both feed F1.
- `schedulableCrewSlots` (`:766-779`) is a competing formula that would cap `effectiveCrew` at
  `max(1, crew-1)`, but it has no caller (F2), so it does not soften the overstatement.

## Fix

In `capacity.ts#crewSlotsAfterReserves`, derive slots from operators that can actually be bound
(for example filter `state.labour?.workers` with the same availability predicate dispatch uses,
and the owner with `fatigue < 90`), and clamp by `floor(crewHours / HOURS_PER_ORDER_PHASE_TICK)`
so a nearly-empty hours budget cannot advertise a full slot row. Have `get_action_capacity`
publish that filtered count as `freeOperatorSlots` (F1). Delete or rename `schedulableCrewSlots`
(F2).

**Evidence:** source-verified; no runtime probe per instruction.
