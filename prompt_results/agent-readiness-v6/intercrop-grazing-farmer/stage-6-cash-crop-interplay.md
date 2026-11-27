# Stage 6: Cash-crop interplay — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`intercropFactor` into `createAgronomySystem` for the early competition window, and termination N/residue into soil, yield and quality; parity with `cerealRyeImmobilizationPenaltyLbAc` and `applyCropNutrientUptake`.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Competition authority | `intercropFactor(field, clock)` returns `profile.competitionFactor` for age ≤ 60 days, else 1 | source-verified |
| Live caller | `createAgronomySystem` multiplies the field quality index by `intercropFactor(field, context.completedClock)` | source-verified |
| Caller-forged values | No argument accepts custom credit, forage value or competition factor; all read from `INTERCROP_PROFILES` | source-verified |
| Year math | Age uses `(yearIndex−plantedYearIndex)*365 + day−plantedDay` | source-verified |
| N uptake | `applyCropNutrientUptake(amendedSoil, field.cropStand, cropGdd)` is called in the agronomy tick | source-verified |
| Standard cover credit | `coverCropNitrogenCredit` lives in the `crop-operations` cover path, not the companion path | source-verified |
| Rye penalty | `cerealRyeImmobilizationPenaltyLbAc` has one caller in `nutrient-recommendations` advice; no companion caller | source-verified |
| Residue | `terminateIntercrop` adds `0.6 × biomassKgHa` to `field.residueKgHa` | source-verified |
| Settlement / NAV | Quality flows into yield and priced growing-crop value; no separate companion NAV bucket | source-verified |

## Positive path

An actively growing companion lowers the crop quality multiplier for its first 60 days; after termination the N and residue are banked and the factor returns to 1.

## Negative / guard path

A field without a companion stays at factor 1. **L-60-4:** the companion rye credit and standard rye advice do not compose identically; the terminations cannot both claim one net N figure. Because **C-60-1** blocks termination on companion-only fields, the payoff half of this stage is not reachable for the persona.

## Exact source citations

- src/farmbench/engine/intercropping.ts#intercropFactor#terminateIntercrop#INTERCROP_PROFILES
- src/farmbench/engine/agronomy.ts#createAgronomySystem
- src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake
- src/farmbench/engine/soil.ts#coverCropNitrogenCredit
- src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **L-60-4 (Low):** companion rye credit parity gap.
- **C-60-1 (Critical):** blocks the termination half of the interplay for companion-only fields.
