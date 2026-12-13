# Stage 6 - Soil interaction

Goal: `get_field_status` and `get_soil_report`/`get_soil_status` before planting; trace `soilClassYieldMultiplier`, `limeStalenessYieldFactor`, `compactionUplift`, `compactionYieldFactor` and `stoneDamageProbability` into establishment, cost, quality and yield; keep the fixed class ceiling separate from pH sufficiency.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Class ceiling | `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT` (catalog-loaded with a provisional fallback) and `#soilClassYieldMultiplier`; applied in `src/farmbench/engine/yield.ts#yieldPotential` through the planting path (`crop-completion.ts:1035-1047`) | source-verified |
| pH sufficiency separate | `src/farmbench/engine/soil.ts#phQualityFactor` is a different multiplier; the docs state liming cannot lift a class-B ceiling (`enterprise-economics.md#Varieties and soil grading`) | source-verified |
| Compaction uplift | `soil-grading.ts#compactionUplift` capped at 0.25, above 0.85 WFPS, halved on a traffic lane | source-verified |
| Compaction yield | `soil-grading.ts#compactionYieldFactor` floors at 0.75 | source-verified |
| Lime staleness | `soil-grading.ts#LIME_STALE_SEASONS` 3 (1,095 days) vs within-horizon `LIME_STALE_DAYS_WITHIN_HORIZON`; `#limeStalenessYieldFactor` loses 3% | source-verified |
| Stone damage | `soil-grading.ts#stoneDamageProbability` prices damage by load and crop sensitivity | source-verified |
| Soil memory | `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` for legacy carryover | source-verified |
| Combined quality fold | `soil-grading.ts#soilGradingQualityFactor` = class ceiling × compaction × stone × rooting depth × lime status | source-verified |
| Ranking consumes only class | `get_variety_ranking` applies `soilClassYieldMultiplier` only (`observe.ts:1640-1646`) - F-VS-01 | source-verified |
| Advisory-only symbols | `LIME_STALE_SEASONS` cannot mature in a 365-day run; the within-horizon window is the live one (`soil-grading.ts#limeStaleStatus` reports `paybackBeyondHorizon`) | source-verified |

## Trace

Field soil state -> `soilGradingQualityFactor` (class, compaction, stone, lime) and `phQualityFactor` (pH) -> `yieldPotential` at planting -> stand `yieldPotentialPerAcre` -> harvest settlement; compaction also raises cost through `compactionUplift`. The variety ranking sees only the class component, so an agent must apply the rest itself from `get_field_status`.

## Verdict

Functional (source-verified). The soil effects settle; the ranking's partial use is filed under F-VS-01.
