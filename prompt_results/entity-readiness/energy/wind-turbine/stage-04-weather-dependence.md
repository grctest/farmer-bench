# Stage 4 — Weather dependence — Wind turbine

Gate classification: **Partially functional** (WI-02).

## Claim under audit

Verify daily wind and regime multipliers change generation deterministically and are observable as `solarMjToday`.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status.energyWeather` (`solarMjToday`, `windMs`); `settle_energy_contracts` |
| Registration + availability predicate | state-derived seed (`energyWeatherSeedForState`, :130-137); no caller seed |
| Handler | tool sums 365 regime-adjusted wind readings (:219-223) and derives multiplier (:218-226) |
| Engine mutation | `windSeasonMeanMs` → `windResourceMultiplier` → :781-784 → wind branch :799 |
| Scheduler / Night caller | none |
| Persisted state + invariants | `lastSettledWindMultiplier` (:868), bounded `invariants-extra.ts:273-276` |
| Observation / alert | `solarMjToday` (`observe-views.ts:1620`; `diversification.ts:532`), `windMs` (:533) |
| Ledger / NAV settlement | wind multiplier drives metered kWh and cash |
| Exact source symbols | `weather.ts#REGIME_SOLAR_WIND:1651-1663`, applied at :1565; `diversified-enterprises.ts:140-162,781-784` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | wind multipliers 1.05/1.2/0.9/1.15 | `weather.ts:1658-1661` | source-verified | PASS |
| 2 | applied to daily windMs | `weather.ts:1565` | source-verified | PASS |
| 3 | settlement multiplier from season mean | `diversified-enterprises.ts:781-784`; `diversification.ts:218-226` | source-verified | PASS (indirect — WI-02) |
| 4 | persistence + bounds | :868; `invariants-extra.ts:273-276` | source-verified | PASS (WI-R3) |
| 5 | applied multiplier in status | `diversification.ts:540-563` | source-verified | GAP — WI-02 |

## Gate assessment

Observable gate partial: regime affects generation through daily wind, but the applied settlement multiplier is not disclosed. No runtime probe.

## Findings pinned to this stage

WI-02 (open, Medium); WI-R3 (resolved).

## Stage verdict

Weather signal is live but the applied settlement multiplier is hidden. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. WI-02 remains Medium; applied multiplier absent from status. Post-remediation context: WI-01 — `retire_energy` releases the payable once, clears `energyUse` and removes site records. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
