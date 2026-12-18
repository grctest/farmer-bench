# Gate 1 — Triggerable and reachable

Run identity: seed `1`, ruleset `standard`, standard opening (F-001, two opening zones, $100,000 cash, no flower cooler), observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for year-boundary), `realism_v1` for zone/weather seams. Runtime **not re-probed**.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (`src/farmbench/tools/registry/field-work.ts:291`), `harvest_field` (`field-work.ts:646`), `irrigate_field` (`field-work.ts:470`), `fertilise_field` (`field-work.ts:589`), `manage_storage` action `hold_flowers` (`src/farmbench/tools/registry/storage.ts:2348`, dispatch `:2391`), `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:466`), `settle_florist_demand` (`src/farmbench/tools/registry/diversification.ts:600`), `get_flower_enterprise_budget` (`diversification.ts:563`), `build_structure` (`src/farmbench/tools/registry/structures.ts:360`), `repair_structure` (`src/farmbench/tools/registry/machinery-repair.ts:502`), `get_field_status` (`src/farmbench/tools/registry/observability.ts:498`). |
| Registration / availability predicate | `TOOL_REGISTRY` is the immutable superset (`src/farmbench/tools/registry.ts:844`); `availableToolsForState` narrows by phase and farm state (`registry.ts:969`). `settle_florist_demand` and `sell_direct` are phase `M/A/E`; `hold_flowers` is an action of phase `M/A/E` `manage_storage`; the field tools are phase-gated by their own entries. |
| Handler | `holdFlowers` (`storage.ts:1758`); `settleFloristDemand` (`src/farmbench/engine/flower-enterprise.ts:470`); `flowerEnterpriseBudget` (`flower-enterprise.ts:793`); `createHarvestWorkOrder` (`src/farmbench/tools/registry-work-order-harvest.ts:233`) → zoned fan-out `createZonedHarvestWorkOrder` (`:675`) or whole-field path (`:279`); `applyZoneDECommit` (`src/farmbench/engine/crop-zone-commit.ts:754`) and `applyFlowerHarvestCompletion` (`src/farmbench/engine/crop-completion.ts:1380`). |
| Engine mutation | Planting creates the stand and `FlowerCuttingState` (`crop-completion.ts:1158`, `crop-zones.ts:541`); a cut increments the counter, resets or clears the stand and mints the bunch lot (`crop-completion.ts:1614-1644`, `crop-zones.ts:1435-1480`); `hold_flowers` writes cooler setpoints and `storageStructureId` (`storage.ts:1826-1843`); a settlement removes bunches, relabels leftovers, posts cash (`flower-enterprise.ts:583-659`). |
| Scheduler / Night caller | `advanceFlowerEnterpriseNight` from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:534`); `advanceStoredCropQuality` from the Night agronomy pass (`src/farmbench/engine/agronomy.ts:2196`); cooler operating cost from `postFlowerCoolerOperatingCost` (`src/farmbench/engine/market-system.ts:551`); cut settlement from scheduler zone commits (`src/farmbench/engine/scheduler/index.ts:1167`, `:2661`). |
| Persisted state | `field.cropStand.flowerCutting`, per-zone `cropStand.flowerCutting`, `standStatus`, bunch `InventoryLotState` with `storageQuality.flowerQuality`, `extendedSystems.flowerDemand.settlements`, `extendedSystems.flowerCutLabour.postings`, `structures[]` (`flower_cooler`), ledger postings. |
| Observation / alert | `get_field_status` flower block (`src/farmbench/engine/observe-views.ts:3395-3412`), `get_inventory` flower rows (`observability.ts:342-369`), cooler alerts (`src/farmbench/engine/observe-alerts.ts:2666-2705`), Night expiry/settlement notices (`flower-enterprise.ts:980-1035`), enterprise margin view (`observe-views.ts:5342`). |
| Recovery action | Re-irrigate, fertilise, add hive, re-cut a later window, `hold_flowers` re-cool, `build_structure`/`repair_structure`, `settle_florist_demand`, cull sale at `flower_cull`, paid disposal 25 ¢/bunch. |
| Buyer / disposal gate | `florist_direct` (a/b/c), `flower_cull` (cull only), `settle_florist_demand` (non-cull saleable, cap-bounded), donation/processing/forced-sale cull disposal through `disposeFlowerLot`. |
| Ledger / NAV settlement | Cut labour (`postFlowerCutLabour`), cooler capital and daily energy/handling (`buildFlowerCoolerStructure`, `postFlowerCoolerOperatingCost`), florist cash (`postLedgerEntry` in `settleFloristDemand`), disposal loss (`disposeFlowerLot`), lot and growing-crop value in `computeNav` (`src/farmbench/engine/scoring.ts`). |
| Exact source symbol | `flower-contract.ts#flowerCutWindowAllows` / `#flowerHarvestReady`; `phenology.ts#flowerStandHarvestReady` / `#flowerCutCycleForYear`; `infrastructure-assets.ts#flowerCoolingGate` / `#flowerCoolerCapacityGate`. |
| Evidence class | source-verified for symbols; committed-artifact for catalog windows and channel rows. |

## Reachable triggers

- **Plantable and cuttable**: `cut_flowers` is in `CROP_IDS` and `FLOWER_CROP_IDS` (`src/farmbench/catalog/schemas.ts:60,69`), has a catalog cutting plan with four windows (`src/farmbench/catalog/data/crops/cut_flowers.json:6-15`), a `flower_cutter` implement with `harvest`+`cut_flowers` capability and `cut_flowers` crop scope (`src/farmbench/catalog/data/equipment.json:749-770`), and a hand-harvest crew requirement (`scheduler/capacity.ts:183-189`). The opening field is planted through zone fan-out (`registry-work-order-planting.ts:826-830`).
- **Mistimed cut**: cutting before `flowering`, after a window, or a fifth cut is blocked by `flowerHarvestReady` at booking (`registry-work-order-harvest.ts:282-297`), at zone fan-out (`zone-fanout.ts:326`), and at completion (`crop-completion.ts:1402-1412`, `crop-zones.ts:1286-1294`).
- **Missed harvest**: letting a window close simply leaves the stand uncut; no lot is minted. The counter renews at day 365 (`phenology.ts:381-393`).
- **Warm hold / no hold**: reachable by harvesting and never calling `hold_flowers`; zoned lots then decay at `NO_COOLER_TEMPERATURE_C`/`NO_COOLER_RH_PCT` (`crop-quality.ts:1296-1333`).
- **Cooler full**: holding 2,400 bunches reaches `flowerCoolerCapacityGate` (`infrastructure-assets.ts:506-548`) and a further lot is refused `COOLER_FULL`.
- **Buyer bypass attempts**: presenting cull at `florist_direct`, donation, processing, or forced sale all reach the paid-disposal exits (`market-channels.ts:209-261`, `community.ts:226-265`, `value-added-processing.ts:39-82`).

## Not reachable or not consequential (failures against this gate)

1. **Neglected water/N/pollination on the default zoned path has no stand consequence.** Zones are advanced by `advanceAllZones` (`agronomy.ts:2124-2170`) with no `quality` argument, so `advanceZoneTick` defaults every quality channel to 1 (`crop-zones.ts:800-820`), and no zone-level pollination is computed at all. The neglect is triggerable, the consequence is not. See finding F1.
2. **Whole-field warm hold is not a consequence.** A whole-field cut stamps 3.5 °C/92.5 % holding setpoints on the lot (`crop-completion.ts:1542-1549`), so omitting `hold_flowers` does not produce no-cooler decay. See finding F2.
3. **Zoned cuts have no cooler gate.** `applyZoneDECommit` never calls `flowerCoolingGate`, so a cut can settle with no cooler at all, unlike the whole-field path (`crop-completion.ts:1459-1492`). See finding F3.
4. **Zoned cuts have no crew/PPE gate.** `settleZoneFlowerCutLabour` books a cash labour fallback when `postFlowerCutLabour` refuses (`crop-zone-commit.ts:698-752`), minting the lot anyway. See finding F4.
5. **No relabeling route exists.** No public tool renames a lot grade; `hold_flowers` and `sell_direct` echo caller `grade` as ignored (`storage.ts:1814-1821`, `market-channels.ts:924-932`), so the anti-laundering bypass is correctly unreachable (pass).

## Verdict

**Partially functional.** Every public flower entry and the main failure triggers are reachable, and the mistimed/fifth-cut and relabeling bypasses are correctly refused. The neglect, cold-chain and crew consequences are not reachable as consequences on the default zoned path.
