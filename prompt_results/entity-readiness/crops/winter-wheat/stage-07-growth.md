# Stage 7 — Growth and monitoring

## What the source does

- **Stand creation**: `phenology.ts#createCropStand` stamps `plantingYear`,
  `stage: 'planted'`, `gddAccrued: 0`, `vernalizationHours: 0` (when
  `vernalizationIncluded`), expected emergence, and the cumulative quality
  fields. `crop-completion.ts` passes `vernalizationIncluded: true` from
  `crop.gdd.vernalization_included`.
- **Daily advance**: `agronomy.ts#createAgronomySystem` runs the per-tick field
  pass; `advanceFieldCrop`/`advanceCropStandTick` accumulates GDD with
  `effectiveGddForDay` (vernalization × photoperiod × solar), updates stage via
  `stageForStandGdd`, and folds daily stress into `dailyQualityProduct`
  (geometric, stage-sensitive).
- **Cross-year**: `advanceCropStandTick` uses the previous stand day/year to
  roll `yearIndex` on day 365, so a stand survives the boundary;
  `gddAccrued` and `vernalizationHours` persist on the stand.
- **Vernalization**: Night chill accrues from soil temperature each Night
  (`agronomy.ts`), is irreversible, and gates `flowering`/`grain_fill`/`mature`
  in `stageForStandGdd`. `stageHoldForStand` returns
  `{ reason: 'vernalization_chilling_short', requiredChillingHours, chillingHours }`.
- **Observation**: `get_field_status` publishes the stand's stage, population,
  `vernalizationProgress`, `vernalizationSatisfied`,
  `vernalizationDiagnosis`/`vernalizationEnablingTool`, `predictedFloweringDay`
  (advisory, marked), `explain.yieldLimiters` (water/nutrient/thermal/pest),
  `qualitySplit`, and `harvestWindow`/`yearOffset`/`harvestHorizonNotice`.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Stand creation + stages + plantingYear | `phenology.ts#createCropStand`, `crop-completion.ts` | source-verified |
| GDD/photoperiod/vernalization advance | `phenology.ts#effectiveGddForDay`, `agronomy.ts` | source-verified |
| Vernalization hold blocks flowering | `phenology.ts#stageForStandGdd`, `#stageHoldForStand` | source-verified |
| Stand crosses Day 365 | `phenology.ts#advanceCropStandTick`, `clock.ts#advancePhase` | source-verified |
| Observation publishes panoply + stress | `tools/registry/observability.ts#get_field_status`, `observe.ts#buildObservation` | source-verified |
| Water stress diagnostics live | `agronomy.ts#waterStressKyDiagnostics` | source-verified |

## Findings

No new finding. The vernalization gate and diagnostics are present and consumed
by `stageForStandGdd`. Predicted flowering is advisory (documented).

## Regression scenarios

- Positive: a stand accumulates chilling across winter nights and its
  `vernalizationProgress` rises to 1; an observation shows the progress and the
  next stage.
- Negative: a warm autumn where GDD reaches target without chilling stays
  `vegetative`, and the observation returns the diagnosis and enabling tool.

