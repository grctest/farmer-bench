# Stage 2 - Regime application

Re-audit, static only: no runtime probe. **source-verified**.

## What works

- The persisted regime is applied by
  `src/farmbench/engine/weather.ts#resolveWeatherForDay` (lines 2052-2122)
  through `applyClimateRegimeState` (lines 1954-1994): temperature delta
  (scaled by severity), precipitation multiplier, solar and wind companions
  from `REGIME_SOLAR_WIND` (lines 2170-2182), plus a re-derived relative
  humidity. A drought regime therefore warms, dries and brightens the day.
- Wet-day frequency has its own authority:
  `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`
  (lines 153-159: dry 0.65 / normal 1 / wet 1.35) is consumed by
  `wetProbability` (lines 161-176), which `dailyWeather` calls through the
  `WeatherRegime` label (`weather.ts`, lines 328 and 440;
  `climateToWeatherRegime`, lines 1082-1088). The dry regime really reduces wet
  days.
- `applyClimateRegime` (lines 1388-1455) is the pre-persisted-regime fallback
  and applies the full shift table including ET0.
- `variable` resolves to neutral by design (`climateToWeatherRegime` returns
  `normal`; `REGIME_SOLAR_WIND.variable` is 1/1), matching
  `lat.md/weather.md#Climate regimes`.
- The agent cannot select a regime; the regime is exogenous and only readable
  through `get_climate`. That is intended, not a missing tool.

## Gaps

- **The live persisted-regime path drops the ET0 scaling.** `applyClimateRegime`
  multiplies ET0 by 1.25 (drought), 1.3 (heat), 0.9 (wet), 0.85 (cool), but
  `applyClimateRegimeState` returns no `et0Mm` at all, so the regional ET0
  survives unchanged except for its temperature-derived component.
  `src/farmbench/engine/weather.ts`, compare lines 1400-1432 with lines
  1966-1993. (Medium, F34-03)
- **The regime's own `severity` does not reach drought severity reads.**
  `droughtSeverityForState` ignores `state.climate` entirely
  (`water-rights.ts`, lines 393-402), so a severe drought regime (catalog
  severity is persisted) is 0 for water rights and the apiary card while the
  apiary tick applies a flat 0.6. (Medium, N5)
- The old report's "regime overlay not clamped against monthly-normal scaling"
  note belongs to the multi-year regime audit; it is unchanged here and not
  re-litigated in this lens.

## Verdict

**Functional but incomplete**: the dry/hot regime really changes rain,
temperature, humidity and wet-day odds, but the live path loses the ET0 leg
and the regime's severity is not the drought authority.

Prompt claim checked: "regime application ... live" - **true for
temperature/precipitation/solar/wind/Markov**, **false for ET0**.
