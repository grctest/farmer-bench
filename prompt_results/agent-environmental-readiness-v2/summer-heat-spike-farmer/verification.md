# Verification — summer heat-spike farmer

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**.

## What was verified (source-verified)

- Seeded spike draw and uplift: `weather.ts:1357-1372` and `:1892-1907`; probability
  `weather.ts:218`; season gate months 6-8.
- Only one regime application per day: `weather.ts:1962-1977`.
- Month mapping: `weatherMonthForRunDay` (`weather.ts:223-225`).
- Crop reach: `agronomy.ts:1795-1809` calls `floweringHeatYieldFactor`
  (`timing-curves.ts:699-717`).
- Livestock reach: `livestock-tick.ts:838` → `livestock-ration.ts:925-931`;
  thermal reserve `livestock-tick.ts:802-817`.
- Worker reach: `labor-system.ts:797-798` → `safety-system.ts:58-76`; alert
  `observe-alerts.ts:2718-2722`.
- NAV entry: `scoring.ts:777#computeNav`.

## What was NOT verified

- No 365-day run, no seed-42 replay, no dispatcher probe. The spike-year-vs-counterfactual
  dollar difference is unmeasured.
- No catalog or calibration inspection of the flowering thresholds beyond the cited source.

## Key queries used

- `grep "HEAT_SPIKE_PROBABILITY|heatSpike|HEAT_SPIKE|climateRegimeForYear|export function dailyWeather" src/farmbench/engine/weather.ts`
- `grep "export function computeNav|export function floweringHeatYieldFactor" src/farmbench/engine --include *.ts`
- `grep "floweringHeatYieldFactor|heatIntakeFactor|heatInjuryFactor|HEAT_STRESS_TEMP_C" src/farmbench --include *.ts`
- `grep "applyClimateRegime\\b|applyClimateRegimeState" src/farmbench --include *.ts`

## Evidence summary

All stage claims are source-verified with file:line. Source arithmetic shows the spike's
uplift (5-9 °C) crosses the shared 32 °C heat thresholds, so the reach is real; it cannot
prove a dispatcher path succeeds or measure the settled loss.
