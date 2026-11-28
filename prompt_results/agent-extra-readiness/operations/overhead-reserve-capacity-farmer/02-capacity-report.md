# 02 — Capacity report

## Question
Does `get_action_capacity` report the same slots the scheduler can bind?

## Documented intent
`lat.md/scheduler.md:79`: `get_action_capacity` reports the same slots as the scheduler; `:37` describes the reserve caveat.

## Source-verified trace
`get_action_capacity` derives resources via `capacityResourcesForState` and `crewSlotsAfterReserves` (`registry/scheduler.ts:183-196`), the same helpers `createSchedulerSystem` uses (`scheduler/index.ts:1854`, `:692-693`), so `schedulableCrew` agrees with dispatch. However the headline `crewHours` (`:245-250`) is `capacity.crewHours - parlorHours` **without** the overhead reserve; the reserve-adjusted figure is only `availableCrewHours` (`:262`). **Now mitigated:** the reserve-adjusted fields (`overheadReserveHours`, `availableCrewHours`, `schedulableCrew`) are now present, runtime-probed, so the stale "agent cannot see the binding limit" finding is resolved.

## Runtime probe
**runtime-probed:** `--seed 1` → `crewHours:6` vs `availableCrewHours:5.66` (difference equals the 1.36 daily reserve's phase share, rounded).

## Verdict
**PARTIAL (Low).** Slot counts agree; the nominal `crewHours` field still overstates what is bindable, but a reserve-adjusted field now exists beside it.

## Fix
Rename the unreserved field `nominalCrewHours` and make `crewHours` reserve-adjusted, or document the two-field distinction in the tool description.

**Evidence:** source-verified (`registry/scheduler.ts:245-262`, `scheduler/index.ts:692-693,1854`) + runtime-probed.
