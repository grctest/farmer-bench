# 04 — Weather dependence

## Stage verdict

**Fully functional** (source-verified + source-arithmetic). Daily seeded weather,
the Ames solar anchor, the season solar total, and the regime wind multipliers
all reach the wind multiplier deterministically for a fixed seed, and today's
weather is observable as `solarMjToday`.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Daily weather record | `src/farmbench/engine/weather.ts#DailyWeather` (solarMj, windMs) | source-verified |
| Seeded determinism | `dailyWeather(seed, day, regime)` seeded via `uniform(seed,'weather',day,...)` | source-verified |
| Clear-sky curve / anchor | `clearSkySolarMj` + `CLEAR_SKY_SOLAR_MEAN_MJ = 8 + 24/π`; anchor `calibrated-weather.ts#AMES_ANCHOR.solarMjPerM2PerDay = 15.3` | source-verified |
| Season solar total | `diversified-enterprises.ts#energySeasonSolarMjTotal` sums 365 daily values; `fallbackClearSkySolarMj` is the fallback | source-verified |
| Wind multipliers | `weather.ts#REGIME_SOLAR_WIND`: drought 1.05, wet 1.2, heat 0.9, cool 1.15 (applied by `applyClimateRegimeState`) | source-verified |
| Wind resource multiplier | `windSeasonMeanMs` → `windResourceMultiplier = clamp(mean/6, 0.4, 1.6)` (`ENERGY_WIND_REFERENCE_MS = 6`) | source-verified |
| Weather reaches settlement | handler resolves `weatherForRunDay`/`regimeWeatherForDay` for the current `yearIndex` (state climate regime) | source-verified |
| Observation | `get_enterprise_status.energyWeather.solarMjToday`, field projection `solarMjToday` (observe-views.ts:5695), observation weather view `solarMj`/`windMs` | source-verified |
| Ordered regime effect pinned | `tests/energy-settlement.test.ts` "wet, cool, drought and heat regimes order wind generation as published" | committed-artifact |

## Fixed-seed arithmetic

Using the exported helpers for the audit seed `wind-audit-2026`, year 0 (catalog
draw = `neutral`), pure-function evaluation gives:

| Metric | Value |
|---|---|
| Season mean wind | 4.279 m/s |
| `windResourceMultiplier` | 0.7132 |
| Wind kWh per acre (full season, condition 100) | 13,120 kWh |
| Season solar total | ≈ 5,558 MJ/m² |

Counterfactual regimes (full-year, same seed) move the multiplier via the
regime wind factor, e.g. wet raises mean wind and the multiplier, heat lowers
it. The regime kind is persisted in `state.climate.regime`; no caller supplies
the multiplier.

## Trace

`tick.ts#runTick` advances `clock`; the `climate` system (weather.ts
`createClimateSystem`) maintains `state.climate.regime` from the catalog and
seed. On settlement, the tool resolves each day via `weatherForRunDay({
seed: runConfig.weatherSeed, climate: state.climate, yearIndex, day })` →
`weatherForStateRead` → `resolveWeatherForDay` → `dailyWeather` (seeded) →
`applyClimateRegimeState(..., {...regime, ...REGIME_SOLAR_WIND[regime.kind]})`.

`windSeasonMeanMs` skips entries that are not finite and returns the fallback
6.0 when no valid daily wind exists (neutral multiplier 1.0). The resulting
multiplier is passed to `settleEnergyContracts` and persisted on the site as
`lastSettledWindMultiplier`; the invariant bounds it to `[0, 2]`.

## Gaps

- **EN-WIN-10 (Low)**: there are two regime appliers. The state path
  (`applyClimateRegimeState` + `REGIME_SOLAR_WIND`) carries heat wind 0.9; the
  legacy `applyClimateRegime` switch has no heat wind line. The live run uses
  the state path once `state.climate.regime` exists, so the legacy path only
  affects pre-climate-tick/fallback reads.
- The settlement weather lookup passes no active heat-dome hazard (`events`,
  `tick`), so a heat-dome event's temperature/ET uplift is not part of the wind
  season mean; the regime multiplier still applies.
