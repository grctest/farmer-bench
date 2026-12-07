# Stage: nutrient settlement

Traces what a spread actually credits.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `apply_manure` nutrient outputs (`manure.ts:729-740`). | source-verified |
| Reachable | Yes | Any spread with a valid profile (`manure.ts:434-445`). | source-verified |
| Executed | Yes | `scaleNutrientsByEfficacy` then `applyNutrients` to soil (`manure.ts:641`, `695-703`). | source-verified |
| Effective | Yes | Soil credit uses `scaled.soilApplication`, not the raw calculation. | source-verified |
| Observable / recoverable | Yes | `efficacyFactor` returned; record keeps gross values plus the factor (`manure.ts:646-673`, `732`). | source-verified |
| Settled / durable | Yes | `assertManureApplicationRecords` validates units and the factor (`invariants.ts:569-572`). | source-verified |
| Repeatable / economical | Yes | Deterministic. | source-verified |

## Trace

- **Scaling:** `const scaled = scaleNutrientsByEfficacy(calculation, efficacyFactor)` (`manure.ts:641`).
- **Soil mutation:** `applyNutrients(field.soil, scaled.soilApplication)` (`manure.ts:699-702`).
- **Record:** stores gross N/P/K and `efficacyFactor` (`manure.ts:646-673`), with a comment that MRTN consumers apply the factor exactly once (`642-645`).
- **Invariant:** `assertManureApplicationRecords(compliance.manureApplicationRecords, state.clock)` (`invariants.ts:569-572`).
- **Crop settlement:** `applyCropNutrientUptake` / `settleCropNutrientsAtHarvest` draw and export from the soil pool (`crop-operations.md` Nutrient uptake and settlement).

## Result

No free nutrient: the credited N/P/K is the efficacy-scaled amount. **Stage fully functional.** The record's gross values are safe only because consumers are required to apply `efficacyFactor`; the soil pool, which is the settlement authority, is already scaled.
