# Stages 4–6: live settlement path, threshold/treatment, crop loss

Entity `corn_rootworm`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Live pressure mutation | per-tick `fieldPestQuality` calls `pestPressureComponents(..., settledProfile, stage, {degreeDays})` | `agronomy.ts:1596-1630`, `agronomy.ts:984-1090` | source-verified |
| Quality floor | `pestQualityFloor(profile, outbreak)` = `1 - min(1, maxLoss + outbreak*0.25)`; rootworm floor 0.75 | `pests.ts:287-293` | source-verified |
| Quality → yield | `pestQuality: pestQ` passed to crop quality advancement, feeds `cumulativeQuality` | `agronomy.ts:2026` | source-verified |
| Infection pressure live | `cropWeatherStress` → `diseaseInfectionPressure` via `crop-zones.ts:1645-1666`; persisted as `stand.infectionPressure` | `crop-zones.ts:1617-1668`, `agronomy.ts:1973-1974` | source-verified |
| Sclerotinia path | only for dry_bean/sunflower hosts (`CROP_SPRAY_WINDOWS`) | `pests.ts:569-590`, `crop-completion-harvest.ts:1049-1058` | source-verified |
| Economic threshold | `economicThresholdPressure = clamp(cost/(cropValue*maxLoss*efficacy))`, used as vertebrate floor | `pests.ts:1022-1059`, `wildlife.ts:330` | source-verified |
| Treatment decision | `pestTreatmentDecision` used by advisory tool and economy info tool | `field-work-advisory.ts:176`, `info-economy.ts:707` | source-verified |
| Spray booking gate | fresh scout required, below-threshold block, resistance limit | `field-work-resistance.ts:120-265` | source-verified |
| Spray label/PHI/REI/buffer | hard gates in `spray_field` invoke + `createSprayWorkOrder` | `field-work.ts:352-407` | source-verified |
| Harvest settlement selection | `profileForCropState(crop, {weeds:0,insects:0,disease:diseasePressure}, {persistedProfileId})` | `crop-completion-harvest.ts:1234-1244` | source-verified |
| Insect value factor | `pestValueFactor` applies when settlement profile kind != disease and diseasePressure>0, using `pressure: diseasePressure` | `crop-completion-harvest.ts:1245-1256` | source-verified |
| Corn/soy disease branch | `diseaseFactor = diseaseSeverityYieldFactor(diseasePressure, profile.maxYieldLossPct)` | `crop-completion-harvest.ts:1008-1028` | source-verified |
| Economics metadata | `pestSettlementEconomics` result stored as `pestEconomics` lot field | `crop-completion-harvest.ts:1280-1295`, `:1468` | source-verified |

## Trace and judgement

- **Stage 4 (live settlement path): partially functional.** Rootworm pressure
  is a genuine live path: `advancePestPressure` drives `pestQ` inside
  `fieldPestQuality`, and `pestQ` is persisted into stand quality, which feeds
  harvested yield/grade. `sclerotiniaDiseasePressure` does not apply to corn.
- **Stage 5 (economic threshold/treatment): functional for the advisory/gate
  layer.** The threshold formula is live in the wildlife floor, and a spray is
  gated by fresh scouting, threshold and resistance. The 2,600¢/acre figure is
  advisory economics only: the actual spray charges product inventory, machine
  and operator, not a per-acre pest-control fee. Caller-supplied efficacy/cost
  is not accepted by `spray_field`; the gate uses the profile.
- **Stage 6 (crop loss/quality): partially functional.** Seasonal loss reaches
  the lot through stand quality. At harvest, however, the persisted insect
  profile's value factor is priced with `diseasePressure`
  (`crop-completion-harvest.ts:1250-1256`) rather than an insect pressure, so the
  rootworm band is driven by an unrelated disease signal (see finding CR-M1).
  The loss is applied on the lot value, so it is not report-only.
