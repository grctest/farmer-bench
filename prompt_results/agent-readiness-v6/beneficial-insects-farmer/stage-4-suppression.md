# Stage 4: Suppression — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Active releases through pest-specific suppression, crop quality, agronomy ticks, harvest yield and settlement; non-target guilds must not be accidentally suppressed.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Pest-specific math | `beneficialSuppression(field, pestId, clock)` uses only releases whose profiles target that id | source-verified |
| Crop-aware math | `cropRelevantBeneficialSuppression` min-reduces over `cropRelevantPestIds(cropId)` and returns exactly 1 with no relevant guild / no release | source-verified |
| Optional narrowing | Same helper accepts `activePestIds` to narrow to pressure actually present | source-verified |
| Live settlement caller | `fieldPestSuppression` delegates to the crop-aware helper with three arguments (no `activePestIds`) | source-verified |
| Quality path | `fieldPestQuality` applies `withBeneficials` to reduce existing damage by the factor | source-verified |
| Agronomy caller | `createAgronomySystem` passes `fieldPestSuppression(field, cropId, clock)` into `fieldPestQuality` | source-verified |
| Strongest efficacy | Efficacy is maxed per pest and floored at `MIN_SUPPRESSION = 0.4` | source-verified |
| No-release neutrality | With no active release, factor is exactly 1 | source-verified |

## Positive path

A lady-beetle release on an aphid-pressured soybean field lowers the factor to 0.65 and improves quality-driven yield; a parasitic-wasp release covers corn rootworm.

## Negative / guard path

A release never suppresses a non-target guild (per-pest matching). **M-61-1:** production does not use the supported `activePestIds` narrowing, so the reported suppression can reflect a guild with no active pressure; actual quality gain is still proportional to real damage. The earlier catalog-wide minimum (H-61-1) is **closed**.

## Exact source citations

- src/farmbench/engine/beneficials.ts#beneficialSuppression#cropRelevantBeneficialSuppression#cropRelevantPestIds#MIN_SUPPRESSION
- src/farmbench/engine/agronomy.ts#fieldPestSuppression#fieldPestQuality#createAgronomySystem
- src/farmbench/engine/pests.ts#PEST_PROFILES

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-61-1 (Medium):** settlement omits active-pressure narrowing.
