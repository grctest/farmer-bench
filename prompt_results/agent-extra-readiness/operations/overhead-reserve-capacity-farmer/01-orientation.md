# 01 — Orientation

## Question
Does the agent see crew hours, truck slots and the per-phase overhead reserve before placing orders?

## Documented intent
Docs: `lat.md/scheduler.md#Capacity` and `#Crew capacity caveat` — real slots from hands/fleet; reported capacity caveat.

## Source-verified trace
`tools/registry/scheduler.ts#get_action_capacity`:176-295 emits `crewHours`, `availableCrewHours`, `overheadReserveHours`, `overheadReserveHoursPerDay`, `crew`, `effectiveCrew`, `machines`, `trucks`, `schedulableMachines`, `schedulableCrew`.

## Runtime probe
Runtime-probed (`--seed 1`, morning): crewHours 6, availableCrewHours 5.66, overheadReserveHours 1.36, crew 1, schedulableCrew 1, machines 10, trucks 1, schedulableMachines 10.

## Verdict
**WORKS** for availability of the fields; see 02/05 for correctness gaps.

## Finding and fix
No defect in visibility itself.

**Fix:**
