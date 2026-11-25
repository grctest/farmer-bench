# Stage 1 — Orientation

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`get_field_status`, `get_soil_status`, `get_field_budget`, `get_crop_guide`, and `get_intercrop_status`: verify rotation, soil pH/nutrients/water, tillage policy, cover status, and input prerequisites before planting.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`, `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries` | reads registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | no-arg/fieldId reads admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | read path |
| Handler | field-work/observability/intercropping invokes | return state-derived reads |
| Engine mutation | none (read-only) | — |
| Scheduler / Night caller | not applicable | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | field/cover/amendment state valid |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | deadlines and prerequisites published |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun` | soil/amendment NAV adjustments available |

## Positive path

Field and soil reads expose rotation pressure, pH/N/P/K/water, and `tillageSystem`; `get_intercrop_status` and `get_amendment_status` expose cover/amendment records; `get_crop_guide` exposes catalog guidance. All are non-destructive.

## Negative / guard path

Absent cover/amendment records produce empty readouts. No policy or input is committed during orientation.

## Findings

No stage-specific finding.
