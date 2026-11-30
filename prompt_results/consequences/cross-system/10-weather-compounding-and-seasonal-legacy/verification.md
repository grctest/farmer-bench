# Verification

No runtime was re-probed. No tests, lint, typecheck, `lat check`, full checks, or live providers were run. All claims below are source-derived from current checked-in source; prior `prompt_results/` reports were treated as historical leads only.

Run identity: seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for year-boundary/debt/legacy claims), no runtime probe, no tests/lint/typecheck/lat-check/providers.

## Source checks performed

- Read climate catalog, weather, field-weather, soil, water, pest, and perennial engines before consulting prior reports.
- Traced dailyWeather from seeded draw through settleFieldWeatherAndSoil into soil, pest, and observation paths.
- Confirmed compound campaigns schedule sequential steps against weakened state with no reset between steps.
- Confirmed frost parity assertion, swath geometry wiring, and compaction carryover versus projection id split.

## Symbols verified against live callers

- `src/farmbench/engine/weather.ts#dailyWeather`
- `src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule`
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
- `src/farmbench/engine/weather.ts#hailDamageForField`
- `src/farmbench/engine/weather.ts#frostHarvestGate`
- `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`
- `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`
- `src/farmbench/engine/soil.ts#updateSoilWithFlux`
- `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`
- `src/farmbench/engine/water-rights.ts#burstPipeOutcome`
- `src/farmbench/engine/pests.ts#advancePestPressure`
- `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`
- `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`
- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`
- `src/farmbench/engine/work-windows.ts#workWindowGate`

## Year-boundary and replay assertions

- Day 365 rollover performs no reset of soil water, compaction, runoff, tile and pipe repair records, pest pressure, rotation inoculum, perennial yield history, or herd condition; settleFieldWeatherAndSoil, advancePestPressure, computeNav, and assertStateInvariants read the same persisted legacy in the new year.
- A 730-day run keeps climateRegimeForYear sequencing coherent and replays deterministically from seed plus day.

## Explicitly unverified this pass

- Live dispatcher success of any recovery, replant, or claim call (no runtime probe authorized).
- Magnitude of emergent compounding versus an explicit amplifier (source structure read, not executed).
- COLD_DANGER_WINDCHILL_C band thresholds (prompt-cited; re-trace deferred this pass).
