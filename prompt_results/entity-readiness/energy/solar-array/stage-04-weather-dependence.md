# Stage 4 — Weather dependence — Solar array

Gate classification: **Fully functional**.

## Claim under audit

Verify daily `solarMj`, `AMES_ANCHOR.solarMjPerM2PerDay = 15.3`, `energySeasonSolarMjTotal`, regime multipliers and `solarMjToday` reach generation deterministically.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` publishes `energyWeather.solarMjToday`; `settle_energy_contracts` consumes state weather |
| Registration + availability predicate | `regimeWeatherForDay` uses `energyWeatherSeedForState` (no caller seed) — `diversification.ts:53-67,130-137` |
| Handler | tool sums 365 regime-adjusted readings (`diversification.ts:212-217`) |
| Engine mutation | `energySeasonSolarMjTotal(365, daily)` → `seasonSolarMj` → `energyKwhForDay` |
| Scheduler / Night caller | none |
| Persisted state + invariants | `lastSettledSolarMjTotal` (:866) bounded by invariants (`invariants-extra.ts:256-270`) |
| Observation / alert | `solarMjToday` at `observe-views.ts:1620` and `diversification.ts:532` |
| Ledger / NAV settlement | solarMj drives metered kWh and cash |
| Exact source symbols | `weather.ts#REGIME_SOLAR_WIND:1651-1663`, `#CLEAR_SKY_SOLAR_MEAN_MJ:302`; `calibrated-weather.ts#AMES_ANCHOR:18,28`; `diversified-enterprises.ts#energySeasonSolarMjTotal:732-745` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | AMES anchor 15.3 | `calibrated-weather.ts:28` | source-verified | PASS |
| 2 | solar multipliers drought 1.15 / wet 0.7 / heat 1.1 / cool 0.85 | `weather.ts:1658-1661` | source-verified | PASS |
| 3 | full 365-day summation | `diversified-enterprises.ts:277,732-745`; `diversification.ts:214-217` | source-verified | PASS |
| 4 | `solarMjToday` observable | `observe-views.ts:1620`; `diversification.ts:532` | source-verified | PASS |
| 5 | deterministic for fixed seed | `energyWeatherSeedForState` :130-137 | source-verified | PASS (code path; not executed) |

## Gate assessment

All seven gates PASS in source; deterministic ordering is established by the code path, not by an executed fixed-seed run.

## Findings pinned to this stage

None. (Solar regime multipliers are applied to daily solarMj, so they reach settlement directly; contrast wind finding WI-02.)

## Stage verdict

Weather reaches generation and observation through one state-derived signal. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. SO-02/SO-03 are Low documentation/symbol-path drift only. Post-remediation context: SO-01 — `retire_enterprise` target:energy releases the payable once and clears `energyUse`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
