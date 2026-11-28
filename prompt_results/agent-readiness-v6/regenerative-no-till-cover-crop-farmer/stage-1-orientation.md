# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `get_field_status`, `get_soil_status`, `get_field_budget`, `get_crop_guide`, `get_intercrop_status` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Field and soil reads are phase `*`; no enterprise prerequisite hidden from a crop agent. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `invokeTool` validates/normalizes and calls read handlers grounded in field/soil state. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Soil pH/nutrients/water, tillage policy and cover status derive from persisted field state. | src/farmbench/engine/soil.ts; src/farmbench/engine/tillage-policy.ts#tillagePolicyFor | source-verified | Pass |
| Observable / recoverable | `buildObservation` publishes field readiness and enabling tools; `get_field_budget` exposes advisory budget plus variance. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass (variance defect F22-01) |
| Settled / durable | Read-only stage. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable reads; economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source (F22-01 affects the budget readout's accuracy, not its availability).
