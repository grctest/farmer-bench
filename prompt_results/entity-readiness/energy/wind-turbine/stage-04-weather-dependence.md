# Stage 4 - Weather dependence

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the daily wind series and the published regime wind multipliers (drought 1.05, wet 1.2, heat 0.9, cool 1.15) change wind generation deterministically, and can the agent observe the multiplier that was applied?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Weather authority | `dailyWeather` draws `windMs` from the `weather` stream (`src/farmbench/engine/weather.ts:429-435`), including a convective gust on wet cells (`:424-428`); storm gust is added in `resolveWeatherForDay` (`:2020-2031`); `applyClimateRegimeState` scales wind by the regime multiplier (`:1944-1957`). |
| Multipliers | `REGIME_SOLAR_WIND` (`:2074-2086`): drought 1.05, wet 1.2, heat 0.9, cool 1.15, neutral 1. |
| Anchor / seed | `AMES_ANCHOR` (solar, et0) is the calibration record; the wind reference is `ENERGY_WIND_REFERENCE_MS = 6` (`diversified-enterprises.ts:143`). The run seed is published once (`publishWeatherSeed`). |
| Season mean | `windSeasonMeanMs(365, day => weatherForRunDay(...).windMs)` (`diversification.ts:274-279`; `diversified-enterprises.ts:152-165`). |
| Generation mapping | `windResourceMultiplier` (`:146-149`), clamped `[0.4, 1.6]`. |
| Observation | Today's `windMs` in `get_enterprise_status.energyWeather` and observation `weather.windMs`; applied multiplier only as `lastSettledWindMultiplier` **after** a settlement (`diversification.ts:498-499`). |
| Determinism | Same seed + day + regime record -> same series; no wall clock or session randomness. |
| Exact symbols | `dailyWeather`, `weatherForRunDay`, `REGIME_SOLAR_WIND`, `windSeasonMeanMs`, `windResourceMultiplier`, `lastSettledWindMultiplier`. |

## Trace

1. The regime's wind multiplier is applied to the daily wind inside the one resolver; it is never applied again in the energy path.
2. The season mean is taken over the already-multiplied series, so the regime reaches generation **indirectly** through the mean, and the bounded linear curve compresses it (a 1.2x regime does not give 1.2x multiplier unless the mean crosses the clamp).
3. The prospective multiplier (what today's season would pay) is not exposed anywhere; only today's wind and the last settled multiplier are visible. This is the prompt's WI-02 observability half, re-derived.

## What holds

- Deterministic for a fixed seed.
- Regime multiplier applied once, in the shared resolver.
- The applied multiplier is persisted and bounded after settlement.

## Gaps

- **Regime effect is indirect and compressed**, and the applied multiplier is absent from status before the first settlement (WI-02). EN-WIN-07.
- The multiplier is linear in the annual mean, not a cubic power curve; gusty years and steady years with the same mean pay the same. Calibration note, not separately ranked.
- No anchor is declared for wind (the Ames record is solar/temperature/et0), so "reference wind speed" is a provisional constant.

## Finding links

EN-WIN-07 (Low), EN-WIN-12 (Low).
