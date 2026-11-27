# Stage 1 — Orientation

## Stage verdict: Partially functional

The status tools are registered and readable, but the compact observation projection omits outlet settings and inspection dues; the dedicated field-status tool exposes the raw drainage record.

## Scope

Verify that `get_field_status`, `get_drainage_status`, `manage_water_ops action=status` and `get_infrastructure_status` disclose waterlogging, outlets, blowouts, condition and inspection dues with enabling tools before planting.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_field_status` field_work `*` (observability.ts:184), `get_drainage_status` operations `*` (infrastructure.ts:561), `get_infrastructure_status` operations `*` (infrastructure.ts:206), `manage_water_ops` water `M/A/E` with `action:'manage_water'` (water-operations.ts:27-31) | source-verified |
| Provider schema/fallback/aliases | `get_field_status` accepts `fieldId`/`field_id`/`fieldIds`; `get_drainage_status` falls back to `fieldId` via `COMMON_TOOL_ARG_KEYS` (input-schema-fallbacks.ts:379-383, 520-532); `manage_water_ops` exposes `action`,`mode`,`fieldId` plus `verb` alias | source-verified |
| Dispatcher validation | `findTool`/`availableToolsForState` then `validateToolArgs`; `get_` names are read-only at night (dispatcher.ts:966, 1014-1035) | source-verified |
| Handler | `get_drainage_status` maps fields with `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, storm `blowoutProbability`, `enablingTool:'repair_tile'` (infrastructure.ts:583-617) | source-verified |
| Engine mutation | none (read path) | source-verified |
| Scheduler/Night caller | `get_infrastructure_status` returns the live asset inventory; condition/due days come from `advanceInfrastructureNight` (infrastructure-assets.ts:633) | source-verified |
| Persisted state/invariants | `field.drainage`, `extendedSystems.infrastructure.assets`, checked by `assertInfrastructureState` (infrastructure-assets.ts:532) and `assertStateInvariants` (invariants.ts:89) | source-verified |
| Observation | `buildObservationContext` field projection exposes `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct` (observe-views.ts:1206-1219); outlet settings absent there | source-verified |
| Ledger/NAV/scoring | none for reads; asset condition later feeds structure write-down (scoring.ts#environmentalQualityBreakdown) | source-verified |

## Positive path

An agent calls `get_field_status` (which returns `drainage` verbatim at observability.ts:265), `get_drainage_status` for storm blowout probability and `get_infrastructure_status` for due-day/failed assets; `manage_water_ops action=status` lists currently set outlets and frost arms (water-operations.ts:154-180).

## Negative/guard path

Unknown field IDs and absent drainage yield `tileInstalled:false` or an empty inventory rather than a hidden failure; night reads remain callable while mutations are rejected (dispatcher.ts:1014-1035).

## Findings

- **TD-04 (Low):** compact `buildObservationContext` field records omit `outletControl`, `outletSetDay` and inspection dues even though `get_field_status` exposes raw `drainage`. Fix: add an `outlet` block and `inspectionDueDay` to `src/farmbench/engine/observe-views.ts#buildObservationContext` field projection.

Source label: source-verified throughout. No runtime probe was run.
