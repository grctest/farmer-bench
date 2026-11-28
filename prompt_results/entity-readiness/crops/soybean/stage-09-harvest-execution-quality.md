# Stage 9: Harvest execution and quality grading — soybean

**Stage verdict: Fully functional.** Combine/header gates, shatter-prone settings, 60 lb/bu and 18% gate persist on the lot.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Machine gates | `src/farmbench/engine/machinery.ts#checkMachineConfigure:701/#headerCoversCrop:797 / harvest.ts#combineLossFromSettings:248` | source-verified | concave/fan/speed windows; cracked-seed dockage |
| Lot integrity | `src/farmbench/engine/harvest.ts#harvestToInventory:547 / crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified | integer bushels, 6O lb/bu, 18% severe gate, grade/dockage; N credit ledger entry |

## Complete end-to-end trace

- Harvest: `src/farmbench/engine/harvest.ts#harvestToInventory:547` with `combineLossFromSettings:248`, `headerMismatchOutcome:347` (18%), `rockIngestionOutcome:410` (25,000¢ + 2 downtime days), `drydownMoisture:148`, `moistureDiscountCents:193`; machine gates `src/farmbench/engine/machinery.ts#checkMachineConfigure:701`/`#headerCoversCrop:797` and `src/farmbench/engine/machinery-system.ts#applyCombineLoss:1205`.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
