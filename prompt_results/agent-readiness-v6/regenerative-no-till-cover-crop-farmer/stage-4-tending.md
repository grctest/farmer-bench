# Stage 4 — Tending

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `get_amendment_status` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Work-window, label and qualification gates apply to spray/fertilize; cover/amendment records exist on the field. | src/farmbench/engine/application-constraints.ts#checkApplicationLabel | source-verified | Pass |
| Executed | `applyFieldOperationCompletion` consumes field operations and applies cover/amendment effects once. | src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion | source-verified | Pass |
| Effective | `amendmentUptakeFactor`, `amendmentWaterFactor`, `intercropFactor` and slow N release feed uptake; `applyCropNutrientUptake` consumes the single nutrient ledger without per-tick inflation. | src/farmbench/engine/soil-amendments.ts#amendmentUptakeFactor; src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake | source-verified | Pass |
| Observable / recoverable | `get_amendment_status` and observation expose uptake status; label/work-window refusals are specific. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Nutrient ledger balanced; invariants validate field seams at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable tending cycle; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source. `graze_cover_crop` is out of scope for this no-livestock persona and is not required.
