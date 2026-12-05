# Stage 1 — Orientation

**Gate verdict: functional in source.** Maturity, trafficability, machine condition/delivery, settings/header state, operator qualification and work-window readiness are readable before booking.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:458`; predicted harvest moisture rows call `predictedHarvestMoistureFor` (`w3-read-tools.ts:132`, used at `observability.ts:1029,1121`) | source-verified |
| `get_machinery_status` | `machineryToolEntries` status entry at `src/farmbench/tools/registry/machinery.ts` (order 43 per `lat.md/tool-catalog.md#Machinery and labor`) | source-verified |
| `get_action_capacity` | `schedulerToolEntries` (`src/farmbench/tools/registry/scheduler.ts:188`); derives `capacityResourcesForState` (`engine/scheduler/capacity.ts`) | source-verified |
| `get_work_orders` | `observeToolEntries` paged read (`src/farmbench/tools/registry/observe.ts`) | source-verified |
| Machine condition/grounding | `machineGrounded` (`engine/machinery.ts:705`), `coldStartFailureRisk` (`:1494`) | source-verified |
| Settings/header state | `machine.combineSettings` / `machine.headerId` written by `configure_machine` (`tools/registry/machinery-configure.ts:417-440`); status read exposes them | source-verified |
| Operator qualification | `operatorQualifiedForOperation` (`engine/scheduler/index.ts`) per `lat.md/scheduler.md#Scheduling loop` | source-verified |
| Work-window readiness | `assessWorkWindow` (`engine/work-windows.ts:189`), `workWindowGateForOrder` (`:340`), `workWindowAlerts` (`:374`) | source-verified |
| Availability | All are `observe`/`machinery`/`scheduler` reads; phase gates as declared per entry | source-verified |
