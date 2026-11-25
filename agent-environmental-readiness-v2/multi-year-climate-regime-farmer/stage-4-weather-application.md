# Stage 4 — Weather application (multi-year-climate-regime farmer)

**Stage question:** does the regime actually shift daily temperature and rainfall through the whole season?

Verdict: **Functional and unified.** `weatherForRunDay` is the single fold used across the engine, and it applies a persisted regime to every day's tMin/tMax/precip/solar/wind.

## What works

- `weatherForRunDay` (`src/farmbench/engine/weather.ts#weatherForRunDay:1465-1502`) composes `dailyWeather` with either `applyClimateRegime` (fallback when no persisted regime, `:1476-1484`) or `applyClimateRegimeState` (persisted regime wins, `:1485-1489`). The persisted path merges `REGIME_SOLAR_WIND[kind]` (`:1504-1517`) so solar and wind are shifted too.
- `applyClimateRegimeState` (`weather.ts:1401-1455`) scales temperature by `appliedDelta = tempDelta * severity`, precipitation by `1+(mult-1)*severity`, solar/wind similarly, and recomputes RH from shifted tMin/tMax/precip (`:1446-1453`). `applyClimateRegime` (`weather.ts#applyClimateRegime:983-1064`) is the switch-based variant used by the fallback; both are reachable.
- Daily generation itself is calibrated: `dailyWeather` (`weather.ts#dailyWeather:319-404`) uses `AMES_ANCHOR` solar, `gammaPrecipMm` amounts gated by `wetProbability`/`WET_DRY_MARKOV`, convective gusts, and validates every record. Regime multipliers therefore act on a real, non-neutral distribution.
- Consumers are broad and live: agronomy (`src/farmbench/engine/agronomy.ts:584`), events (`events.ts:170`), bees (`bees.ts:724`), livestock (`livestock.ts:355`, `livestock-husbandry.ts:182`), machinery (`machinery-system.ts:111,868,1066`), grid tick (`spatial/grid-tick.ts:819`), and ~10 tool registries. This is the "one source of truth" described in `lat.md/weather#Field weather`.
- `weatherYear` (`weather.ts#weatherYear:1265-1271`) generates a 365-day path; it is regime-blind in fallback form but the live season never uses it for settlement.

## What is broken / missing

1. **Stale comment (Low).** `weatherForRunDay`'s docstring at `weather.ts:1457-1464` still says "Year zero stays neutral, so baseline scenarios and replay goldens are unchanged," but the code at `:1474-1484` and `climateRegimeForYear:712-714` now apply a real year-0 regime. Misleading for an agent reading source, not a runtime blocker.
2. **`weatherYear` remains regime-blind (Medium).** It calls `dailyWeather` directly (`:1265-1271`) and is exported through `src/farmbench/public/engine.ts:906` / `engine-production.ts:98`; any external planner using it sees a no-regime year.
3. **No growing-season length shift** — see Stage 3; temperature/precip shift only, `growingSeasonShiftDays` has no consumer.

## How to fix

- Update the `weatherForRunDay` docstring.
- Make `weatherYear` accept optional `{ seed, climate, yearIndex, climateCatalog }` and delegate to `weatherForRunDay`, or deprecate it from the public barrel.
- Route `growingSeasonShiftDays` into phenology (Stage 3 fix).

Cross-refs: [[lat.md/weather#Daily weather]], [[lat.md/environmental-systems#Environmental readiness integration]], [[lat.md/crops#Crop development]].
