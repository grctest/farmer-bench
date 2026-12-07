# Stage 3 — Nutrition: good and bad

**Stage question:** With N credit and N reference both null, does the benchmark avoid inventing an N bill for alfalfa while still moving P/K into the stand and debiting removal at each cut?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass (nutrient flux invariant) | source-verified |
| Repeatable & economical | n/a | — |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Null N credit/reference preserved | `src/farmbench/catalog/data/crops/alfalfa.json`; published at `src/farmbench/tools/registry/observability.ts:1764-1765` | source-verified | confirmed |
| P/K uptake applied to stand | `src/farmbench/engine/crop-nutrients.ts:192` (`applyCropNutrientUptake`) | source-verified | confirmed |
| Beta uptake shape | `src/farmbench/engine/nutrient-demand.ts:617` (`cumulativeBetaUptake`), `:683` (`betaUptakePeak`) | source-verified | confirmed |
| pH factor in nutrient demand | `src/farmbench/engine/nutrient-demand.ts:760` (`phQuality`) | source-verified | confirmed |
| Denitrification loss live | `src/farmbench/engine/soil.ts` (`denitrificationLossKgHa`), `dailyDenitrificationLossKgHa` | source-verified | confirmed |
| Alfalfa N credit for a *following* crop is a recommendation input, not a credit to alfalfa | `lat.md/nutrient-herd-detail.md:25` (`ALFALFA_NITROGEN_CREDIT_BANDS`) | source-verified | confirmed |
| Manure setbacks | `src/farmbench/engine/manure-application.ts` | source-verified | confirmed (not exhaustively traced) |

## Full trace

`plant_crop`/`fertilise_field` → fertilizer work order (`registry-work-order-planting.ts`) → `applyCropNutrientUptake` per stand day (`crop-nutrients.ts:192`) → `cumulativeBetaUptake` demand curve (`nutrient-demand.ts:617`) → soil nutrient pool → `settleCropNutrientsAtHarvest` at each cut → nutrient mass-balance invariant (`nutrientMassBalance`).

## Source-verified specifics

- Because the catalog N fields are null, alfalfa is not handed a soybean-style N credit at planting and no N bill is fabricated for the plant. The alfalfa N credit that exists (`ALFALFA_NITROGEN_CREDIT_BANDS`) belongs to the *following* corn recommendation, which is correct agronomy.
- P/K removal is settled through the same uptake/settlement functions used by other crops, so a multi-cut stand removes nutrients per cut.

## Gaps

- "Good practice" (lime to pH, P/K maintenance) is only partially observable: lime and P/K orders exist, but the audit did not prove the yield response of lime on an acidic alfalfa stand end to end.
- No runtime probe of `settleCropNutrientsAtHarvest` across four cuts.
