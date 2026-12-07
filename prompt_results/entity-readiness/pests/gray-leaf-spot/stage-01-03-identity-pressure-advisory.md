# Stages 1–3: identity, pressure model, advisory-only trap

Entity `gray_leaf_spot`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Profile row | disease, corn+corn_early, base 10 / upper 30 °C, 480 DD, wetness threshold 12 h, action 0.22, 3000¢/ac, eff 0.65, maxLoss 0.18, stages vegetative+flowering+grain_fill | `pests.ts:377-391` | source-verified |
| Stage gate | `susceptibleStages` filters profile choice | `pests.ts:547-553` | source-verified |
| Degree-day math | mean capped to base..upper minus base | `pests.ts:749-771` | source-verified |
| Leaf wetness | rain `min(24, precip*2.5)`, dew `min(10, max(0,12-tMin)/100*hum*1.5)` | `pests.ts:777-802` | source-verified |
| Infection pressure | `thermal*wetness*canopy*(0.6+0.4*inoculum)`, wetness `(hours - threshold*0.5)/threshold`, threshold 12 | `pests.ts:869-902` | source-verified |
| Live infection path | `crop-zones.ts#cropWeatherStress` computes `diseaseInfectionPressure` and persists `stand.infectionPressure` | `crop-zones.ts:1617-1668`, `agronomy.ts:1973-1974` | source-verified |
| Inoculum | `fieldHistory` count of same crop / 3, clamped | `crop-zones.ts:1657-1662` | source-verified |
| Recent fungicide damping | infection ×0.3 when `sprayControlRecently(...,'disease')` | `crop-zones.ts:1641-1666` | source-verified |
| Advisory degree-day pressure | `observe-alerts.ts:1930`, `field-work-advisory.ts:232` | `pests.ts:905-923` | source-verified |
| `pestDailyGrowth` | no production caller | `pests.ts:1062-1108` | source-verified |
| `projectResistanceTrajectory` | no production caller | `pests.ts:1192-1227` | source-verified |

## Trace and judgement
- **Stage 1: fully functional.** Profile loads with the documented numbers and
  a 12 h wetness threshold; stage gating is live; `scout_field` exposes
  state-derived pressure/quality/epidemiology.
- **Stage 2: functional for the live wetness model.** `diseaseInfectionPressure`
  is the real infection math and is driven by `leafWetnessHours` in the tick.
  The degree-day share gates pressure by 480 DD. It is seeded through weather,
  not a random draw, and is bounded to [0,1].
- **Stage 3: correctly separated.** `pestDailyGrowth` and
  `projectResistanceTrajectory` have no production callers; `pestDegreeDayPressure`
  is forecast/advice only. Leaf-wetness hours are, as the prompt states, part of
  the live infection math - but via `crop-zones.ts`, not the advisory band.
