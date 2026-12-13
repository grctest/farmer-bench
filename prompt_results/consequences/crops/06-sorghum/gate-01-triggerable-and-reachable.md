# Gate 1 - Triggerable and reachable (sorghum)

**Verdict: Pass.** Every omission has a public entry point; the harvest-window omission is reachable but only warned.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `terminate_crop`, `manage_storage`, `sell_grain`, `get_field_status`, `get_replant_advice`. `tools/registry.ts#TOOL_REGISTRY`. |
| Registration and availability predicate | Planting: `registry-work-order-planting.ts`. Harvest: `registry-work-order-harvest.ts#createHarvestWorkOrder` (mature :278-300, trafficable :300, priced :305, dated window :324-360). |
| Handler | `crop-completion.ts#applyCropWorkOrderCompletion`; `#applyPlantCompletion` (:757); `#applyHarvestCompletion` (:1776); terminate (:1721). |
| Engine mutation | Stand creation; frost stand failure; GDD/stage; harvest lot + history + soil export; heat/frost kill. |
| Scheduler/Night caller | `tick.ts#runTick`; agronomy tick; `market-system.ts` Night. |
| Persisted state | `cropStand` (stage/GDD/quality/`infectionPressure`), `fieldHistory`, soil, lots, ledger. |
| Observation/alert | Planting deadline (`plant_field`), infection/bloom alerts, wet/silo notices, harvest-moisture view. |
| Recovery action | Replant (guarded: no sorghum trigger row), spray, dry/aerate, diversion, terminate. |
| Buyer/disposal gate | `settledLotPriceCents`; `buildSettlementTicket`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `catalog/data/crops/sorghum.json`; `yield.ts#WATER_STRESS_KY` (:195-217), `#waterStressCropIdFor` (:222-246), `#waterStressStageFor` (:249-286), `#kyForCropStage` (:294), `#etDeficitYieldFactor` (:308); `agronomy.ts#etWaterQualityCounterfactual` (:215-252); `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.sorghum` (:375-380), `NON_RMA_FINAL_PLANTING_DAYS.sorghum = 170`; `drying.ts#grainHandlingCropIdFor` (:419). |
| Evidence class | source-verified; catalog committed-artifact. Runtime not re-probed. |

## Reachability notes

- The explicit Ky table is reachable at the live agronomy call site:
  `wsCrop = waterStressCropIdFor('sorghum')` is `'sorghum'`,
  `waterStressStageFor` always returns `'overall'`, and
  `etDeficitYieldFactor` reads `kyForCropStage('sorghum','overall') = 0.65`.
  Corn on the same site reads 1.3, so the hedge is a real source-level
  difference, not an assumed one.
- A Jul 5 planting is accepted (catalog end). The calibrated late tier
  (-0.6%/day after Jan day 172) and, after the non-RMA final day 170, the 0.7
  insurance-void factor apply. Frost in the October tail can kill or cut the
  stand through `crop-kill-gates.ts`.
- Harvest is reachable from maturity; the Sep 15-Oct 31 window is only a
  warning for sorghum.
- Never harvesting is reachable by omission; termination is free.
