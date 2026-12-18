# Stage 1 — Identity and scheduling (irrigation window)

Verdict: **Fully functional**. Evidence class: **source-verified** throughout; runtime not re-probed.

The entity is a decision loop over the two catalog sources and their dated rights, not a catalog source itself.
The current crop stage weight and the source-specific tariff are both visible before water is committed.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| Weights published: corn flowering 1.5, grain fill 1.25, planted/emergence 0.7 | `engine/water-rights.ts#IRRIGATION_STAGE_WEIGHTS` (911–924), `#irrigationStageWeight` (931–941) | source-verified | Pass |
| Window advice exposes current weight, peak flag, named peak stages and all crop weights | `#irrigationWindowAdvice` (957–980) → `IrrigationWindowAdvice` (944–950) | source-verified | Pass |
| Advice reaches the agent through `get_water_status` | `tools/registry/water.ts#waterToolEntries` `get_water_status` fields loop (279–283) | source-verified | Pass |
| Advice reaches `get_field_status` | `engine/water-rights.ts#fieldWaterBudgetView` (2241–2244) via `tools/registry/observability.ts:635` | source-verified | Pass |
| Agent sees stage-banded ET authority (not a hidden scalar) | `engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` / `#cropCoefficient` (1728–1743) | source-verified | Pass |
| Source tariff visible before committing water | `get_water_status.data.sources[].costCentsPerMl` and `.settledCostCentsPerMl` (161–189); per-field `projectedEnergyCostCents` (261–307) | source-verified | Pass |
| Exactly one registration per water tool; provider-visible | `tools/registry/water.ts#waterToolEntries` names at 117/318/521/595; duplicate-name assertion `tools/registry.ts:908–917`; `#isAgentAdmitted` (962–964) | source-verified | Pass |

## Complete trace

- **Exposed:** `get_water_status` (phase `*`, domain `water`, order 103), `buy_water_right` (M/A/E, 104), `test_well` (M/A/E, 105), `set_field_setbacks` (M/A/E, 105.2). `TOOL_REGISTRY` de-duplicates by name at construction; none of these is `placeholder` or `agentSafe: false`. Required-argument alternatives for `buy_water_right` are `[fieldId|field_id]` and `[sourceId|source_id|source]` (`registry.ts:558–561`), so an empty call fails as `VALIDATION_ERROR` before the domain handler.
- **Reachable:** no `available`/`prerequisite` predicate on the water entries; `availableToolsForState` (registry.ts:1054–1078) exposes them in every declared phase. Read tools `get_water_status`/`get_field_status` are phase `*`.
- **Executed:** window advice is computed from persisted `field.cropStand.cropId/stage` only; `resolveIrrigationAuthority` (water-rights.ts:1686) lets a caller stage fill only an *absent* persisted stage and reports `source`. No caller can relabel the stage (`WATER_CALLER_INPUT_HANDLING.growth_stage = 'refused'`, 1542–1551).
- **Effective:** `#irrigationStageWeight` multiplies `deliveryFactor` at settlement (`water-rights.ts:1861–1889`), so a flowering pass (1.5) adds more persisted soil water than the same pumped millimetres at planted (0.7); energy/volume are metered on pumped mm, not on the advisory weight.
- **Observable and recoverable:** `irrigationWindowAdvice.stageWeights` publishes the whole crop's weight table, `peakStages` lists the >1 stages and `inPeakWindow` flags the current one; `get_water_status` also publishes `recommendedSourceId`, `requiredMl`, `sources[]`, `winterisation`, `burst` and a `projectedEnergyCostCents` advisory flag.
- **Settled and durable:** weights are advisory inputs to `applyIrrigateCompletion` (water-rights.ts:1726), which persists soil water, `usedMl`, an `IrrigationEventState` and a balanced ledger posting; the weights themselves are not stored.
- **Repeatable and economical:** advice is a pure function of `(cropId, stage)` and can be read any number of times; the priced loop it supports is quantified in stage 5 and stage 12.

Finding raised at this stage: none. (`fieldWaterBudgetView` omits expiry but `get_field_status`'s `waterService` block publishes it — stage 10.)
