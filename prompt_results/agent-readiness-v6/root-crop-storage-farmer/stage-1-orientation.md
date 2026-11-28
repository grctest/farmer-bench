# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `get_field_status`, `get_soil_status`, `get_crop_guide`, `get_weather_forecast`, `get_profit_levers` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Reads are phase `*`; no root enterprise prerequisite hidden. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `invokeTool` validates/normalizes before read handlers. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Catalog crop guide publishes root price units, windows and rotation pressure. | src/farmbench/tools/registry/field-work-advisory.ts | source-verified | Pass |
| Observable / recoverable | Weather and holding-window alerts are published. | src/farmbench/engine/observe-views.ts | source-verified | Pass |
| Settled / durable | Read-only stage. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable reads; economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
