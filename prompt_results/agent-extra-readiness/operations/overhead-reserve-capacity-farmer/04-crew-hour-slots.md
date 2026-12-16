# Stage 4 — Crew-hour slots

Question: does `availableCrewHours` bound how many operator slots bind in a phase?

## What works

- **source-verified** `availableCrewHours(capacity, reserveHoursPerDay)` (:598-610) returns
  `max(0, crewHours - reserve*window/24)`, and `crewHoursAfterReserves` also subtracts the
  rostered reserve and the milking-parlour hours (:617-633).
- **source-verified** `crewSlotsAfterReserves` returns `slots: crewHours > 0 ? effectiveCrew : 0`
  (:744-752), so a zero-hours phase admits no operator slots; the activation gate then queues
  (`registry-work-order-activation.ts:1040-1065`).
- **source-verified** the scheduler decrements `remainingCrewHours` as orders progress
  (`scheduler/index.ts:1197`), so hours are consumed within a phase.

## Gaps

- Slots are all-or-nothing on positive hours; the number of slots is `effectiveCrew` regardless of how few hours remain. Two orders each needing hours beyond the remaining budget can both bind, because the per-order reservation (`HOURS_PER_ORDER_PHASE_TICK`) is checked against the worker's daily shift, not against the phase's remaining hours in the gate.
- `schedulableCrewSlots` (:759-772) is a second, simpler formula (`max(1, crew-1)`) that no internal caller uses; it is exported publicly and can disagree with `crewSlotsAfterReserves`.

## Fix

- Gate activation on `remainingCrewHours >= HOURS_PER_ORDER_PHASE_TICK` as well as slot count, and delete or internally route `schedulableCrewSlots`.
