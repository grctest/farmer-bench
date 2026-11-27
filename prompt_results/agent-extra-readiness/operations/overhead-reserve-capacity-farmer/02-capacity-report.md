# 02 — Capacity report

## Question
Does `get_action_capacity` report the same slots the scheduler can bind?

## Documented intent
Docs: `scheduler.md#Crew capacity caveat` says `get_action_capacity` reports the same slots.

## Source-verified trace
`get_action_capacity` uses `capacityResourcesForState` + `crewSlotsAfterReserves` (`registry/scheduler.ts`:183-196) — the same helpers `createSchedulerSystem` uses (`scheduler/index.ts`:1854, :692-693). But `crewHours` at :245-250 is `capacity.crewHours - parlorHours`, **without** the overhead reserve; the reserve-adjusted figure is only in `availableCrewHours` (261).

## Runtime probe
Runtime-probed (`--seed 1`): `crewHours=6` while `availableCrewHours=5.66` — the two disagree by the reserve share.

## Verdict
**PARTIAL (Medium):** slot counts (`schedulableCrew`) agree with dispatch; the headline `crewHours` overstates what is bindable, which is exactly the documented caveat but not its stated 'same slots' claim.

## Finding and fix
Rename the unreserved field `nominalCrewHours` and make `crewHours` the reserve-adjusted value.

**Fix:** Medium
