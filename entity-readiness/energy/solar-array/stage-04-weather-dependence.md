# Stage 04 — Weather dependence — solar array

Gate classification: **Partial (generation path passes; observation mismatch F-07)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `DailyWeather` carries `solarMj` and `windMs` | `weather.ts#DailyWeather:62-63` |
| source-verified: clear-sky curve normalized to Ames anchor | `weather.ts#CLEAR_SKY_SOLAR_MEAN_MJ:299`, `#clearSkySolarMj:310-316` |
| source-verified: anchor 15.3 MJ/m²/day | `calibrated-weather.ts#AMES_ANCHOR:17-30` |
| source-verified: drought 1.15 / wet 0.7 / heat 1.1 / cool 0.85 solar multipliers | `weather.ts#REGIME_SOLAR_WIND:1626-1638`, `#applyClimateRegimeState:1522-1575` |
| source-verified: settlement reads regime-adjusted weather | `diversification.ts#settle_energy_contracts:126-148` |
| source-verified: observation reads raw `dailyWeather` | `observe-views.ts#buildObservationContext:2295-2303`, `#projectFieldView:1780` (F-07) |
| committed-artifact: weather is the largest exogenous input | `lat.md/weather.md:5-11` |

## Full implementation trace

Public tool/action: `settle_energy_contracts` (generation input) and `get_observation` (`buildObservation`) for `solarMjToday`.
Schema/registration: settlement has no arguments in its generated schema; observation is delivered through `get_observation` in `observeToolEntries` and the provider prompt. Both registered once; no placeholders.
Availability: settlement is M/A/E; observation is phase `*`. Neither declares a prerequisite, so an opening-state agent can read weather before conversion.
Handler → engine mutation: settlement handler resolves the seed from `energyWeatherSeedForState(state)` and calls `weatherForRunDay` for each day, which chooses `applyClimateRegimeState` when `state.climate.regime` exists (otherwise `applyClimateRegime` with `climateRegimeForYear`). Solar multipliers are applied to `solarMj`; the summed value reaches `energySeasonSolarMjTotal` → `energyKwhForDay` → cash.
Scheduler/Night: `climate` is slot 2 of `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-42`), so regimes advance every tick before event/market settlement; no separate weather tool is needed.
Observation/alert: `buildObservationContext` builds `todayWeather` from `dailyWeather(seed, clock.day)`, *not* `weatherForRunDay`; field view publishes that raw number as `solarMjToday`, while the settled cash uses the regime-adjusted path. With no observation seed the value defaults to 0.
Ledger/NAV/settlement: regime-driven kWh changes contracted cash only if metered revenue exceeds the 40% floor; export cash changes linearly with half the kWh; NAV changes only through resulting cash (no energy-resource bucket).
Invariants: `weatherForRunDay` validates day range via `dailyWeather` (`RangeError` outside 1..365); no invariant ties observed `solarMjToday` to settled solar total.
Evidence class: source-verified; no runtime probe.

## Conclusion

Deterministic, seed-derived regime multipliers do reach generation. The agent cannot reconcile `solarMjToday` with settlement cash because observation bypasses regime adjustment (F-07), and the season window mismatch (F-06) further decouples the signal. Partially functional.
