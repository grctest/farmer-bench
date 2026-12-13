# Stage 6 - Cash-crop interplay

Goal: trace `intercropFactor` into `createAgronomySystem` for the early competition window, and termination N/residue into soil, yield and quality; check `cerealRyeImmobilizationPenaltyLbAc` and `applyCropNutrientUptake` callers; do not assume the companion credit and standard cover-crop credit compose identically.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Competition window | `intercropFactor` (`src/farmbench/engine/intercropping.ts:496-514`) applies the profile factor only at age <= 60 and returns 1 after | source-verified |
| Agronomy caller | `src/farmbench/engine/agronomy.ts:1797` multiplies quality by `intercropFactor(field, completedClock)` | source-verified |
| Termination N | `applyNutrients` (`intercropping.ts:463-476`) through the shared nutrient flux invariant | source-verified |
| Termination residue | `residueKgHa += biomass * 0.6` (`:476-479`) | source-verified |
| Yield/quality | stand quality product and `src/farmbench/engine/yield.ts#yieldPotential` read the persisted stand/soil | source-verified |
| Companion N authority | `INTERCROP_PROFILES[].nitrogenCreditKgHa` (`:45-93`) | source-verified |
| Standard cover N authority | `src/farmbench/engine/soil.ts#coverCropNitrogenCredit(biomassKgHa, nitrogenConcentrationPct)` called by `src/farmbench/engine/crop-operations.ts:1480` on cover termination | source-verified |
| Rye immobilization | `src/farmbench/engine/nutrient-recommendations.ts:656` calls `cerealRyeImmobilizationPenaltyLbAc`; the companion termination path does not - F-60-02 | source-verified |
| Nutrient uptake | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` draws the cash crop's demand during growth; the companion's N credit enters the same soil pool | source-verified |
| Caller-forged credit | no tool argument supplies N credit or forage value; both come from the profile table (`tools/registry/intercropping.ts:32-39`, `:95-97`) | source-verified |

## Trace

Companion planted -> `intercropFactor` competes with the cash crop for 60 days -> grazed (stage 3) -> terminated -> profile N credit into soil + residue -> cash-crop uptake and yield read the same soil. The standard cover path instead computes N from biomass x concentration and feeds rye immobilization advice. The two credit authorities can disagree, and a cereal-rye companion termination is not grossed up for immobilization.

## Verdict

Functional with a credit-authority split (source-verified).
