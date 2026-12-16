# Stage 4 - Weather and climate: good and bad

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | weather outlook on field status |
| Reachable | pass | seeded generator always supplies daily weather |
| Executed | pass | agronomy tick consumes local weather per field |
| Effective | pass | ET deficit, heat, frost, hail, crusting change stand quality |
| Observable | pass | forecast band and work-window readouts |
| Settled | pass | kill/quality verdicts persist on the stand and lot |
| Repeatable | pass | stream-addressed draws replay identically |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| GDD in Celsius, 1.8 scale for F | `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` | source-verified |
| Stage-weighted Ky consumed | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor` | source-verified |
| Flowering heat losses | `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | source-verified |
| Crusting/replant | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered` | source-verified |
| Frost/hail kill verdict ordered | `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` | source-verified |
| Flowering forecast is advisory | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` | source-verified |

## Findings

- CR-03 (Low): `predictedFloweringDayFor` is a planting-day projection at a
  calibrated daily GDD, not a weather-updated forecast; make the advisory label
  explicit wherever it is rendered.
