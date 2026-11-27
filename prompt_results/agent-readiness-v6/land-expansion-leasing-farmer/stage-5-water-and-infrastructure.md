# Stage 5 — Water and infrastructure

Stage verdict: Fully supported by source — rights, pumping, drainage, failed assets, burst gates, repair costs, and Night failures are wired into field/scheduler state and observation.

## Scope

`buy_water_right`, `get_water_status`, `test_well`, `install_tile`, `winterise_irrigation`, `get_winterisation_status`, `repair_burst_pipe`, infrastructure asset register/inspect/repair/status, `get_power_status`.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/water.ts#waterToolEntries`, `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/grid.ts#gridToolEntries` | source-verified |
| Provider schema / fallback / aliases | fallback keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | water/infrastructure handlers call engine functions and surface enabling tools | source-verified |
| Engine mutation | `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#checkIrrigationFeasibility`, `#winterisationStatus`, `#burstPipeOutcome`; `src/farmbench/engine/tile-drainage.ts#installTile`, `#repairTileBlowout`; `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`, `#infrastructureBlocksField` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advanceWaterOpsNight`; `src/farmbench/engine/automation.ts#runNightAutomations` calls `advanceInfrastructureNight` and `advancePowerNight` via scheduler Night | source-verified |
| Persisted state / invariants | water rights/structures in `extendedSystems`; `infrastructureBlocksField` consulted by `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified |
| Observation | `get_water_status`, `get_winterisation_status`, `get_infrastructure_status`, `get_power_status` | source-verified |
| Ledger / NAV / scoring | `waterRightCapitalCents` and structure value in `src/farmbench/engine/scoring.ts#computeDetailedNav`; repair costs via ledger | source-verified |

## Positive path

`buy_water_right` adds volume/flow capital; `install_tile` improves trafficability; `burstPipeOutcome` creates a physical irrigation gate until `repair_burst_pipe`; failed assets block fields in the scheduler.

## Negative / guard path

Burst pipes, failed assets, and power outages return actionable enabling tools; `checkIrrigationFeasibility` rejects insufficient rights/energy; `repairTileBlowout` deterministic cost posts once.

## Source citations

- `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#checkIrrigationFeasibility`, `#winterisationStatus`, `#burstPipeOutcome`
- `src/farmbench/engine/tile-drainage.ts#installTile`, `#repairTileBlowout`
- `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`, `#infrastructureBlocksField`
- `src/farmbench/engine/automation.ts#runNightAutomations`

## Findings

No stage-specific finding.
