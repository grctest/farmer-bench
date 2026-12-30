# Tending

## Run context

Seed: not executed (intended `--seed 1`). Ruleset: `standard`. Opening: `standard` canonical. Horizon:
365 days. Runtime probe: not performed.

## Scope

`scout_field`, `spray_field`, `fertilise_field`, and `irrigate_field`; verify label/REI/buffer gates,
blight pressure updates, soil/nutrient effects, and work-window recovery.

## Evidence matrix

| Stage check | Public tool / action | Exact schema | Registration & availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Scouting | `scout_field` / `scout_field` | `fieldId`/`field_id`, `zoneId`/`zone_id` | `fieldWorkToolEntries` order 17.5, domain `field_work`, phase `*` | Reads `field.zones` and `pestPressureComponents`; stamps `scoutingHistory`, `lastScoutedYearIndex/Day` | Adds scouting entry + lastScouted stamp; no cash | None | `field.scoutingHistory`; invariants validate `lastScouted` as date | Returns threshold verdict (`hold`/`treat`) and resistance visible pressure | None | `tools/registry/field-work.ts#scout_field` | source-verified |
| Spray booking & label gates | `spray_field` / `spray_field` | Declared schema incl. `productId`/`product_id`, `rateLPerAcre`/`rate_l_ac`, `bufferM`, `strict`/`strictLabelMode`, `tankMixIds`, `nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `expiration` flags | `fieldWorkToolEntries` order 15, domain `field_work`, phase `M/A/E`; requires `product_id` in inventory; `workWindowBlock`, drift risk, threshold and duplicate checks | `createSprayWorkOrder` runs `checkApplicationLabel` in `work-order-label-checks.ts` for wind/rainfast/rate/annual/RUP/stage/crop/plant-back/pollinator/buffer/PHI/REI; strict mode returns `LABEL_VIOLATION` | Consumes product inventory + work order; completion calls `applyFieldOperationCompletion` | Scheduler passes `applyFieldOperationCompletion` ↓ `applySprayCompletion` effect | `state.workOrders`; `field.rei`, `field.plantBack*`, `applications`; invariants track REI/plant-back dates | Refusals carry `enablingTool` (`spray_field`/`get_spray_stop_status`); `get_field_status` projects label gate inputs and REI hours | `inputs`/`cash` on spray and completion | `tools/registry-work-orders.ts#createSprayWorkOrder`; `tools/work-order-label-checks.ts#applySprayLabelChecks`; `engine/application-constraints.ts#checkApplicationLabel` | source-verified |
| PHI & harvest gate | `harvest_field` (post-spray check) | — | `harvestAllowed`/`harvestAllowedOrdinal` | At harvest completion, `completedHarvestSprays` and `harvestAllowedOrdinal` detect PHI violation → `phiViolated` → grade `'sample'` | Lot grade downgrade, `harvestReport.phiViolated` | `crop-completion-harvest.ts` | `harvestReport.phiViolated`; sample grade on lot | `get_field_status` pending harvest + label gate inputs | Sample grade discount (15%) | `engine/application-constraints.ts#harvestAllowed`; `engine/crop-completion-harvest.ts#phiViolated` | source-verified |
| Blight pressure & quality | `spray_field` / `get_field_status` | — | Night agronomy for potato stands | `potatoBlightPressure` (temp/precip/stage/prior seasons) writes `field.cropQuality`; `potatoBlightQuality` multiplies `cumulativeQuality`; spray protectant window feeds `potatoBlightTimingAdjustment` at harvest | `field.cropQuality.blightPressure`; stand `cumulativeQuality` | `engine/agronomy.ts` Night block (`potatoBlightPressure` → `fieldCropQuality`); `potatoBlightQuality` in yield/quality settlement | `field.cropQuality` validated by `assertFieldCropQuality` (`blightPressure` 0..1) | `get_field_status.cureForecast` for potato; `get_soil_status` | Indirect (yield/quality value) | `engine/crop-quality.ts#potatoBlightPressure`, `#potatoBlightQuality`; `engine/agronomy.ts` | source-verified |
| Fertiliser | `fertilise_field` / `fertilise_field` | Declared schema incl. `productId`/`product_id`, `rateLbPerAc`/`rate_lb_ac`, `growthStageAtApplication`, `incorporationPlanned`, `acres`, zone scope | `fieldWorkToolEntries` order 16, domain `field_work`, phase `M/A/E`; product must be in inventory | `createFertilizerWorkOrder`; catalog nutrient basis; completion applies nutrient settlement | Consumes fertiliser inventory; completion `applyNutrients` on field soil | Scheduler `applyFieldOperationCompletion` | `field.soil` N/P/K pools (`nitrateNitrogenKgHa`, `ammoniumNitrogenKgHa`, etc.) | `get_soil_status`, `get_nutrient_status` | `inputs`/`cash` on purchase; application cost at completion | `tools/registry-work-orders.ts#createFertilizerWorkOrder`; `engine/crop-nutrients.ts`; `engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Irrigation | `irrigate_field` / `irrigate_field` | Declared schema incl. `mm`/`depthMm`/`depth_mm`, `zoneId`/`zones`, `growthStage` | `fieldWorkToolEntries` order 15.1, domain `field_work`, phase `M/A/E`; requires water right + well capacity via `assertIrrigationOrderGates` | `createIrrigateWorkOrder` (max 100 mm/order); pumping posts electricity expense | Water applied to `field.soil.waterMm`; `finance.cashCents`/`ledger` electricity | Scheduler order completion | `field.soil.waterMm`, `soilWaterFraction`, water right usage, ledger | `get_soil_status` water budget; `get_field_status` water/window | Electricity debit `utilities`/`cash` (pumping) | `tools/registry/field-work.ts#irrigate_field`; `engine/water-rights.ts` | source-verified |
| Work-window recovery | `spray_field` / `harvest_field` | — | `workWindowBlock` reads `state.events`, `field.trafficable`, `state.clock.ticks` | Returns `PRECONDITION_FAILED` with `code: work_window_closed`, `reasons`, `enablingTool`, `day`, `restartDelayHours` | None on refusal | Night/phase tick advances weather/trafficability | State unchanged (dispatcher proves state hash) | Caller can `advance_one_day` or re-call after window opens | None | `tools/work-window-gates.ts#workWindowBlock` | source-verified |

## Trace

- **Scouting / threshold.** `scout_field` calls `pestPressureComponents`, writes a `scoutingHistory`
  entry and `lastScoutedYearIndex/Day`. A fresh below-threshold scout blocks spraying under
  `sprayThresholdBlock`; the recovery is re-scouting. Scouting itself has no cash charge (advisory).
- **Spray label / REI / buffer.** `spray_field` runs, in order: `workWindowBlock`, `sprayDriftDecision`
  (`driftComplaintRisk` from seeded weather), `sprayThresholdBlock`, `labelRateExceeded`,
  `duplicateSprayForField`, then `createSprayWorkOrder`. `createSprayWorkOrder` routes label checks
  through `checkApplicationLabel` (wind, drift, inversion, rainfast, temperature, max/annual rate,
  RUP certification, crop label, stage cutoff/window, plant-back, pollinator, buffer, PHI/REI).
  `strict` / `strictLabelMode` converts refusal into `LABEL_VIOLATION` before inventory is consumed.
  The `spray_field` description requires the operator to hold `sprayer_applicator`, `wps_handler` and
  the `spray_hand` production specialty (`manage_workforce action=specialty`).
- **REI enforcement.** The REI stamp is derived from the published 12-hour interval
  (`protectionProductLabel(...).reiHours`) and projected through `get_field_status` (`remainingReiTicks`).
  `reentryAllowed` blocks entry until it elapses; an override requires a logged id
  (`reiEntryOutcome`), otherwise an illness/violation is recorded. This is a *policy* path, not a root-
  crop-specific exploit.
- **Blight.** `potatoBlightPressure` (mean temp 10–30 °C envelope, precip/4, stage canopy weight,
  up to 0.25 prior-potato seasons) is recomputed each Night and stored on `field.cropQuality`. It
  multiplies cumulative quality via `potatoBlightQuality = clamp(1 − 0.6 × pressure, 0.4, 1)`. At
  harvest `completedHarvestSprays` feed `potatoBlightProtectantWindow` and
  `potatoBlightTimingAdjustment`, so a timely protectant spray improves the lot's grade/value; there
  is no direct pressure-reset on spray.
- **Nutrition.** `fertilise_field` requires the fertiliser SKU in inventory and applies the catalog
  nutrient basis on completion. Over-nitrogen potato is priced by
  `potatoExcessNitrogenGradeFactor` (only above 1.5× the 200 lb/ac reference).
- **Irrigation.** `irrigate_field` gates through `assertIrrigationOrderGates` (water right covering
  acres + available well capacity); pumping posts an electricity expense. `field.soil.waterMm` and
  `soilWaterFraction` feed sugar-beet tare and potato quality.
- **Soil prep.** There is no mandatory tillage work order on root planting; `plant_field` checks
  trafficability, cold seedbed, frost risk and herbicide plant-back. The opening soil is prepared
  enough to pass these gates (source-verified, not runtime-observed).

## Stage verdict

**Exposed / reachable / executed / effective (source-verified).** Scouting, label gating, blight
pressure and spray protectant timing all have live handlers and Night callers. The remaining gaps are
around recovery hints and the grain-drying confusion documented in `findings-and-fixes.md`
(F24-06, F24-08). Runtime was not re-probed.
