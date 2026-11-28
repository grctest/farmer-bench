# 04 — Crew-hour slots

## Question
Does `availableCrewHours` bound how many operator slots bind in a phase?

## Documented intent
`lat.md/scheduler.md:37`: `availableCrewHours` subtracts the phase share; `:79` caveat that reported crew hours can overstate schedulable hours.

## Source-verified trace
`src/farmbench/engine/scheduler/capacity.ts#availableCrewHours:420-432` subtracts reserve hours; `#crewHoursAfterReserves:439-455` additionally removes parlor hours; `#crewSlotsAfterReserves:468-476` returns `{ crewHours, slots: crewHours > 0 ? effectiveCrew : 0 }`. Live callers: `scheduler/index.ts:692-693`, `registry/scheduler.ts:191-196`, `registry-work-order-activation.ts:988-992`.

## Runtime probe
Not probed with an over-hire scenario; `--seed 1` confirmed `availableCrewHours:5.66` and `schedulableCrew:1` on a one-hand farm.

## Verdict
**WORKS with caveat (Low).** Slots collapse to zero only when all reserve-adjusted hours are gone; with a one-hand farm a positive hour remainder keeps one slot. Over-hiring therefore does not multiply slots — documented behavior, but not explicit in the tool description.

## Fix
State the one-slot floor in the `get_action_capacity` tool description.

**Evidence:** source-verified (`capacity.ts#availableCrewHours`, `#crewSlotsAfterReserves`, live callers) + runtime-probed baseline.
