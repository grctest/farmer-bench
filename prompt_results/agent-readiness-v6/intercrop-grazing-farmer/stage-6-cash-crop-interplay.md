# Stage 6: Cash-crop interplay — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`intercropFactor` into `createAgronomySystem` for the early competition window; termination N/residue into soil, yield and quality; `cerealRyeImmobilizationPenaltyLbAc` and `applyCropNutrientUptake` callers.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Companion quality factor is published in status/observation | source-verified |
| Reachable | Active companion seam gates the factor | source-verified |
| Executed | `fieldPestQuality`/`createAgronomySystem` consumes `intercropFactor` through the per-field quality index | source-verified |
| Effective | Competition applies only while `age <= 60`; post-termination N via `applyNutrients`; residue added | source-verified |
| Observable | `qualityFactor`, `nitrogenCreditKgHa` in status | source-verified |
| Settled | Yield/quality feed crop sale gates; no caller-supplied credit accepted | source-verified |
| Repeatable | Year-aware age math in `intercropFactor`/`coverTerminationReady` | source-verified |

## Positive path

Early competition depresses cash-crop quality for the first 60 days; after termination, N and residue enter soil and quality recovers.

## Negative / guard path

A field with no companion has factor exactly 1. **C-60-1** blocks reaching the termination payoff through the public tool. **L-60-4:** companion rye termination does not apply `cerealRyeImmobilizationPenaltyLbAc` while standard advice does.

## Exact source citations

- src/farmbench/engine/intercropping.ts#intercropFactor#INTERCROP_PROFILES#terminateIntercrop
- src/farmbench/engine/agronomy.ts#createAgronomySystem#fieldPestQuality
- src/farmbench/engine/soil.ts#coverCropNitrogenCredit; src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake
- src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific findings

- **C-60-1 (Critical):** termination payoff unreachable.
- **L-60-4 (Low):** companion vs standard cover credit mismatch.
