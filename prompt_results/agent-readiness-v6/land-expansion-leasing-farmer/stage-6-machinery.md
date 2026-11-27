# Stage 6 — Machinery

Stage verdict: Fully supported by source — catalog/engine pricing, contractor capacity, automation service/power, generator fuel, and schedulable resource slots are wired.

## Scope

`get_contractor_market`, `buy_machine`, `lease_machine`, `hire_contractor`, `lay_up_machine`, `buy_automation`, `service_automation`, `get_automation_status`, `report_grid_outage`, `get_power_status`, `refuel_generator`.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`, `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/operations.ts#operationsToolEntries`, `src/farmbench/tools/registry/grid.ts#gridToolEntries` | source-verified |
| Provider schema / fallback / aliases | fallback keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `EXTERNAL_LABOR_GATED_TOOLS` for `hire_contractor` | source-verified |
| Handler | machine/automation handlers call engine pricing/service functions | source-verified |
| Engine mutation | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`; `src/farmbench/engine/contractor-capacity.ts#bookContractor`; `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `#serviceAutomationAsset`; `src/farmbench/engine/power-system.ts#installGenerator`, `#advancePowerNight` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` consumes fleet/crew; `src/farmbench/engine/automation.ts#runNightAutomations` advances power/automation | source-verified |
| Persisted state / invariants | fleet, `extendedSystems.automationAssets`, power state; `assertStateInvariants` | source-verified |
| Observation | `get_contractor_market`, `get_automation_status`, `get_power_status` | source-verified |
| Ledger / NAV / scoring | machinery, automation, and power capital buckets in `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

Buying/leasing machines and hiring contractors adds real schedulable capacity through `capacityResourcesForState`; automation assets require service and power; a generator with fuel sustains automation through outages.

## Negative / guard path

External-labour-disabled farms are rejected via `EXTERNAL_LABOR_DISABLED`; contractor booking/cancellation bounds capacity; low-condition automation names `service_automation` as enabling tool in state reads; a grid outage without backup power degrades automation.

## Source citations

- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`
- `src/farmbench/engine/contractor-capacity.ts#bookContractor`
- `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `#serviceAutomationAsset`
- `src/farmbench/engine/power-system.ts#installGenerator`, `#advancePowerNight`
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`

## Findings

No stage-specific finding.
