# Stage 2 - Pressure and infection model

Question: do the degree-day, leaf-wetness and infection helpers produce a seeded, bounded pressure for `gray_leaf_spot` on corn/corn_early?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | degree days from daily mean, capped | `src/farmbench/engine/pests.ts:749-771` | source-verified | pass |
| Executed | wetness rain/dew formula | `pests.ts:777-802` | source-verified | pass |
| Executed | infection formula | `pests.ts:869-902` (`thermal x wetness x canopy x (0.6 + 0.4 x inoculum)`) | source-verified | pass |
| Effective | live infection on the stand | `src/farmbench/engine/crop-zones.ts:1926-1966` (`cropWeatherStress`) | source-verified | pass |
| Effective | persisted on the stand each tick | `src/farmbench/engine/agronomy.ts:1580-1588,1934-1936,2035`; `crop-zones.ts:1797-1833` (`withStandTelemetry`) | source-verified | pass |
| Effective | fungicide coverage cuts pressure | `crop-zones.ts:1948-1965` (`recentFungicide ? 0.3 : 1`) | source-verified | pass |
| Effective | bounded 0..1 | `pests.ts:898-901` | source-verified | pass |

## Trace

For a corn stand in a susceptible stage, `cropWeatherStress` selects the disease profile with `profileForCropState(corn, {disease:1}, {stage})` - gray leaf spot while its stages hold - and computes `diseaseInfectionPressure` from `stand.gddAccrued`, wetness hours, stage canopy susceptibility and rotation inoculum, reduced to 30% if a matching fungicide completed recently. The value is persisted as `stand.infectionPressure` and read at harvest. It is bounded 0..1 and weather-derived; the seeded weather makes it reproducible for a fixed seed.

## Verdict

Pressure model: **fully functional** for this disease.
