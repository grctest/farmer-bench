# Stages 6 and 9: Rotation memory and rotation-aware planning

## Stage 6: Crop history and rotation memory

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Bounded store (4) | `field-history.ts:23-35` `withFieldHistory` | source-verified |
| Sequence | `field-history.ts:92` `cropHistorySequence` | source-verified |
| Years since | `field-history.ts:100` `yearsSinceHistoryCrop` | source-verified |
| Acceptance/penalty | `field-history.ts:138-199` `rotationAcceptance` | source-verified |
| Penalty math | `field-history.ts:174-188`: interval `0.12`, consecutive `0.04/yr` capped `0.15`, floor `0.7` | source-verified |
| Diversity | `field-history.ts:202` `rotationDiversityIndex` | source-verified |
| Diversity advisory | `field-history.ts:223` `rotationDiversityAdvisory` — **no caller** | source-verified |
| Planting quality | `field-history.ts:644` `plantingRotationQuality` — only caller is `withPlantingHistoryQuality` (`:669`), itself **no caller** | source-verified |
| Interval table | `crop-quality.ts:1643` `ROTATION_INTERVAL_YEARS` | source-verified |
| Zone penalty (live) | `field-history.ts:538` `zonedRotationPenaltyFactor` → `agronomy.ts:2035` | source-verified |
| Continuous-corn factor | `yield.ts:46-68`, `continuousCornYieldFactor` `yield.ts:341`, applied `crop-completion-harvest.ts:603-608` | source-verified |
| Legume N credit | `crop-completion-harvest.ts:623` `legumeNCreditForCrop` / `nitrogen_credit_lb_ac` | source-verified |
| Legume quality credit | `field-history.ts:61-74` `legumePredecessorQualityCredit` — only in the dead `plantingRotationQuality` path | source-verified |

Repeated corn is penalised at harvest through `continuousCornFactorForHistory`
(field history → `continuousCornYieldFactor`). A legume predecessor returns a real
nitrogen credit at harvest. Both are source-verified live.

Advertised-but-not-consequential: `rotationDiversityIndex`/`rotationDiversityAdvisory`
(no caller) and the planting-time `plantingRotationQuality` seed (no caller). See
F-01 and F-02.

Latent arithmetic: when `requiredIntervalYears === 0` (e.g. `cover_mix`) and
`yearsSince === 0`, `field-history.ts:177-180` computes `Math.max(0, 0/0)*0.12`
= `NaN`, making `penaltyFactor` `NaN`. This can propagate through
`zonedRotationPenaltyFactor` into `agronomy.ts:2035` management quality. See F-06.

Stage 6 verdict: **partially functional** for the memory (store, corn penalty,
legume N live; diversity and planting seed dead).

## Stage 9: Rotation-aware planning

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Planting gate | `registry-work-order-planting.ts:1420-1440` `rotationAcceptance({... policy:'strict'})` | source-verified |
| Interval in guidance | `registry-work-order-planting.ts:314-321` `ROTATION_INTERVAL_YEARS`, `field.fieldHistory` | source-verified |
| Zone plan gate | `crop-zones.ts:1248` `rotationAcceptance` in `rotationPenaltyForZone` | source-verified |
| Rejection payload | `registry-work-order-planting.ts:1428-1440` code `ROTATION_REJECTED`, `enablingTool`, `advice` | source-verified |

Strict policy refuses a too-short interval or consecutive susceptible crop with a
specific `ROTATION_REJECTED` code and an enabling tool. Non-strict policy merely
penalises. The penalty factor itself is not returned by the planting gate (only
`accepted`/reasons), and `crop-zones.ts:1239` `rotationPenaltyForZone` has no
external caller, so the agent cannot see the numeric penalty before committing
(see F-05).

Stage 9 verdict: **partially functional** (gate works; penalty not disclosed).
