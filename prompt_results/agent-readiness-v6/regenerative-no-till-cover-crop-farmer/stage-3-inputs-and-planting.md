# Stage 3 — Inputs and planting

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `order_input`, `plant_field`, `plant_intercrop`, `apply_soil_amendment` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Catalog seed/cover/amendment IDs, next-morning delivery and work-order activation gate planting. | src/farmbench/tools/registry/inputs.ts#inputsToolEntries | source-verified | Pass |
| Executed | Planting work orders bind resources or queue; `applyIntercrop`/`applySoilAmendment` persist paid records on the field. | src/farmbench/engine/intercropping.ts#plantIntercrop; src/farmbench/engine/soil-amendments.ts#applySoilAmendment | source-verified | Pass |
| Effective | `INTERCROP_PROFILES` and `AMENDMENT_PROFILES` bound seeding costs/competition and application caps. | src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES; src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES | source-verified | Pass |
| Observable / recoverable | `get_amendment_status` and `get_intercrop_status` expose persisted cover/amendment state. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Settled / durable | Input costs post once; field seams validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second planting cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
