# Stage 8 — Harvest timing: right, too early, too late

**Result: fully functional.** Gates E R X F O S P pass. Evidence: source-verified (no runtime probe).
Related finding: `SB26-06` (Low, 75% root moisture not persisted on the lot).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Harvest window Sep 20 – Nov 15 | `sugar_beet.json#harvest`; `observability.ts#cropGuide.harvestWindow` (#1829-1832); `harvestHorizonDaysForCrop`/`requiredHarvestHorizonDays` | committed-artifact + source-verified |
| 75% root moisture published | `grain-handling.json#profiles[sugar_beet].typical_harvest_moisture_pct` (75/75) and `handling_notes` (clamp + frost protection) | committed-artifact |
| Moisture preview and discount consumed | `harvest-moisture.ts#estimateFieldHarvestMoisturePct` (#30), `#moistureCoupledHarvestLossPct`; `harvest.ts#moistureDiscountCents` (#299); `observe-views.ts#harvestExplainView` (#1346); preview-only label at `observability.ts#1971` | source-verified |
| Early lift: low sucrose, high tare | `crop-quality.ts#sugarBeetQuality`: delay term reduces sugar (#338) and raises tare (#345); `crop-completion.ts#daysBeforeMaturityForStand` (#595) | source-verified |
| Late lift: freeze injury, rot, trafficability | `weather.ts#frostHarvestGate`; `crop-quality.ts#rootFrostExposureLossPct`/`#applyRootFrostExposure` (#474-537); `soil.ts#isTrafficable`; `advanceStoredCropQuality` clamp decay | source-verified |
| Sugar/tare/grade/value published before booking the lifter | `observability.ts#get_field_status` sugar-beet projection (#987-1004) | source-verified |
| Frost forecast changes the decision | `frostHarvestGate` requires an explicit override that persists the accepted quality risk on `WorkOrderEffectData`; `frostEscapeProjectionFor` gives a maturity-to-frost margin | source-verified |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `get_field_status` (`observability.ts#498`) for grade/value preview; `harvest_field` (`field-work.ts#646`, zone-aware), `manage_harvest` status, `manage_storage`/`store_root_crop` for the post-lift clamp; closed schemas via `registry.ts#844-905`. |
| Registration / availability | Single entries; `availableToolsForState` (#1054) gates by phase/capacity; frost-sensitive harvest is refused without an explicit override (`frostHarvestGate`). |
| Handler → mutation | `crop-completion.ts#applyHarvestCompletion`/`crop-completion-harvest.ts#applyHarvestCompletion` compute moisture, delay, days-before-maturity, grade and value; `harvest.ts#harvestToInventory` mints the lot. |
| Scheduler / Night caller | `harvest_field` work order binds the scoped lifter via `machineCapabilityVerdict` (#961-979); Night `agronomy.ts#2196` ages stored quality; `applyRootFrostExposure` at #2203. |
| Persisted state / invariant | `InventoryLotState` (grade, `storageQuality.sugarContentPct`/`tarePct`/`storability`/`curingDays`, `unit: 't'`), `HarvestSummaryRecord`; invariants validate quantity/moisture/grade and single-writer stamps. |
| Observation / alert | Field status shows sugar/tare/grade/value factor and root bulking; `harvestExplainView` shows settled moisture, test weight and field-side loss; frost and holding-window alerts carry enabling tools. |
| Ledger / NAV | Harvest posts revenue/cost into `HarvestSummaryRecord` (`harvest-summary.ts#upsertHarvestSummary`) and inventory book value; the sale path remains the cash authority. |
| Evidence class | source-verified. |

## Right / early / late

- Right (Sep 20–Nov 15, mature stand): grade from measured sucrose/tare; lot minted in `t`
  with a root `storageQuality` record and a 20-day curing window.
- Too early: sucrose below the 16% US No.1 floor, tare above 10% → US No.2/sample and a
  lower value factor; the agent sees this in `get_field_status` before booking.
- Too late: delay terms cut sucrose and raise tare; a hard frost before completion either
  requires an explicit harvest override or prices injury on unprotected clamped roots.
- Qualification: `estimateHarvestMoisture` returns `null` for root handling classes
  (`crop-completion.ts#644-649`), so the 75% catalog root moisture is guide-only and is not
  carried on the lot (`SB26-06`); elevator moisture dockage correctly does not apply to a
  root lot.
