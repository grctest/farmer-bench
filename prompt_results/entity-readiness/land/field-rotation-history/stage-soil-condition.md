# Stages 4–5: Soil state/quality and field condition/trafficability

## Stage 4: Soil state and quality

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Create soil | `soil.ts:191` `createSoil` | source-verified |
| N baselines | `soil.ts:103` `SOIL_NITROGEN_BASELINES` | source-verified |
| pH quality | `soil.ts:737` `phQualityFactor` | source-verified |
| Nutrient sufficiency | `soil.ts:798` `nutrientSufficiency` | source-verified |
| Lime | `soil.ts:719` `applyLime` | source-verified |
| Mass balance | `soil.ts:1001-1015` `nutrientMassBalance` overloads | source-verified |
| NAV per acre | `scoring.ts:252` `SOIL_QUALITY_CENTS_PER_ACRE = 8_000` | source-verified |
| NAV write-down | `scoring.ts:400-421` clamp 0.5–1.1 with compaction/deep/stone, `acres * 8_000 * (factor-1)` | source-verified |
| Published unit | `scoring.ts:865` `soilCentsPerAcre` | source-verified |

Soil quality is a live NAV adjustment: `computeNav` folds sufficiency ratios,
compaction, deep compaction and stone into `soilQualityFactor`, clamps to
0.5–1.1, and adds `acres * 8_000 * (factor - 1)` cents (`scoring.ts:419-421`).

Stage 4 verdict: **fully functional** for NAV; biological-yield linkage of
nutrients is via `nutrientSufficiency` consumed in agronomy (stage 6 trace).

## Stage 5: Field condition and trafficability

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Threshold | `soil.ts:402` `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` | source-verified |
| Trafficable | `soil.ts:677` `isTrafficable` | source-verified |
| Reason | `soil.ts:464` `soilTrafficabilityReason` | source-verified |
| Water stress | `soil.ts:667` `waterStress` | source-verified |
| Flux update | `soil.ts:518` `updateSoilWithFlux` | source-verified |
| Erosion | `soil.ts:1232` `erosionLossKgHaPerYear` | source-verified |
| P/K runoff | `soil.ts:1420` `phosphorusPotassiumRunoffKgHa` | source-verified |
| Gates before work | `hire-contractor.ts:310` `!isTrafficable`, `coop-system.ts:866,1096`, `agronomy.ts:1403` | source-verified |

Trafficability is read before work is committed in several paths. Whether it is
published for every field in `get_field_status` was not exhaustively traced;
treated as not fully verified.

Stage 5 verdict: **partially functional** — trafficability gates are live, but
complete status publication is not established from source in this pass.
