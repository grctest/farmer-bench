# Stage 4 — Weather dependence (`solar`)

**Verdict: Fully functional** (source-verified). Daily `solarMj`, the Ames anchor, regime multipliers and `solarMjToday` all reach generation and observation deterministically for a fixed seed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| Daily `solarMj` from seed+day | `weather.ts#dailyWeather` lines 419–498 (`clearSkySolarMj × cloudFactor / CLOUD_FACTOR_MEAN`) | source-verified | Executed / effective |
| Ames anchor 15.3 MJ/m²/day | `calibrated-weather.ts#AMES_ANCHOR.solarMjPerM2PerDay = 15.3` | source-verified | Exposed |
| Shared clear-sky mean 8 + 24/π | `weather.ts#CLEAR_SKY_SOLAR_MEAN_MJ`; `diversified-enterprises.ts#CLEAR_SKY_SOLAR_MEAN_MJ` | source-verified | Effective |
| Fallback anchor-normalised | `diversified-enterprises.ts#fallbackClearSkySolarMj` | source-verified | Effective |
| Regime multipliers drought 1.15 / wet 0.7 / heat 1.1 / cool 0.85 | `weather.ts#REGIME_SOLAR_WIND`, `#applyClimateRegimeState` (severity-scaled); `#applyClimateRegime` fallback | source-verified | Effective |
| Season total sums 365 days | `diversified-enterprises.ts#energySeasonSolarMjTotal` | source-verified | Executed |
| Seed authority from state | `diversified-enterprises.ts#energyWeatherSeedForState` prefers `runConfig.weatherSeed` | source-verified | Caller-proof |
| `solarMjToday` observable | `observe-views.ts#solarMjToday` = `weatherView.solarMj` (from `weatherForStateRead`); `diversification.ts#get_enterprise_status.energyWeather.solarMjToday` from `weatherForRunDay` | source-verified | Observable |

## Complete trace

- **Public tool/action and schema.** `get_enterprise_status` exposes `energyWeather: { day, solarMjToday, windMs, settlementDays, source: 'weatherForRunDay', enablingTool: 'settle_energy_contracts' }`. The field observation (`observe-views.ts`) publishes `solarMjToday` on each field block. `get_climate` exposes the active regime and history.
- **Registration / availability predicate.** Read tools are phase `'*'`, no availability gate. Weather is not a separate agent tool; it is a state-derived engine input.
- **Handler.** `regimeWeatherForDay(state, day)` in `diversification.ts` calls `weatherForRunDay({ seed: energyWeatherSeedForState(state), climate: state.climate, yearIndex: state.clock.yearIndex, day })`, catching failures and returning `undefined` (then `energySeasonSolarMjTotal` substitutes the fallback curve).
- **Engine mutation.** None from weather reads. `settleEnergyContracts` consumes `solarMjSeasonTotal` to derive kWh. `applyClimateRegimeState` applies `appliedSolar = 1 + (solarMultiplier − 1) × severity` once on the live path; `applyClimateRegime` is the pre-persisted fallback, so the 1.15/0.7/1.1/0.85 multipliers are not double-applied.
- **Scheduler/Night caller.** `createAgronomySystem` resolves weather with `weatherForRunDay` each tick using the system seed; climate regimes advance through `weather.ts#advanceClimateState`/`#createClimateSystem` on the Night path. Settlement weather uses the same regime-aware resolver with the published seed.
- **Persisted state and invariants.** `state.climate.regime` and `runConfig.weatherSeed` persist; `assertDiversifiedState` bounds `lastSettledSolarMjTotal` and `lastSettledWindMultiplier` (0–2).
- **Observation/alert.** `solarMjToday` is disclosed in both status/observation surfaces; no weather alert is required beyond existing work-window notices.
- **Ledger/NAV settlement.** Weather only enters through the generation formula; there is no separate weather price.
- **Exact source symbols.** `src/farmbench/engine/weather.ts#dailyWeather`, `#clearSkySolarMj`, `#CLEAR_SKY_SOLAR_MEAN_MJ`, `#applyClimateRegime`, `#applyClimateRegimeState`, `#REGIME_SOLAR_WIND`, `#weatherForRunDay`, `#weatherForStateRead`; `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`; `src/farmbench/engine/diversified-enterprises.ts#fallbackClearSkySolarMj`, `#energySeasonSolarMjTotal`, `#energyWeatherSeedForState`; `src/farmbench/engine/observe-views.ts#solarMjToday`; `src/farmbench/tools/registry/diversification.ts#regimeWeatherForDay`.

## Findings

None at this stage. Note (not a defect): settlement applies the **current persisted regime to all 365 summed days** rather than replaying mid-year regime transitions; the regime is a multi-year catalog-backed state and the live path applies its multiplier exactly once, consistent with `lat.md/weather.md`.

[Back to index](README.md).
