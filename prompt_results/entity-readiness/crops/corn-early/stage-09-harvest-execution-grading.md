# Stage 9 - Harvest execution and quality grading

## Verdict

**Fully functional.** The harvest path is shared with corn and works for the hybrid: the 8-row corn header's crop scope includes `corn_early`, combine settings and losses are live, the lot is integer bushels with inherited 56 lb/bu and the 22% severe gate, and the 195 bu/ac ceiling bounds the potential. One Low duplicate helper (CE-09).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Header scope | `corn_header_8row` crop scope is `corn`, `corn_early`, `sorghum`, `sunflower` | `src/farmbench/catalog/data/equipment.json` | source-verified |
| Header match consequence | Mismatch prices 18% loss + dockage | `src/farmbench/engine/harvest.ts#headerMismatchOutcome` | source-verified |
| Combine config | `checkMachineConfigure` against `COMBINE_SETTING_WINDOWS` (concave 4-20 mm, fan 600-1200 rpm, speed) | `src/farmbench/tools/registry/machinery-configure.ts`, `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` | source-verified |
| Combine losses | Rotor loss and cracked-grain dock from settings, plus lodging | `src/farmbench/engine/harvest.ts#combineLossFromSettings`, `#applyCombineLoss` | source-verified |
| **Duplicate helper** | `lodgingLossFactor` has no production caller; lodging is applied inside `combineLossFromSettings` | `src/farmbench/engine/yield.ts#lodgingLossFactor` | source-verified (CE-09) |
| Rock ingestion | 25,000c damage + 2 downtime days | `src/farmbench/engine/harvest.ts#rockIngestionOutcome` | source-verified |
| Ceiling | Yield potential uses the crop's 195 bu/ac catalog ceiling times the 0.96 variety factor (RMA APH 187.2) | `src/farmbench/engine/yield.ts#yieldPotential`, `varieties.ts` | source-verified |
| Lot | Integer bushels, moisture, grade, dockage persisted; severe moisture refused at sale | `src/farmbench/engine/harvest.ts#harvestToInventory`, `elevator.ts#assertLotSaleable` | source-verified |
| Nutrient export | Removal debited from soil at harvest | `crop-completion-harvest.ts#settleCropNutrientsAtHarvest` | source-verified |
| Rollback | A refused harvest leaves field, order and inventory unchanged | harvest settlement order | source-verified |

## Trace

The hybrid shares the corn harvest choke point, so every graded outcome applies: a matched header, configured combine, weather losses and a quality-stamped lot. The ceiling is genuinely hybrid-specific: 195 bu/ac times the variety's 0.96 factor, not full-season corn's 220. The only dead piece is the duplicate lodging helper; the lodging effect itself is live.

## Findings

- **CE-09 (Low)** - `lodgingLossFactor` has no production caller.
