# 04 — Weather dependence

## Scope

Verify the daily `solarMj` from `DailyWeather`, the clear-sky curve and
`AMES_ANCHOR.solarMjPerM2PerDay = 15.3`, `energySeasonSolarMjTotal`, and the
regime multipliers (drought 1.15, wet 0.7, heat 1.1, cool 0.85) change
generation deterministically for a fixed seed and are observable as
`solarMjToday`.

## Complete trace

| Link | Symbol / location | Evidence |
|---|---|---|
| Daily record | `DailyWeather` (`weather.ts:145`), `solarMj: number` | source-verified |
| Generator | `dailyWeather(seed, day, regime)` (`weather.ts:460`): clear-sky curve → day-length/cloud factor normalised through `CLOUD_FACTOR_MEAN = 0.86` → solar value; calls `validateDailyWeather` | source-verified |
| Anchor | `AMES_ANCHOR.solarMjPerM2PerDay = 15.3` (`calibrated-weather.ts:19-30`) | source-verified |
| Clear-sky fallback | `CLEAR_SKY_SOLAR_MEAN_MJ = 8 + 24 / Math.PI` (`diversified-enterprises.ts:1005`), `fallbackClearSkySolarMj` anchor-normalises the same curve (`:1022`) | source-verified |
| Regime multipliers | `REGIME_SOLAR_WIND`: neutral 1, drought 1.15, wet 0.7, heat 1.1, cool 0.85, variable 1 (`weather.ts:2244-2260`) | source-verified |
| Regime application | `weatherForStateRead` → `resolveWeatherForDay` (applies the persisted regime once via `applyClimateRegimeState`, merging `REGIME_SOLAR_WIND`); `weatherForRunDay` delegates to it (`weather.ts:2109`, `:2199`) | source-verified |
| Season sum | `energySeasonSolarMjTotal(365, daily)` sums days 1..365; missing/non-finite days fall back to `fallbackClearSkySolarMj(day)` (`diversified-enterprises.ts:1035-1050`) | source-verified |
| Seed authority | `energyWeatherSeedForState` prefers `state.runConfig.weatherSeed`, else a canonical hash of regime + field ids (`:147-158`); `publishWeatherSeed` stamps it at run creation (`run-config.ts`) | source-verified |
| Settlement caller | `settle_energy_contracts` reads `regimeWeatherForDay(state, day)` = `weatherForRunDay({ seed, climate, yearIndex, day })` (`diversification.ts:66-78`, `:300-312`) | source-verified |
| Night caller | `settleEnergyAtYearEndNight` applies the same `weatherForRunDay` + `energySeasonSolarMjTotal` (`systems.ts:157-175`) | source-verified |
| Observation | Per-field `solarMjToday` = `weatherView.solarMj` (`observe-views.ts:5695`, typed `observe.ts:1841`); `get_enterprise_status.energyWeather.solarMjToday` = `regimeWeatherForDay(state, clock.day)?.solarMj` (`diversification.ts:517-528`) | source-verified |
| Determinism | all draws keyed by `(seed, day, stream)` via `uniform`; `applyClimateRegime`/`applyClimateRegimeState` are pure | source-verified |
| Out-of-range guard | `validateDailyWeather` (weather.ts) bounds generated values; regime solar is floored at 1 | source-verified |

## Derived regime ordering (source arithmetic)

For a fixed seed and a fixed 1-acre 12 kW / PR 0.8 site with condition 100:

- `seasonSolarMj(drought) ≈ 1.15 × neutral`
- `seasonSolarMj(heat) ≈ 1.10 × neutral`
- `seasonSolarMj(cool) ≈ 0.85 × neutral`
- `seasonSolarMj(wet) ≈ 0.70 × neutral`

Generation therefore scales in the same order for a fixed weather draw — the
existing test `tests/energy-settlement.test.ts` asserts the wind ordering
(`wet > cool > drought > heat`) through the same `weatherForRunDay` path, which
is `source-verified` for the companion technology and structurally identical
for solar.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Daily solar comes from the seeded generator, including cloud dimming | source-verified | `weather.ts:460-540` |
| Ames anchor 15.3 MJ/m²/day and clear-sky fallback are consistent | source-verified | `calibrated-weather.ts:19-30`, `diversified-enterprises.ts:1022-1033` |
| Regime multipliers apply once on the live path | source-verified | `weather.ts:2109-2260` |
| `energySeasonSolarMjTotal` sums the full 365-day horizon | source-verified | `diversified-enterprises.ts:1035-1050` |
| Fixed-seed determinism | source-verified | `energyWeatherSeedForState`, `uniform` streams |
| `solarMjToday` is observable | source-verified | `observe-views.ts:5695`, `diversification.ts:522` |

## Notes

- Settlement and observation both resolve weather **without** persisted
  `events`/`tick`, so a heat-dome event does not add solar uplift to either;
  they remain consistent with each other (documented, not scored as a defect).
- A fixed-seed dispatcher run was not performed, so the numeric regime ordering
  above is source arithmetic, not a runtime measurement.

## Outcome

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: **weather dependence implemented and observable**; no finding
  against this stage
