# Stage 2 — Establishment

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `order_input` and `plant_field` resolve once with seed-unit and work-order schemas. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Seed delivery, field eligibility and active work-order binding gate planting. | src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder | source-verified | Pass |
| Executed | `applyCropWorkOrderCompletion` establishes the stand; forage eligibility checked against `FORAGE_CROPS`. | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion | source-verified | Pass |
| Effective | Only published forage ids establish a hay stand; no assumed universal forage support. | src/farmbench/engine/forage.ts#FORAGE_CROPS | source-verified | Pass |
| Observable / recoverable | `get_field_status` shows stand and pending inputs; enabling tools for missing seed are published. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Seed cost posts once; field seams validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second establishment possible; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
