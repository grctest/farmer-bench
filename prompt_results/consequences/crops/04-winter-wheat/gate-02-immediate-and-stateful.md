# Gate 2 - Immediate and stateful (winter wheat)

**Verdict: Pass.** Each trigger's first effect is a persisted stand, chill, disease, lot or soil mutation.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `spray_field`, `harvest_field`, `terminate_crop`, storage orders. |
| Registration and availability predicate | `TOOL_REGISTRY`; planting/harvest work-order registries (gate 1). |
| Handler | `crop-completion.ts#applyPlantCompletion` (:757), `#applyHarvestCompletion` (:1776), terminate (:1721); `phenology.ts#advanceStandDayWithClimate`, `#advanceCropStandTick` (:612). |
| Engine mutation | Plant: `createCropStand` persists `vernalizationIncluded/Hours`, `stage`, `gddAccrued`, `qualityHistory`; seed is consumed. Night: `vernalizationHours += chillDelta`. Harvest: grade/moisture/DON/sprout overlay, grain lot, straw lot, history row, stand cleared. |
| Scheduler/Night caller | `agronomy.ts` night tick (chill at :1955-1965); `tick.ts#runTick`; `market-system.ts` Night. |
| Persisted state | Stand chill/stage/quality, `infectionPressure`, `leafWetnessHours`, lot grade/moisture/donRisk/sproutDamage/storageQuality, straw lot, soil, ledger. |
| Observation/alert | Field status (vernalization, horizon, sprout risk, blight), infection alerts, wet/silo notices. |
| Recovery action | Spray, dry, divert, terminate. |
| Buyer/disposal gate | `settledLotPriceCents`, `buildSettlementTicket`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `phenology.ts#advanceCropStandTick` (:612-700), `#stageForStandGdd` (:588); `crop-completion-harvest.ts` Fusant branch (:936-980), sprout (:1216-1235), lot (:1295-1330); `crop-kill-gates.ts#evaluateCropKillGates` (:180-240). |
| Evidence class | source-verified. Runtime not re-probed. |

## Immediate effects

| Trigger | First persisted mutation |
|---|---|
| Late planting (after Oct 5) | Catalog-window warning, calibrated late tier (winter wheat -0.5%/day Oct 1-12, -1%/day after), and after final day 290 the 0.7 insurance-void fitness factor. |
| Warm autumn | `vernalizationHours` grows slowly; `stageForStandGdd` holds flowering/grain-fill/mature at `vegetative` until 600 h. |
| Hard freeze / winterkill | `evaluateCropKillGates` can set `stage: 'failed'`, `deathCause: 'frost'`, quality <= 0.02. |
| Wet head window | `infectionPressure` and `leafWetnessHours` persist; Fusarium timing at harvest yields a disease grade factor. |
| Harvest | Grain lot with grade/moisture/test weight/DON/sprout, straw lot, history row, soil nutrient export, stand cleared. |
| Terminate | Stand deleted with no other mutation. |
