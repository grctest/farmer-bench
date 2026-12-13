# Stage 02 - Site and soil: best and worst ground

**Verdict: Fully functional.** Soil class, pH, trafficability, compaction, stone, per-field weather and two-year rotation pressure all reach the canola decision path, and the legume-credit boundary is explicitly closed for canola.

## Claim under test

Canola wants well-drained, trafficable ground; small seed makes crusting especially punishing. Rotation interval 2 must be enforced, a preceding canola must raise pathogen pressure, and a preceding soybean/alfalfa/cover mix must **not** grant canola a legume N credit or the +2% rotation quality credit merely because canola is an oilseed.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Soil-class multiplier | Live | `soil-grading.ts#soilClassYieldMultiplier` -> `yieldPotential` at planting/harvest | source-verified |
| pH sufficiency | Live | `soil.ts#phQualityFactor` in agronomy `nutrientQuality` | source-verified |
| Trafficability | Live | `soil.ts#isTrafficable` gates GDD and work windows; `#soilTrafficabilityReason` published in `get_field_status` | source-verified |
| Compaction and stones | Live | `soilGradingQualityFactor`; stone sensitivity 0.7 for oilseeds in `stoneDamageProbability`; `stoneLoad` published | source-verified |
| Crusting after heavy rain | Live | `timing-curves.ts#crustingEmergenceLossFraction` via `cropWeatherStress`; a canola-specific crust/replant alert deadline is `observe-alerts.ts#canolaCrustAlertDeadlineRunDay` (final planting day fallback) | source-verified |
| Per-field rain/hail | Live | `weather.ts#fieldWeather`, `spatial/weather-field.ts#hailSwathForDay` | source-verified |
| Rotation interval 2 | Priced | `crop-quality.ts#ROTATION_INTERVAL_YEARS.canola = 2`; `#rotationAcceptance` returns a penalty (never a refusal); `#refinedRotationQualityFactor` charges consecutive-crop penalties | source-verified |
| Preceding canola raises pressure | Live | `rotationPathogenPressure` with the interval; canola is absent from `ROTATION_PATHOGEN_HOST_GROUPS`, so pressure is same-crop-only (CAN-07) | source-verified |
| Legume N credit excluded | Live | `crop-zones.ts#LEGUME_N_CREDIT_LB_AC` has no canola key (`legumeNCreditForCrop('canola')` = 0); the harvest legume-credit branch is `crop.id === 'soybean'` only | source-verified |
| +2% legume rotation quality excluded | Live | `crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS = new Set(['canola'])`, read by `#rotationQualityCreditEligibleSuccessor` inside `refinedRotationQualityFactor` | source-verified |
| Favourable non-legume rotation | Live | Consecutive-crop and pathogen/weed penalties clamp 0.72-1.05; a non-host predecessor returns the neutral factor | source-verified |
| Pollination option visible | Partial | `get_crop_guide` prose and `get_field_status.pollination` at flowering; hive reachability is CAN-02 (stage 05) | source-verified |

## Trace

- Agronomy per-field pass: `agronomy.ts#createAgronomySystem` -> `settleFieldWeatherAndSoil` -> `applyCropNutrientUptake` -> `advanceCropStandTick` with the six quality channels (management includes `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor`).
- Planting: `crop-completion.ts#applyPlantCompletion` -> `yieldPotential`.
- Persisted: `field.soil`, `field.compaction`, `field.stoneLoad`, `field.fieldHistory` (four seasons); validated by `state/invariants.ts#assertStateInvariants`.
- Observation: `get_field_status` (`trafficable`, `soil`, `soilClass`, `compaction`, `stoneLoad`, `trafficabilityReason`, `rotationPathogenPressure`, `fieldHistory`).
- Ledger/NAV: no direct posting; effects reach yield and NAV through harvest.

## Notes

- The legume boundary holds on both the quality-credit side and the N-credit side; this is the explicit negative claim the prompt asked to trace, and it is source-verified, not a broad oilseed-category match.
- Canola is not in a pathogen host group; see CAN-07.
