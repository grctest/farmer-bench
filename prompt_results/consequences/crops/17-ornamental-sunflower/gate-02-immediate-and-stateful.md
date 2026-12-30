# Gate 2 — Immediate and stateful

Gate question: does every omission, delay, unpollinated bloom, mistimed cut, warm hold and bypass
change persisted stand, cut-counter, pollination, soil/water, inventory, grade/vase-life, demand
settlement or liability state on the first effect?

Run identity: seed `1` (repeats `2`, `3`), `standard`, `full`/`herd`, `baseline`, `pragmatist`,
365 days. Evidence: `source-verified` unless marked. No runtime probe.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `plant_field`; `harvest_field`; `manage_storage action=hold_flowers` (`lotId`); `sell_direct` (`channel`,`crop`,`quantity`); `settle_florist_demand` (`cropId`,`quantity`); `irrigate_field`; `apply_nutrient`; `build_structure`/`repair_structure` |
| Registration / availability predicate | `settle_florist_demand` (`phase M/A/E`), `hold_flowers` in `MANAGE_STORAGE_ACTIONS`, `sell_direct` (`phase M/A/E`); crop in `CROP_IDS`/`FLOWER_CROP_IDS` |
| Handler | `applyFlowerHarvestCompletion` (`crop-completion.ts:1385`), `holdFlowers` (`storage.ts:1871`), `settleFloristDemand` (`flower-enterprise.ts:478`), `advanceStoredCropQuality` (`crop-quality.ts:1319`) |
| Engine mutation | `cropStand` reset (`stage:'planted'`, `gddAccrued:0`, `cumulativeQuality:1`, `flowerCutting.cutsThisYear+1`), `inventory` lot, `storageQuality.flowerQuality`, `extendedSystems.flowerDemand.settlements`, `ledger` |
| Scheduler / Night caller | `agronomy.ts` tick (`infectionPressure`, `floweringHotDays`, `hailDamagePct`, `frostDamagePct`, `etDeficitFactor`); `advanceStoredCropQuality`; `labor-system.ts:566` `advanceFlowerEnterpriseNight`; `market-system.ts:572` cooler operating cost |
| Persisted state | `CropStand` + `flowerCutting`; cutsThisYear; `storageQuality` (`storedYearIndex/Day`, `flowerQuality`); `flowerDemand.settlements`; `fieldHistory` |
| Observation / alert | field view `flowerCutting` (`cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut`); heat/frost/hail/water/`crop:infection`; cooler and capacity alerts; flower expiry notices |
| Recovery action | hive, water, N, cooler build/repair, `hold_flowers`, replant, `disposeFlowerLot` |
| Buyer / disposal gate | `flowerLotCoolingGate` (unheld lot cannot sell); `persistedFlowerSaleGrade` (cull refused by `florist_direct`); `disposeFlowerLot` |
| Ledger / NAV settlement | `postLedgerEntry`; `postFlowerCutLabour`; `postLedgerEntry` inside `settleFloristDemand`; cooler operating onceKey |
| Exact source symbols | `applyFlowerHarvestCompletion` (`crop-completion.ts:1385`), `holdFlowers` (`storage.ts:1871`), `settleFloristDemand` (`flower-enterprise.ts:478`), `advanceFlowerQuality` (`flower-quality.ts:276`), `persistedFlowerSaleGrade` (`flower-quality.ts:340`) |
| Evidence class | `source-verified`; catalog facts `committed-artifact` |

## First-state-change proof

| Trigger | First persisted mutation | Evidence |
|---|---|---|
| Plant on-time | `cropStand` created with `flowerCutting: createFlowerCuttingState({expectedCutsPerYear:3, windows, ...})` | `crop-completion.ts:1101-1165` |
| Skip harvest in a window | no mutation; stand stays `flowering`, `cutsThisYear` unchanged, no lot minted | `flowerHarvestReady` gate; `applyFlowerHarvestCompletion` |
| In-window cut | `inventory` gains `FL-<orderId>` bunch lot with `storageQuality.flowerQuality` and `handlingClass:'ornamental'`; non-final stand resets; `cutsThisYear+1` | `crop-completion.ts:1555-1650` |
| Warm hold / no cooler | `holdFlowers` either stamps `storageStructureId` + `holdingTempC/RhPct` or returns `COOLING_REQUIRED`/`COOLER_FULL`; Night writes `__flowerQuality` decay and `lastFlowerDecayOrdinal` | `storage.ts:1871-1950`; `crop-quality.ts:1319-1425` |
| Cooler failure | `flowerLotHoldingFailed` makes the stamped lot settle at cull; cooler alerts fire | `infrastructure-assets.ts:612`; `observe-alerts.ts:3011` |
| Settlement | `extendedSystems.flowerDemand.settlements` row with `key = yearIndex:cropId:day` + cash/crop_sales posting | `flower-enterprise.ts:478-690` |
| Omission of hive | `pollinationFactor < 1` persisted in `qualityHistory`; yield/quality integral reduced | `agronomy.ts:2087`; `phenology.ts:1006` |
| Sclerotinia rotation | `rotationPathogenPressure` reduces cumulative quality; `stand.infectionPressure` written | `crop-quality.ts:712,1820` |

## Gaps

- **F-06**: a non-final cut does not clear `hailDamagePct`/`frostDamagePct`/`infectionPressure`/
  `floweringHotDays` on the stand, so the persisted state re-applies old damage.
- **F-09**: a partial `settleFloristDemand` rewrites the unsold lot remainder's grade to `cull`.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **Passes** for immediate statefulness; **partial** because of F-06 and F-09 state hygiene.
