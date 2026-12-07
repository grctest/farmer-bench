# Stage 3 — Nutrition: good and bad

**Stage question:** With only a 40 lb/ac N reference, do N/P/K application, uptake, stress and harvest settlement move dry-bean yield/quality, credit fixation, and price over-application through higher moisture and lower value?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | fertilizer, nitrogen guidance, soil status |
| Reachable | PASS | source-verified | fertilizer products in opening state |
| Executed | PASS (source) | source-verified | application → soil pool → uptake |
| Effective | PASS | source-verified | N stress, fixation credit, over-N overlay |
| Observable & recoverable | PASS | source-verified | nitrogen balance/status tools |
| Settled & durable | PASS | source-verified | uptake settlement reconciles the pool |
| Repeatable & economical | PARTIAL | source-verified | provisional magnitudes; no run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| N reference 40 lb/ac | `catalog/data/crops/dry_bean.json` (`nitrogen_reference_lb_ac: 40`) | source-verified | PASS |
| Uptake shapes for dry bean | `engine/nutrient-demand.ts:89`, `:218`, `:351` | source-verified | PASS |
| Uptake baseline documents fixation | `engine/nutrient-demand.ts:412` (`cropUptakeBaseline`); `tests/unit/entity-readiness/crops-dry-bean.test.ts:373-383` | source-verified / committed-artifact | PASS |
| Fertilizer application | `engine/crop-operations.ts:524` | source-verified | PASS |
| Beta uptake curve | `engine/nutrient-demand.ts:617`, `:748` | source-verified | PASS |
| In-season uptake | `engine/crop-nutrients.ts:192`, caller `agronomy.ts:1380` | source-verified | PASS |
| N stress factor | `engine/crop-nutrients.ts:258-263` | source-verified | PASS |
| Excess-N moisture/value overlay | `engine/crop-completion.ts:500-520` (`excessNitrogenHarvestOverlay`), applied `crop-completion-harvest.ts:1259` | source-verified | PASS |
| Harvest nutrient settlement | `engine/crop-completion-harvest.ts:609` | source-verified | PASS |
| Denitrification / mass balance | `engine/soil.ts:598`, `:1124` | source-verified | PASS |
| Dry-bean previous-crop N credit | `engine/nutrient-recommendations.ts:268`, `:549` | source-verified | PASS |

## Trace

`apply_fertilizer` → schema → `fertilizerNutrientApplication` → soil N/P/K → agronomy Night `applyCropNutrientUptake` → `nitrogenStressFactor` and fixation fraction in quality/yield → `excessNitrogenHarvestOverlay` at harvest (raises moisture, lowers value) → `settleCropNutrientsAtHarvest` → `get_nitrogen_balance` observation → input cost ledger → soil invariant.

## Source-verified specifics

- Dry bean fixes N (`cropNitrogenFixationFraction('dry_bean')`), so the 40 lb/ac reference is a supplement, not the whole demand (`crop-completion.ts:512-516`).
- Over-N is dry-bean specific in the fruit-set/excess branch (`crop-nutrients.ts:108-117`).

## Gaps

- None material. Response magnitudes remain provisional (`nutrientCalibrationHooks`), which is a calibration limitation, not a wiring defect.
