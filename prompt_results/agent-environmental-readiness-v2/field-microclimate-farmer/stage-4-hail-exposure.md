# Stage 4 — Hail exposure

**Verdict: Field-level multiplier live; cell-level swath ignores it.**

## Design intent

`lat.md/weather.md#Field weather` expects a field's hail multiplier to change damage from the same swath.

## What works

- [source-verified] `hailSwathIntensity` and `hailDamageForField` (`weather.ts`) multiply regional intensity by swath intensity and `hailRiskMultiplier`; `agronomy.ts` consumes `hailFieldIntensity` for grade loss.

## What is broken or missing for the agent

- [source-verified] The same multiplier is not applied in the cell path (`spatial/weather-field.ts:156-251`, see stage 2), so two fields with different `hailRiskMultiplier` can see identical cell-level weather inputs (M3).

## How to fix

- Thread the profile into `standardCellWeatherFor` and scale the swath factor by `hailRiskMultiplier` before calling `cellWeatherInputs`.

## Renewal (current source)

Stage is split: `hailSwathIntensity`/`hailDamageForField` (`weather.ts`) and agronomy apply the per-field `hailRiskMultiplier`, but the cell path (`spatial/weather-field.ts:156-251`) still ignores it (F1).
