# Stage 2 — Site and soil: best and worst ground

**Outcome:** fully functional (source-verified). Soil quality, trafficability,
rotation credit and pollination-adjacency advice are live.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Soil-class yield multiplier applied at planting yield potential and harvest grading | source-verified | `engine/soil-grading.ts#soilClassYieldMultiplier`, `#soilGradingQualityFactor`; `engine/crop-completion.ts#applyPlantCompletion`; `crop-zone-commit.ts` | pass |
| `phQualityFactor` on the 6–7 optimal band (0.7 floor) feeds daily quality | source-verified | `engine/soil.ts#phQualityFactor`; `engine/agronomy.ts` nutrient quality fold | pass |
| Trafficability gate on trafficability's frozen (<2 °C) / saturated thresholds; reason published | source-verified | `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `tools/registry-work-order-planting.ts`; `tools/harvest-gates.ts#harvestGateOutcome` | pass |
| Compaction, deep compaction, rooting depth and stone quality | source-verified | `engine/soil-grading.ts#soilGradingQualityFactor`; `engine/soil-grading.ts#stoneQualityFactor` | pass |
| Per-field rain/hail variation read by the decision path | source-verified | `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `engine/weather.ts#hailDamageForField` | pass |
| Preceding-soybean/alfalfa/cover-mix +2% rotation quality, except canola | source-verified | `engine/crop-quality.ts#refinedRotationQualityFactor`, `#rotationQualityCreditEligibleSuccessor`; `engine/field-history.ts#legumePredecessorQualityCredit` | pass |
| Consecutive soybean raises `rotationPathogenPressure` (interval 1) | source-verified | `engine/crop-quality.ts#rotationPathogenPressure`, `#ROTATION_INTERVAL_YEARS`; `observe.ts` publishes the pressure | pass |
| Legume N credit banked into the soil pool on soybean harvest | source-verified | `engine/crop-completion-harvest.ts` (SB-01 comment, credit — nitrate/ammonium split); `crop-zone-commit.ts` | pass |
| Apiary/spray-adjacency concern for pollination-dependent crop | source-verified | `engine/bees.ts#bloomSprayHiveRisk`, `#pollinationSensitivity`; `tools/registry/observability.ts#getFieldStatus` (`pollination`, `bloomSprayHiveRisk`); `observe-alerts.ts#fieldDecisionProjection` | pass |

## End-to-end trace

- **Tools**: `plant_field`/`start_work_order`, `get_field_status`,
  `get_zone_detail`, `get_crop_guide`, `get_observation`.
- **Handler / availability**: `plant_field` refuses an untrafficable field with
  `FIELD_NOT_TRAFFICABLE` (override flag exists as explicit free will);
  `get_field_status` returns `trafficabilityReason`, `compaction`, `stoneLoad`,
  `soilClass`, `soil` chemistry, `rainMmLast48h`, `rotationPathogenPressure`
  and a flowering-stage `pollination` block.
- **Engine mutation**: soil class/compaction/stone/lime shape
  `yieldPotentialPerAcre` at planting and `soilGradingQualityFactor` at
  harvest; `refinedRotationQualityFactor` folds rotation quality into
  managementQuality each tick; harvest banks the soybean legume N.
- **Observation**: `fieldDecisionProjection` publishes lime, nutrient
  sufficiency and `rotationPathogenPressure`; the field read publishes
  trafficability and the pollination hive requirement/shortfall.
- **Ledger/NAV**: soil state persists on `field.soil`; no separate ledger entry
  for rotation quality.

## Notes

- Soil quality is read before commitment: `get_field_status` exposes the state
  and `fieldDecisionProjection` publishes the derived decisions.
- Pollination is `light` (0.25 sensitivity, 0.25 hives/ac) and `bloomSprayHiveRisk`
  is visible both in `get_field_status` at flowering and in the observation
  alerts. A flowering insecticide application with foraging colonies is a
  priced yield loss (`beeHazardYieldFactor` at harvest), not just a notice.
- `rotationPathogenPressure` for soybean after soybean is
  `sameCrop/(interval+1) + consecutive*0.12 = 0.62`, which drags quality by
  ~5% through `1 - 0.08 * pressure` in addition to the consecutive-crop 0.97.

