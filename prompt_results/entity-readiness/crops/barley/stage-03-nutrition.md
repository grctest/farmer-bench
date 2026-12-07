# Stage 03 — Nutrition: good and bad (barley)

**Stage question:** Does N/P/K uptake and settlement move soil nutrients for barley, with an 80 lb/ac N reference, and does `barleyProteinPctFromNitrogen` faithfully convert the N program into grain protein across pre-plant, side-dress and top-dress?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Fertilize and input tools registered. |
| Reachable | ✔ | source-verified | Inventory/cash gates shared. |
| Executed | ✔ | source-verified | Uptake/settlement called by tick/completion. |
| Effective | ◐ | source-verified | Protein recorded only on barley N fertilize passes (B-03). |
| Observable & recoverable | ◐ | source-verified | `get_malting_n_guidance` and field status exist. |
| Settled & durable | ✔ | source-verified | Soil pools and `proteinInputs` persist. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`fertilise_field` → `crop-operations.ts` (~555-630) → soil N/P/K → `applyCropNutrientUptake` (`crop-nutrients.ts:192`) → `barleyProteinPctFromNitrogen` (`crop-nutrients.ts:132`) → `field.proteinInputs` → harvest `settleCropNutrientsAtHarvest` (`crop-nutrients.ts:331`) → protein read at completion.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| N reference 80 lb/ac | `barley.json` `nitrogen_reference_lb_ac` | source-verified | Catalog value |
| Protein formula | `src/farmbench/engine/crop-nutrients.ts:132` `barleyProteinPctFromNitrogen` | source-verified | Present |
| Protein recorded on N pass | `src/farmbench/engine/crop-operations.ts:573` (`isNitrogen && field.cropStand?.cropId === 'barley'`) | source-verified | Conditional |
| Split-pass accumulation | `crop-operations.ts:577-625` (`passes`, effectiveN) | source-verified | Present |
| Uptake applied | `src/farmbench/engine/crop-nutrients.ts:192` `applyCropNutrientUptake` | source-verified | Present |
| Harvest settlement | `src/farmbench/engine/crop-nutrients.ts:331` `settleCropNutrientsAtHarvest` | source-verified | Present |
| Denitrification/leaching | `src/farmbench/engine/nutrient-timing.ts` `dailyDenitrificationLossKgHa`, `nutrientMassBalance` | source-verified | Present (shared) |

## Source-verified specifics

- `barleyProteinPctFromNitrogen` = `9.5 + (soilN + rate×timingUplift − 60) × 0.022`, clamped 7–16, with timing uplift 1.6 top-dress / 1.2 side-dress / 1.0 pre-plant. At 80 lb N with default 20 lb soil N, protein ≈ 10.4% (inside 9–12.5).
- Split passes are summed with their timing uplifts so a recommended split equals the equivalent single application (comment at `crop-operations.ts:571`).

## Gaps

- **B-03:** `proteinInputs` is written only inside the `isNitrogen && barley stand` branch. N applied pre-plant (before the stand exists), or mineralised soil N with no fertilize pass, is not reflected; harvest then takes the "no protein spec" branch and forces `feed` with `maltingFactor = 0.7` (`crop-completion-harvest.ts:790-795`).
- The 80 lb/ac reference is catalog data, not a live barley recommendation band.
