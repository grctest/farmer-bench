# Gate 1 — Triggerable and reachable

Gate question: can a public plant / hive / irrigate / N / cut / hold / sell / Night path reach every
omission, delay, unpollinated bloom, mistimed cut, warm hold and bypass — with helpers counted only
when a live caller exists?

Run identity: seed `1` (repeats `2`, `3`), `standard`, `full`/`herd`, `baseline`, `pragmatist`,
365 days. Evidence: `source-verified` unless marked `committed-artifact`. No runtime probe.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `plant_field` (crop `sunflower_flowers`); `harvest_field`; `manage_storage action=hold_flowers` (`lotId`); `sell_direct` channel `florist_direct`/`flower_cull`; `sell_product`; `settle_florist_demand` (`cropId`, `quantity`); `build_structure`/`repair_structure` (`flower_cooler`); `hire_worker`; `buy_ppe`; `irrigate_field`; `apply_nutrient`; apiary hive/contract tools (`src/farmbench/tools/livestock/apiary.ts`); `ai_apiary` reads |
| Registration / availability predicate | `manage_storage` lists `hold_flowers` in `MANAGE_STORAGE_ACTIONS` (`storage.ts:2299`); `settle_florist_demand` (`phase M/A/E`) and `get_flower_enterprise_budget` (`phase *`) in `diversification.ts:618,655`; `sell_direct` (`phase M/A/E`) in `market-channels.ts:499`; `plant_field`/`harvest_field` (`phase *`) in `field-work.ts:255,655`; `irrigate_field` (`phase M/A/E`) in `field-work.ts:448`; `build_structure` (`phase M/A/E`) in `structures.ts:453`; crop gated by `CROP_IDS`/`FLOWER_CROP_IDS` (`schemas.ts:61,69`) |
| Handler | `holdFlowers` (`storage.ts:1871`), `settleFloristDemand` (`flower-enterprise.ts:478`), `disposeFlowerLot` (`:695`), `applyFlowerHarvestCompletion` (`crop-completion.ts:1385`), zoned branch in `crop-zone-commit.ts` / `harvestZone` (`crop-zones.ts`) |
| Engine mutation | stand GDD/stage/quality (`agronomy.ts`), `flowerCutting.cutsThisYear`, `inventory` bunch lot, `extendedSystems.flowerDemand.settlements`, `ledger` postings, `finance.cashCents` |
| Scheduler / Night caller | `agronomy.ts` advance tick → `advanceStoredCropQuality`; `labor-system.ts:566` → `advanceFlowerEnterpriseNight`; `market-system.ts:572` → `postFlowerCoolerOperatingCost`; `crop-kill-gates.ts:166` flowering heat each tick |
| Persisted state | `CropStand.flowerCutting` (`FlowerCuttingState`), `storageQuality.flowerQuality`, `extendedSystems.flowerDemand`, `extendedSystems.flowerCutLabour`, `field.fieldHistory` |
| Observation / alert | `observe-alerts.ts` `flowerCoolerAlerts` (`:3011`), flowering-heat alert (`:1607`), generic frost/hail alerts (`:1598`), water-stress alert, `crop:infection` ≥0.5; flower expiry/settlement notices via `advanceFlowerEnterpriseNight` (`:1001`); field view `flowerCutting` (`observe-views.ts:5147`) |
| Recovery action | Hive hire/rent, `irrigate_field`, `apply_nutrient`, cooler build/repair, `hold_flowers`, `hire_worker`/`buy_ppe`, replant, `disposeFlowerLot` |
| Buyer / disposal gate | `florist_direct` accepts `florist_a/b/c`; `flower_cull` accepts `cull`; `disposeFlowerLot` at 25 c/bunch; `flowerLotCoolingGate` requires a serviceable cooler |
| Ledger / NAV settlement | `postLedgerEntry` (`cash`/`crop_sales`), `postFlowerCutLabour`, `disposeFlowerLot` (`losses`/`cash`), `postFlowerCoolerOperatingCost` (`utilities`/`storage`/`cash`), `flowerEnterpriseBudget` |
| Exact source symbols | `flowerHarvestReady`, `flowerCutWindowAllows`, `createFlowerCuttingState` (`flower-contract.ts`); `flowerCutCycleForYear`, `flowerStandHarvestReady` (`phenology.ts:385,406`); `applyFlowerHarvestCompletion` (`crop-completion.ts:1385`); `evaluateFlowerQuality`, `advanceFlowerQuality`, `persistedFlowerSaleGrade` (`flower-quality.ts:84,276,340`); `flowerCoolingGate`, `flowerCoolerCapacityGate`, `flowerLotCoolingGate` (`infrastructure-assets.ts:464,517,564`); `settleFloristDemand`, `disposeFlowerLot` (`flower-enterprise.ts:478,695`); `bushelOnlyLotBlock` (`market-sale-paths.ts:328`) |
| Evidence class | `source-verified`; catalog facts `committed-artifact` |

## Reachability per omission

| Omission / trigger | Reachable public path | Verdict |
|---|---|---|
| Skip hive | plant normally, do not hire/rent hives; stand flowers at GDD ≥ target | Reachable (`pollinationFactor` from `canonicalPollinationFactor`, `bees.ts:747`) |
| Skip water / N | ignore `irrigate_field` / `apply_nutrient` | Reachable (`WATER_STRESS_KY` flowering 1.25, `nitrogenStressFactor`) |
| Cut before bloom | book `harvest_field` while `stage !== 'flowering'` | Reachable; readiness gate rejects (`flowerHarvestReady`, `CROP_NOT_MATURE`) |
| Cut after the window | book after day 25 of Jul/Aug/Sep | Reachable; gate rejects (`flowerCutWindowAllows`) |
| Attempt a 4th cut | `cutsThisYear >= expectedCutsPerYear` (3) | Reachable; gate rejects |
| Miss all three windows | book nothing through Sep | Reachable; no lot minted |
| Warm / dry hold | cut with a cooler then let it fail, or hold outside a cooler before cutting | Reachable; `COOLING_REQUIRED` queues the harvest; holding drops to 24 °C/55 % RH |
| Cooler contention | fill `flower_cooler` to 2,400 bunches, hold a further lot | Reachable; `COOLER_FULL` |
| Shared cooler / crew spread | two crops or fields compete for the cooler; cut labour hits the daily shift cap | Reachable (`flowerCoolerLoadBunches`, `withinOperatorDailyShiftCap` in `postFlowerCutLabour`) |
| Bypass to oilseed channel | `sell_direct` `oil_crush` on a bunch lot | Reachable; `bushelOnlyLotBlock` + channel `crop_ids` refuse (`FLOWER_BUNCH_ONLY`) |
| Bypass grade label | pass `grade: "florist_a"` to `sell_direct` / `settle_florist_demand` | Reachable; argument ignored, `persistedFlowerSaleGrade` used |
| Repeat settlement | call `settle_florist_demand` twice same day | Reachable; `ALREADY_SETTLED` |
| Donation / forced sale / feed | donate cull, force-sale cull at a non-cull channel | Reachable; routes to paid `disposeFlowerLot` at 25 c/bunch |
| Processing (`dried_flowers`) | `process_value_added_batch` with a flower source | Reachable; `value-added-processing.ts` uses bunch conversion and a batch shelf-life clock |

## Gaps

- No dedicated alert fires when a cut window opens or is about to close (F-10); the player can call
  `get_field_status`, but no proactive deadline is published.
- Pollination failure is reachable but reaches yield only (F-03).
- Sclerotinia protectant settlement/alert is not wired for `sunflower_flowers` (F-04).
- `florist_direct` bypasses the seeded demand cap (F-08).

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed (not authorized)
- Outcome: **Passes** for tool reachability; **partial** for actionable reachability (F-03, F-04, F-08, F-10)
