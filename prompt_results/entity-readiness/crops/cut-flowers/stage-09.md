# Stage 9 — Harvest execution, bunch units and quality grading

**Result: fully functional.** Gates E/R/X/F/O/S/P pass.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `harvest_field`, `activate_work_order`, `manage_storage action=hold_flowers`, `get_inventory`, `get_storage_status`. |
| Exposed / schema | Work-order `effectData` carries crop id/acres/header; no caller grade, bunch count or price key is accepted. |
| Reachable | A flower stand has `yieldUnit='bunch'` and a bunch reference price; the machine-capability gate requires a flower-scoped cutter; crew/PPE gate (`postFlowerCutLabour`, `flowerCutPPEStocked`) runs before any lot mint. |
| Handler / engine | `crop-completion.ts#applyFlowerHarvestCompletion`: derives `bunches = harvestedYieldPerAcre × field.acres`, calls `harvestToInventory` with `id:'FL-<order.id>'`, `unit:'bunch'`, `grade: quality.grade`, `handlingClass:'ornamental'`, `moisturePct:null`, `testWeight:null`, `harvestReport`. `harvest.ts#harvestToInventory` is the single mint choke point. |
| Integer / unique ids | Whole-field lot id `FL-<order.id>` (unique per work order/cut); zoned `crop-zones.ts#harvestZone` mints a distinct `-cutN` lot id with `cutNumber` and one history row per cut. Lot quantity is a bunch count; fractional bushel conversion is absent. |
| Grade | `flower-quality.ts#evaluateFlowerQuality` derives grade, turgor, stem length, bloom count, damage and vase life from stand health; `flowerHarvestGrade` uses thresholds 88/72/50 with disease/hail/frost/water/delay/heat haircuts. `persistedFlowerSaleGrade` pins the lot to its stamped/snapshot grade. |
| Rollback | A refused labour/PPE posting returns state with the stand intact and no lot (lines 1518-1541); a failed machine capability refuses at binding; `flowerCoolingGate` failure queues the order with `COOLING_REQUIRED` (1460-1492). |
| Nutrient export | `settleCropNutrientsAtHarvest` debits removal at each cut using the bunch→pound conversion (1571-1579). |
| Persisted state / invariants | Inventory lot with `storageQuality.flowerQuality`, `grade`, `unit:'bunch'`, `valueCents`; `harvestSummaries` upsert keyed `fieldId:cropId:yearIndex` (bushels 0, quantity/unit bunch); `assertHarvestSummaryState` and `assertStateInvariants`. |
| Observation / alert | `get_inventory`, `get_storage_status` flower lots (vase life, grade, holding setpoints), `flowerEnterpriseObservation`, expiry deadlines via `advanceFlowerEnterpriseNight`. |
| Ledger / NAV | `valueCentsPerUnit` from base price × quality value factor × booked-hours factor; labour posts once per cut; NAV counts the lot at inventory. |
| Evidence | **source-verified**. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Bunch-denominated lot minted per cut | `crop-completion.ts#applyFlowerHarvestCompletion` → `harvest.ts#harvestToInventory` | source-verified |
| Integer bunch count, unique id, zoned `-cutN` | `id:'FL-<order.id>'`; `crop-zones.ts#harvestZone` cutNumber/-cutN | source-verified |
| Florist a/b/c/cull persisted on lot | `flower-quality.ts#evaluateFlowerQuality/#flowerHarvestGrade`, `flower-contract.ts#FLOWER_GRADES` | source-verified |
| No bushel/grade-discount misapplication | `market-sale-paths.ts#bushelOnlyLotBlock`, `harvestToInventory` with `moisturePct:null`, `testWeight:null`, `bushels:0` in harvest summary | source-verified |
| Rejected work rolls back | `crop-completion.ts#1518-1541/#1460-1492` | source-verified |
| Per-cut nutrient export | `crop-completion.ts#1572-1579` | source-verified |

No open finding in this stage. The bulk of CF-A1 (crew qualification) is stage 5; the
hard machine crop-scope gate (`machine-capability.ts#863-899`) is live and verified here.
