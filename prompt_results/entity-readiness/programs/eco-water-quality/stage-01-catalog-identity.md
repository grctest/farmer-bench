# Stage 1: Catalog identity

The `eco-water-quality` row must load with its practice `nutrient_management`, eligible crops, `soil_test` measurement, registry verification, three-year contract and `lb-N-reduced` unit; a caller label cannot substitute for the catalog row.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Catalog row | `eco-water-quality`, kind `water_quality`, practice `nutrient_management`, crops corn/soybean/winter_wheat/oats, contract 3, measure `soil_test`, verification `registry`, permanence 3, fee 250, price 900, unit `lb-N-reduced` | `catalog/data/ecosystem-markets/programs.json` | source-verified |
| Loader/validator | `parseEcosystemMarketCatalog` schema-validates | `catalog/ecosystem-markets.ts:38-52` | source-verified |
| Program resolution | tools look up by `programId` in the catalog | `tools/registry/advanced-systems.ts:1588-1592`; `tools/registry/programs.ts:1030-1036` | source-verified |
| Practice gate | `ecosystemPracticeEligible` matches `program.practice` and crop | `engine/ecosystem-markets.ts:107-118` | source-verified |
| Required actions | `nutrient_management -> ['fertilize']` | `catalog/ecosystem-markets.ts:20-26` | source-verified |
| Evidence kind | `measurement: soil_test -> soil_test` | `engine/ecosystem-markets.ts:323-329` | source-verified |

## Trace
The row loads from the bundled JSON through the validated parser. Both enrollment tools and the verify tool resolve the program by id from the catalog, so a caller cannot pass a counterfeit program object through the public surface. `ecosystemPracticeEligible` then enforces the exact practice and an eligible crop.

The helper itself trusts its `program` argument (no id comparison); that is safe only because the callers resolve from the catalog first.

## Gate classification
- Exposed: **pass** (row loads; wrong practice is rejected).
- Caveat: id binding is in the tools, not the helper (Low).
