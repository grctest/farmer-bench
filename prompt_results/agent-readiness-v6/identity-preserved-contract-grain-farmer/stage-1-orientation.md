# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `get_specialty_terms`, `get_crop_guide`, `get_input_market`, `get_field_status`, `get_profit_levers` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | All are phase-`*` reads; no prerequisite beyond a field for field status. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `invokeTool` routes to handlers returning catalogue/state-derived terms and traps. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Programme documents, approved seed SKUs and premium/delivery terms come from persisted contracts and catalog. | src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries | source-verified | Pass |
| Observable / recoverable | `buildObservation` publishes notices/opportunities; named specialty deadline is missing (F25-01). | src/farmbench/engine/observe.ts#buildObservation | source-verified | Partial |
| Settled / durable | Read-only stage. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable reads; economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional as a read surface; the named-deadline gap manifests at settlement stages.

## Findings touching this stage

- **F25-01 (Medium)** means the specialty delivery deadline is not in the observation published here.
