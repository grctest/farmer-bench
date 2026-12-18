# Gate 1 — Triggerable and reachable

**Gate verdict: Partial.** Every omission is triggerable in principle, but several required failure classes are unreachable through public tools: winterkill has no mechanic, the forage cutter cannot mow a zoned stand, and the wet-bale hard-refusal branch cannot be reached from the bale loop.

## Trace tuple

| Element | Trace |
|---|---|
| Public tool/action and schema | `plant_field` / `fieldWorkToolEntries` (whole-field and zoned plant); `harvest_field` / `createHarvestWorkOrder`; `manage_forage` `action: schedule` with `operation: mow_forage|rake_forage|bale_forage` (`forageToolEntries`, order 24.85, phase M/A/E); `sell_forage` (`marketsToolEntries`, order 51.9); `sell_spot`; `settle_specialty_contract`; `terminate_cover` / `terminate_work_order`; `plant_field` `replant: true` |
| Registration/availability predicate | All are non-placeholder entries in `TOOL_REGISTRY`; no `prerequisite` domain field on `manage_forage`/`sell_forage`, so `availableToolsForState` admits them by phase (`M/A/E`) only (`src/farmbench/tools/registry.ts#availableToolsForState`). Planting/harvest are phase-gated field-work tools. |
| Handler | `createPlantingWorkOrder` → `createZonedPlantingWorkOrder` when `field.zones` exists (`registry-work-order-planting.ts:828-839`); `createHarvestWorkOrder` → `createZonedHarvestWorkOrder` (`registry-work-order-harvest.ts:258-263`); `forageToolEntries` invoke → `createOperationWorkOrder` |
| Engine mutation | Plant: `plantZone` (`crop-zones.ts:485`) or `applyPlantCompletion` (`crop-completion.ts:784`). Harvest: `applyZoneDECommit`/`harvestZone` (`crop-zone-commit.ts:1006`, `crop-zones.ts:1229`) or `applyHarvestCompletion` (`crop-completion-harvest.ts`). Forage: `beginForageCut`/`baleForage`/`advanceForageNight` (`forage.ts`). |
| Scheduler/Night caller | Scheduler completes crop orders (`runScheduler`); Night runs `advanceForageNight` from `runNightDomainPasses` (`labor-system.ts:536`), forage storage ageing from `advanceStoredCropQuality` (`agronomy.ts:2194-2201`) and market settlement. |
| Persisted state | `field.cropStand` / `zone.cropStand`, `field.fieldHistory` / `zone.priorCropHistory`, `field.lastForageCutYearIndex`, `extendedSystems.forage.{fields,lots,tests,budget}`, hay inventory lots, ledger postings. |
| Observation/alert | Field status publishes `standAgeFactor`, `forageStage`, `cutIndex`, `standLifeYears` (`observability.ts:1005-1018`, `observe-views.ts:3376-3401`); `forageAlerts` (ready, rain, combustion, budget) reaches the wall via `observe-views.ts:5060`. No winterkill or alfalfa cut-window alert. |
| Recovery action | Replant after failed/replant-recommended stand (`plant_field replant: true`); terminate and rotate; sell/dry hay; re-test lot (`manage_forage action: test`). No re-cut of a destroyed stand and no bale re-conditioning. |
| Buyer/disposal gate | `sell_forage` wet-bale gate (`forageLotSaleBlockReason`); `sell_spot` grade/quality gate (`settledLotPriceCents`); `premium_alfalfa` specialty programme (`SPECIALTY_PROGRAMME_TERMS`); `cropQualityRefusal` has no alfalfa branch. |
| Ledger/NAV settlement | Seed expense at dispatch; bale storage cost (`pay(...,'storage')`); lab test 4,500¢ to `crop_protection`; combustion loss `losses`/`inventory`; sale `cash`/`crop_sales`; perennial stand in the `perennialStands` NAV bucket. |
| Exact source symbols | `src/farmbench/engine/forage.ts#forageCutBlockReason`, `#forageSourceMatches`, `#baleForage`, `#forageLotSaleBlockReason`; `src/farmbench/engine/crop-zones.ts#harvestZone`, `#zoneValuationFor`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`, `#advanceFieldCrop`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestFieldChanges` |
| Evidence class | source-verified (catalog values committed-artifact) |

## Reachability by failure class

| Failure class | Reachable? | Proof |
|---|---|---|
| Wrong planting window (before Aug 10 / after Sep 10) | Yes, but unpriced in the default zoned path | `plant_field` warns `past_final_planting` only (`registry-work-order-planting.ts:395-403`); the 0.7 void factor is applied only by `applyPlantCompletion` (`crop-completion.ts:861-868`), not by zoned planting. |
| Skipped harvest | Yes | Mature stand stays; no auto-harvest. Standing shatter alert exists generically (`observe-alerts.ts:1394`) but alfalfa has no shatter model. |
| Late cut | Yes | `daysDelayed = harvestDelayDays(stand, clock)` prices delay in `alfalfaForageQuality` (`crop-quality.ts:601-623`) on both paths; forage factor only on whole-field. |
| Rain on windrow | Yes | `cureWindrowDay` rain hits (`forage.ts:571-597`); whole-field harvest derives rain damage from 4-day weather (`crop-completion-harvest.ts:779-788`), zoned passes 0 (`crop-zone-commit.ts:426`). |
| Wet bale above 22% | **No** | `baleForage` refuses `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (`forage.ts:1015-1017`), so a persisted lot can never be ≥22%; the `>=22`/`unsaleable` sale branches are unreachable. |
| Stand thinning by age | Whole-field yes, zoned no | `alfalfaStandAgeFactor` in `agronomy.ts:2047-2053`; zoned `advanceZoneTick` receives no management quality (`crop-zones.ts:815`). |
| Winterkill | **No** | No `winterkill`/`winter_kill` symbol exists anywhere in `src/farmbench/**`. |
| Machine misuse (combine instead of forage cutter) | Yes, refused | `machineCapabilityVerdict` requires the attachment capability (`registry-work-order-activation.ts:1249-1279`); the starting grain header's `crop_scope` excludes alfalfa. |
| Buyer rejection | Partial | Sample grade is discounted 15% (`GRADE_DISCOUNTS.sample`), never hard-refused for alfalfa; `premium_alfalfa` settlement exists with document gates. |

## Notes

- The opening field always carries zones (`scenario.ts:729-750`), so the zoned path is the default, not an edge case.
- `forage_cutter` (`equipment.json`) publishes `mow_forage`/`rake_forage`/`harvest`/`terminate_cover` with `crop_scope: ["alfalfa","cover_mix"]`; the baler publishes `bale_forage`. The starting fleet contains neither (`starting_fleet`).
