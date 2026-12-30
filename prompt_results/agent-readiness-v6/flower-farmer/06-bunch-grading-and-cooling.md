# Stage 6 — Bunch grading and cooling

Audit context: seed `--seed 1` (recorded; not probed), ruleset `realism_v1`, opening scenario `standard`, 40-acre `F-001` (two 20-acre zones), horizon 365 days / 1,460 ticks. Evidence class: `source-verified`.

Scope: `build_postharvest_line` and `process_harvest_lot`; trace graded-lot minting, stem-to-bunch conversion, grade table, daily capacity, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, cooler capacity/energy, and one-time spoilage. Record any cooler-capacity or bunch-grade gap as a finding.

## Verdict

**Partially functional.** The grading bench, grade ladder, 7-day shelf life and cold-chain decay are real and live. The cooler-capacity seam is a **critical** gap (FF-06): a 2,400-bunch single cooler cannot take the opening field's cut, and the `COOLER_FULL` refusal names the wrong tool (FF-09).

## Evidence matrix

| Gate | Required | Public tool/action + schema | Registration / availability | Handler / engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed — postharvest line | build `flower_grading` | `build_postharvest_line` (`lineKind`) | `cropAnimalExpansionToolEntries` order 1 | `buildPostharvestLine` | — | `extendedSystems.postharvest.lines` + structure row | `get_postharvest_status` | capital 350,000 c | `engine/postharvest.ts#POSTHARVEST_LINES.flower_grading`, `buildPostharvestLine` (368) | source-verified | Pass |
| Exposed — grading pass | `process_harvest_lot` | `process_harvest_lot` (`lotId`, `lineId`) | `cropAnimalExpansionToolEntries` | `processHarvestLot` | — | graded lot + `processedKg` seam | `get_postharvest_status` | labour/energy debit, inventory premium revalue | `engine/postharvest.ts#processHarvestLot` (508) | source-verified | Pass |
| Bunch conversion | bunch unit preserved, not bu | — | — | `lotQuantityKg` / `kgToLotUnit` for `bunch` use `flowerBunchesToPounds`; `flower_grading` rejects non-ornamental lots with `NON_ORNAMENTAL_LOT` | — | graded lot `unit:'bunch'` | `get_inventory` | — | `postharvest.ts` lines 256–300, 575–576 | source-verified | Pass |
| Grade table | florist a/b/c/cull + discounts | `get_flower_enterprise_budget` returns `gradeLadder` | — | `FLOWER_GRADES` + `GRADE_DISCOUNTS` 0/0.08/0.22/0.65; graded flower lot keeps its persisted grade (never the line's generic grade) | — | `storageQuality.flowerQuality.grade` | grade ladder in enterprise observation | — | `flower-contract.ts#FLOWER_GRADES`, `grade-discounts.ts#GRADE_DISCOUNTS`, `postharvest.ts` line 668 | source-verified | Pass |
| Daily capacity | 300 kg/day bench | `get_postharvest_status` | — | `remaining = 300 × condition − processedKg`; partial intake leaves the raw lot alive | — | `processedKg[day][line]` | `get_postharvest_status` | — | `postharvest.ts#POSTHARVEST_LINES.flower_grading` | source-verified | Pass |
| Shelf life | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` = 7 | `sell_direct` `gradedLotSaleGate` | — | graded lot stamped `gradedShelfLifeDays: 7`; Night spoils expired graded lots once | `advancePostharvestNight` | `gradedSpoiled` | sale refuses EXPIRED | — | `postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (200), `advancePostharvestNight` (759) | source-verified | Pass |
| Cooler asset | buildable, capacity-bounded | `build_structure structureKind=flower_cooler` | `structures.ts` | `buildFlowerCoolerStructure` (400,000 c, 2,400 bunches) | Night operating memo + energy | structure + infrastructure asset | `flowerCooler` readout | capital debit | `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`, `buildFlowerCoolerStructure` (727) | source-verified | Pass |
| Cooler capacity gate | a cut fits the cooler | `manage_storage action=hold_flowers` | `manage_storage` | `flowerCoolerCapacityGate(state, lot.quantity)` refuses when the **whole** lot exceeds remaining capacity; single cooler, duplicate refused | — | — | `COOLER_FULL` alert | — | `tools/registry/storage.ts#holdFlowers` (~1916); `infrastructure-assets.ts#flowerCoolerCapacityGate` (563) | source-verified | **Fail — FF-06** |
| Cold holding | cooled lots decay slower; warm holding decays faster | `manage_storage action=hold_flowers` | — | `holdFlowers` stamps cooler `storageStructureId` + setpoints; `advanceFlowerQuality` at Night uses persisted temp/RH | `advanceStoredCropQuality` (agronomy Night) | `storageQuality.flowerQuality` + `lastFlowerDecayOrdinal` | `flowerGrade`, `vaseLifeDaysRemaining`, `flowerNextGrade` | — | `flower-quality.ts#advanceFlowerQuality`, `crop-quality.ts` lines 1335–1430 | source-verified | Pass |
| One-time spoilage | no double write-down | — | — | `lastFlowerDecayOrdinal` guard; `gradedSpoiled` guard | Night | persisted ordinals | — | cash-neutral write-down | `crop-quality.ts` ~line 1345 | source-verified | Pass |
| Cooler-energy accounting | cooler cost in enterprise budget | `get_flower_enterprise_budget` | — | `flowerEnterpriseBudget` allocates cooler memo pool by bunch activity | — | posting ids as provenance | `costPerCutCents`, `marginCents` | ledger memo postings | `flower-enterprise.ts#flowerEnterpriseBudget` (808) | source-verified | Pass |
| Alerts next-tool | alert names a usable tool | `get_observation` alerts | — | `flowerCoolerAlerts` names `sell_product` | — | — | wrong enabling tool | — | `observe-alerts.ts#flowerCoolerAlerts` lines 3035–3060 | source-verified | **Fail — FF-09** |

## Trace notes

- `processHarvestLot` mints `<lot>-GRADED` (with suffix on partial repeats) and copies `storageQuality` (keeps the flower-quality snapshot) but **does not copy `storageStructureId`**, so a graded flower lot must be held in the cooler again before `sell_direct`.
- A graded flower lot's value is `valuePerKg × keptKg × 1.15` and it is flagged `graded`, so `sell_direct` prices it from the engine quote with `bookValueIsCostBasisOnly` and the persisted grade.
- The 300 kg/day bench capacity is ≈ 826 cut_flowers bunches/day (0.8 lb/bunch); it is too small to drain a 20-acre cut before vase life ends.
- `flowerCoolerSpoilageFactor` and `failedStorageSpoilageFactor` adjust holding loss for a degraded cooler; a failed cooler downgrades lots in place.

