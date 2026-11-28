# Stage 5 — Uptake and export (nitrogen-MRTN steward farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Beta-shaped demand flows through agronomy into uptake, protein/quality response, harvest export and harvest settlement; pools are capped by availability and the same persisted nutrient truth reaches sale quality.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| Uptake shapes / beta demand | `nutrient-demand.ts#cropUptakeShapes/#cumulativeBetaUptake/#betaUptakePeak` | source-verified |
| Agronomy system | `agronomy.ts#createAgronomySystem` | source-verified |
| Crop uptake | `crop-nutrients.ts#applyCropNutrientUptake:187` | source-verified |
| Harvest export | `crop-nutrients.ts#settleCropNutrientsAtHarvest:336` | source-verified |
| Harvest | `field-work.ts#harvest_field`; `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Mass balance | `soil.ts#nutrientMassBalance:902` | source-verified |

## Complete trace

- **Public tool/action & schema:** `harvest_field` (`*`) creates a harvest work order; completion exports nutrients.
- **Registration & availability:** `field-work.ts#fieldWorkToolEntries`, `phase:'*'`.
- **Handler:** completion calls `applyCropNutrientUptake`/`settleCropNutrientsAtHarvest`.
- **Engine mutation:** soil pools reduced by capped export; legume fixation and losses reconcile; quality/protein persisted.
- **Scheduler/Night caller:** agronomy Night advances demand and uptake.
- **Persisted state/invariants:** `nutrientMassBalance` checks pool reconciliation across ticks/year.
- **Observation/alert:** `get_nutrient_status`/`get_nitrogen_balance` read persisted truth.
- **Ledger/NAV settlement:** harvested value posts via `applyCropWorkOrderCompletion`.
- **Exact source symbols:** `crop-nutrients.ts#applyCropNutrientUptake/#settleCropNutrientsAtHarvest`, `agronomy.ts#createAgronomySystem`, `crop-completion.ts#applyCropWorkOrderCompletion`.

**No finding.** Export capped by available pools and quality parity are source-supported.
