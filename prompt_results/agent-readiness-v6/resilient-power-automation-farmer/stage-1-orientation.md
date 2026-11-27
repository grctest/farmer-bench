# Stage 1: Orientation — resilient-power-automation-farmer

## Stage verdict

Partially functional (status reads source-verified; runtime not re-probed)

## Scope

Grid state, generator capacity/fuel, installed load, rule/asset condition, service deadlines and next enabling tools.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_power_status`, `get_automation_status`, `get_infrastructure_status`, `get_machinery_status` — registered `*` reads | source-verified |
| Provider schema / fallback / aliases | Reads take optional ids/cursors; aliases mirrored at dispatch; no caller-supplied grid/fuel truth accepted | source-verified |
| Dispatcher validation | Dispatcher phase/shape validation; read-only in reflection | source-verified |
| Handler | `operations.ts#operationsToolEntries` and `infrastructure.ts#infrastructureToolEntries` reads → `powerAvailable`, `installedAutomationLoadKw`, `assetForRule` | source-verified |
| Engine mutation | No mutation on reads | source-verified |
| Scheduler / Night caller | Night power/automation pass persists outage/fuel/condition that these reads project | source-verified |
| Persisted state / invariants | Optional power/automation/infrastructure seams bounded by `assertAdvancedSystemsState`/`assertInfrastructureState` | source-verified |
| Observation / alert | `buildObservation.infrastructure.power`, `WorkOrderObservation.automation.{loadKw,withinBackup}` and `lowGeneratorReserveAlert` name enabling tools | source-verified |
| Ledger / NAV / scoring | Reads do not post cash; NAV buckets for capital are scored but not all exposed (M-39-2) | source-verified |

## Positive path

An agent reads grid-up state, generator kW/fuel, installed automation load, asset conditions and service due days before an outage.

## Negative / guard path

On a fresh farm the power seam is absent and `powerAvailable` returns true; no hidden generator is assumed.

## Exact source citations

- src/farmbench/tools/registry/operations.ts#operationsToolEntries
- src/farmbench/engine/power-system.ts#powerAvailable#installedAutomationLoadKw
- src/farmbench/engine/observe.ts#buildObservation

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
