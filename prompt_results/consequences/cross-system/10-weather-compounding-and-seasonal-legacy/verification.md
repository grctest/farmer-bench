# Verification - weather compounding and seasonal legacy

## Source-derived checks performed
- Confirmed `liveHazardTriggersEnabledFor` at `src/farmbench/engine/run-config.ts:310` and its consumers at `src/farmbench/engine/events.ts:771-826`.
- Confirmed `assertFrostHarvestGateParity` at `src/farmbench/engine/weather.ts:1528` and its call from `src/farmbench/engine/water-operations.ts:802`.
- Read `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` and `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`.
- Read `src/farmbench/engine/soil.ts#updateSoilWithFlux` anchors (function at line 521) and `#isTrafficable` (681).
- Read `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` (1440-1505).
- Read `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (560-679), which prices persisted `deepCompaction`.
- Verified compound campaign symbols are cited by `lat.md/weather.md` (`COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule`, `activeCompoundDisasters`).

## Replay / year-boundary assertions
- Weather is a pure seeded function; a replay reproduces the same day.
- Soil/water/pest/perennial legacy lives in canonical state and survives rollover.
- Deep compaction's documented 0.9/year carry is disclosed but not settled (cross-reference F-01-01/F-06-01).

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or provider were run.
- No compound campaign or 730-day continuation was executed; all weather-legacy verdicts are source-derived.
