# Stage 04 — Weather dependence — wind turbine site

Gate classification: **Partial**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `DailyWeather.windMs` seeded | `weather.ts#DailyWeather:62-63`, `#dailyWeather:318-390` |
| source-verified: drought 1.05 / wet 1.2 / heat 0.9 / cool 1.15 wind multipliers | `weather.ts#REGIME_SOLAR_WIND:1626-1638` |
| source-verified: regime applied by `applyClimateRegimeState` | `weather.ts#applyClimateRegimeState:1522-1575`, `weatherForRunDay:1586-1623` |
| source-verified: wind multiplier derived from settled weather | `diversification.ts#settle_energy_contracts:143-148` |
| source-verified: observation weather is unadjusted | `observe-views.ts#buildObservationContext:2295-2303` (F-07) |
| committed-artifact: climate regimes catalog-backed | `lat.md/weather.md#Climate regimes:25-29` |

## Full implementation trace

Public tool/actions: `settle_energy_contracts`, `get_observation`, `get_climate` (advanced-systems group).
Schema/registration: settlement has no arguments in its schema; climate read is registered once in `advancedSystemsToolEntries`; observation via `observeToolEntries`. All provider-visible, no placeholders.
Availability: settlement M/A/E; reads phase `*`; no prerequisites, so the active regime is observable before conversion.
Handler → engine mutation: settlement samples `weatherForRunDay` with the derived seed and persisted `state.climate`; `windSeasonMeanMs` averages readings (fallback 6 m/s when none), `windResourceMultiplier` maps mean wind to 0.4..1.6, and the result feeds the 8760-hour wind formula.
Engine mutation: `seasonWindMultiplier` reaches cash and is persisted per site as `lastSettledWindMultiplier`; outage/wear separately change condition.
Scheduler/Night: `climate` system is slot 2 of `CANONICAL_SYSTEM_ORDER`, so `advanceClimateState` runs each tick before settlement; multi-year regimes outlive a calendar year through `state.climate.regime`.
Observation/alert: `buildObservation` exposes `climate` and `weather.windMs` from raw `dailyWeather`; the regime-adjusted wind signal that drives cash is not published (F-07).
Ledger/NAV/settlement: multiplier changes metered cents only above the 40% floor and changes export cash linearly; no direct NAV bucket.
Invariants: `weatherForRunDay` rejects days outside 1..365; no invariant ties observed wind to settlement multiplier.
Evidence class: source-verified; no runtime probe.

## Conclusion

Regime multipliers deterministically reach wind cash for a fixed seed. The agent cannot verify them from observation because `solarMjToday`/`windMs` bypass `weatherForRunDay` (F-07), and wind's full-year basis is not documented in tool data (F-06). Partially functional.
