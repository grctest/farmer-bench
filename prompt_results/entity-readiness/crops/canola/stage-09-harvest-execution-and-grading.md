# Stage 09 - Harvest execution and quality grading

**Verdict: Partially functional.** The whole-field harvest is complete and settles canola in bushels at 50 lb/bu. One Medium finding: the zoned settlement (the default-opening path) omits the pollination value factor (CAN-01).

## Claim under test

A real harvest needs a header whose scope covers canola on a calibrated combine with settings inside `COMBINE_SETTING_WINDOWS`; `checkMachineConfigure`, `headerCoversCrop`, `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome` and `rockIngestionOutcome` must be wired; integer bushel quantities, 50 lb/bu, the 13% severe gate, grade/dockage persisted, nutrient export reconciled and rollback must hold; the 60 bu/ac ceiling must bound the lot on the oilseed grading path.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Header scope | Live | `equipment.json` `grain_header_20ft` includes `canola`; `headerCoversCrop` / `headerMismatchOutcome` | source-verified |
| Machine configuration | Live | `machinery.ts#checkMachineConfigure` at configure and activation | source-verified |
| Combine settings | Live | `combineLossFromSettings` -> `combineLossPct`; `COMBINE_SETTING_WINDOWS` (concave 4-20 mm, fan 600-1,200 rpm, speed <= 8 kph); `applyCombineLoss` Night single-writer | source-verified |
| Cracked-grain dockage | Live | `machinery.ts#crackedGrainDockPct`; a cracked share > 8% downgrades to `sample` | source-verified |
| Rock ingestion | Live | `rockIngestionOutcome` (25,000 c + downtime without a trap) | source-verified |
| Integer bushel quantities | Live | `harvestToInventory` rounds and rejects unsafe integers; lot unit `bu`; sale `assertNonNegativeInteger` | source-verified |
| 60 bu/ac ceiling bounds the lot | Live | `yieldPotential` uses the 60 bu/ac ceiling; `biologicalYieldPerAcre` capped at potential | source-verified |
| 50 lb/bu | Live | `grainTestWeightBand('canola')` = 50, stored on the lot and used for grade | source-verified |
| 13% severe gate | Live | `sell_spot` oilseed/grain branch converts and rejects; `assertLotSaleable` (bu) at specialty/direct/elevator; Night elevator gate | source-verified |
| Grade/dockage persisted | Live | Lot `grade`, `harvestReport.crackedGrainPct`, `rotorLossPct`, `dockageCentsPerBu` | source-verified |
| Nutrient export | Live | `settleCropNutrientsAtHarvest` net export capped by the pool | source-verified |
| Rejected work rolls back | Live | Dispatcher transaction; settlement fault recorded as `settlementFailedReason` + one notice | source-verified |
| Pollination value factor (whole field) | Live | `crop-completion-harvest.ts:1254` | source-verified |
| Pollination value factor (zoned) | **Missing** | `settleZonedHarvest` `valueFactor` has no pollination term | source-verified |
| Bee hazard | Whole-field only | `crop-completion-harvest.ts:1096`; zoned path omits it | source-verified |

## Finding

**CAN-01 (Medium) - zoned harvest settlement omits the pollination value factor.** Because the opening fields carry zones, the default harvest path is `settleZonedHarvest`, whose value factor is quality x disease x sprout x overN x contract. The whole-field path multiplies in `harvestPollination` and `beeHazardYieldFactor`. A hive investment on canola (also `fs25_boosted`) is therefore unrewarded on the default path. Exact fix in `findings-and-fixes.md`.

## Trace

- Whole-field: `harvest_field` -> scheduler -> `applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> `harvestToInventory`.
- Zoned: `applyZoneDECommit` -> `settleZonedHarvest` -> `harvestZone`.
- Scheduler binding: `scheduler/index.ts#runScheduler` with `machineCapabilityVerdict`; `registry-work-order-harvest.ts#parseHarvestSettingFields` carries validated settings.
- Persisted: inventory lot, soil, field history, harvest summary; invariants include inventory id uniqueness and cash = ledger.
