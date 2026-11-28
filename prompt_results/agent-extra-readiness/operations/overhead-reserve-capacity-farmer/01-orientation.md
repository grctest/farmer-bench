# 01 — Orientation

## Question
Does the agent see crew hours, truck slots and the per-phase overhead reserve before placing orders?

## Documented intent
`lat.md/scheduler.md#Capacity` and `#Crew capacity caveat`: real slots come from hands/fleet; reported capacity carries a caveat.

## Source-verified trace
`src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (`:240-289`) emits `phase`, `windowHours`, `crewHours`, `availableCrewHours`, `overheadReserveHours`, `overheadReserveHoursPerDay`, `crew`, `effectiveCrew`, `machines`, `trucks`, `boundMachines`, `schedulableMachines`, `schedulableCrew` and `workOrders`/`queued`/`pausedOrders`.

## Runtime probe
**runtime-probed:** `--seed 1`, morning → `crewHours:6`, `availableCrewHours:5.66`, `overheadReserveHours:1.36`, `crew:1`, `effectiveCrew:1`, `schedulableCrew:1`, `machines:10`, `trucks:1`, `boundMachines:0`, `schedulableMachines:10`.

## Verdict
**WORKS** for field availability (Low caveat in `02-capacity-report.md`).

## Fix
None for visibility itself.

**Evidence:** source-verified (`registry/scheduler.ts#get_action_capacity:240-289`) + runtime-probed.
