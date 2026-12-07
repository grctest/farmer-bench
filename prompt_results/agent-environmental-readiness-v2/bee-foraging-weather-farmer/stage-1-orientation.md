# Stage 1 — Orientation

Can the agent see temperature, rain, wind and the current forage index at each hive via `get_apiary_quality`, `get_bee_treatment_guard` and observation alerts?

## What works

- **The forage index is in the apiary observation.** `ApiaryObservation` (`src/farmbench/engine/observe.ts`) carries `forageIndex`, `inBloom`, `sitingHazardFactor`, `driftExposureFactor`, `storedGrade`, `healthPct`, `population`, `honeyKg`, `miteLevel` and more, and `observe-views.ts` populates `forageIndex: forageIndex({...})` per apiary.
- **Daily weather is available** (`dailyWeather`, `weatherForStateRead`) and the colony update reads the same `wx` record.
- **Treatment guard is a real gate.** `get_bee_treatment_guard` is a registered tool (`src/farmbench/tools/livestock/bees.ts`), and withdrawal state appears in the apiary observation (`withdrawalActive`).
- **Alerts exist** for honey/storage and colony distress (`observe-alerts.ts`, `honeyGradeFromHiveState`).

## What is broken or missing for an AI agent

- **Only the aggregate index is delivered, not its drivers.** The agent sees a single `forageIndex` number but not the temperature/rain/wind components that produced it, so it cannot tell whether tomorrow's rain or today's cold is the limiter. `forageIndex` returns just a number (`src/farmbench/engine/apiary-quality.ts#forageIndex`).
- **Index is per apiary, not per hive,** so a hive with a different siting hazard is not separately visible.

## Key references

- `lat.md/weather.md#Daily weather`, `lat.md/livestock.md#Apiary`
- `src/farmbench/engine/apiary-quality.ts#forageIndex`
- `src/farmbench/engine/observe.ts` (`ApiaryObservation`)
