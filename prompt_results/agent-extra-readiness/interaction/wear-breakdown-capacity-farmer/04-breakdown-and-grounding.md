# Stage 4 — Breakdown and grounding

**Status: WORKS (visibility gap).** Breakdown sets `outOfService` and scheduler excludes
it; the notice carries no enabling tool. *Evidence: source-verified.*

`machinery-system.ts:389-412` calls `rollBreakdown` and sets `outOfService:true`,
`readyTick` and `partsStatus`; `MACHINE_GROUNDED` notice is emitted at 510.
`src/farmbench/engine/machinery.ts#machineGrounded` (578) feeds
`capacityResourcesForState:216` and scheduler machine-capability gates
(`scheduler/machine-capability.ts:160,196`). `lat.md/scheduler.md#Capacity` says grounding
rebinds slots. (committed-artifact + source-verified.)
Seed-1 probe grounding all machines (condition 39, outOfService true, readyTick 1000)
returned `{machines:0, trucks:0}` — grounding removes real slots. *runtime-probed.*

Gap (MEDIUM): `MACHINE_GROUNDED` is missing from `NOTICE_TOOL_BY_CODE`, so the observation
notice slice gives the agent no `repair_machine` hint for a grounded unit.
