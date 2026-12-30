# Gate 1 — Triggerable and reachable

**Verdict: Partially functional (source-verified).** Public planting, spray,
harvest, storage and sale paths reach the modelled potato failure classes.
Two prompt scenarios are not reachable as distinct public actions: a
non-scoped digger bruise (F3) and skipping a dedicated cure step (F5). The
year-boundary "field stays consequential" trigger is only partially reachable
(F1).

## Trace tuple

| Element | Value |
|---|---|
| Public tool/action + schema | `plant_field` (`field_work`, phase `*`) · `spray_field` (`field_work`, `M/A/E`) · `harvest_field` (`field_work`, `*`) · `terminate_crop` · `store_root_crop` (`storage`, `M/A/E`) · `configure_root_store` · `manage_storage` (`protect_clamp`) · `sign_specialty_contract` / `settle_specialty_contract` · `sign_marketing_contract` · `sell_spot` (`E`) · `sell_direct` (`M/A/E`) · `process_harvest_lot` |
| Registration/availability predicate | `TOOL_REGISTRY`; `providerVisibleTools()` (`placeholder !== true && agentSafe !== false`); `availableToolsForState(state, phase)`; `settle_specialty_contract` is `M/A/E` |
| Handler | `fieldWorkToolEntries` → `createPlantingWorkOrder` / `createSprayWorkOrder` / `createHarvestWorkOrder` / `createTerminateWorkOrder`; `storageToolEntries` → `storeRootCrop`; `specialtyMarketToolEntries` → `settleSpecialtyContract` |
| Engine mutation | `applyPlantCompletion` → `createCropStand`; `applySprayWorkOrder`; `applyHarvestCompletion` → `harvestQualityOverlay` → `harvestToInventory`; `advanceFieldCrop`; `advanceStoredCropQuality`; `settleSpecialtyContract` → `consumeInventoryQuantity` + ledger |
| Scheduler/Night caller | `scheduler/index.ts` → `applyCropWorkOrderCompletion` (whole field) or `crop-zone-commit.ts#settleZonedHarvest` (zoned); `agronomy.ts` Night pass (`advanceStoredCropQuality`); `tick.ts#runTick` |
| Persisted state | `field.cropStand` (`stage`, `gddAccrued`, `cumulativeQuality`), `field.cropQuality.blightPressure`, `lot.storageQuality` (`curingDays`, `storability`, `cellarRotPct`, `holdingTempC`, `holdingRhPct`), `lot.bruisePct`, `lot.grade`, `field.fieldHistory`, `field.plowRequiredNext` |
| Observation/alert | `get_field_status` (`frostRisk`, `frostEscapeMarginDays`, `cureForecast`), `cropSprayWindowAlert`, `crop:handling_risk`, `crop:plow_obligation`, `rootHoldingAlerts`, `clamp-overrun`, `contractFallback` |
| Recovery action | `plant_field(replant)` on a failed stand; `spray_field` in window; `stone_pick`; `manage_storage(protect_clamp)`; `configure_root_store`; `process_harvest_lot`; `terminate_crop`; `till` (`start_work_order`) |
| Buyer/disposal gate | `settledLotPriceCents` grade/bruise caps; `potatoOutletGradeDecision` (specialty settlement); `GRADE_DISCOUNTS`; `refusedSaleDisposal` |
| Ledger/NAV settlement | `postLedgerEntry` on seed/input/spray/storage/sale/disposal; `computeNav`; `forcedLiquidationNav`; `assertStateInvariants` |
| Exact source symbol + evidence class | `catalog/data/crops/potato.json`, `catalog/data/equipment.json`, `catalog/crops.ts#findCropDefinition`, `catalog/crops.ts#SPECIALTY_CROP_IDS`, `catalog/schemas.ts#CROP_IDS`, `catalog/seed-populations.ts#seedPopulationForCrop`, `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS`, `engine/crop-quality.ts#potatoCureOutcome` — **source-verified / committed-artifact** |

## Evidence

- Potato identity resolves in `CROP_IDS` (`catalog/schemas.ts`), `potato.json`
  (`id: 'potato'`, base 7.2/29 °C, 1,350 GDD, Mar 25–May 5 window, Apr 5–25
  optimal, Aug 15–Oct 15 harvest, 550 cwt/ac ceiling, 1,200 ¢/cwt base price),
  `SPECIALTY_CROP_IDS`, and `seedPopulationForCrop` (8,000–40,000 seeds/ac from
  `seedCountRow('potato', 8)`). `equipment.json` defines
  `potato_planter_4row` (`kind: planter`, `crop_scope:["potato"]`,
  `capabilities:["plant"]`) and `potato_harvester_2row` (`kind: specialist`,
  `crop_scope:["potato"]`, `capabilities:["harvest"]`). **source-verified /
  committed-artifact.**
- Planting reachability: `plant_field` → `createPlantingWorkOrder`; an
  out-of-window plant is committable (priced `calibratedPlantingYieldFactor`
  and a `FINAL_PLANTING_VOID_FACTOR` 0.7 after Jan DOY 140). The 7.2 °C
  `soilTemperatureGate` only warns (`cold_seedbed:*`) and hard-blocks at
  `COLD_SEEDBED_ZERO_YIELD` when predicted seed quality is zero, so a cold
  seedbed is reachable. **source-verified.**
- Blight trigger: `spray_field` outside the flowering ±window leaves
  `potatoBlightProtectantWindow` returning `sprayedProtectant:false`, so
  `potatoBlightTimingAdjustment` downgrades at pressure ≥ 0.3. **source-verified.**
- Harvest trigger: `harvest_field` is allowed once the stand is mature and the
  forecast frost gate passes; `harvestWindowBlock` returns `null` for potato
  (year_offset 0 and not in the dry_bean/sugar_beet allow-list), so a late lift
  after Oct 15 is reachable (F8). **source-verified.**
- Machine scope: `machineCapabilityVerdict` refuses a scoped planter whose
  `crop_scope` misses the ordered crop (`CROP_SCOPE_MISMATCH`), and
  `registry-work-order-activation.ts#harvestImplementCoversCrop` refuses a
  scoped harvest implement that does not cover `potato`
  (`IMPLEMENT_INCOMPATIBLE`, enablingTool `configure_machine`). A scoped (empty
  `crop_scope`) generic machine is allowed through `headerCoversCrop` (empty
  scope is general-purpose). **source-verified.**
- Storage reachability: `store_root_crop` requires a root `storageQuality`
  record and a `cwt`/`t`/`short_ton` unit; a missing record is `NO_ROOT_QUALITY`.
  **source-verified.**

## Not reachable / gaps

- **F3:** the `diggerTypeId` / `stoneStatePct` bruise branch in
  `harvestQualityOverlay` and `harvestToInventory` has no live caller, and a
  non-scoped harvest implement is refused upstream, so the "rough digger →
  bruise" trigger is not reachable. Only the live `bruisePct` path
  (`2 + 6 rock damage + 2 if delayed > 7`, max 10) exists.
- **F5:** there is no dedicated public cure step (`store_root_crop` only
  records temperatures and a `clampHoldDays` plan), so "skip cure" cannot be
  triggered as a distinct action.
- **F1:** leaving a potato unharvested writes no `fieldHistory` marker and no
  `plowRequiredNext`, so the "field stays consequential next year" trigger is
  only partially reachable (the `cropStand` itself still blocks re-planting).
- **F8:** the catalog Aug 15–Oct 15 harvest window is not enforced and no
  harvest-window alert exists.
