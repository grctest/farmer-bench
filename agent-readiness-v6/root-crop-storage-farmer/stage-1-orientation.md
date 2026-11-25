# Stage 1 — Orientation

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`get_field_status`, `get_soil_status`, `get_crop_guide`, `get_weather_forecast`, and `get_profit_levers`: verify planting/harvest windows, root price units, rotation pressure, and storage prerequisites.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` | reads registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | no-arg/fieldId reads admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | read path |
| Handler | field/observability invokes | return state-derived data |
| Engine mutation | none (read-only) | — |
| Scheduler / Night caller | not applicable | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | field/storage state valid |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | deadlines/prerequisites published |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun` | storage structure/inventory value available |

## Positive path

Crop guide and field/soil reads disclose window, rotation, and soil prerequisites; profit levers list storage and sale enabling tools. `src/farmbench/catalog/data/grain-handling.json` publishes root profiles (`potato`, `sugar_beet`) with `handling_class: 'root'` and holding windows.

## Negative / guard path

Reads are non-destructive; no storage or capital is committed in orientation.

## Findings

No stage-specific finding.
