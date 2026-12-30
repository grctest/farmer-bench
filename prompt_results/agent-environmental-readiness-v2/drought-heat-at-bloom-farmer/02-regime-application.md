# 02 — Regime application

## Scope

`applyClimateRegime`; does selecting a dry/hot regime actually change daily
weather and nectar availability?

## What works

- **The live regime path shifts daily weather.** The persisted-regime resolver
  `weatherForStateRead` → `resolveWeatherForDay` → `applyClimateRegimeState`
  (`src/farmbench/engine/weather.ts:2029,2126`) applies the catalog shape
  (drought: `precipitationMultiplier 0.7`, `temperatureDeltaC 1.5`; heat:
  `0.9` / `2.5`) scaled by the persisted `severity`. Same-seed probe on seed 2
  (drought vs neutral override): precipitation 1.06 → 2.04 mm/day, ≥32 °C hot
  days 15 → 8, mean tMax 17.82 → 16.62, RH 65.2 → 67.5. Humidity is re-derived
  through `relativeHumidityForDay`. Evidence: runtime-probed.
- **`applyClimateRegime` is the documented pre-persisted fallback**
  (`lat.md/weather.md#Climate regimes`). It directly mutates temperature,
  precip, ET, solar, wind and (when a seed is passed) humidity
  (`src/farmbench/engine/weather.ts:1463`); its drought response is stronger
  (precip × 0.35) than the catalog shape.
- **Regime selection is seeded and whiplash-suppressed.** `climateRegimeForYear`
  draws catalog-backed regimes; `advanceClimateState` enforces the two-year
  whiplash rule (`src/farmbench/engine/weather.ts:1164,1345`).
- **Weather-driven forage does respond.** `forageIndex`
  (`src/farmbench/engine/apiary-quality.ts:485`) prices the day's temperature,
  rain, wind and frost; a hot regime can raise tMax above the 32 °C optimal
  maximum and cut the temperature gate to 0.65.

## What is broken or missing for an AI agent

1. **There is no way for the agent to select a regime.** No tool invokes
   `applyClimateRegime` or writes `state.climate`: `get_climate` is read-only
   (`src/farmbench/tools/registry/advanced-systems.ts:3008`) and the only
   scenario hook is `runConfig` at run creation. The only in-run tool that can
   stage a dry/hot hazard is `arm_disaster_campaign` with
   `eventId: 'drought'`/`'heat_dome'` (`src/farmbench/tools/registry/events.ts:239`),
   which is an *event*, not a climate regime.
2. **A dry climate regime does not desiccate nectar.** `droughtSeverityForState`
   (`src/farmbench/engine/water-rights.ts:393`) returns `0` unless an active
   `drought` *event* exists; `droughtActiveForState` treats a drought regime as
   “drought active” (`src/farmbench/engine/events.ts:471`) but the magnitude is
   still 0. The apiary tick (`bees.ts:1216`) computes `droughtSeverity = 0`
   for a drought-regime-only year and applies
   `droughtDesiccationFactor(0) = 1`.
   - Same-seed 30-day apiary probe (seed 2, days 101–130): drought regime
     produced **2.892 kg** honey vs **2.302 kg** under a neutral override — a
     dry regime actually *raised* honey because fewer rain days grounded
     foragers, while tMax rarely crossed the 32 °C gate. This is the opposite
     of the intended “dry regime cuts honey to near zero” behaviour.
   - Evidence: runtime-probed.
3. **The shipped `drought-year` scenario seed is wet.** `SCENARIOS.drought-year`
   uses seed `scenario-drought-year`, which resolves
   `climateRegimeForYear → 'wet'`, no heat dome and no drought event
   (`src/farmbench/runner/scenario-library.ts:264`). The weather-extremes
   standard arm therefore does not exercise drought.
4. **`applyClimateRegime` is not on any live settlement path** for persisted
   runs (only the fallback when `state.climate` is absent). Its stronger 0.35
   drought multiplier is dead relative to the 0.7 catalog shape used by
   `applyClimateRegimeState`, so the documented function and the live regime
   disagree. Evidence: source-verified.

## How to fix it

- Give `droughtSeverityForState` a regime component: e.g. when
  `state.climate?.regime?.kind === 'drought'`, return a bounded baseline
  (such as `0.4 + 0.6 * severity`) even with no event, and let an active event
  take the max. Then `droughtDesiccationFactor` and
  `forageGateFactors.drought` respond to a dry year as the prompt expects.
- Alternatively, fold regime kind into `droughtActiveForState` consumers by
  deriving a severity from `state.climate.regime.kind` in
  `droughtSeverityForState`.
- Add a public `set_climate_regime` or a scenario-selection argument to the
  run-creation surface so the behaviour is testable from the tool surface.
- Align the `drought-year` scenario seed (or its driver) to actually draw a
  drought regime/event, or rename it.
- Consider reconciling the 0.35 `applyClimateRegime` drought multiplier with
  the catalog's 0.7 so the fallback and the live path tell the same story.

## References

- `lat.md/weather.md` — Climate regimes, daily weather, seed authority
- `lat.md/events-markets.md` — events vs regimes
- `lat.md/livestock.md` — apiary forage under weather
- Source: `weather.ts` (`applyClimateRegime`, `applyClimateRegimeState`,
  `climateRegimeForYear`), `calibrated-weather.ts`,
  `water-rights.ts` (`droughtSeverityForState`), `bees.ts`,
  `scenario-library.ts`
