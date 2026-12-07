# Stages 1–3: identity, pressure model, advisory-only trap

Entity `soybean_aphid`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Profile row | insect, soybean, base 8 / upper 30 °C, 420 DD, action 0.18, 2200¢/ac, eff 0.8, maxLoss 0.2, stages vegetative+flowering, no wetness threshold | `pests.ts:363-376` | source-verified |
| Stage gate | `susceptibleStages` in `profileForCropState` and `pestPressureComponents` | `pests.ts:547-553`, `agronomy.ts:958-968` | source-verified |
| Degree-day math | mean capped to base..upper minus base | `pests.ts:749-771` | source-verified |
| Leaf wetness | rain/dew formula | `pests.ts:777-802` | source-verified |
| Infection pressure | disease-only; throws for non-disease profile | `pests.ts:869-902` | source-verified |
| Live seeded pressure | `advancePestPressure` in `pestPressureComponents` | `agronomy.ts:922-954`, `pests.ts:87-116` | source-verified |
| Advisory degree-day pressure | `observe-alerts.ts:1930`, `field-work-advisory.ts:232` | `pests.ts:905-923` | source-verified |
| `pestDailyGrowth` | no production caller | `pests.ts:1062-1108` | source-verified |
| `projectResistanceTrajectory` | no production caller | `pests.ts:1192-1227` | source-verified |
| Threshold alert | `pestObservationAlerts` publishes a `spray_field` alert | `pests.ts:634-699`, `observe-views.ts:3428` | source-verified |

## Trace and judgement
- **Stage 1: fully functional.** Profile loads with documented numbers,
  `cropIds: ['soybean']`, stage gating is live, and `scout_field` exposes
  state-derived pressure/quality/epidemiology.
- **Stage 2: partially functional.** Seeded bounded insect accrual with thermal
  scaling is live. `diseaseInfectionPressure` is not applicable to this insect;
  leaf wetness is not part of its model (consistent with no wetness threshold).
- **Stage 3: correctly separated.** `pestDailyGrowth` and
  `projectResistanceTrajectory` are unused in production; `pestDegreeDayPressure`
  is advisory/forecast only. The live aphid path is `advancePestPressure`, and it
  also drives the beneficial-suppression seam (see stage 7–8). The prompt's note
  that `pestObservationAlerts` publishes is confirmed.
