# Stage 6: Cash-crop interplay — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`intercropFactor` into `createAgronomySystem` for the early competition window; termination N/residue into soil, yield and quality; `cerealRyeImmobilizationPenaltyLbAc` and `applyCropNutrientUptake` callers; companion credit versus standard cover-crop credit composition.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No dedicated tool; companion effects are read through `get_intercrop_status`/`get_field_status` | source-verified |
| Provider schema / fallback / aliases | Read-only | source-verified |
| Dispatcher validation | Read-only | source-verified |
| Handler | `get_intercrop_status` publishes `qualityFactor: intercropFactor(field, clock)` | source-verified |
| Engine mutation | `createAgronomySystem` multiplies `physicalQualityRaw` by `intercropFactor(field, clock)`; termination adds N via `applyNutrients` and residue; `applyCropNutrientUptake` consumes persisted soil N on live crop stands | source-verified |
| Scheduler / Night caller | Night agronomy pass applies competition for age ≤ 60 days, then neutral | source-verified |
| Persisted state / invariants | Companion age from year-aware timestamps; soil pools persist | source-verified |
| Observation / alert | Companion `qualityFactor` is observable; no readout of the standard-cover comparison | source-verified |
| Ledger / NAV / scoring | Competition and N/residue change yield/grade and therefore sale/NAV | source-verified |

## Positive path

A companion competes only while young, then termination banks its profile N credit and residue, lifting the following cash crop's soil pool.

## Negative / guard path

`cerealRyeImmobilizationPenaltyLbAc` is live only in `nutrient-recommendations.ts`, and `coverCropNitrogenCredit` is consumed by the standard cover termination path in `crop-operations.ts`; neither composes with the companion path, so companion rye N differs from standard rye cover advice (L-60-4).

## Exact source citations

- src/farmbench/engine/intercropping.ts#intercropFactor#INTERCROP_PROFILES
- src/farmbench/engine/agronomy.ts#createAgronomySystem
- src/farmbench/engine/soil.ts#coverCropNitrogenCredit
- src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc
- src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake
- src/farmbench/engine/crop-operations.ts

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **L-60-4 (Low)** — companion and standard cover credits do not compose.
