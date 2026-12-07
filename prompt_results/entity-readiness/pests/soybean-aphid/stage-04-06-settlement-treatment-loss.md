# Stages 4–6: live settlement path, threshold/treatment, crop loss

Entity `soybean_aphid`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Live pressure mutation | `fieldPestQuality` → `pestPressureComponents(..., settledProfile, stage, {degreeDays})` | `agronomy.ts:1596-1630`, `:984-1090` | source-verified |
| Quality floor | `pestQualityFloor` = `1 - min(1, maxLoss + outbreak*0.25)`; aphid floor 0.8 | `pests.ts:287-293` | source-verified |
| Quality → yield | `pestQuality: pestQ` into crop quality advancement | `agronomy.ts:2026` | source-verified |
| Infection pressure live | `crop-zones.ts:1645-1666` persists `stand.infectionPressure` | `crop-zones.ts:1617-1668`, `agronomy.ts:1973-1974` | source-verified |
| Economic threshold | `economicThresholdPressure`, vertebrate floor | `pests.ts:1022-1059`, `wildlife.ts:330` | source-verified |
| Treatment decision | advisory tool + info-economy | `field-work-advisory.ts:176`, `info-economy.ts:707` | source-verified |
| Spray gate | fresh scout, threshold, resistance | `field-work-resistance.ts:120-265` | source-verified |
| Label/PHI/REI/buffer | `spray_field` hard gates | `field-work.ts:352-407` | source-verified |
| Harvest settlement selection | `profileForCropState(crop, {weeds:0,insects:0,disease})` + persistedProfileId | `crop-completion-harvest.ts:1234-1244` | source-verified |
| Insect value factor | applied for kind != disease, `pressure: diseasePressure` | `crop-completion-harvest.ts:1245-1256` | source-verified |
| Soybean disease branch | `diseaseSeverityYieldFactor(diseasePressure, profile.maxYieldLossPct)` | `crop-completion-harvest.ts:1008-1028` | source-verified |

## Trace and judgement
- **Stage 4: partially functional.** Aphid pressure is a live input to stand
  quality via `advancePestPressure`. `sclerotiniaDiseasePressure` does not apply
  to soybean (dry_bean/sunflower window only).
- **Stage 5: functional for the gate layer.** Threshold formula is live in the
  wildlife floor; spray requires fresh scouting and respects threshold,
  resistance and label gates. 2,200¢/acre is advisory economics, not a charged fee.
- **Stage 6: partially functional.** Seasonal quality loss reaches yield/grade.
  At harvest the persisted aphid profile's value factor is priced with
  `diseasePressure` (white-mould wetness on soybean), not aphid pressure
  (finding SA-M1). Loss is applied to lot value, not report-only.
