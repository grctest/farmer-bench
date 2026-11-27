# Stage 1 — Orientation

Question: does the agent see machine condition, fuel and freezing-season state?

## Design intent

`lat.md/tool-catalog.md#Machinery and labor` places `get_machinery_status` at order 43; `lat.md/machinery-labor.md#Machinery wear` makes condition/fuel the capacity basis.

## What works (source-verified)

- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` registers `get_machinery_status` at order 43 (per catalog) and publishes `winterDiesel`, `coldStartRiskPct` derived from `coldStartFailureRisk(machine.winterDiesel === true, freezing)` (`:777-804`).
- `src/farmbench/engine/observe.ts#buildObservation` publishes `infrastructure.machines[]` with `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours`, `condition`, `grounded`, `available`, `layUpStructureId` and optional `enablingTool` (`:1942-1954`); `observe-views.ts#projectMachineryView` stamps the same values (`:1524-1529`).
- `src/farmbench/engine/observe-alerts.ts:1102-1108` emits a cold-start alert when `coldStartRiskPct >= 25` with an enabling hint to store or refuel with winter diesel.
- Fallback schemas exist for `get_machinery_status`, `refuel` and `lay_up_machine` (`input-schema-fallbacks.json`), so native tool callers can express machine ids and fuel grade.

## What is broken / missing for an AI agent

- `coldStartRiskPct` is a derived status field; the actual breakdown uplift is applied only in `createMachinerySystem` (`machinery-system.ts:317-320,379`), so the status number is a risk readout, not a booked probability. No tool publishes the combined probability (base hazard + neglect + cold, capped 0.6) that will actually be rolled.
- `winterDiesel` is shown, but the date/deadline for switching grade is not; `daysUntilFreezingSeason` (`machinery.ts:1256`) is engine-only.

## How to fix

- Publish `effectiveBreakdownProbabilityPct` per machine in `get_machinery_status`, mirroring `machinery-system.ts:367-380`.
- Publish `daysUntilFreezingSeason(clock.day)` in the same status block.
