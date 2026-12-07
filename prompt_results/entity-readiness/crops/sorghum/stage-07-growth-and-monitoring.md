# Stage 7 – Growth and monitoring

**Stage question:** Does the stand advance planted → emergence → vegetative → boot → flowering → grain fill → mature at 1,300 GDD with a 38 °C ceiling, is vernalization irrelevant, is quality stage-gated, and does `get_field_status` publish population, stage, predicted flowering and stress?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – status tool exposed | source-verified |
| Reachable | Pass – read-only | source-verified |
| Executed | Pass – daily tick advances stand | source-verified |
| Effective | Pass – stage gates quality and harvest | source-verified |
| Observable & recoverable | Pass – stage/population/stress published | source-verified |
| Settled & durable | Pass – stand persists | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| `createCropStand` | `phenology.ts` | SV | present |
| `stageForGdd` / `stageForStandGdd` | `phenology.ts:465`, `phenology.ts` current authority | SV | live |
| `advanceStandDayWithClimate` | `phenology.ts` | SV | live |
| `effectiveGddForDay` (solar modifier) | `phenology.ts:1064` | SV | live |
| `photoperiodFactor` | `phenology.ts:1034` (`daylightResponseFactor`), `observe-views.ts:1963` | SV | live |
| Vernalization not required | `sorghum.json:9` (`vernalization_included: false`) | SV | irrelevant |
| `dailyQualityProduct` stage-gated | `phenology.ts:701,967` | SV | live |
| Status publishes stand facts | `tools/registry/observability.ts:460+` (`get_field_status`) | SV | live |

## Trace

`runTick` (`tick.ts:87`) → weather/day GDD → `advanceStandDayWithClimate` → `stageForStandGdd` → `dailyQualityProduct` → quality/health accumulation → `buildObservation` → `get_field_status` view (population, stage, predicted flowering, water/N stress, next enabling tool).

## Source-verified specifics

- `sorghum.json:9` sets `vernalization_included: false`, so `VERNALIZATION_REQUIRED_CHILLING_HOURS` does not bind sorghum.

## Gaps

- I did not run a stand to maturity; stage progression is source-read.
