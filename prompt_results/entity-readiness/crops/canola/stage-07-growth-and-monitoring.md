# Stage 07 - Growth and monitoring (canola)

**Stage question:** Does the stand advance on the 1,100-GDD requirement with a 5 C base and 30 C ceiling, is vernalization correctly irrelevant for the spring type, is `dailyQualityProduct` stage-gated, and does `get_field_status` publish population, stage, predicted flowering, pollination, water/N stress and the next enabling tool?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field authority; zone advance omits quality) | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | N/A (growth stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| `createCropStand` | `src/farmbench/engine/phenology.ts:374` | source-verified | live |
| `stageForGdd` | `src/farmbench/engine/phenology.ts:465` | source-verified | present |
| `advanceCropStandTick` | `src/farmbench/engine/phenology.ts:616`; callers `crop-completion.ts:1821`, `crop-zones.ts:685` | source-verified | live |
| `advanceStandDayWithClimate` | `src/farmbench/engine/phenology.ts:1129` | source-verified | whole-field wrapper |
| `effectiveGddForDay` | `src/farmbench/engine/phenology.ts:1064` | source-verified | live |
| `photoperiodFactor` | `src/farmbench/engine/phenology.ts:1011` | source-verified | present |
| No vernalization for spring type | `src/farmbench/catalog/data/crops/canola.json:9` | source-verified | correct |
| `dailyQualityProduct` | `src/farmbench/engine/phenology.ts:740` | source-verified | stage-gated |
| Zone advance call omits quality | `src/farmbench/engine/agronomy.ts:2103-2110` -> `crop-zones.ts:671-690` defaults quality to 1 | source-verified | reduced |
| `get_field_status` publishes stand details | `src/farmbench/tools/registry/observability.ts:460-462`, `:749-788` | source-verified | present |

## End-to-end trace

`runTick` -> agronomy -> `advanceStandDayWithClimate` (whole-field) or `advanceAllZones` -> `advanceCropStandTick` -> GDD (base 5, upper 30) -> `stageForStandGdd` -> `dailyQualityProduct` -> `cumulativeQuality` -> `get_field_status`.

## Source-verified specifics

- Because the spring type has no vernalization, `vernalizationProgress` stays irrelevant; the crop advances on GDD alone.
- `advanceCropStandTick` validates the pollination factor into quality history at flowering, so the pollination decision is observable.

## Gaps

- Zoned stands advance with neutral quality in the `advanceAllZones` call (`agronomy.ts:2103-2110`), part of CAN-01.
