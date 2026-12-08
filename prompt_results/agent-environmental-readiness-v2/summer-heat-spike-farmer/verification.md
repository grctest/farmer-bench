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

## Enhancement pass

Re-verified against current source with read/grep only. No run, no `bun test`, no dispatcher
probe (runtime not re-probed: seed 42, current ruleset, "standard diversified farm", 365 days).

Re-verified:

- Spike trigger: `weather.ts:218` (private constant), `:1357-1372`, `:1892-1907`, season gate
  months 6-8, one branch per day at `:1962-1977` - confirmed.
- Crop reach: `agronomy.ts:1804` -> `timing-curves.ts:699-717` - confirmed; `lat.md/crops.md:41`
  already cites the correct owner (only the prompt drifts).
- Animal reach: `livestock-tick.ts:838` -> `livestock-ration.ts:925-931`; `HEAT_BANDS.intakeOnsetC
  = 32` (`livestock-ration.ts:845`) - confirmed.
- Worker reach: `labor-system.ts:797-798` -> `safety-system.ts:70-76` - confirmed.
- Herd heat-window alert from spiked truth: `observe-alerts.ts:2718-2722` - confirmed.
- NAV entry: `scoring.ts:777` - confirmed.
- Published band and its duplication: `observe-views.ts:472-474`, `:751-759`, `:1774-1782` -
  confirmed, fix partially already implemented.

Could not be verified / corrected:

- The public forecast does not include the spike: `forecastWeatherWithConfidence` is called
  without field/catalog (`tools/registry/observe.ts:551-556`), so `forecastWeather` reads raw
  `dailyWeather` (`weather.ts:597-598`). The original report's claim that "the spiked temperature
  is what ... forecast read" was wrong; F79-4 was regraded Low -> Medium.
- Direct `dailyWeather` callers (`agronomy.ts:377`, `labor.ts:2067`, `greenhouse-climate.ts`,
  `forage.ts`, `observe.ts:529`) bypass the spike while `weatherForRunDay` callers see it -
  recorded as NEW-01.

Key queries used: `HEAT_SPIKE|heatSpike|heat-spike`; `floweringHeatYieldFactor`;
`heatIntakeFactor\(`; `thermalReserveForHerd`; `dailyWeather\(`; `forecastWeather\(`;
`weatherForStateRead\(|resolveWeatherForDay\(`; `applyClimateRegime`.

Evidence-class summary: every enhancement claim is source-verified with file:line; the economic
magnitude remains unmeasured (runtime not re-probed).
