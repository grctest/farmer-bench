# Stage 2 — Weather factor

**Verdict: Real and seeded, but it bypasses the climate-regime authority used everywhere else.**

## Design intent

`lat.md/weather.md#Climate regimes` says `weatherForRunDay` is the catalog-aware regime authority and agronomy consumes the persisted regime; `lat.md/weather.md#Daily weather` defines raw `dailyWeather`.

## What works

- [source-verified] `transplantWeatherFactor(seed, day)` (`transplants.ts:198-203`) reads `dailyWeather(seed, day)` and returns 0.9 when `tMinC <= 0`, 0.95 when `tMinC <= 5`, else 1.
- [runtime-probed] A 3 °C night returns **0.95**; a sub-zero night returns 0.9; a warm night returns 1. The factor is non-neutral and seed-derived.
- [source-verified] The factor is bounded and deterministic — no caller-supplied bonus can override it.

## What is broken or missing for the agent

- [source-verified] It calls `dailyWeather(seed, day)` instead of `weatherForRunDay({ seed, climate, yearIndex, day, climateCatalog })` (`weather.ts:1611-1635`), so a `drought`/`cool`/`heat` regime that shifts the night temperature for the rest of the season is invisible at hand-off (T-01).
- [source-verified] `useTransplantBatch` receives `seed` via tool context (`tools/registry/crop-animal-expansion.ts:817`), so the factor is keyed to the run seed but not to the run's climate state (T-01).

## How to fix

- Change `transplantWeatherFactor` to accept the `FarmState` (or a `DailyWeather`) and call `weatherForRunDay` with `state.climate`/`clock.yearIndex`; thread the same helper into `plant_transplants` (T-01).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: transplantWeatherFactor (:206) is applied but regime-blind (High). Open lens-level caveats: High transplantWeatherFactor is regime-blind (see findings-and-fixes.md).
