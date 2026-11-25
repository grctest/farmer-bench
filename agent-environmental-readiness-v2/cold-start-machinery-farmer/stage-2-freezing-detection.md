# Stage 2 — Freezing detection

Question: is the cold season actually detected and signalled in time?

## Design intent

`lat.md/machinery-labor.md` and `lat.md/season-workflows.md`: freezing-season work windows affect scheduling. The prior audit found a calendar-only, temperature-blind predicate.

## What works

- `src/farmbench/engine/machinery.ts#isFreezingSeason` (`:920-925`) now accepts an optional temperature: when a finite `temperatureC` is supplied it returns `temperatureC < FROZEN_WORK_TEMPERATURE_C` (2 °C, `:77`); the `day <= 45 || day >= 330` band remains only as a planning prior when no reading exists.
- Live callers pass temperature: `machinery-system.ts:180` (`workWeatherContext`, which prefers `field.soil.temperatureC` and falls back to `weatherForRunDay`, `:96-124`), `:878` (fuel-gelling notice), `:1076` (cold-soak), and `tools/registry/machinery.ts:204` (status).
- `daysUntilFreezingSeason` (`:927-931`) gives the agent a calendar countdown, used by `lay_up_machine` result data (`machinery-logistics.ts:805`).

## What is broken / missing

- The countdown is **calendar-based** while enforcement is **temperature-based**: a warm December day is not a freeze (`isFreezingSeason` returns false with a reading) but the tool still reports `daysUntilFreeze: 0`. An agent relying on the deadline may store too early or too late relative to actual cold.
- `workWeatherContext` uses `soil.temperatureC` when finite; if soil temperature is stale/warm while air is below freezing, the freeze verdict can lag the weather signal the agent sees in `buildObservation.weather`.

## How to fix

- Compute `daysUntilFreezingSeason` from the seeded weather forecast (first day whose mean temp < 2 °C) rather than the fixed day band, and publish that in `lay_up_machine`/`get_machinery_status`.
- Prefer air temperature for cold-start decisions; keep soil temperature for trafficability only.
