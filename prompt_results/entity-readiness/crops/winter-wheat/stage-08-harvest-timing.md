# Stage 8 — Harvest timing: right, too early, too late

**Verdict: Not functional in the 365-day scored horizon** (Critical WW-01). Evidence class: `source-verified` (source-derived arithmetic proves the window is outside the horizon).

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Harvest window Jul 5–20 with `year_offset = 1` → absolute days 551–566 | `winter_wheat.json#harvest:45-57`; `catalog/crops.ts#cropCalendarWindow:275-287` | source-verified |
| Field moisture 18–23%, ideal/safe 12–13.5%, 60 lb/bu, 16% severe gate | `grain-handling.json#winter_wheat:50-69` (typical 18–23, ideal 12–13.5, severe 16, test weight 60, safe 12–13.5) | source-verified |
| `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents` | `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:30`, `#moistureCoupledHarvestLossPct:373`; `engine/harvest.ts#drydownMoisture`; `engine/crop-valuation.ts`/`harvest.ts#moistureDiscountCents` | source-verified |
| `shatterLossFactor`, `lodgingLossFactor` (advisory), sprout-damage path | `engine/timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor` (advisory label at `:1164`); `engine/harvest.ts#sproutDamagePctForHarvest:626` | source-verified |
| Pre-harvest drydown forecast visible before booking combine | `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor`; `tools/registry/observability.ts:1096-1110` (`sproutRiskPct`, `sproutRiskEnablingTool: manage_harvest`) | source-verified |
| **Day-365 boundary does not reset/discard mature stand** (stand persists; but horizon ends before maturity in scored run) | `engine/phenology.ts#advanceCropStandTick:640`; `field.cropStand` persisted | source-verified |
| **Harvest gate refuses year-offset window in a 365-day run** | `tools/registry-work-order-harvest.ts:331-361`: `startOrdinal=551`, `endOrdinal=566`, `outside = absoluteDay<551 || absoluteDay>566` always true when absoluteDay≤365 → `OUTSIDE_HARVEST_WINDOW`, `requiredHorizonDays:730`, reason `year-offset harvest is unreachable in a 365-day run` | source-verified |

## Complete trace

- **Public tool / action + schema:** `harvest_field` (field_work, order 18–19) → `createHarvestWorkOrder`; `manage_harvest` (harvest-logistics) `status`/`book_custom_crew`/`set_straw_fate`; `get_field_status`, `get_crop_guide` (moisture/sprout/horizon reads).
- **Registration / availability:** `tools/registry/field-work.ts#fieldWorkToolEntries`, `tools/registry-work-order-harvest.ts`, `tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`.
- **Handler:** `tools/registry-work-order-harvest.ts#createHarvestWorkOrder` gates `mature` stage, trafficability, crop base price/unit, dated harvest window, header/machine compatibility, combine settings, frost; builds `harvest_crop` `effectData` and binds/queues with `maybeActivateCropWorkOrder(requireRunnable: true)`.
- **Engine mutation:** at completion, `engine/crop-completion-harvest.ts#applyHarvestCompletion` computes realized moisture, test weight, grade, sprout damage, Fusarium timing, combine/header losses, then calls `engine/harvest.ts#harvestToInventory` to mint the lot.
- **Scheduler / Night caller:** `engine/scheduler/work-orders.ts`; Night closes stand/quality and posts harvest summary (`engine/harvest-summary.ts#upsertHarvestSummary`).
- **Persisted state / invariants:** mature stand persists in `field.cropStand`; harvest summary keyed `fieldId:cropId:yearIndex`; lots in inventory; `engine/harvest-summary.ts#assertHarvestSummaryState` validates (day 1..365 etc.).
- **Observation / alert:** `harvestHorizonNotice` (`HARVEST_OUTSIDE_HORIZON`, `requiredAbsoluteDay: 566`), `sproutRiskPct`, predicted moisture; `OUTSIDE_HARVEST_WINDOW` rejection with `requiredHorizonDays:730`/`horizonDays:730`/`yearOffset:1`.
- **Ledger / NAV settlement:** grain lot book value posted at harvest (`postHarvestLedger`), sale is the cash authority at a later sale call; NAV carries the standing crop until harvest.
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings

- **WW-01 (Critical):** with a 365-day scored horizon, the harvest window is mathematically unreachable. A correctly planted autumn stand cannot be harvested, so no lot, no revenue and no harvest summary can exist for this entity in the benchmark run. The engine detects and discloses this rather than silently minting — the refusal path is correct; the horizon/configuration is the defect. Source-derived proof only; **no runtime probe**.
- The moisture/shatter/sprout/drydown helpers themselves are live and correctly consume the winter wheat grain-handling profile; no defect in those calculators.

## Resolved since prior audit

- Whole-field window-end year-offset omission resolved (`cropCalendarWindow` now offsets `endDay`; effective [551,566]). See `findings-and-fixes.md`.
