# Gate 1 - Triggerable and reachable

Scope: can a public harvest/configuration/maintenance/Night path actually reach
every scope, timing, bruise, stone, weather, cold-chain and breakdown case for
`potato_harvester_2row`, `beet_defoliator_lifter` and `flower_cutter`?

## Element ledger

Legend: every cell is source-verified unless tagged `(committed-artifact)` or
`(historical)`. "n/a" means no live seam exists for that element and the asset,
and the gap is carried into `findings-and-fixes.md`.

### `potato_harvester_2row` (potato)

| Element | Evidence |
|---|---|
| Public tool/action and schema | `buy_machine` (`machinery.ts:831`, order 44, phase M/A/E); `configure_machine` (`machinery-configure.ts:145`, order 47.5); `harvest_field` handler `createHarvestWorkOrder` (`registry-work-order-harvest.ts:233`); `store_root_crop` (`storage.ts:2797`, order 26.5); `manage_storage` (`storage.ts:2344`, order 25); `protect_clamp` inside `manage_storage` (`storage.ts:281`). |
| Registration/availability predicate | Machine catalog row exists (`equipment.json:864`); no opening instance. Purchase requires `machineTierAllowedFor(state,'T2')` (`equipment-acquisition.ts:33`) - an employed worker with `equipment_training`, or a persisted `operatorQualifiedTiers` entry (never written). `buy_machine` also refuses a lead that cannot arrive this year (`machinery.ts:970`) and after the scoped crop's final planting day (`latePlantingWindowVerdict`, `machinery.ts:506`). Harvest needs a bound operator and a field order. |
| Handler | `createHarvestWorkOrder`; `createOperationWorkOrder` (`registry-work-orders.ts:822`); `activateOperationWorkOrder` (`registry-work-order-activation.ts:132`). |
| Engine mutation | Work order appended and activated; on completion `applyHarvestCompletion` (`crop-completion-harvest.ts:589`) mints a `cwt` lot (`harvestToInventory`, `harvest.ts:808`) with storage quality, then clears the stand. |
| Scheduler/Night caller | `runScheduler` (`scheduler/index.ts:655`) advances the order and calls `applyCropWorkOrderCompletion` (`scheduler/index.ts:2689`); Night machinery pass wears the tractor/implement (`machinery-system.ts:497/518`). |
| Persisted state | Machine record (condition, hours, resale, `availableDay`), work order, field stand/soil, inventory lot with `storageQuality`, `harvestSummaries`, ledger postings. |
| Observation/alert | Root holding alerts (`observe.ts:456` -> `rootHoldingAlerts`, `crop-quality.ts:419`); potato cure forecast (`potatoFieldCureForecast`, `crop-quality.ts:221`, read by `observe-views.ts`); blight stamped Night (`agronomy.ts:1541-1570`); service-due notice (`machinery-system.ts:2697-2711`); cold-exposure notice (`machinery-system.ts:2665-2675`). |
| Recovery action | `repair_machine` (`machinery-repair.ts:57`), `manage_shop` parts/jobs (`shop.ts:179/308/426`), `schedule_maintenance` (`machinery.ts:1612`), `protect_clamp`, `store_root_crop`, `sell_spot`/`sell_direct`. |
| Buyer/disposal gate | `sell_spot` -> `spotQuoteForLot` (`markets.ts:843`); direct channels `direct_local`/`direct_csa`/`food_hub` (`markets.json`); `settle_elevator` is unreachable because `haul_load` refuses non-bushel lots (`logistics.ts:970-981`). |
| Ledger/NAV settlement | Harvest posts field costs; sale posts `cash`/`crop_sales` (`sellSpotLot`, `markets.ts:932`); machine NAV via `resaleValueAtCondition` (`machinery.ts:506`). |
| Reachability verdict | **Potato: reachable with friction.** The harvest itself is reachable once the harvester and 150 hp tractor are owned. The buy gate ties the harvester purchase to the potato planting window, so a mid-season decision is refused unless the used listing (lead 0) is bought. |

### `beet_defoliator_lifter` (sugar beet)

| Element | Evidence |
|---|---|
| Public tool/action and schema | Same purchase/configure/harvest/storage tools as above; `buy_machine` carries `EQUIPMENT_LIFTING_CROP` and `liftingWindowRefusal` (`machinery.ts:126/182`). |
| Registration/availability predicate | Catalog row exists (`equipment.json:891`). T3 certification via `machineTierAllowedFor`; 200 hp power unit required by `checkMachineConfigure` (`machinery.ts:849`) and by the mount guard in `machineCapabilityVerdict` (`machine-capability.ts:590-610`). Opening max tractor is 150 hp. Purchase refused after sugar-beet harvest window end (`machinery.ts:201-216`), and after the planting window for new units (`machinery.ts:506`). |
| Handler | `createHarvestWorkOrder`; `resolveMachineBinding` (`registry-work-order-activation.ts:1231`) with `rootHarvestCropId` (`:1289`). |
| Engine mutation | Harvest allowed only in the Sep 20-Nov 15 catalog window (`registry-work-order-harvest.ts:318-365`); completion mints a `t` lot with sucrose/tare quality (`crop-completion-harvest.ts:999-1026`). |
| Scheduler/Night caller | Same scheduler completion hook; clamp decay in agronomy Night (`agronomy.ts:2194-2210`). |
| Persisted state | Lot `storageQuality` (sugar/tare/storability/clampCondition), structure condition, machine record, ledger. |
| Observation/alert | `sugarBeetQuality` readout (`observability.ts`), root holding alerts, frost notice (`crop-quality.ts:508-517`), clamp-protection quote. |
| Recovery action | `protect_clamp`, `store_root_crop`, `sell_spot`, `settle_florist_demand` is flower-only; no beet-specific recovery tool. |
| Buyer/disposal gate | `spot_elevator` lists `sugar_beet` (`markets.json:32`) but is bushel-only at the haul step; `coop_contract` lists it (`markets.json:50`); `sell_spot` quotes it per ton. |
| Ledger/NAV settlement | Sale through `sellSpotLot`; storage costs through `store_root_crop` ledger; machine NAV via resale basis. |
| Reachability verdict | **Beet: reachable only with double capital.** The lifter and the 300 hp tractor are both required; opening cash (10,000,000c) is below their combined 24,500,000c, so credit or a smaller scope is mandatory. |

### `flower_cutter` (cut_flowers / sunflower_flowers)

| Element | Evidence |
|---|---|
| Public tool/action and schema | `buy_machine`; `configure_machine`; `harvest_field`; `manage_storage action=hold_flowers` (`storage.ts:1758/2391`); `build_structure` kind `flower_cooler` (`structures.ts:372-383`); `settle_florist_demand` (`diversification.ts:600`); `sell_direct`. |
| Registration/availability predicate | Catalog row exists (`equipment.json:749`). T1 so no certification. 55 hp: `utility_tractor_75` opening covers it. Harvest requires a bound flower-scoped cutter (`machine-capability.ts:863-899`) and a serviceable cooler at completion (`crop-completion.ts:1459-1491`). Hand-cut crew requirement is 4 for `cut_flowers` (`capacity.ts:183-189`). |
| Handler | `createHarvestWorkOrder` -> `flowerStandHarvestReady` (`phenology.ts:402`) -> `applyFlowerHarvestCompletion` (`crop-completion.ts:1380`). |
| Engine mutation | `FL-<orderId>` bunch lot minted (`crop-completion.ts:1591`), cut counter advanced/reset (`:1614-1643`), cut labour posted (`postFlowerCutLabour`, `labor.ts:253`). |
| Scheduler/Night caller | Scheduler completion hook; flower Night decay via `advanceStoredCropQuality` (`crop-quality.ts:1264`) in the agronomy Night pass (the market Night shrink handles only bushel grain and oilseed weight lots, `market-system.ts:602-611`, so it does not touch flower bunches); flower Night notices via `advanceFlowerEnterpriseNight` (`flower-enterprise.ts:980`, called from `labor-system.ts:534`). |
| Persisted state | Flower cut cycle on stand, lot `storageQuality.flowerQuality`, `lastFlowerDecayOrdinal`, cooler `storageStructureId` and setpoints, demand settlements (`extendedSystems.flowerDemand.settlements`), cut-labour postings. |
| Observation/alert | Flower expiry/deadline notices (`FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED`), `COOLING_REQUIRED` queue notice, capacity refusal `COOLER_FULL`, `FLOWER_SETTLEMENT` notice. |
| Recovery action | `hold_flowers`, `build_structure`, `repair_structure`, `sell_direct` (florist/cull), `settle_florist_demand`, `disposeFlowerLot` through forced sale/cull. |
| Buyer/disposal gate | `florist_direct` (`florist_a/b/c`) and `flower_cull` (`cull`) channels (`markets.json:101-132`); annual demand headroom only in `settleFloristDemand` (`flower-enterprise.ts:470`). |
| Ledger/NAV settlement | Cut labour to `labor`/`cash` or wage accrual; cooler build 400,000c; cooler operating cost Night; sale through `sellSpotLot` with `allowOrnamental=true`. |
| Reachability verdict | **Flower: reachable.** Cheapest of the three, but the cut is a crew job: owner-only cutting is refused at completion unless an employed worker posts the cut labour or the owner-crew fallback applies (`crop-completion.ts:1497-1541`). |

## Scenario result

| Id | Scenario | Required outcome | Result |
|---|---|---|---|
| N1 | Bind combine/mower or out-of-scope crop to flower/root harvest | Scope refusal or verified loss; no silent fallback | **Pass (source-verified).** Flower: `machineCapabilityVerdict` refuses a grain header (`machine-capability.ts:863-881`) and a non-flower cutter (`:887-899`). Root: a general combine is refused (`:961-992`) and an unscoped attachment is refused (`registry-work-order-activation.ts:1358-1376`). |
| P1 | Correct scope, timing, depth and clean field | Higher grade/lower loss for real upkeep and cost | **Partial.** Correct scope and timing are priced; "depth" has no specialized calibration seam for these three assets (see finding F-08-05). |

## Gate verdict

**Partially passes.** All three assets exist in the catalog and have a real
harvest path. Two required trigger families are unreachable: a distinct
defoliation/topping operation for beet, and any `cut_flowers` work-order
operation for the flower cutter (`grep cut_flowers` in `src/farmbench/tools`
returns no match; only `harvest` orders are created).
