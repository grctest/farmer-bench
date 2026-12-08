# Stages 4–6: live settlement path, threshold/treatment, crop loss

Entity `gray_leaf_spot`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Live infection mutation | `stand.infectionPressure` persisted from `crop-zones.ts:1645-1666` | `crop-zones.ts:1617-1668`, `agronomy.ts:1973-1974` | source-verified |
| Harvest disease branch | corn/corn_early/soybean with infectionPressure>0: `diseasePressure = stand.infectionPressure`, `profileForCropState(..., disease)`, `diseaseFactor = diseaseSeverityYieldFactor(diseasePressure, profile.maxYieldLossPct)` | `crop-completion-harvest.ts:1008-1028` | source-verified |
| Grade effect | `diseaseGrade = diseaseFactor < 0.92 ? 'US No. 2' : null` | `crop-completion-harvest.ts:1028` | source-verified |
| Lot value | `diseaseFactor` multiplied into `settledValueFactor` | `crop-completion-harvest.ts:1257-1273` | source-verified |
| Economic threshold | `economicThresholdPressure`, vertebrate floor | `pests.ts:1022-1059`, `wildlife.ts:330` | source-verified |
| Treatment decision | advisory tool + info-economy | `field-work-advisory.ts:176`, `info-economy.ts:707` | source-verified |
| Spray gate | fresh scout, threshold, resistance | `field-work-resistance.ts:120-265` | source-verified |
| Label/PHI/REI/buffer | `spray_field` hard gates | `field-work.ts:352-407` | source-verified |
| Economics metadata | `pestSettlementEconomics` → `pestEconomics` lot field | `crop-completion-harvest.ts:1280-1295`, `:1468` | source-verified |

## Trace and judgement
- **Stage 4: functional.** Infection pressure is computed in the tick from degree-days,
  leaf wetness, canopy and inoculum, persisted on the stand, and consumed at
  harvest. A recent fungicide pass damps it (×0.3). `sclerotiniaDiseasePressure`
  does not apply to corn.
- **Stage 5: functional for the gate layer.** Threshold formula is live in the
  wildlife floor; spray requires fresh scouting and respects threshold,
  resistance and label gates. 3,000¢/acre is advisory economics, not a charged fee.
- **Stage 6: functional.** The surviving pressure sets `diseaseFactor` with the
  profile's 0.18 max loss and can drop a grade; it is applied to lot value, so it
  settles at the sale outlet rather than only in a report. `pestEconomics` is
  additionally stored as metadata (it does not change price for disease - the
  `diseaseFactor` already does).
- **Enhancement note (stage 6):** the 0.18 band is only reached when
  `profileForCropState` resolves `gray_leaf_spot`. At `mature` the stage gate
  excludes it, and the single persisted profile slot may name another guild, in
  which case settlement uses the 0.25 default band instead (NEW-01 in
  [findings-and-fixes.md](findings-and-fixes.md)).
