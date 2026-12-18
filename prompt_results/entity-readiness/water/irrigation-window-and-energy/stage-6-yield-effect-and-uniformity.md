# Stage 6 — Yield effect and uniformity

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

The live water-stress path reaches yield; the advisory legacy calculator has no production caller. Uniformity, VRI and sensor advice are wired where claimed, and a clogged or out-of-uniformity pivot costs yield on the fields served by the source.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| `yield.ts#waterStressFactor` is advisory with no production caller | `engine/yield.ts:96,184`; labelled by `engine/timing-curves.ts#ADVISORY_LOSS_FACTOR_LABELS` (1168), `observe-alerts.ts:1627` | source-verified | Pass |
| Live `soil.ts#waterStress` reaches yield via agronomy | `engine/agronomy.ts:130` imports soil `waterStress`; used at `:1949` `legacyWaterQuality: 1 - waterStress(cropNutrients.soil)` | source-verified | Pass |
| `cropCoefficient` stage-banded ET authority | `engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS/#cropCoefficient` (1728–1743), used at `agronomy.ts:1937` | source-verified | Pass (post-remediation) |
| `etWaterQualityCounterfactual` named settlement diagnostic | `engine/agronomy.ts#etWaterQualityCounterfactual` (218), `#etWaterQualityFactor` (182–197) | source-verified | Pass |
| `pivotUniformityFactor`: ≥85% → 1, else `max(0.5, 0.55 + pct/200)` | `water-rights.ts#pivotUniformityFactor` (987–1005) | source-verified | Pass |
| `walkPivotInspection` → `inspect_pivot` | `field-work.ts:505–549` calls `walkPivotInspection` (water-rights.ts:1008) | source-verified | Pass |
| `setVariableIrrigation` / `variableIrrigationFactor` settle per zone | `engine/variable-irrigation.ts#setVariableIrrigation` (136–165), `#settleVariableIrrigation` (101–125), `#variableIrrigationFactor` (79–93); `set_variable_irrigation` tool `crop-animal-expansion.ts:253` | source-verified | Pass |
| `sensorIrrigationAdvice` → `schedule_irrigation`, noisy/hidden moisture | `crop-animal-expansion.ts:294` calls `engine/sensor-irrigation.ts#sensorIrrigationAdvice`; description at 298–299 | source-verified | Pass |
| Clogged pivot costs yield through persisted soil water | `applyIrrigateCompletion:1865–1875` (`uniformityFactor` into `deliveryFactor`), `:1994–2012` `PIVOT_UNIFORMITY` notice | source-verified | Pass |

## Complete trace

- **Exposed:** `inspect_pivot` (phase `*`, field_work), `set_variable_irrigation` (M/A/E, 146), `schedule_irrigation` (M/A/E, 146.5), `get_field_status`/`get_observation` readouts. Each name occurs once in `TOOL_REGISTRY`.
- **Reachable:** `setVariableIrrigation` refuses malformed entries (0.5–1.5, ≤6 zones, known zone ids) rather than applying a valid subset (`variable-irrigation.ts:144–159`); `schedule_irrigation` refuses an energy-site field and reports the noisy advice with a bounded `advisedMm`.
- **Executed:** `applyIrrigateCompletion` resolves persisted `field.pivotUniformityPct` and `field.cropStand.stage` as authorities (caller values only fill gaps), computes `deliveryFactor`, and calls `settleVariableIrrigation(field, appliedMm)` to write per-zone effective mm and zone soil water through `withIrrigationSettlement`.
- **Effective:** `soil.ts#waterStress` is computed from the settled soil water during the agronomy tick and folded into daily quality (`agronomy.ts:1949`), so a clogged pivot (factor down to 0.5) or a blocked VRI zone visibly lowers standing-crop value and eventual yield. The advisory `yield.ts#waterStressFactor` is never multiplied into production.
- **Observable and recoverable:** `PIVOT_UNIFORMITY` notice reports the missed arc share and `walk the pivot and clean/replace nozzles`; `inspect_pivot` reports `clogged`, `underWateredShare` and a recommendation; service clears a clogged pivot to 95 uniformity (`water-operations.ts#servicePivot`). `waterService.pivotUniformityFactor/pivotClogged` is published per field.
- **Settled and durable:** VRI factors, `vriSettlement`, zone `soilWaterMm`, field `soil.waterMm`, `usedMl`, event and ledger all persist; `#assertWater` and zone/infrastructure invariants bound them.
- **Repeatable and economical:** re-setting VRI rates clears stale settlement (`variable-irrigation.ts:162`); repeated inspections are read-only unless `service: true` is passed. The pivot service costs 6,000¢ (`PIVOT_SERVICE_COST_CENTS`) and gains 8 uniformity points (`PIVOT_SERVICE_GAIN`).

Finding raised at this stage: none. The IEW-03 doc-drift item (only `yield.ts#waterStressFactor` advisory; budget view and frost guard live) is confirmed resolved.
