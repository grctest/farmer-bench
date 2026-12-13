# Gate 2 - Immediate and stateful (oats)

**Verdict: Pass.** Each trigger's first effect is a persisted stand, pest, companion, lot or soil mutation.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `plant_intercrop`, `terminate_intercrop`, storage orders. |
| Registration and availability predicate | `TOOL_REGISTRY`; work-order registries (gate 1). |
| Handler | `crop-completion.ts#applyPlantCompletion` (:757), `#applyHarvestCompletion` (:1776), terminate (:1721); `phenology.ts#advanceCropStandTick` (:612). |
| Engine mutation | Plant: stand created, seed lot consumed in bu. Frost stand failure seeded on `planting.frost` (`work-order-planning.ts#plantingFrostStandFails` :354). Harvest: lot with 32 lb/bu test weight, grade, moisture, straw lot, history, soil export, stand cleared. Companion: `IntercropState` record. |
| Scheduler/Night caller | `tick.ts#runTick`; agronomy tick; `market-system.ts` Night. |
| Persisted state | `cropStand.stage/gdd/qualityHistory/infectionPressure`, `fieldHistory`, soil, lots, `intercrops`, ledger. |
| Observation/alert | Infection alert, bloom risk, wet/silo notices, field status. |
| Recovery action | Replant, spray, dry, terminate companion. |
| Buyer/disposal gate | `settledLotPriceCents`; `buildSettlementTicket`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `phenology.ts#createCropStand`, `#advanceCropStandTick`; `crop-completion-harvest.ts` lot (:1295-1330), straw (:344-355); `intercropping.ts#plantIntercrop`, `#terminateIntercrop`. |
| Evidence class | source-verified. Runtime not re-probed. |

## Immediate effects

| Trigger | First persisted mutation |
|---|---|
| Frozen/late seedbed | Soil-temp gate warning/factor; frost stand failure if the seeded risk fires; crust loss and `replantRecommended`. |
| Early frost at boot | `evaluateCropKillGates` frost factor for oats (-5 C hardiness), possibly `stage: 'failed'`. |
| Boot drought | `waterStressKyStage` telemetry and reduced water quality in the stand.
| Wet harvest | Lot moisture, sprout damage, shatter/moisture-coupled loss, wet-holding clock. |
| Damp bin | `wetHoldingHours`, silo-heating notice, storage-sensitive shrink, grade aging. |
| Oats nurse | Companion record with competition factor; termination returns 20 kg/ha N. |
| Never harvest | Stand persists; no lot/history until terminated. |
