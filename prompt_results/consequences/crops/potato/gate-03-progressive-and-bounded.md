# Gate 3 — Progressive and bounded

**Verdict: Partially functional (source-verified).** Blight, frost, storage and
cellar decay are progressive and clamped with integer hundredweight ceilings.
Unharvested carry-over and shared-cellar mixing do not progress (F1, F6).

## Trace tuple

| Element | Value |
|---|---|
| Public tool/action + schema | `store_root_crop` · `configure_root_store` · `manage_storage(protect_clamp)` · `harvest_field` · `plant_field` · `spray_field` |
| Registration/availability predicate | `TOOL_REGISTRY`; `manage_storage` actions gated by `MANAGE_STORAGE_ACTIONS`; `store_root_crop` requires root `storageQuality` and cwt/t unit |
| Handler | `storeRootCrop`, `configureRootStore`, `protectClampPaid`, `applyHarvestCompletion`, `createPlantingWorkOrder`, `applySprayWorkOrder` |
| Engine mutation | `potatoBlightPressure` (clamped 0..1), `harvestQualityOverlay` (grade caps), `advanceStoredCropQuality`, `potatoCellarRotSharePct`, `applyRootFrostExposure`, `potatoBlightQuality` |
| Scheduler/Night caller | `agronomy.ts` Night loop for stands and stored lots; `tick.ts#runTick` |
| Persisted state | `field.cropQuality.blightPressure`, `stand.cumulativeQuality`, `lot.storageQuality.storageLossPct`, `lot.storageQuality.cellarRotPct`, `lot.bruisePct` |
| Observation/alert | `cropSprayWindowAlert` (pressure-scaled), `clamp-overrun`, `rootHoldingAlerts`, `get_field_status.cureForecast` |
| Recovery action | `spray_field`, `protect_clamp`, `configure_root_store`, `stone_pick`, `plant_field(replant)` |
| Buyer/disposal gate | `settledLotPriceCents` (`rootStorageSettlementDock`, `GRADE_DISCOUNTS`), `potatoOutletGradeDecision` |
| Ledger/NAV settlement | `postLedgerEntry` (storage, sale, disposal), `computeNav` |
| Exact source symbol + evidence class | `engine/crop-quality.ts#potatoBlightPressure`, `#potatoCureOutcome`, `#advanceStoredCropQuality`, `#potatoCellarRotSharePct`, `#applyRootFrostExposure`, `engine/timing-curves.ts#CRUSTING_EMERGENCE` — **source-verified** |

## Evidence

- **Blight** pressure is bounded 0..1; `potatoBlightQuality = clamp(1 - 0.6p,
  0.4, 1)` and `potatoBlightTimingAdjustment` step grades at p ≥ 0.3 / ≥ 0.55 /
  > 0.6. **source-verified.**
- **Frost** — `applyRootFrostExposure` charges 0.5 %/°C below 0, cap 5 %, and
  is skipped when `clampCondition === 'protected'`. Stand frost uses
  `FROST_CROP_HARDINESS_C` (potato = 2) via `frostKillFraction`. **source-verified.**
- **Storage decay** — `idealMonthlyLoss = clamp((1 - storability) * 30, 0.01,
  0.12)`, then `monthlyLoss = clamp(idealMonthlyLoss * cellarMultiplier, 0.01,
  0.6)`; `cellarMultiplier` multiplies `rootCellarConditionMultiplier`,
  `potatoCellarRotSharePct` (3 + 6/warm °C + 1/% above 95 % RH, × time factor,
  cap 60), clamp condition (1 / 1.8 / 2.4 / 3) and structure condition; overall
  `storageLossPct` clamped to 0.95. **source-verified.**
- `storageLossPctPer30Days = clamp((1 - storability) * 30, 1, 12)` matches the
  prompt's "1–12 % per 30 days" band. Per-day increments are applied over the
  elapsed days since `storedYearIndex/storedDay`, so decay compounds.
  **source-verified.**
- Harvest quantities are integer hundredweight via `harvestToInventory`
  rounding. **source-verified.**

## Gaps

- **F6:** `binMixingSpoilageShare` is a grain-only path (`drying.ts`); potato
  root lots in a shared cellar do not spread rot between lots.
- **F1:** an unharvested potato stand does not accumulate a next-year
  history/plow consequence, so "field memory" progress is absent.
- **F5:** no cure step to fail, so cure failure cannot worsen progressively.
