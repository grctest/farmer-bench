# Stage 4 - Weather dependence

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does the seeded, regime-aware daily solar signal reach both generation and observation deterministically, with the Ames anchor and the published regime multipliers applied exactly once?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `settle_energy_contracts` (generation); `get_enterprise_status` (observation); `get_observation` / `get_field_status` (field `solarMjToday`). |
| Weather authority | `DailyWeather` and `dailyWeather(seed, day, regime)` (`src/farmbench/engine/weather.ts:374`); regime resolution in `weatherForStateRead` (`:2035`) -> `resolveWeatherForDay` (`:1988`) -> `applyClimateRegime` / `applyClimateRegimeState` (`:1927`); `REGIME_SOLAR_WIND` (`:2074`): drought 1.15, wet 0.7, heat 1.1, cool 0.85, neutral 1. |
| Anchor | `AMES_ANCHOR.solarMjPerM2PerDay = 15.3` (`src/farmbench/engine/calibrated-weather.ts:18-31`); clear-sky envelope `CLEAR_SKY_SOLAR_MEAN_MJ = 8 + 24/pi` (`weather.ts:354`), `clearSkySolarMj` (`:365`). |
| Seed | `energyWeatherSeedForState` prefers the runner-published `runConfig.weatherSeed` and otherwise hashes regime + field ids (`diversified-enterprises.ts:133-140`); published once by `publishWeatherSeed` from `createRun`. Tools never accept a seed. |
| Season sum | `energySeasonSolarMjTotal(365, daily)` (`:825-838`); missing/non-finite readings fall back to the anchor-normalised clear-sky curve `fallbackClearSkySolarMj` (`:812`). |
| Handler | `regimeWeatherForDay(state, day)` (`diversification.ts:60-74`) calls `weatherForRunDay({ seed: energyWeatherSeedForState(state), climate: state.climate, yearIndex: state.clock.yearIndex, day })`, catches resolution errors and returns undefined. |
| Observation | `get_enterprise_status.energyWeather` = `{ day, solarMjToday: weather.solarMj, windMs, settlementDays, source: 'weatherForRunDay', enablingTool }` (`diversification.ts:463-475`); field observation `solarMjToday: weatherView.solarMj` (`src/farmbench/engine/observe-views.ts:3043`, typed at `observe.ts:1115`). |
| Determinism | Every draw is keyed by seed, day and a named RNG stream (`weather`), so a fixed seed reproduces the same daily series; the regime record adds a deterministic multiplier with severity. |
| Exact source symbols | `dailyWeather`, `weatherForRunDay`, `weatherForStateRead`, `REGIME_SOLAR_WIND`, `energySeasonSolarMjTotal`, `fallbackClearSkySolarMj`, `solarMjToday` (observation property). |

## Trace

1. `dailyWeather` draws cloud attenuation from the `weather` stream and normalises to the clear-sky mean, so the annual mean tracks the 15.3 MJ/m2/day anchor.
2. `weatherForStateRead` applies the persisted regime once (solar multiplier scaled by severity) and the storm gust; it is the only place regime solar is applied, and the energy path calls it rather than re-applying.
3. The handler passes each day's `solarMj` into `energySeasonSolarMjTotal`, which sums days 1..365 - the settlement horizon is fixed so settlement timing cannot select a shorter, more favourable window.
4. The same resolver supplies the observation's `solarMjToday`, so generation and observation read one signal.
5. For a fixed seed the whole chain is a pure function of (seed, day, regime record): no wall clock, no session mutation.

## What holds

- Regime multipliers are applied exactly once, in the shared resolver.
- Generation and observation consume the same weather authority.
- The seed is engine-published, never caller-supplied.
- A missing climate seam falls back to the anchor-normalised clear-sky curve instead of a different irradiation basis.

## Gaps

- `CLEAR_SKY_SOLAR_MEAN_MJ` is privately duplicated between `weather.ts:354` and `diversified-enterprises.ts:804`; the two must drift together by hand. EN-SOL-09 (Low).
- `regimeWeatherForDay` swallows resolution errors and the season sum then uses the fallback silently; the result data reports `weatherSource: 'state'` even when some days fell back. Low observation-honesty drift, folded into EN-SOL-10.

## Finding links

EN-SOL-09 (Low), EN-SOL-10 (Low).
