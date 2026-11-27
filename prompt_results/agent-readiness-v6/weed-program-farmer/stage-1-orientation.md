# Stage 1 — Orientation

## Stage verdict

Partially functional. The public status/scouting tools are registered and provider-visible, and field/weed truth is persisted; the limitation is that scouting history bounds and enabling tools are not established by source for the resistance-specific focus (source-verified; runtime not re-probed).

## Scope

Verify `get_field_status`, `scout_field`, `scout_field_visit focus=weed`, and `get_scouting_history` expose seedbank, carryover, spray history, resistance, crop stage and scouting precision before a further pass.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_field_status` in `src/farmbench/tools/registry/observability.ts` (`observabilityToolEntries`); `scout_field`/`spray_field` in `src/farmbench/tools/registry/field-work.ts` (`fieldWorkToolEntries`); `get_scouting_history` in `src/farmbench/tools/registry/info-economy.ts` (`infoEconomyToolEntries`). Registry assembled at `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; phase index at `TOOLS_BY_PHASE`. | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools` and `#exportToolSchemas`; fallback keys at `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#fallbackArgKeysFor`; `focus=weed` accepted by the scouting handler. | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/dispatcher.ts#invokeTool`. | source-verified |
| Handler | `observabilityToolEntries`, `fieldWorkToolEntries`, `infoEconomyToolEntries` invoke functions. | source-verified |
| Engine mutation | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/spatial-nutrients-spray-health.ts` scouting writer; history stored on `extendedSystems.infoNetwork.scoutingHistory`. | source-verified |
| Scheduler / Night caller | Read-only stage; no Night mutation. | source-verified |
| Persisted state / invariants | `field.weedSeedbank`, `field.herbicideCarryover`, `field.cropStand`, `info.scoutingHistory`; validated by `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. | source-verified |
| Observation | `buildObservation` and `src/farmbench/engine/observe-alerts.ts`. | source-verified |
| Ledger / NAV / scoring | None for a read-only stage. | source-verified |

## Positive path

A provider calls `get_field_status` then `scout_field` with `focus=weed`, then `get_scouting_history`; the handlers read persisted field and info-network state through `readInfo` and `buildObservation`, returning seedbank, carryover, crop stage and scouting precision.

## Negative / guard path

`validateToolArgs` rejects unknown arguments against the generated schema; unknown field ids and invalid focus values return `VALIDATION_ERROR`/specific codes rather than mutating state.

## Citations

`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`; `src/farmbench/engine/observe.ts#buildObservation`.

## Stage findings

No stage-specific defect confirmed beyond the shared caveat that no runtime proof exists (source-verified).
