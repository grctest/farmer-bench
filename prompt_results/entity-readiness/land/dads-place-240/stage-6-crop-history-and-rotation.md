# Stage 6 — Crop history and rotation memory (`dads_place_240`)

**Claim audited**: `withFieldHistory` (last 4 seasons), `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance` (0.12·gap, 0.04/yr consecutive capped 0.15, floor 0.7), `rotationDiversityIndex`, `plantingRotationQuality`, `ROTATION_INTERVAL_YEARS` persist and change the next crop; repeated corn penalised; legume/alfalfa/cover returns N and quality credit.

**Stage verdict**: **Fully functional**.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Four-season history | `field-history.ts#withFieldHistory`, `#withFieldHistoryOncePerCropYear`, `#withFieldZoneHistories` (last 4 seasons) | source-verified | Pass |
| Sequence / gap | `#cropHistorySequence`, `#yearsSinceHistoryCrop` | source-verified | Pass |
| Acceptance formula | `#rotationAcceptance` — interval penalty `max(0,(interval−since)/interval)×0.12`; consecutive `min(0.15, years×0.04)`; `penaltyFactor = max(0.7, 1 − interval − consecutive)` | source-verified | Pass |
| Diversity | `#rotationDiversityIndex` (undefined on empty, 0 mono, 1 all-distinct), `#rotationDiversityAdvisory` | source-verified | Pass |
| Planting quality | `#plantingRotationQuality` called in `registry-work-order-planting.ts` (two sites) and `crop-zones.ts` | source-verified | Pass |
| Interval table | `crop-quality.ts#ROTATION_INTERVAL_YEARS` (corn/soy 1, potato/sugar-beet/dry-bean/alfalfa 3, canola/sunflower 2, cover 0) | source-verified | Pass |
| Harvest write path | `crop-completion-harvest.ts#applyHarvestCompletion` → `withFieldHistory`; `crop-completion.ts`/`crop-operations.ts` use `withFieldHistoryOncePerCropYear` | source-verified | Pass |
| Yield/quality readers | `yield.ts#soilMemoryYieldFactor` uses `cropHistorySequence`; `agronomy.ts#refinedRotationQualityFactor`, `grid-tick.ts`, `crop-zone-commit.ts` | source-verified | Pass |
| Legume N credit | `crop-zones.ts#legumeNCreditForCrop` called in `crop-completion-harvest.ts` and `crop-zone-commit.ts`; `intercropping.ts#terminateIntercrop` banks cover N | source-verified | Pass |

## Full trace

- **Public tools / actions**: `plant_field` / zoned planting work orders, `terminate_crop`, `terminate_intercrop`, `get_field_status` (rotation advisory), `record_crop_plan`.
- **Registration / availability**: field-work and work-order tools registered once, phase-gated M/A/E; reads are `*`.
- **Handler → engine**: completion paths persist `fieldHistory` (4-season ring); `rotationAcceptance` is advisory at planting (`accepted: true` — agent free will), with a strict-policy branch that refuses and names `plant_field`; `plantingRotationQuality` stamps `initialQuality` into the stand.
- **Scheduler / Night**: agronomy applies `refinedRotationQualityFactor` to daily quality; grid-tick applies it to zoned stands; harvest folds quality into the graded lot.
- **Persisted state / invariants**: `assertHistoryAndGradedLots` bounds rotation history; `withFieldHistoryOncePerCropYear` prevents duplicate crop-year records; zone series keyed `fieldId:zoneId` and merged with latest-per-year winning.
- **Observation / alerts**: field status publishes rotation advisory (`get_advice`/`get_field_status`), diversity advisory with `empty-history` basis marker.
- **Ledger / NAV**: no direct posting; quality delta changes harvested lot value, which is the cash authority at sale.
- **Evidence class**: source-verified.

## Notes

- Repeated corn on `dads_place_240` is penalised through both `rotationAcceptance.penaltyFactor` (≥0.7) and the zone-aware `refinedRotationQualityFactor` (clamp 0.72–1.05, consecutive-crop haircut down to 0.86, +2% legume-predecessor credit except canola); a legume/alfalfa/cover termination banks the catalog N credit once per crop-year.
- Under the `standard` ruleset chosen for the persona, zones are absent, so only the field-level history path is active; the zone path is present and committed for `realism_v1` (stage 7).
