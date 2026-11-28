# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `get_water_status`, `get_field_status`, `get_weather_forecast`, `get_climate`, `get_upcoming_obligations` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | All are phase-`*` reads; no water-right prerequisite hidden. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `invokeTool` routes to handlers; `fieldWaterBudgetView` is merged per field (V27-02 fixed). | src/farmbench/engine/water-rights.ts#fieldWaterBudgetView | source-verified | Pass |
| Effective | Rights, wells, annual use, drought-adjusted flow, stage windows, frost outlook and energy costs are state-derived. | src/farmbench/engine/water-rights.ts | source-verified | Pass |
| Observable / recoverable | Payable wall and enabling tools published through observation. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Read-only stage. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable reads; economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
