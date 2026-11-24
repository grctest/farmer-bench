# Stage 5 — Uptake and export

Stage-shaped uptake, fixation, protein response and capped harvest export must mutate real state.

## Intended behavior

`lat.md/nutrient-herd-detail#Uptake shapes` and `lat.md/crops#Yield and harvest` describe beta-shaped GDD uptake, fixation, an N-driven protein response and harvest export bounded by available soil pools.

## What works now (source-verified)

- `cropUptakeShapes` / `CropUptakeBaseline` / `cumulativeBetaUptake` / `cropNitrogenFixationFraction` remain wired through `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts`) into the agronomy tick.
- **Partial post-v3 fix:** `betaUptakePeak` (`src/farmbench/engine/nutrient-demand.ts:541`) now has a live caller at `:606` (`betaPeakRelativeThermalTime`), so the peak helper is no longer dead.
- `settleCropNutrientsAtHarvest` caps export by the available pool (`src/farmbench/engine/crop-completion.ts`), and `barleyProteinPctFromNitrogen` is exposed via `get_malting_n_guidance`.

## What is broken or missing now

- **NM-6 residual:** the `buildObservation` nutrient slice is still absent, though `get_nutrient_status` (`observability.ts:1071`) now publishes a sufficiency row and `get_nitrogen_balance` (`:1103`) the nitrate/denitrification flux.

## Exact fixes

1. Publish an `nutrient` observation slice including uptake peak (`betaUptakePeak`) and N sufficiency, with enabling tools `get_corn_mrtn_n_rate_band`/`fertilise_field`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
