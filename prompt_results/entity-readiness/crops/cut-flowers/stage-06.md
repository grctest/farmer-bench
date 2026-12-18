# Stage 6 — Planting calendar: right, too early, too late

**Result: partially functional** (CF-A5 Medium — no final-planting-day row; CF-A6 Low — no rotation-interval row). Gates E/R/X/F/P pass; O/S partial.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `plant_field` / `createPlantingWorkOrder`, `get_crop_guide`, `get_field_status`, `order_input` (seed/plug SKU), `manage_harvest`, `get_insurance_status`. |
| Exposed / schema | Planting order requires crop/field/acres; variety validated before zoned/legacy path (`registry-work-order-planting.ts#createPlantingWorkOrder`); no caller date override. |
| Reachable | `plantingWindowsForCrop` prefers `calibratedPlantingCropForCrop`/`CALIBRATED_PLANTING_WINDOWS`, falls back to `PLANTING_SLOPES`, and uses the catalog `window`/`optimal_window` for `cut_flowers` (Apr 1–May 20 / Apr 10–May 5). |
| Handler / engine | `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate`/`calibratedPlantingSoilTempGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR`, `CONTRACT_FALLBACK_FACTOR=0.8`. `applyPlantCompletion` folds date fitness × late insurance × seed quality × population × final-stand fraction (0.82) into `yieldPotentialPerAcre` and creates the flower cut ledger. |
| Replant / insurance | Replant path rebinds seed, labour and machine via a new planting work order (`scheduler/index.ts#runScheduler` consumes seed once on bind); `insurance-engine.ts#preventedPlantingClaimKey` dedupes claims, `#settleDuePreventedPlanting` refuses an unplanted acre. |
| Persisted state / invariants | `stand.plantingDay/plantingYear/plantingFitness`, seed lot exit gate, cut ledger cycle start; invariant checks on stand and cut ledger. |
| Observation / alert | `plantingWindowDeadlines` emits `planting_window` deadlines with `enablingTool:'plant_field'`; `get_crop_guide.cropGuide.finalPlantingDay` — **null for `cut_flowers`** (CF-A5); `outsideCatalogWindowWarning` is non-blocking. |
| Ledger / NAV | Seed expense posts on bind; prevented-planting indemnity posts through insurance night; NAV reads standing-crop value scaled by remaining cuts. |
| Evidence | **source-verified**. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| `PLANTING_SLOPES.cut_flowers` is live | `timing-curves.ts#155`, `#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor` | source-verified |
| Catalog window published | `tools/work-order-planning.ts#plantingWindowsForCrop`, `cut_flowers.json#planting.window/#optimal_window` | source-verified |
| Soil-temperature gate / crusting / replant | `timing-curves.ts#soilTemperatureGate/#crustingEmergenceLossFraction/#replantTriggered` | source-verified |
| Final-stand fraction reaches yield (resolved) | `crop-completion.ts#1025-1026` | source-verified |
| Final-planting day for flowers — **missing** | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS` (960-975) / `#FINAL_PLANTING_DAYS` (982), `#finalPlantingDayForCrop` (994) | source-verified |
| Rotation interval for flowers — **missing** | `crop-quality.ts#ROTATION_INTERVAL_YEARS` (1680-1696); default `?? 1` at 1728 | source-verified |
| Four cuts survive the horizon | Source arithmetic: Apr/May planting + 650 C-days/cut + Jun–Sep windows + reset at `crop-completion.ts#1631` = four monthly cuts before day 365 | source-verified |

**Findings:** CF-A5 (Medium), CF-A6 (Low) — exact fixes in `findings-and-fixes.md`.
The fourth cut is not made impossible by a cut-window/horizon conflict; the missing rows
remove pricing/insurance signals rather than breaking the loop.
