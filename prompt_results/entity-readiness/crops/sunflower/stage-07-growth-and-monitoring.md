# Stage 07 - Growth and monitoring (sunflower)

**Stage question:** Does the stand advance on the 1,200-GDD requirement with a 38 C ceiling, is vernalization irrelevant, is `dailyQualityProduct` stage-gated, and does `get_field_status` publish population, stage, predicted flowering, pollination, water/N stress and the next enabling tool?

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
| `createCropStand` | `src/farmbench/engine/phenology.ts:374` | source-verified | live at planting |
| `stageForGdd` | `src/farmbench/engine/phenology.ts:465` | source-verified | present |
| `stageForStandGdd` (current stage authority) | `src/farmbench/engine/phenology.ts` | source-verified | present |
| `advanceCropStandTick` | `src/farmbench/engine/phenology.ts:616`; callers `crop-completion.ts:1821`, `crop-zones.ts:685`, `phenology.ts:579`, `:1190` | source-verified | live |
| `advanceStandDayWithClimate` | `src/farmbench/engine/phenology.ts:1129` | source-verified | whole-field wrapper |
| `effectiveGddForDay` | `src/farmbench/engine/phenology.ts:1064` | source-verified | live |
| `photoperiodFactor` | `src/farmbench/engine/phenology.ts:1011` | source-verified | sunflower is day-neutral-ish; no vernalization |
| Vernalization basis false | `src/farmbench/catalog/data/crops/sunflower.json:9` (`vernalization_included: false`) | source-verified | irrelevant as required |
| `dailyQualityProduct` | `src/farmbench/engine/phenology.ts:740` | source-verified | stage-gated |
| Zone advance call omits quality | `src/farmbench/engine/agronomy.ts:2103-2110` -> `advanceZoneTick` defaults every quality input to 1 (`src/farmbench/engine/crop-zones.ts:671-690`) | source-verified | reduced model |
| `get_field_status` publishes stand details | `src/farmbench/tools/registry/observability.ts:460-462`, stress/pollination at `:749-788`, `:893` | source-verified | present |

## End-to-end trace

`runTick` -> agronomy -> `advanceStandDayWithClimate` (whole-field) or `advanceAllZones` -> `advanceCropStandTick` -> GDD accrual (`gddForDay` with upper 38) -> `stageForStandGdd` -> `dailyQualityProduct` -> `cumulativeQuality` -> `get_field_status`.

## Source-verified specifics

- `advanceCropStandTick` validates `pollinationFactor` inside 0.85..1.15 (`phenology.ts:871-892`), which matches the bees factor range for an fs25_boosted crop (0.925..1.075).
- Flowering is the stage where pollination is computed, so the pollinator decision is timed to the stage that matters.
- `get_field_status` publishes the realized pollination factor, hive need and shortfall (`observability.ts:749-788`), so an unmet pollination opportunity is observable.

## Gaps

- The zoned advance call supplies no `quality`, so a zoned sunflower stand accumulates GDD with neutral daily quality (water, N, heat and pollination stress all 1) in that call. This is part of the shared zoned-path finding (SUF-01).
