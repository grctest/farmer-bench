# Gate 2 — Immediate and stateful

**Verdict: Pass** (source-verified)

The first material effect of every trigger is a persisted mutation, not an advisory read.

| Trigger | First persisted mutation | Symbol | Evidence |
|---|---|---|---|
| Seedbed too cold / early planting | `germinationFactor` reduces `seedQuality` / population; `plantingFitness` from `calibratedPlantingYieldFactor` (spring_grain tiers) | `crop-completion.ts#applyPlantCompletion`, `varieties.ts#germinationFactor` | source-verified |
| Crusting rain before emergence | `crustLossFraction`, `emergedPlants`, `replantRecommended` written on `field.cropStand` | `crop-zones.ts#cropWeatherStress`; `crop-completion.ts#applyPlantCompletion` | source-verified |
| Excess N | `field.proteinInputs = { nitrogenRateLbAc, nitrogenTiming, soilNSupplyLbAc, proteinPct, passes }` | `crop-operations.ts#applyFertilizerCompletion` (lines ~619–676) | source-verified |
| Head blight pressure (unsprayed) | `stand.infectionPressure`, `donRiskPct`, `fusariumRejected` stamped onto the harvested lot (`grade` sample / `donRiskPct`) | `crop-completion-harvest.ts` (lines 1164–1265), `crop-quality.ts#fusariumTimingAdjustment`, `maltingBarleyQuality` | source-verified |
| Mature stand left standing | `stand.shatterPct` written every Night past maturity (`standingShatterPct(daysStanding)`) | `phenology.ts` (lines 855–870) | source-verified |
| Wet harvest | `wetHoldingHours` 0 with `wetHoldingLimitHours` (72–120 h window from catalog); `moisturePct` stamped | `harvest.ts#harvestToInventory` + `crop-completion-harvest.ts` wet-holding record | source-verified |
| Stored hot/wet | Night shrink and `SILO_HEATING` notice with realized bushel loss; `storageQuality.storageLossPct` | `market-system.ts` (lines 690–740) | source-verified |
| Not harvested at year boundary | `field.cropStand` persists into the next run year; no stand clear at rollover | `crop-completion.ts#advanceFieldCrop` (no clear) | source-verified |

State is stateful and visible in `get_field_status`/`get_storage_status`; no trigger is a no-op.
