# Stage 02 - Site and soil (sunflower)

**Stage question:** Do soil class, pH, trafficability, compaction, stones, rain/hail variation, mulch residue, the two-year rotation and the shared Sclerotinia pathogen reach the sunflower decision path, and is a hive option visible?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass (`get_field_status`, `get_soil_report`, plant/till tools) | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field yes; zone path uses its own multiplier) | source-verified |
| Effective | Partial (shared Sclerotinia and rotation penalty price quality; mulch credit reaches harvest) | source-verified |
| Observable & recoverable | Pass (status publishes pH/water/rotation) | source-verified |
| Settled & durable | Pass (quality feeds the stand and the lot) | source-verified |
| Repeatable & economical | N/A (site stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| `phQualityFactor` applied to nutrient quality | `src/farmbench/engine/soil.ts`; consumed `src/farmbench/engine/agronomy.ts` (`nutrientQuality: cropNutrients.nutrientQuality * phQualityFactor(...)`) | source-verified | wired |
| `isTrafficable` / `soilTrafficabilityReason` are the trafficability authority | `src/farmbench/engine/soil.ts` | source-verified | exported; consumed by field-work gates |
| Sunflower soil-class handling is a specialty id | `src/farmbench/catalog/crops.ts:223`; `src/farmbench/engine/soil-grading.ts:301`, `:362` (stone/bruise weight 2) | source-verified | present |
| Two-year rotation interval | `src/farmbench/engine/crop-quality.ts:1648` (`sunflower: 2`) | source-verified | present |
| Shared Sclerotinia host group with dry bean | `src/farmbench/engine/crop-quality.ts:1624-1630` | source-verified | present |
| Host-group pressure consumed by rotation quality | `src/farmbench/engine/crop-quality.ts:1685-1730`, `:672` (`factor *= 1 - 0.08 * rotationPathogenPressure(...)`) | source-verified | live caller |
| Rotation violation is priced free will, not a hard block | `src/farmbench/tools/registry-work-order-planting.ts:314-330` | source-verified | warning + inoculum |
| Mulch/no-till residue credit includes sunflower | `src/farmbench/engine/timing-curves.ts:1141-1150`; consumed `src/farmbench/engine/crop-completion.ts:977-997` | source-verified | live caller |
| Hive option visible in status | `src/farmbench/tools/registry/observability.ts:749-788` | source-verified | published |
| Zone path carries its own population/soil settlement | `src/farmbench/engine/crop-zone-commit.ts:275-380` | source-verified | separate model |

## End-to-end trace

`get_field_status` (soil pH, water, trafficability, rotation pressure) -> `plant_field` (rotation warning/inoculum, `plowRequiredNext`, stone load) -> `advanceCropStandTick`/agronomy (quality from pH, water, pest, management = `refinedRotationQualityFactor`) -> harvest (`MULCH_BONUS_CROPS` establishment bonus; Sclerotinia disease factor) -> lot grade/value.

## Source-verified specifics

- Preceding sunflower or dry bean raises pressure for the next Sclerotinia host through `ROTATION_PATHOGEN_HOST_GROUPS`, not just catalog text; the pressure is a real multiplier in `refinedRotationQualityFactor`.
- A favourable rotation returns the +2% legume-predecessor quality credit to sunflower (`rotationQualityCreditEligibleSuccessor('sunflower') === true` because only canola is excluded) - `src/farmbench/engine/crop-quality.ts:624-636`, `src/farmbench/engine/field-history.ts:61-72`.
- Sunflower is exempt from row-crop weed penalty (`rotationWeedPressure` only penalises corn) and is not a root crop for the 0.96 repeat factor.

## Gaps

- The zoned planting path is a separate settlement surface (`crop-zone-commit.ts`), so site-specific factors that live only in `applyCropWorkOrderCompletion` do not all reach a zoned stand. This is the shared zoned-path finding (SUF-01/SUF-02).
