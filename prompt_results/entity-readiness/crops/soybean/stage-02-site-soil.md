# Stage 2 — Site and soil: best and worst ground

Soybeans want well-drained, trafficable ground; soil physics, pH, compaction, stone and field microclimate are read by the decision path, and the +2% legume rotation quality bonus is live. The 40 lb/ac N credit is not.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Texture→field capacity/wilting/infiltration/trafficability read by crop path | source-verified | PASS | `engine/soil.ts#fieldCapacityMmForTexture#wiltingPointMmForTexture#isTrafficable`; `crops.md:11` |
| `phQualityFactor`, `soilTrafficabilityReason`, compaction, stone penalty, per-field rain/hail | source-verified | PASS | `soil.ts#phQualityFactor#soilTrafficabilityReason`; `engine/crop-quality.ts#soilGradingQualityFactor`; `engine/weather.ts#fieldWeather#hailDamageForField` |
| Prior soybean/alfalfa/cover_mix → **+2% quality** (`*1.02`) | source-verified | PASS | `engine/crop-quality.ts:354-356` in `refinedRotationQualityFactor`; live caller `engine/agronomy.ts:1314-1317` |
| Consecutive soybeans raise `rotationPathogenPressure` | source-verified | PASS | `crop-quality.ts:567-589`; applied in `refinedRotationQualityFactor:359` (8% max haircut) |
| 40 lb/ac legume N credit reaches following crop fertility | source-verified | **FAIL** | `catalog/data/crops/soybean.json:63`; only consumer `crop-completion.ts:771` is cover-termination-only; `crop-zones.ts#legumeNCreditForCrop` has no callers |
| Flowering spray beside foraging hives shown to agent | source-verified | PARTIAL | penalty at harvest `crop-completion.ts:1103-1106`; spray block taxonomy excludes pollinator (`tool-domains.md:29`) |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (observe, `*`, read-only; `field_ids`/`fieldId`/`include_zones`/`cursor`/`limit`) publishes soil/stand rows (`tools/registry/observability.ts:182-249`); `observeToolEntries` also publishes trafficability and soil reasons (`tool-catalog.md:11`). `set_tillage_system`, `record_crop_plan`, `get_field_budget` expose strategy (`crops.md:47`).
- **Registration/availability predicate.** Single entries in `TOOL_REGISTRY` (`tools/registry.ts:114-193`); duplicate names throw at `registry.ts:432-441`; `availableToolsForState` requires `hasDomain`/phase (`registry.ts:498-517`).
- **Handler.** `getFieldStatus` maps `field.soilClass`, `field.compaction`, `field.stoneLoad`, prescriptions and water budget; grading reads `soilGradingQualityFactor` at harvest (`crop-completion.ts:921-949`).
- **Engine mutation.** `refinedRotationQualityFactor` feeds `managementQuality` in `advanceFieldCrop` (`agronomy.ts:1311-1329`) → `dailyQuality` → `cumulativeQuality`. This is persisted truth consumed by `yieldPotential`/biologicalYield at settlement (`crop-completion.ts:817-820`).
- **Scheduler/Night caller.** The agronomy tick (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `engine/agronomy.ts#createAgronomySystem`) advances fields each day; no separate Night-only step for rotation quality.
- **Persisted state + invariants.** `field.fieldHistory` bounded history; `assertStateInvariants` checks crop-stand quality ledger and sensitivities sum (`invariants.ts:11`); `field-history.ts#mergeFieldZoneHistoriesToField` folds zones.
- **Observation/alert.** `buildObservation` and `get_field_status` show soil/trafficability; pollination dependence is not published (see stage 7). The +2% bonus is not surfaced as a labelled field-level readout.
- **Ledger/NAV settlement.** +2% quality lowers grade haircut through `qualityAdjustedPriceCents` (`market-sale-paths.ts:61-69`) at `settledLotPriceCents` (`market-sale-paths.ts:108-182`). The N credit has **no** settlement or soil write — finding SB-01.
- **Exact source symbols.** `soil.ts#phQualityFactor#isTrafficable#soilTrafficabilityReason#nutrientMassBalance#dailyDenitrificationLossKgHa`, `crop-quality.ts#refinedRotationQualityFactor#rotationPathogenPressure#soilGradingQualityFactor`, `agronomy.ts#createAgronomySystem`, `crop-completion.ts#applyHarvestCompletion:771`, `crop-zones.ts#legumeNCreditForCrop:981`, `nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND`.
- **Evidence class.** All source-verified; catalog credit value committed-artifact; runtime not re-probed.

## Stage verdict

**Partially functional.** Soil and rotation-quality signals are live and settle; the defining legume nitrogen credit is a published constant with no soil writer.
