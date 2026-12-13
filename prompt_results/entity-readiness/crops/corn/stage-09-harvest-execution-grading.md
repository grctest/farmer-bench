# Stage 9 - Harvest execution and quality grading

## Verdict

**Fully functional.** The harvest path binds a matched header and configured combine, prices settings and weather losses, writes integer bushels to inventory with grade/dockage/moisture, reconciles nutrient export, and rolls back on refusal. One Low duplicate-helper finding (CG-07).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Header match | `headerCoversCrop` checks the machine's crop scope; corn needs a corn-capable header. A mismatch prices `HEADER_MISMATCH_LOSS_PCT = 18` plus dockage. | `src/farmbench/engine/scheduler/machine-capability.ts#headerCoversCrop`, `src/farmbench/engine/harvest.ts#headerMismatchOutcome` | source-verified |
| Combine configuration | `checkMachineConfigure` validates combine settings against `COMBINE_SETTING_WINDOWS` (concave 4-20 mm, fan 600-1200 rpm and others); the configure tool refuses invalid settings | `src/farmbench/tools/registry/machinery-configure.ts#checkMachineConfigure`, `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` | source-verified |
| Settings physics | Rotor loss rises with a too-wide concave, low fan or high ground speed; cracked grain rises with a tight concave, high fan or high rotor speed; dockage is priced per bushel | `src/farmbench/engine/harvest.ts#combineLossFromSettings`, `src/farmbench/engine/machinery-system.ts#combineRotorLossPct`, `#crackedGrainDockPct` | source-verified |
| Weather/stand loss | Lodging from cut-day wind/rain and N enters combine loss; shatter from moisture/delay | `src/farmbench/engine/crop-completion-harvest.ts` (lines 815-840, 602) | source-verified |
| **Duplicate helper** | `lodgingLossFactor` has no production caller (only metamorphic validity tests); the live lodging haircut is inside `combineLossFromSettings`. | `src/farmbench/engine/yield.ts#lodgingLossFactor`, `src/farmbench/engine/harvest.ts#combineLossFromSettings` | source-verified (CG-07) |
| Rock ingestion | An untrapped rock costs 25,000c and two downtime days and parks the machine. | `src/farmbench/engine/harvest.ts#rockIngestionOutcome`, `ROCK_INGESTION_DAMAGE_CENTS`, `ROCK_INGESTION_DOWNTIME_DAYS` | source-verified |
| Lot mint | `harvestToInventory` writes integer bushels, 56 lb/bu test weight, moisture, grade and dockage; a severe-moisture lot is refused at sale (22% corn gate), not silently minted as cash | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/elevator.ts#assertLotSaleable` | source-verified |
| Nutrient export | Harvest settlement debits the soil pool by grain removal | `src/farmbench/engine/crop-completion-harvest.ts#settleCropNutrientsAtHarvest` | source-verified |
| Rollback | A refused harvest leaves the field, work order and inventory unchanged | `applyHarvestFieldChanges` call order (history appended after settlement) | source-verified |

## Trace

Harvest is the choke point where many partial factors become one lot. The settings model is real physics with real money: a misconfigured concave or fan both loses grain and docks for cracks; a mismatched header loses 18%; a rock can cost 25,000c. The lot then carries moisture and grade forward to storage and sale. The only dead piece is a duplicate lodging helper, not the lodging effect itself.

## Findings

- **CG-07 (Low)** - `lodgingLossFactor` has no production caller.
