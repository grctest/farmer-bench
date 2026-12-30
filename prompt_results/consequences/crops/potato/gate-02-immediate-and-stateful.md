# Gate 2 — Immediate and stateful

**Verdict: Partially functional (source-verified).** Each reachable potato
omission mutates persisted state on the tick it lands. The digger/stone bruise
stamp and a distinct cure-skip leave no immediate persisted change (F3, F5).

## Trace tuple

| Element | Value |
|---|---|
| Public tool/action + schema | `plant_field` · `spray_field` · `harvest_field` · `store_root_crop` · `configure_root_store` · `manage_storage(protect_clamp)` · `sell_spot` |
| Registration/availability predicate | `TOOL_REGISTRY` + `availableToolsForState(state, phase)`; `harvest_field` requires standing mature crop (else `CROP_NOT_MATURE`/`FIELD_EMPTY`) |
| Handler | `createPlantingWorkOrder`, `createSprayWorkOrder`, `createHarvestWorkOrder`, `storeRootCrop`, `configureRootStore`, `protectClampPaid`, `sellSpot` |
| Engine mutation | `createCropStand` (writes `stand.gddAccrued`, `stand.cumulativeQuality`); `applySprayWorkOrder` (writes `field.sprayHistory` / reduces next pressure); `applyHarvestCompletion` → `harvestQualityOverlay` → `harvestToInventory` (writes lot `storageQuality`, `bruisePct`, `grade`, `valueCents`); `advanceStoredCropQuality` (writes `storageQuality.storageLossPct`, `cellarRotPct`) |
| Scheduler/Night caller | `scheduler/index.ts#applyCropWorkOrderCompletion`; `agronomy.ts` Night (stands + stored lots); `tick.ts#runTick` |
| Persisted state | `field.cropStand.cumulativeQuality`, `field.cropQuality.blightPressure`, `lot.storageQuality{storability,curingDays,cellarRotPct,storageLossPct,holdingTempC,holdingRhPct}`, `lot.bruisePct`, `lot.grade`, `field.fieldHistory`, `field.plowRequiredNext` |
| Observation/alert | `get_field_status` (`cropQuality`, `cureForecast`, `frostRisk`); `crop:spray_window`; `crop:handling_risk`; `crop:plow_obligation`; `rootHoldingAlerts`; `clamp-overrun` |
| Recovery action | `spray_field` in-window, `plant_field` replant, `protect_clamp`, `configure_root_store`, `process_harvest_lot`, `terminate_crop` |
| Buyer/disposal gate | `settledLotPriceCents` (`GRADE_DISCOUNTS`, bruise caps, `rootStorageSettlementDock`), `potatoOutletGradeDecision` |
| Ledger/NAV settlement | `postLedgerEntry` (seed/input/input/services/sale/disposal), `computeNav`, `assertStateInvariants` |
| Exact source symbol + evidence class | `engine/crop-quality.ts#potatoBlightPressure`, `#potatoCureOutcome`, `#harvestQualityOverlay`, `#advanceStoredCropQuality`, `engine/crop-completion-harvest.ts#applyHarvestCompletion`, `engine/harvest.ts#harvestToInventory` — **source-verified** |

## Evidence

- **Cold/out-of-window planting** is written immediately at `createCropStand`
  with the calibrated yield factor and `seedQuality = min(1, predictedSeedQuality
  * rotationQuality)`, persisted on the stand. **source-verified.**
- **Blight pressure** is written nightly by `advanceFieldCrop` into
  `field.cropQuality.blightPressure` (potato-only, via `potatoBlightPressure`);
  `potatoBlightQuality = clamp(1 - 0.6*p, 0.4, 1)` is applied to the stand's
  quality accumulation — a first persisted mutation in the same tick the
  pressure is computed. **source-verified.**
- **Harvest** immediately writes the lot with `storageQuality`
  (storability, curingDays, `storageLossPctPer30Days`, cellarRotPct,
  `storedYearIndex/storedDay`), `bruisePct`, `grade` (`US No. 1`/`US No. 2`/
  `sample` from `potatoCureOutcome` + `potatoBlightTimingAdjustment`) and
  `valueCents`. **source-verified.**
- **Storage** immediately mutates `storageQuality` on `store_root_crop`
  (`clampHoldDays`, holding temp/RH, ventilation) and on each Night tick via
  `advanceStoredCropQuality` (`storageLossPct`, `cellarRotPct`). **source-verified.**
- **Live bruise**: `crop-completion-harvest.ts` writes
  `bruisePct = 2 + (rockDamage && !rockTrap ? 6 : 0) + (daysDelayed > 7 ? 2 : 0)`.
  Max 10 → crossed into `US No. 2` by `settledLotPriceCents`'s bruise ≥ 10
  branch. **source-verified.**

## Gaps

- **F3:** the `diggerTypeId` / `stoneStatePct` overlay stamp never fires; no
  persisted "rough digger" bruise state exists.
- **F5:** skipping cure is not an action, and `storageQuality.curingDays` is
  descriptive only — it does not gate or penalise anything at storage or sale.
- **F1:** omitting harvest persists only the surviving `cropStand`; no
  `fieldHistory` record or `plowRequiredNext` is written, so the "unharvested"
  consequence is thinner than the prompt asks.
