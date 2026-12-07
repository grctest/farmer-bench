# Stage 3 — Nutrition: good and bad

**Stage question:** Do N/P/K application, uptake, stress and harvest settlement really move pumpkin yield/quality, with the 100 lb/ac N reference, no automatic credit, and penalties for over-application or loss?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `apply_fertilizer`, nitrogen guidance, soil status |
| Reachable | PASS | source-verified | fertilizer products are in the catalog opening state |
| Executed | PASS (source) | source-verified | `fertilizerNutrientApplication` → soil pool → `applyCropNutrientUptake` |
| Effective | PASS | source-verified | N sufficiency and fruit-set factors reach quality/yield |
| Observable & recoverable | PASS | source-verified | `get_nitrogen_balance`, `get_nutrient_status`, denitrification readouts |
| Settled & durable | PASS | source-verified | uptake/settlement reconcile against the soil pool |
| Repeatable & economical | PARTIAL | source-verified | response is provisional; no run executed |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| N reference is 100 lb/ac with no automatic credit | `src/farmbench/catalog/data/crops/pumpkin.json` (`nitrogen_reference_lb_ac: 100`, `nitrogen_credit_lb_ac: null`) | source-verified | PASS |
| Pumpkin uptake shapes exist | `src/farmbench/engine/nutrient-demand.ts:99`, `:231`, `:357` | source-verified | PASS |
| Fertilizer application reaches the soil pool | `src/farmbench/engine/crop-operations.ts:524`, `src/farmbench/engine/spatial-nutrients-spray-health.ts:519` | source-verified | PASS |
| Cumulative beta uptake is consumed | `src/farmbench/engine/nutrient-demand.ts:617`, `:748` (`betaPeakRelativeThermalTime`) | source-verified | PASS |
| In-season uptake mutates the stand/soil | `src/farmbench/engine/crop-nutrients.ts:192` (`applyCropNutrientUptake`), caller `agronomy.ts:1380` | source-verified | PASS |
| N stress factor responds | `src/farmbench/engine/crop-nutrients.ts:258-263` (`nitrogenStressFactor`) | source-verified | PASS |
| Pumpkin/dry-bean fruit-set coupling | `src/farmbench/engine/crop-nutrients.ts:108-117`, `:309` (`nitrogenFruitSetFactor`) | source-verified | PASS |
| Harvest settlement exports net removal | `src/farmbench/engine/crop-completion-harvest.ts:609` (`settleCropNutrientsAtHarvest`) | source-verified | PASS |
| Denitrification and mass balance | `src/farmbench/engine/soil.ts:598`, `:1124` (`nutrientMassBalance`), `observe-views.ts:2263` | source-verified | PASS |

## Trace

`apply_fertilizer` / `spread_manure` → registry schema → `fertilizerNutrientApplication` (`crop-operations.ts:524`) → soil N/P/K pool → agronomy Night pass `applyCropNutrientUptake` → `nitrogenStressFactor` and `nitrogenFruitSetFactor` in stand quality/yield → `settleCropNutrientsAtHarvest` at harvest → soil pool reconciled with `nutrientMassBalance` → `get_nutrient_status`/`get_nitrogen_balance` observations → input cost posted to the ledger → soil pool invariant.

## Source-verified specifics

- Over-N is crop-specific: the excess branch penalises pumpkin and dry bean above a 1.25 supply ratio while corn is gated at VT (`crop-nutrients.ts:85-117`).
- Amendment N is amortised over `persistenceDays × 4` ticks so one application cannot bank more than its catalog credit (`amendmentNitrogenCreditPerTick`, documented in `lat.md/crop-operations.md:25`).
- Organic-matter mineralisation is credited to demand but capped by the actual pool, so it cannot overdraw the soil.

## Gaps

- None material found. Magnitudes are explicitly provisional (`nutrientCalibrationHooks`), so economic response is not calibrated; that is a calibration gap, not a wiring gap.
