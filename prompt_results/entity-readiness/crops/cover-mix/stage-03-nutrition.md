# Stage 3 — Nutrition: good and bad

**Stage question:** Does the 38 lb/ac N credit reach the following crop's soil pool from real biomass, is P/K uptake applied without inventing an N bill, and are denitrification/setbacks handled?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| N credit helper | `src/farmbench/engine/soil.ts:942` (`coverCropNitrogenCredit`) | source-verified | confirmed |
| Crop-termination N uses biomass fraction | `src/farmbench/engine/crop-operations.ts:1426-1430` (`COVER_MIX_NITROGEN_CREDIT_LB_AC * biomassFraction`) | source-verified | confirmed |
| Intercrop termination N is flat | `src/farmbench/engine/intercropping.ts:72-78` (`nitrogenCreditKgHa:43`), applied `:456` | source-verified | **not biomass-scaled** |
| P/K uptake | `src/farmbench/engine/crop-nutrients.ts:192` (`applyCropNutrientUptake`) | source-verified | confirmed |
| Beta uptake | `src/farmbench/engine/nutrient-demand.ts:617` (`cumulativeBetaUptake`) | source-verified | confirmed |
| Denitrification loss | `src/farmbench/engine/soil.ts` `dailyDenitrificationLossKgHa` | source-verified | confirmed |
| Residue-fate N helper is advisory | `soil.ts:960-970` (doc says "no termination caller threads fate yet") | source-verified | **advisory only** |

## Full trace

Termination → `applyCoverTermination` (`crop-operations.ts:1327`) or `terminateIntercrop` (`intercropping.ts:432`) → `applyNutrients(soil,{nitrogenKgHa})` → soil N pool → next crop `cumulativeBetaUptake` → nutrient mass balance invariant.

## Source-verified specifics

- The crop/stand termination path scales the 38 lb/ac by `biomassFraction = biomassKgHa / COVER_MIX_FULL_BIOMASS_KG_HA`, so a thin stand banks less.
- The intercrop termination path banks a flat 43 kg/ha regardless of biomass.

## Gaps

- `residueFateNitrogenCreditKgHa` and `residueFateCreditForBiomass` exist but no termination caller threads residue fate, so "removing residue forfeits the N credit" is advisory only.
- Two termination paths disagree on N (biomass-scaled vs flat). See CM-SEAM-H1/CM-BIOMASS-M1.
- No runtime probe.
