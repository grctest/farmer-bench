# Stage 6 — Harvest and sale

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `harvest_field`, `sell_spot` resolve once with the expected schemas and aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Harvest requires mature, trafficable field and delivery/buyer gates for sale. | src/farmbench/engine/soil.ts#isTrafficable; src/farmbench/tools/registry/markets.ts#marketsToolEntries | source-verified | Pass |
| Executed | `applyCropWorkOrderCompletion` writes graded lot; `settleCropNutrientsAtHarvest` exports nutrients once. | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion; src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest | source-verified | Pass |
| Effective | Rotation and amendment/cover effects reach `refinedRotationQualityFactor`, grade/yield and sale value; lot provenance persisted. | src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor | source-verified | Pass |
| Observable / recoverable | `buildObservation` publishes sale opportunities and delivery prerequisites. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Lot consumed once; cash posted through the lien-guarded sale path. | src/farmbench/engine/markets.ts#sellSpotLot | source-verified | Pass |
| Repeatable / economical | Second harvest cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
