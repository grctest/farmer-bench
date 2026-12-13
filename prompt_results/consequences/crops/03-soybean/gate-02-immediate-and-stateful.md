# Gate 2 - Immediate and stateful (soybean)

**Verdict: Pass.** Each omission's first effect mutates persisted state: stand
population/stage, pollination quality history, infection pressure, a harvested
lot with grade/moisture, soil N, or a cleared stand.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `terminate_crop`, fertilizer/irrigation orders. |
| Registration and availability predicate | `tools/registry.ts#TOOL_REGISTRY`; `registry-work-order-planting.ts`, `registry-work-order-harvest.ts#createHarvestWorkOrder` (maturity :278-300, trafficability :300, priced crop :305). |
| Handler | `crop-completion.ts#applyPlantCompletion` (:757-840), `#applyHarvestCompletion` (:1776), `terminate_crop` (:1721); stand ticks `phenology.ts#advanceStandDayWithClimate`. |
| Engine mutation | Planting: `createCropStand` persists `cropStand` with `plantingYear`, `stage`, `gdd`, `qualityHistory`; seed lot is consumed. Frost stand failure is seeded on `planting.frost` via `work-order-planning.ts#plantingFrostStandFails` (:354). Harvest: `crop-completion-harvest.ts` computes moisture, shatter, grade and value, builds the lot (:1295), clears the stand and writes the field history row; soil N is settled and the legume credit is added (:617-640). |
| Scheduler/Night caller | `tick.ts#runTick`; agronomy tick calls `refinedRotationQualityFactor` and `pollinationFactor` (`agronomy.ts` :1992; `agronomy-field-weather.ts#canonicalPollinationFactor` :10-26). |
| Persisted state | `field.cropStand.stage/gdd/qualityHistory/infectionPressure`, `field.fieldHistory`, `field.soil.nitrogenKgHa` (+ nitrate/ammonium split), inventory lot grade/moisture/wetHoldingHours, ledger. |
| Observation/alert | `observe-alerts.ts` pollination projection with `enablingTool: manage_bees` (:3599-3615); bloom spray risk (:1485); `observe-views.ts` shatter/moisture view (:2502). |
| Recovery action | Replant, spray, dry/aerate, sell/divert. |
| Buyer/disposal gate | `market-sale-paths.ts#settledLotPriceCents`; `markets-specialty.ts` IP branch. |
| Ledger/NAV settlement | `postLedgerEntry`; harvest post at `crop-completion-harvest.ts` :1546; `scoring.ts#computeNav`. |
| Exact source symbols | `phenology.ts#createCropStand`, `#advanceStandDayWithClimate`; `timing-curves.ts#frostKillFactor` (:248), `#calibratedPlantingYieldFactor` (:433); `bees.ts#pollinationFactor` (:700); `crop-quality.ts#beeHazardYieldFactor` (:2040). |
| Evidence class | source-verified. Runtime not re-probed. |

## Immediate effects by trigger

| Trigger | First persisted mutation |
|---|---|
| Late/frost-exposed planting | `plantingFitness` multiplies the calibrated late factor; frost stand failure can set `stage: 'failed'` (seeded `planting.frost`); `cropStand.crustLossPct`/`replantRecommended` persist after crusting. |
| Flowering insecticide near hives | Stand quality history records the realized `pollinationFactor`; harvest applies `beeHazardYieldFactor` 0.88 when `sprayedAtBloom && coloniesForaging`. |
| Skip scouting under leaf wetness | `cropStand.infectionPressure` accumulates and reaches the harvest disease branch for soybean (`crop-completion-harvest.ts` :1007-1025). |
| Unharvested stand | `cropStand` remains on the field past maturity; no lot and no history row are created. |
| Harvest | Lot with grade/moisture/test weight, stand cleared, history row with yield, soil N settled + 40 lb/ac credit (consecutive-soybean guard). |
| `terminate_crop` | `cropStand` is deleted; nothing else is written (:1721-1732). |
