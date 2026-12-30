# Gate 1 — Triggerable and reachable

**Verdict: Partially functional** (source-verified).

The public winter-wheat workflow is reachable: `plant_field` books an autumn
stand inside the Aug 25–Oct 5 window (optimal Sep 1–20), Night agronomy advances
GDD and chilling, `spray_field` books a fungicide, `harvest_field` and the
contractor combine gate maturity and the catalog window, `terminate_crop`
clears a failed stand, `manage_storage`/`store_grain` handle the damp bin, and
the sale tools consume the resulting lots. The 730-day horizon guard is explicit
and a 365-day attempt is refused safely. The reachability defects are the
year-offset window pinning (a second winter-wheat season planted in year 1
cannot reach a year-2 harvest, F1) and the absence of a winter-wheat
spray-window alert (F4). The Feekes premium/grade protection is also
unreachable (F2).

## Required trace tuple

| Element | Source-verified trace |
|---|---|
| Public tool/action and schema | `plant_field` (order 11, phase `*`), `spray_field` (order 15, phase M/A/E), `harvest_field` (order 17, phase `*`), `terminate_crop` (phase M/A/E), `manage_storage` (order 25, phase M/A/E), `store_grain` (order 26, phase M/A/E), `get_field_status` (order 1.5, phase `*`), `sell_spot`/`sell_direct`/`sell_product`/`donate`, `end_day`. |
| Registration / availability predicate | `TOOL_REGISTRY` / `exportToolSchemas` (`tools/registry.ts`) assemble `fieldWorkToolEntries` and `storageToolEntries`; availability is the phase predicate plus field-stage predicates (e.g. planting refuses an untrafficable field / residual herbicide plant-back / perennial block). `plant_field` accepts `zoneId`/`zones[]`. |
| Handler | `createPlantingWorkOrder` (`registry-work-order-planting.ts`), `createSprayWorkOrder` (`registry-work-orders.ts`), `createHarvestWorkOrder` (`registry-work-order-harvest.ts`), `createTerminateWorkOrder`; `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails` (`work-order-planning.ts`). |
| Engine mutation | `applyCropWorkOrderCompletion` → `applyPlantCompletion` / `applySprayCompletion` / `applyHarvestCompletion` (`crop-completion*.ts`); `createCropStand` sets `cropStand.cropId='winter_wheat'`, `vernalizationIncluded:true`, `vernalizationHours:0`; Night agronomy advances GDD/chill through `advanceStandDayWithClimate` / `advanceCropStandTick`. |
| Scheduler / Night caller | `createSchedulerSystem` (`engine/scheduler/index.ts`) in `CANONICAL_SYSTEM_ORDER`; `runTick` (`engine/tick.ts`). `advanceFieldCrop` calls `advanceCropStandTick` with the Night chilling delta. |
| Persisted state | `field.cropStand` (`stage`, `gddAccrued`, `cumulativeQuality`, `vernalizationHours`, `qualityHistory`, `shatterPct`, `deathCause`, `infectionPressure`, `leafWetnessHours`), `field.fieldHistory`, `state.inventory` (grain `winter_wheat` + `straw-bedding` lots), `state.ledger.postings`, `state.finance.cashCents`. |
| Observation / alert | `get_field_status` publishes `vernalizationFraction`, `vernalizationSatisfied`, `stageHold`, `sproutRiskPct`, `harvestWindowRunDays`, `yearOffset`, `requiresMultiYear`; no winter-wheat spray-window alert (F4) and no Night hold/winterkill/sprout alert (F5). |
| Recovery action | `terminate_crop` + replant after failure; `harvest_field` inside the window; `manage_storage` aeration/dry; `spray_field` at the head window (premium path unreachable by F2). |
| Buyer / disposal gate | `settledLotPriceCents` → `buildSettlementTicket` → `sell_spot` / `sell_direct` / `sell_product` / `deliver_to_coop` / `donate`; `cropQualityRefusal`, `GRADE_DISCOUNTS`, `LOT_OUTLET_OVERRIDE_KEYS`; straw `straw-bedding` is a separate inventory product. |
| Ledger / NAV settlement | `postLedgerEntry` inside `crop-completion*.ts`; `computeNav` values a live annual stand via `growingCropValueCents` and inventory at value; harvest converts stand → lots; the horizon guard is `requiredHarvestHorizonDays('winter_wheat', 1) = 730`. |
| Exact source symbols | `core/calendar.ts#CROP_YEAR_MONTHS`, `#runDayFromCalendarDate`; `catalog/crops.ts#cropCalendarWindow`; `tools/harvest-gates.ts#harvestWindowBlock`, `#harvestHorizonDaysForCrop`; `engine/run-config.ts#requiredHarvestHorizonDays`, `#HARVEST_HORIZON_REQUIREMENTS`; `engine/phenology.ts#stageForStandGdd`, `#stageHoldForStand`, `#advanceCropStandTick`, `#advanceStandDayWithClimate`, `#vernalizationProgress`, `#vernalizationSatisfied`; `chill-photoperiod.ts#nightChillHoursForSoilTemp`. |
| Evidence class | source-verified (no dispatcher probe). |

## Reachability check by path

- **Autumn planting**: `withinPlantingWindow` is not a hard block; planting
  outside the catalog window emits `outside_catalog_window` but still books,
  and late planting is priced by the calibrated tiers. Reachable.
- **Un-met vernalization**: `stageForStandGdd` returns `'vegetative'` and
  `stageHoldForStand` reports `reason: 'vernalization_chilling_short'`; the
  mechanics are live. Default-weather reachability of a *fully* unmet chill was
  not probed.
- **Winterkill**: `plantingFrostStandFails` and `evaluateCropKillGates` are
  live; `FROST_CROP_HARDINESS_C` sets winter wheat at -5 °C. Reachable with a
  sufficiently cold night.
- **Fusarium / missed Feekes spray**: the disease path is live
  (`PEST_PROFILES.fusarium_head_blight`, `infectionPressure`,
  `fusariumTimingAdjustment`), but the head-spray protection is unreachable
  (F2) and there is no spray-window alert (F4).
- **Harvest in year 1**: `harvestWindowBlock` admits absolute days 492–507 in
  year index 1; a 730-day horizon is required. Reachable for a year-0 planting.
- **Second cross-year season**: **not reachable** — F1 pins the window to
  absolute year 1, so a year-1 planting is blocked in year 2.
- **Damp bin / storage**: `store_grain` + `manage_storage` (`dry_batch`,
  `aerate`), Night `advanceStoredCropQuality` / `grainNightShrinkLoss`, and
  the wet-holding clocks are live.

## Verdict by dimension

- Immediate damage: pass (frost/dropout/quality mutations live).
- Delayed degradation: pass (shatter/sprout/storage accrual live).
- Propagation: pass (shared resources/lots).
- Persistence: pass across Day 365.
- Observation: partial (passive field status; missing alerts).
- Paid recovery: partial (replant/dry live; Feekes spray unreachable).
- Valuation/refusal: pass with F3 caveat.
- Settlement: pass (source) except second-season window (F1).

_Evidence identity for this gate: seed 1 (seeds 2/3 repeats), standard ruleset,
full observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon / 730-day cross-year; evidence class
source-verified._
