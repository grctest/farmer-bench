# Stage 9: Harvest execution and quality grading — corn (field)

**Stage verdict: Fully functional.** Header/combine gates, loss outcomes, integer bushels, grade and nutrient export persist on the lot.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Machine gates | `src/farmbench/engine/machinery.ts#checkMachineConfigure:701/#headerCoversCrop:797 / harvest.ts#combineLossFromSettings:248` | source-verified | `corn_header_8row` scope; concave 4-20 mm, fan 600-1200 rpm, speed ≤8 kph |
| Loss outcomes | `src/farmbench/engine/harvest.ts#headerMismatchOutcome:347/#rockIngestionOutcome:410` | source-verified | 18% mismatch loss; 25,000¢ damage + 2 downtime days |
| Lot integrity | `src/farmbench/engine/harvest.ts#harvestToInventory:547 / crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified | integer bushels, 56 lb/bu, grade/dockage persisted; rejected work rolls back |

## Complete end-to-end trace

- Harvest: `src/farmbench/engine/harvest.ts#harvestToInventory:547` with `combineLossFromSettings:248`, `headerMismatchOutcome:347` (18%), `rockIngestionOutcome:410` (25,000¢ + 2 downtime days), `drydownMoisture:148`, `moistureDiscountCents:193`; machine gates `src/farmbench/engine/machinery.ts#checkMachineConfigure:701`/`#headerCoversCrop:797` and `src/farmbench/engine/machinery-system.ts#applyCombineLoss:1205`.
- Combine settings and single-writer loss stamp `hasCombineLossApplied` prevent double charging.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
