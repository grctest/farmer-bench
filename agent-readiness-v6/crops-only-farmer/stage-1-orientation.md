# Stage 1 — Orientation (crops-only)

**Stage verdict:** Partially functional.

**Scope:** `get_field_status`, `get_crop_guide`, `get_observation`, soil/weather views and `get_action_capacity`: trafficability, growth stage, pending inputs, work-order resume conditions and next enabling tool.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified | Read tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Read-only tools. |
| Handler | `src/farmbench/tools/registry/observability.ts:665-681` | source-verified | Projects `lactationDay`/soil views. |
| Engine mutation | `src/farmbench/engine/observe-views.ts` | source-verified | Read-only projection. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Resume forecasts available. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Read path re-validates persisted state. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | `pendingInputs`, work-order alerts. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | No orientation posting. |

## Positive path

Field status, crop guide, weather/trafficability and `pendingInputs` are published; proposed work orders appear as alerts naming `activate_work_order` with machine and operator.

## Negative / guard path

Standard ruleset source path is comparability-preserving, but zone/scouting status under `realism_v1` is source-verified only (not probed here); no runtime claim is made. `get_crop_guide` completeness was not exhaustively verified, so no full-functional claim is made.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
