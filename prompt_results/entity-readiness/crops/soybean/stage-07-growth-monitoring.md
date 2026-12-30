# Stage 7 — Growth and monitoring

**Outcome:** functional (source-verified), with Low SB-05 (dead
`advanceStandDayWithClimate` wrapper) and a note that the live stage ladder
uses `grain_fill` (published as "pod fill").

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| `createCropStand` opens a soybean stand with 1,200-GDD target and 0.875 final stand | source-verified | `engine/phenology.ts#createCropStand`; `engine/crop-completion.ts`; `crop-zones.ts#plantZone` | pass |
| `gddForDay` Celsius thermal time and `stageForGdd` thresholds (0.15/0.5/0.7/0.95) | source-verified | `engine/phenology.ts#gddForDay`, `#stageForGdd`, `#STAGE_GDD_FRACTIONS` | pass |
| Live advancing path uses `advanceCropStandTick`; `advanceStandDayWithClimate` is test-only | source-verified | `engine/phenology.ts#advanceCropStandTick` (called from `agronomy.ts` / `crop-zone-commit.ts`); `#advanceStandDayWithClimate` | SB-05 |
| `effectiveGddForDay`, `photoperiodFactor`, `solarGddModifier`; soybean is day-neutral (no photoperiod gating) | source-verified | `engine/phenology.ts#effectiveGddForDay`, `#photoperiodFactor`, `#solarGddModifier`; `engine/agronomy.ts#quarterlyCropGdd` | pass |
| `vernalizationProgress` irrelevant for soybean (no vernalization) | source-verified | `crops/soybean.json` `vernalization_included: false`; `agronomy.ts` long-day gate only | pass |
| Daily quality is a geometric product; flowering heat/pollination feed it | source-verified | `engine/phenology.ts#dailyQualityProduct`; `engine/agronomy.ts` quality fold | pass |
| `get_field_status` publishes population, stage, predicted flowering, ET water stress, nitrogen sufficiency, harvest window and predicted moisture | source-verified | `tools/registry/observability.ts#getFieldStatus`; `fieldDecisionProjection`; `w3-read-tools.ts#predictedHarvestMoistureFor` | pass |
| Light pollination visible at flowering | source-verified | `get_field_status` `pollination` block; `engine/bees.ts#pollinationSensitivity` | pass |
| Next enabling tool published | source-verified | `observe-alerts.ts#fieldDecisionProjection`; field alerts; `get_replant_advice` | pass (per-alert/decision, not a single status field) |

## End-to-end trace

- **Tools**: `get_field_status`, `get_zone_detail`, `get_observation`,
  `get_crop_guide`, `get_replant_advice`, `scout_field`.
- **Handler**: the agronomy tick calls `advanceCropStandTick` per field/zone,
  deciding stage, GDD, quality, pollination, water stress and stand telemetry.
- **Mutation**: `cropStand` fields persist (stage, gddAccrued, cumulative
  quality, predictedFloweringDay, shatterPct, etDeficitFactor).
- **Observation**: `get_field_status` reports stage/population/et-deficit/
  waterStressKy/pollination/harvestDrydown. Decision projections and alerts
  name the next enabling tool.
- **Invariants**: `assertStateInvariants` checks crop stand numeric bounds and
  per-field history.

## Notes

- `dailyQualityProduct` has no stage filter of its own; stage gating comes from
  the stress inputs (flowering heat, pollination, ET) and `stageForStandGdd`.
- `advanceStandDayWithClimate` is exported and cited by the prompt but only
  tests call it; the live path is `advanceCropStandTick` (SB-05).
- `get_field_status` does not publish a top-level `nextEnablingTool` for
  soybean as it does for sorghum; enabling-tool guidance is carried by the
  observation alerts and `fieldDecisionProjection`. This is a presentation
  difference rather than a missing loop.

