# Stage 5 — Uptake and export

**Verdict:** Fully functional by source. **Evidence class:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `field-work.ts#harvest_field:418` (phase `*`) | one entry | source-verified |
| Reachable | `registry-work-order-harvest.ts#createHarvestWorkOrder` | field/machine/operator gates | source-verified |
| Executed | `engine/crop-completion.ts#applyCropWorkOrderCompletion` | live completion caller | source-verified |
| Effective | `engine/crop-nutrients.ts#applyCropNutrientUptake:187`, `#settleCropNutrientsAtHarvest:336` | export capped by pools; one ledger | source-verified |
| Observable | `observe-views.ts`; `observe.ts#buildObservation` | persisted truth reaches reads | source-verified |
| Settled | ledger/NAV post once; `assertStateInvariants` | source-verified |
| Repeatable | second cycle uses same helpers | source-verified |

## Complete trace

Demand shapes live in `engine/nutrient-demand.ts#cropUptakeShapes/#cumulativeBetaUptake/#betaUptakePeak` and are consumed through agronomy/completion. `applyCropNutrientUptake` debits pools with legume fixation and losses reconciled; `settleCropNutrientsAtHarvest` caps harvest export at available pools and writes one nutrient ledger. Grade/protein reads use the persisted lot, not caller labels. No source-verified finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
