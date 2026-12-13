# Stage 2 - Pressure and infection model

Question: do the degree-day, leaf-wetness and infection helpers produce a seeded, bounded pressure for `white_mould` on soybean?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | degree days from daily mean, capped | `src/farmbench/engine/pests.ts:749-771` | source-verified | pass |
| Executed | wetness rain/dew formula | `pests.ts:777-802` | source-verified | pass |
| Executed | infection formula | `pests.ts:869-902` | source-verified | pass |
| Effective | live infection on the stand | `src/farmbench/engine/crop-zones.ts:1926-1966` (`cropWeatherStress`) | source-verified | pass |
| Effective | persisted each tick | `src/farmbench/engine/agronomy.ts:1934-1936,2035` | source-verified | pass |
| Effective | fungicide coverage cuts pressure | `crop-zones.ts:1948-1965` | source-verified | pass |
| Effective | bounded 0..1 | `pests.ts:898-901` | source-verified | pass |

## Trace

For a soybean stand in flowering/grain fill, `cropWeatherStress` selects white mould as the disease profile and computes `diseaseInfectionPressure` from GDD share, wetness above the 16 h threshold, canopy susceptibility and rotation inoculum, cut to 30% after a matching fungicide. The value is bounded and persisted as `stand.infectionPressure`. Because the telemetry is last-value, a mature stand (outside white mould's stages) recomputes it as 0, overwriting the season's peak - see stage 4/6.

## Verdict

Pressure model: **fully functional** for the formula and bounds; the last-value persistence is a settlement gap.
