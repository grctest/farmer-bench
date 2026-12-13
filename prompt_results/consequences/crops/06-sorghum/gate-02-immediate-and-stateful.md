# Gate 2 - Immediate and stateful (sorghum)

**Verdict: Pass.** Each trigger's first effect is a persisted stand, stress, pest, lot or soil mutation.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `terminate_crop`, storage orders. |
| Registration and availability predicate | `TOOL_REGISTRY`; work-order registries (gate 1). |
| Handler | `crop-completion.ts#applyPlantCompletion` (:757), `#applyHarvestCompletion` (:1776), terminate (:1721); `phenology.ts#advanceCropStandTick` (:612). |
| Engine mutation | Plant: stand created, seed consumed, frost stand failure seeded (`plantingFrostStandFails`). Tick: ET-deficit water quality over the 0.65 Ky, heat/frost kill, `infectionPressure`. Harvest: lot with grade/moisture/test weight, history, soil export, stand cleared. |
| Scheduler/Night caller | `tick.ts#runTick`; agronomy tick (`etWaterQualityFactor` :179-194); `market-system.ts` Night. |
| Persisted state | Stand stage/GDD/quality/`infectionPressure`, `waterStressKyStage` telemetry, `fieldHistory`, soil, lot condition, ledger. |
| Observation/alert | `waterStressKyDiagnostics` (:202-213), infection alert, wet/silo notices. |
| Recovery action | Irrigate, spray, replant, dry. |
| Buyer/disposal gate | `settledLotPriceCents`; `buildSettlementTicket`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `agronomy.ts#etWaterQualityFactor` (:179), `#etWaterQualityCounterfactual` (:215); `yield.ts#etDeficitYieldFactor` (:308); `crop-kill-gates.ts#evaluateCropKillGates` (:180-240); `crop-completion-harvest.ts` lot (:1295-1330). |
| Evidence class | source-verified. Runtime not re-probed. |

## Immediate effects

| Trigger | First persisted mutation |
|---|---|
| Jul 5 planting | Late tier factors and, after day 170, the 0.7 void factor are baked into stand quality at planting; frost stand failure possible. |
| Drought at boot | `waterQuality` from the ET deficit on the 0.65 curve; `waterStressKyStage` telemetry; reduced quality history. |
| Heat above 38 C | Stand heat factor/kill gate (`FLOWERING_HEAT_RULES.sorghum` tolerates 38 C, loses 2-4%/day above). |
| Frost in the October tail | Graded frost factor or `stage: 'failed'` with a death cause. |
| Wet harvest | Lot moisture, sprout damage, moisture-coupled loss, wet-holding clock. |
| Damp bin | `wetHoldingHours`, silo-heating notice, storage-sensitive shrink, grade aging. |
| Never harvest | Stand persists; no lot or history until terminated. |
