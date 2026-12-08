# Stage 4 — Weather dependence

## Stage question

Do the seeded regime wind multipliers (drought 1.05, wet 1.2, heat 0.9, cool 1.15) change wind generation deterministically, and is the applied signal observable?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `dailyWeather`, `DailyWeather`, `WET_REGIME_PROBABILITY_MULTIPLIER` exported. |
| Reachable | Pass | source-verified | State seed and climate regime. |
| Executed | Pass | source-verified | Weather resolved per day, mean computed. |
| Effective | Pass | source-verified | Mean wind drives the multiplier. |
| Observable | Partial | source-verified | Resource multiplier persisted after settlement; the regime multiplier itself is not disclosed (WI-02). |
| Settled & durable | Pass | source-verified | `lastSettledWindMultiplier`. |
| Repeatable | Pass | source-verified | Pure function of (seed, day, regime). |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Regime wind multipliers | `src/farmbench/engine/weather.ts#applyClimateRegime` lines 1327, 1335, 1343, 1350; `REGIME_SOLAR_WIND` lines 2035-2038 | source-verified | Exactly drought 1.05, wet 1.2, heat 0.9, cool 1.15. |
| Applied once | `resolveWeatherForDay` lines 1962-1977 | source-verified | One branch only. |
| Wet-regime probability multiplier | `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER` (line 151) | source-verified | Used by `wetProbability` (line 172); affects wet spells, not the solar/wind table. |
| State weather path | `diversification.ts#regimeWeatherForDay` → `weatherForRunDay` | source-verified | Confirmed. |
| Regime ordering test | `tests/energy-settlement.test.ts` lines 175-219 | committed-artifact | Asserts wet > cool > drought > heat for generation. Not executed here. |
| WI-02 status gap | `operations.ts#get_power_status` has no wind fields; `get_enterprise_status` shows `lastSettledWindMultiplier` and today's `windMs` only | source-verified | The regime multiplier applied inside weather is not reported. |

## Trace

Seed → `weatherForRunDay` → `resolveWeatherForDay` → `dailyWeather` → `applyClimateRegime`/`applyClimateRegimeState` (regime wind ×) → `windMs` → `windSeasonMeanMs` → `windResourceMultiplier` → settlement → `lastSettledWindMultiplier` persisted (observed after settlement).

## Source-verified specifics and gaps

- The published multiplier values are exactly in source (source-verified).
- WI-02 remains: an agent can see the resulting resource multiplier only after settlement and cannot see the regime contribution before deciding. The prompt marks this Medium; current source confirms it.
- The committed regime-ordering test is evidence of intent, not of current pass/fail (not executed).
- Enhancement correction: the table above cites `applyClimateRegime` for all four wind values, but its heat branch (`weather.ts:1337-1343`) applies no wind multiplier. Heat wind 0.9 exists only in `REGIME_SOLAR_WIND` (2037) and is applied by `applyClimateRegimeState` (1973-1976), which also scales every multiplier by regime severity (1889). See NEW-01 in `findings-and-fixes.md`.
