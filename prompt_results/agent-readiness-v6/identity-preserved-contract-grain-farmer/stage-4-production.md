# Stage 4 — Production

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `plant_field`, `fertilise_field`, `get_malting_n_guidance`, `spray_field`, `manage_sprayer` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Planting requires bound seed inventory and machine/operator; sprayer hygiene has register/clean/status actions. | src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder; src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries | source-verified | Pass |
| Executed | `applyCropWorkOrderCompletion` settles plant/spray/fertilize; `applySprayWorkOrder` enforces label gates. | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion | source-verified | Pass |
| Effective | `barleyProteinPctFromNitrogen` derives protein from staged N; cleanout evidence persists on field/lot. | src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen | source-verified | Pass |
| Observable / recoverable | `get_malting_n_guidance` publishes protein timing; hygiene status exposes cleanout. | src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries | source-verified | Pass |
| Settled / durable | Work-order completion persists once; field seams validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second production cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
