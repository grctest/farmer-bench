# Gate 1 — Triggerable and reachable

**Verdict: Partially functional (source-verified).**

A public tool can reach planting window, crusting, frost, wet harvest,
skipped harvest, Sclerotinia spray window, dry-bean sale and disposal. Four
prompt-named reachability paths fail:

- **F1 (Critical)** — the "Bin/dryer" row is unreachable for a `dry_bean` lot
  because the harvested lot's unit is `lb` while the storage/dryer handlers
  require `bu`.
- **F2 (High)** — split / foreign-material dock-and-refusal has readers but no
  writer.
- **F3 (High)** — a direct post-Oct-20 harvest is refused before the pod-shatter
  curve can settle.
- **F5 (Medium)** — no population replant trigger for `dry_bean`.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `field_work` (`plant_field`, `harvest_field`, `spray_field`, `fertilise_field`, `irrigate_field`), `start_work_order` / `activate_work_order`, `manage_storage` (`store_grain`, `dry_batch`, `aerate`, `set_drying_temp`), `sell_spot`, `settle_elevator`, channel sale (`market-channels.ts`), `settle_specialty_contract`, `get_field_status`, `get_replant_advice`, `get_storage_status`, `terminate_crop`, `dispose_refused_lot`. Schemas in `src/farmbench/tools/registry/field-work.ts`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry/storage.ts`, `registry/markets-tool-sell-spot.ts`, `registry/logistics.ts`, `registry/market-channels.ts`, `registry/markets-specialty.ts`, `registry/observability.ts`. |
| Registration & availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `availableToolsForState` narrows by phase. Field work is phase-gated (`M/A/E`/`E`), storage and read tools `'*'`. |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-order-harvest.ts#createHarvestWorkOrder`, `registry/storage.ts` (`store_grain`, `dryBatch`, `setDryingTemp`), `markets-tool-sell-spot.ts#sellSpot`, `logistics.ts#settle_elevator`, `market-channels.ts`, `markets-specialty.ts#settleSpecialtyContract`. |
| Engine mutation | `engine/crop-completion.ts#applyPlantCompletion` (stand creation), `engine/crop-completion-harvest.ts#applyHarvestCompletion` (lot + shatter + sclerotinia), `engine/crop-zone-commit.ts#settleZonedHarvest` (zoned harvest, stamps the wet clock), `engine/agronomy.ts#createAgronomySystem` (tick stand/GDD/quality/infection), `engine/market-system.ts` Night pass (wet clocks, shrink, silo heating). |
| Scheduler / Night caller | `engine/scheduler/work-orders.ts`, `engine/scheduler/carry-over.ts#writeCarryOverFieldMarker`, `engine/tick.ts#runTick` → agronomy + market systems. |
| Persisted state | `field.cropStand` (`stage`, `gddAccrued`, `cumulativeQuality`, `infectionPressure`, `leafWetnessHours`, `shatterPct`, `crustLossPct`), `field.fieldHistory` (incl. `unharvested_dry_bean`), `inventory[]` lot (`quantity` lb, `moisturePct`, `grade`, `valueCents`, `wetHoldingHours`, `wetHoldingLimitHours`, `heatDamageShare`, `heatDamageApplied`, `storageQuality`), ledger, `dryer`. |
| Observation / alert | `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts` (`crop:head_rot`, crop protectant window, `crop:bean_shatter`, `field:unharvested`, `SILO_HEATING`); `observe-views.ts` field `explain.qualitySplit`, `sclerotiniaPressurePct`, `get_storage_status` readout. |
| Recovery action | `manage_storage action=dry_batch` / `aerate` / `set_drying_temp`, `spray_field` fungicide inside the flowering window, failed-stand `plant_field replant:true`, `terminate_crop`, `dispose_refused_lot`. |
| Buyer / disposal gate | `engine/market-sale-paths.ts#settledLotPriceCents` (→ `cropQualityRefusal`, `dryBeanDockCentsPerLb`), `markets-tool-sell-spot.ts` `ELEVATOR_REJECTED` at >22%, `engine/elevator.ts#buildSettlementTicket`, `food-safety.ts#disposeRefusedLot`. |
| Ledger / NAV | `engine/crop-completion-harvest.ts` harvest ledger; `market-system.ts` `postMarketRealizedLoss`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#computeNav`; `engine/state/invariants.ts#assertStateInvariants`. |
| Source symbols | `timing-curves.ts#PLANTING_SLOPES`, `#FINAL_PLANTING_DAYS`, `#CONTRACT_DISCOUNTED_CROPS`, `#CONTRACT_FALLBACK_FACTOR`; `crop-quality.ts#dryBeanPodShatterLb`, `#dryBeanDockCentsPerLb`, `#cropQualityRefusal`, `#sclerotiniaTimingGrade`; `drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C`, `#maxDryingAirTempCForCrop`, `#cropHeatDamageShare`; `storage-logistics.ts#siloHeatingRisk`, `#clampDryBeanHeatRecovery`. |
| Evidence class | source-verified (catalog values committed-artifact) |

## Reachability checks

- **Wrong planting window.** `outsideCatalogWindowWarning` warns
  (`tools/work-order-planning.ts#outsideCatalogWindowWarning`) and planting is
  not blocked; `plantingDateYieldFactor` charges `PLANTING_SLOPES.dry_bean`
  (optimalDay 150, 0.003/day early, 0.007/day late) and `finalPlantingCoverage`
  voids insurance past Jan-DOY 170 (≈Jun 19) with `FINAL_PLANTING_VOID_FACTOR` 0.7.
  `soilTemperatureGate` uses the 10 °C gate from `PLANTING_SLOPES.dry_bean`.
- **Crusting / thinning.** `cropWeatherStress` computes
  `crustingEmergenceLossFraction` on loam/clay-loam and persists `crustLossPct`,
  but `replantRecommended` stays false because `dry_bean` is absent from
  `REPLANT_TRIGGERS` (**F5**).
- **Frost at pod fill.** `evaluateCropKillGates` uses
  `FROST_CROP_HARDINESS_C.dry_bean = 2`; reachable.
- **Skipped harvest.** The stand matures and a `crop:bean_shatter` alert fires
  past day 234, but `harvestWindowBlock` returns `OUTSIDE_HARVEST_WINDOW` for
  any `harvest_field` booking after day 234 — so a direct post-deadline harvest
  is refused (**F3**). The shatter curve is still reachable through a harvest
  order booked on/before day 234 that completes after it. The day-365
  `unharvested_dry_bean` marker persists regardless.
- **Wet harvest / hot bin.** Harvest above the 15% safe moisture sets a
  `storageQuality` record with `storability`; a zoned harvest
  (`settleZonedHarvest`) stamps `wetHoldingHours = 0` + `wetHoldingLimitHours =
  short_term_holding_hours.min`. The Night pass then advances the wet clock.
  The **bin storage** half (`store_grain`, `dry_batch`, `aerate`) is blocked by
  **F1**: the lot's `unit` is `lb`.
- **Overheated dryer.** `set_drying_temp` caps the requested value at
  `maxDryingAirTempCForCrop(cropId)` (35 for dry beans) — but the persisted
  `dryer.airTemperatureC` is single global state and `effectiveDryingAirTempC`
  does not re-cap by crop, so a dryer set to 60 °C for corn then used on a bean
  lot would exceed 35 °C. **However** `dry_batch` refuses a lb lot with
  `NON_GRAIN_LOT` before the heat-damage branch, so in the current source the
  over-temp path is **not reachable for dry bean** (**F1**).
- **Sclerotinia.** `spray_field` reaches the flowering window through
  `CROP_SPRAY_WINDOWS.dry_bean`; the unsprayed grade ceiling and the shared host
  group exist, but the shared host group does not reach in-season
  `infectionPressure` (**F4**).
- **Split / foreign material.** Unreachable — no writer sets `splitsPct` or
  `foreignMaterialPct` on any lot (they are not declared on
  `InventoryLotState`) (**F2**).

## Reachability gaps

- **F1 Critical** — `dry_bean` lots are `lb`-denominated and blocked from
  `store_grain`, `move` and `dry_batch`.
- **F2 High** — splits/FM dock and refusal have readers, no writer.
- **F3 High** — harvest window closes on the shatter deadline, blocking a
  direct shatter settlement.
- **F5 Medium** — no `REPLANT_TRIGGERS`, `CALIBRATED_PLANTING_WINDOWS` or
  `FLOWERING_HEAT_RULES` entry for `dry_bean`.
