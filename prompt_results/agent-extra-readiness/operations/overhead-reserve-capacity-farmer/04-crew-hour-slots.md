# 04 — Crew-hour slots

## Question
Does `availableCrewHours` bound how many operator slots bind in a phase?

## Documented intent
Docs: `availableCrewHours` subtracts the phase share from crew hours.

## Source-verified trace
`capacity.ts#availableCrewHours`:420-432; live caller `crewHoursAfterReserves`:439-455 → `crewSlotsAfterReserves`:468-476, used at `scheduler/index.ts`:693 and `registry/scheduler.ts`:191. `crewSlotsAfterReserves` returns `slots = crewHours > 0 ? effectiveCrew : 0`.

## Runtime probe
Not probed with an over-hire scenario.

## Verdict
**PARTIAL:** crew slots collapse to zero only when *all* reserve-adjusted hours are gone; with a one-hand farm a positive hour remainder keeps one slot. This matches the doc's 'a reserve reduces hours, not headcount' caveat, but means over-hiring does not multiply slots as an agent might expect.

## Finding and fix
Document the one-slot floor explicitly in the agent-facing capacity description.

**Fix:** Low
