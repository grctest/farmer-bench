# Stage 03 — Nutrition: good and bad (oats)

**Stage question:** Does N/P/K application, uptake, sufficiency and harvest settlement really move soil nutrients for oats, with a 60 lb/ac N reference and correct grain-export debit at 32 lb/bu?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `fertilise_field` / input-buying tools are registered. |
| Reachable | ✔ | source-verified | Fertilizer inventory and cash gates are shared. |
| Executed | ✔ | source-verified | `applyCropNutrientUptake` and `settleCropNutrientsAtHarvest` are called from crop tick/completion. |
| Effective | ◐ | source-verified | N stress responds; the 60 lb/ac reference is a catalog field, not a live recommendation for oats. |
| Observable & recoverable | ◐ | source-verified | Nutrient views exist via `get_field_status`; no oats-specific recommendation. |
| Settled & durable | ✔ | source-verified | Soil pools persist in `FieldState.soil`. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`fertilise_field` → registry/operations handler → `fertilizerNutrientApplication` in `src/farmbench/engine/fertilizer.ts` / `crop-operations.ts` → soil N/P/K pools → stand uptake via `applyCropNutrientUptake` (`crop-nutrients.ts:192`) → `cumulativeBetaUptake` (`nutrient-demand.ts:617`) → harvest `settleCropNutrientsAtHarvest` (`crop-nutrients.ts:331`) → soil pool debit → `nitrogenStressFactor` (`yield.ts:102`) feeds yield.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| N reference 60 lb/ac | `src/farmbench/catalog/data/crops/oats.json` `nitrogen_reference_lb_ac` | source-verified | Catalog value |
| Uptake applied | `src/farmbench/engine/crop-nutrients.ts:192` `applyCropNutrientUptake` | source-verified | Present |
| Beta uptake shape | `src/farmbench/engine/nutrient-demand.ts:617` `cumulativeBetaUptake` | source-verified | Present |
| Harvest settlement | `src/farmbench/engine/crop-nutrients.ts:331` `settleCropNutrientsAtHarvest` | source-verified | Present |
| N stress response | `src/farmbench/engine/yield.ts:102` `nitrogenStressFactor` | source-verified | Present |
| Denitrification/leaching | `src/farmbench/engine/nutrient-timing.ts` `dailyDenitrificationLossKgHa`, `nutrientMassBalance` | source-verified | Present (shared) |

## Source-verified specifics

- The 60 lb/ac figure is stored as `nitrogen_reference_lb_ac` in `oats.json`; it is not replaced by a generic small-grain constant in the catalog.
- Grain export settlement uses the harvested yield and stand uptake, so a 90 bu/ac ceiling lot debits the soil pool through the normal path; the 32 lb/bu basis is a lot/grade property handled in `crop-quality.ts#grainTestWeightBand`, not in the nutrient mass balance (which works in kg/ha).
- Oats has no `nitrogen_credit_lb_ac` (null), unlike a legume.

## Gaps

- The 60 lb/ac reference is not shown to drive an oats-specific recommendation band; `nutrient-recommendations.ts` is generic. This is a **Medium** observability gap only if the agent must reason about a target rate.
- Nurse-crop N interaction: `oats_nurse` banks a 20 kg/ha N credit (`intercropping.ts:64`), but there is no oats-specific check that a companion does not keep N the crop needs. The generic `cropQualityMultiplier`/termination path is the only interaction.
