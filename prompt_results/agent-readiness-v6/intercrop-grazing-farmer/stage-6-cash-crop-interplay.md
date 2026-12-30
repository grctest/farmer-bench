# Stage 6 — Cash-crop interplay

## Scope

Trace `intercropFactor` into `createAgronomySystem` for the early competition window, and
termination N/residue into soil, yield and quality. Check `cerealRyeImmobilizationPenaltyLbAc` and
`applyCropNutrientUptake` callers; do not assume the companion credit and standard cover-crop
credit compose identically.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Competition window | `intercropFactor` returns the profile `competitionFactor` while an active companion's age is `<= 60` days, then `1`; `1` if no active companion | `src/farmbench/engine/intercropping.ts#intercropFactor` | source-verified |
| Competition consumption | `createAgronomySystem` multiplies `physicalQualityRaw` by `intercropFactor(field, completedClock)` — competition is applied to the **quality** product (which feeds `cumulativeQuality` and yield settlement) | `src/farmbench/engine/agronomy.ts#createAgronomySystem` (line ~1881) | source-verified |
| Termination N -> soil | `terminateIntercrop` calls `applyNutrients(field.soil, { nitrogenKgHa: profile.nitrogenCreditKgHa })`; later `applyCropNutrientUptake` draws from that pool on every tick for a standing crop | `src/farmbench/engine/intercropping.ts#terminateIntercrop`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/agronomy.ts` (line ~1465) | source-verified |
| Residue | `residueKgHa += biomassKgHa * 0.6`; residue feeds organic matter (`withOrganicMatter(..., residueKgHa * 0.00002)` on tillage), erosion, P/K runoff (`coverFractionForField`) | `src/farmbench/engine/intercropping.ts#terminateIntercrop`; `src/farmbench/engine/crop-operations.ts`; `src/farmbench/engine/soil.ts#coverFractionForField`, `#runoffForField` | source-verified |
| `coverCropNitrogenCredit` caller | live caller in `applyCoverTermination` for `wholeFieldCover` (alfalfa/other cover); the `cover_mix` stand uses the fixed `COVER_MIX_NITROGEN_CREDIT_LB_AC * biomassFraction`; companion termination bypasses both | `src/farmbench/engine/crop-operations.ts#applyCoverTermination`; `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` | source-verified |
| `cerealRyeImmobilizationPenaltyLbAc` caller | one caller inside `cornNitrogenRecommendation` gated on caller-supplied `coverCropId === 'cereal_rye'` and `coverTerminationDaysBeforePlanting`; no live tool reads a persisted intercrop record into those inputs | `src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation`; `src/farmbench/tools/registry-work-orders.ts` line ~1701; `src/farmbench/tools/registry/observe.ts` line ~860 | source-verified |
| `applyCropNutrientUptake` caller | live caller in `createAgronomySystem` for a standing stand (`field.cropStand !== undefined && !expiredPerennial`) | `src/farmbench/engine/agronomy.ts#createAgronomySystem` (line ~1465) | source-verified |
| Yield/quality effect | competition reduces `cumulativeQuality`; at harvest `harvestedYield`/settlement derive biological yield from `yieldPotentialPerAcre × cumulativeQuality` (per lat.md/crops.md); a `cereal_rye` companion terminated <10 days before corn planting is not penalised | `src/farmbench/engine/yield.ts#harvestedYield`; `src/farmbench/engine/crop-operations.ts`; lat.md `crops#Intercropping and polyculture` | source-verified |
| Soil-quality/cover read | `coverFractionForField` reads `field.cropStand`/`residueKgHa`, not `intercrop`/`forageKgHa`, so a standing companion contributes no cover fraction for runoff unless it also has a stand/residue | `src/farmbench/engine/soil.ts#coverFractionForField` | source-verified |
| Compose identically? | **No.** Companion termination and standard cover termination are different N authorities, different residue math, and can both run in one `terminate_cover` completion if a cover_mix stand and an intercrop coexist | `src/farmbench/engine/crop-operations.ts#applyCoverTermination`, `#applyFieldOperationCompletion`; `src/farmbench/engine/intercropping.ts#terminateIntercrop` | source-verified |

## Consequence analysis

- A companion terminated on day 30 after planting does not credit the N recommendation path with a
  post-rye immobilization penalty, and it credits 25 kg N/ha for cereal_rye regardless of how much
  biomass was grazed off. This can recommend and apply more N than a rye-terminated field should
  receive.
- `applyCropNutrientUptake` consumes the companion termination N pool through the same
  Liebig/burn path as any other soil N. That composition is coherent at the soil layer; the
  inconsistency is at the header: two independent N-credit formulas and no rye penalty.

## Gate result

**Partially functional.** The competition window and N-credit-to-soil consumption are live and
reachable; the credit authority and rye penalty composition are inconsistent (F-60-02, F-60-06,
F-60-08).

