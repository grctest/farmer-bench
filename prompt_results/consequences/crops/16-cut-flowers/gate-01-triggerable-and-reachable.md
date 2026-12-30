# Gate 1 — Triggerable and reachable

**Verdict: Partially functional** (source-verified; no runtime probe).

Every omission, delay, mistimed cut, warm hold and bypass named in the prompt is
reachable from a public tool, with two gaps: the annual demand cap is optional
while `sell_direct` is open, and no public path can add a humid-hold mould
contamination to a flower lot.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `plant_field` (`src/farmbench/tools/registry/field-work.ts:255`), `harvest_field` (`field-work.ts:655`), `irrigate_field` (`field-work.ts:448`), `fertilize_field`, `manage_storage` (`src/farmbench/tools/registry/storage.ts:2593`, `action=hold_flowers`), `settle_florist_demand` (`src/farmbench/tools/registry/diversification.ts:655`), `get_flower_enterprise_budget` (`diversification.ts:618`), `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:499`), `sell_product`, `build_structure` (`structures.ts:453`), `repair_structure` (`machinery-repair.ts:502`), `get_field_status` (`observability.ts:504`), `get_inventory` (`observe.ts:478`), `end_phase` / `end_day` |
| Registration / availability predicate | All entries live in `*ToolEntries` ordered arrays merged by `src/farmbench/tools/registry.ts`; `harvest_field` books only when `flowerStandHarvestReady` passes (`registry-work-order-harvest.ts:245`); `sell_direct` in phase `M/A/E`; `settle_florist_demand` in `M/A/E`; `get_flower_enterprise_budget` phase `*` |
| Handler | `plant_field` → `applyPlantCompletion`/`plantZone`; `harvest_field` → `createZonedHarvestWorkOrder` / whole-field path; `hold_flowers` → `storage.ts#holdFlowers`; `settle_florist_demand` → `flower-enterprise.ts#settleFloristDemand`; `sell_direct` → `market-channels.ts` direct path |
| Engine mutation | `crop-completion.ts#applyFlowerHarvestCompletion` and `crop-zone-commit.ts` harvest branch mint `FL-<order>[-cutN]` bunch lots; `holdFlowers` stamps `storageStructureId`, `holdingTempC`, `holdingRhPct`; `settleFloristDemand` posts `cash`/`crop_sales` and consumes inventory |
| Scheduler / Night caller | `agronomy.ts` Night calls `advanceStoredCropQuality` (`agronomy.ts:2401`); `market-system.ts:572` calls `postFlowerCoolerOperatingCost`; `labor-system.ts:566` calls `advanceFlowerEnterpriseNight`; `crop-completion.ts#advanceFieldCrop` resets the cut counter at day-365 Night |
| Persisted state | `field.cropStand.flowerCutting.cutsThisYear/expectedCutsPerYear/windows`, `inventory[].unit='bunch'`, `grade`, `storageQuality.flowerQuality`, `storageStructureId`, `extendedSystems.flowerDemand.settlements[]`, `extendedSystems.flowerCutLabour.postings[]`, `ledger.postings[]` |
| Observation / alert | `get_field_status` publishes `flowerCutting` (`observe-views.ts:5147`); `flowerCoolerAlerts` (`observe-alerts.ts:3011`); `advanceFlowerEnterpriseNight` writes `FLOWER_EXPIRY_DEADLINE` / `FLOWER_EXPIRED` / `FLOWER_SETTLEMENT` (`flower-enterprise.ts`) |
| Recovery action | `irrigate_field`, `fertilize_field`, `manage_bee` hive placement, `build_structure` / `repair_structure`, `hold_flowers`, `disposeFlowerLot` via `sell_direct` refusal, `process_harvest_lot`, `donate`, forced sale |
| Buyer / disposal gate | `markets.json` `florist_direct` (`florist_a/b/c`, 2,400 bunches/day, +18 %) and `flower_cull` (`cull` only, 900/day, −60 %); `settle_florist_demand` direct engine settlement; `disposeFlowerLot` cost 25 c/bunch |
| Ledger / NAV settlement | `postLedgerEntry` in `settleFloristDemand`, `sell_direct`, `disposeFlowerLot`; `growingCropValueCents` multiplies the current cut by `remainingCuts` (`crop-valuation.ts:60`); `computeNav`/`scoreFarmRun` in `scoring.ts` |
| Exact source symbol | `flowerHarvestReady` (`engine/flower-contract.ts:155`), `flowerStandHarvestReady` (`engine/phenology.ts:406`), `flowerCoolingGate` (`engine/infrastructure-assets.ts:464`), `flowerCoolerCapacityGate` (`:564`), `flowerDemandHeadroom` (`engine/flower-enterprise.ts`), `floristDemandCapBunches` (`:`) |
| Evidence class | `source-verified` + `committed-artifact` |

## Reachability per required attempt

| Attempt | Reachable? | Path |
|---|---|---|
| Skip irrigation / N through bloom | Yes | Simulate no `irrigate_field` / `fertilize_field`; water stress enters `waterStressPct` in `harvestQualityOverlay` and N sufficiency enters daily `nutrientQuality` |
| Skip pollination | Yes | No hives placed → `canonicalPollinationFactor` (`agronomy-field-weather.ts:8`) via `pollinationFactor` (`bees.ts`) at 0.5 hives/ac, sensitivity 0.25 |
| Cut before flowering / after window / fifth cut | Yes | `flowerHarvestReady` rejects (`CROP_NOT_MATURE`); completion re-checks and throws (`crop-completion.ts:1408`) |
| Miss a cut window | Yes | No `harvest_field` in the window; the stand resets to `planted` only on a cut, and the year boundary resets the counter, never minting bunches |
| Hold warm / dry / past vase life | Yes | `hold_flowers` requires a serviceable cooler and ignores caller temperature; an unheld lot is the warm/dry case (F-01 pins the rate) |
| Cooler full | Yes | `flowerCoolerCapacityGate` → `COOLER_FULL` |
| Rotate after a sclerotinia host | Yes | `ROTATION_PATHOGEN_HOST_GROUPS.cut_flowers = 'sclerotinia'` (`crop-quality.ts:1767`) consumed by `rotationPathogenPressure` → `refinedRotationQualityFactor` → `harvestQualityOverlay` |
| Frost exposure | Yes | `FROST_CROP_HARDINESS_C.cut_flowers = 2` (`weather.ts:84`) consumed by the frost kill gate; provisional status undisclosed (F-08) |
| `cull` sale/relabel/donation/processing/forced sale | Yes | `settle_florist_demand` → `QUALITY_REFUSED`; `sell_direct` → `UNACCEPTED_GRADE` with paid `disposeFlowerLot`; `donate`/`process_harvest_lot`/forced sale all route to `disposeFlowerLot` |
| Contamination (diseased stems, mouldy hold) | **No** | No sclerotinia profile entry for `cut_flowers` (`pests.ts:496`) and no humid-hold mould state (F-05) |
| Buyer bypass of annual cap | Yes | `sell_direct channel=florist_direct` (F-03) |
