# Stage 02 - Site and soil (canola)

**Stage question:** Do soil class, pH, trafficability, compaction, stones, rain/hail variation reach the canola decision path, is the two-year rotation enforced, and - critically - does a preceding soybean/alfalfa/cover mix **fail** to grant canola the legume N credit or +2% rotation quality?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field yes; zone path separate) | source-verified |
| Effective | Pass (legume exclusion is live, not cosmetic) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | N/A (site stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| `phQualityFactor` applied to nutrient quality | `src/farmbench/engine/soil.ts`; consumed in `src/farmbench/engine/agronomy.ts` | source-verified | wired |
| `isTrafficable` / `soilTrafficabilityReason` | `src/farmbench/engine/soil.ts` | source-verified | authority |
| Stone/bruise sensitivity weight 2 for canola | `src/farmbench/engine/soil-grading.ts:302-303`, `:363` | source-verified | present |
| Two-year rotation interval | `src/farmbench/engine/crop-quality.ts:1646` (`canola: 2`) | source-verified | present |
| Canola excluded from the legume +2% quality credit | `src/farmbench/engine/crop-quality.ts:624-636` (`LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS = new Set(['canola'])`) | source-verified | enforced |
| Same exclusion consumed by field-history quality | `src/farmbench/engine/field-history.ts:61-72` (`rotationQualityCreditEligibleSuccessor`) | source-verified | live caller |
| Legume N credit only for alfalfa/dry bean predecessors | `src/farmbench/engine/nutrient-recommendations.ts:261-270` | source-verified | canola gets none |
| Rotation pathogen pressure consumed | `src/farmbench/engine/crop-quality.ts:1685-1730`, `:672` | source-verified | live |
| Rotation violation is priced free will, not a hard block | `src/farmbench/tools/registry-work-order-planting.ts:314-330` | source-verified | warning + inoculum |
| Hive option visible in status | `src/farmbench/tools/registry/observability.ts:749-788` | source-verified | published |

## End-to-end trace

`get_field_status` (pH, water, trafficability, rotation pressure) -> `plant_field` (rotation warning/inoculum) -> agronomy `refinedRotationQualityFactor` (host-group pressure, canola-specific legume exclusion) -> harvest -> lot grade/value.

## Source-verified specifics

- The negative claim holds: after soybean, alfalfa or a cover mix, `legumePredecessorQualityCredit('canola')` returns 1 because `rotationQualityCreditEligibleSuccessor('canola')` is false (`field-history.ts:61-72`). Canola is the only crop in that ineligible set.
- `legumeNitrogenCreditLbAc` only credits alfalfa and dry bean predecessors generally, so canola receives no free N from following soybean.
- A preceding canola is charged same-crop/pathogen pressure through `ROTATION_INTERVAL_YEARS.canola = 2`.

## Gaps

- Zoned planting/ops settle through `crop-zone-commit.ts`, a narrower surface than `applyCropWorkOrderCompletion`; the legume-exclusion logic lives in quality history shared by both, but other site factors may differ. (Shared zoned-path finding CAN-01/CAN-02.)
