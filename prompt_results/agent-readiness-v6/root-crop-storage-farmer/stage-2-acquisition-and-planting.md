# Stage 2 — Acquisition and planting

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `order_input` and `plant_field` resolve once with catalog seed SKUs. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | `seed-potato`/`seed-sugar_beet` catalog ids, seed units, rotation spacing and work-order binding gate planting. | src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder | source-verified | Pass |
| Executed | `applyCropWorkOrderCompletion` establishes the stand after delivery/resource binding. | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion | source-verified | Pass |
| Effective | Rotation pressure and soil preparation affect stand/crop history. | src/farmbench/engine/field-history.ts#rotationAcceptance | source-verified | Pass |
| Observable / recoverable | `get_field_status` and pending-input notices expose prerequisites. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Seed cost posts once; field seams validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second planting cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
