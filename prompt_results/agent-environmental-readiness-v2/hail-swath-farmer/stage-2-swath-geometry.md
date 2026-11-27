# Stage 2 — Swath geometry

See [README.md](README.md). This stage asks whether a hail day produces a directional swath whose path depends on wind rather than hitting every field equally.

## What works

- `weather.ts#hailSwathIntensity` (`:1152-1194`) derives a seeded band offset and along-track position from the `weather` RNG stream, rotates it by `windDirectionDeg`, and returns 0 outside `width/2`. Its docstring at :1146-1151 explicitly states out-of-band fields stay undamaged. [[lat.md/weather#Field weather]]
- The live caller passes the real daily wind and field location: `src/farmbench/engine/agronomy.ts:939-948` supplies `windDirectionDeg: localWeather.windDirectionDeg` and `locationM` from `fieldWeatherProfileForField`. A seed-1 probe on day 200 returned swath intensities `0.00, 0.59, 0.70` for three fields at wind bearing 141° — geometry genuinely discriminates by position.
- Event severity is now consumed: `HAIL_EVENT_INTENSITY` (`src/farmbench/engine/crop-zones.ts:1150-1154`, low 0.45 / medium 0.7 / high 1) is read at `agronomy.ts:934-953`, replacing the old hardcoded `regionalIntensity: 1`.
- The per-cell stack is no longer dead: `weather-field.ts#hailSwathForDay` (`:64-88`), `#cellDelta` (`:96`) and `#cellWeatherInputs` (`:140`) are called by the realism grid tick at `src/farmbench/engine/spatial/grid-tick.ts:547-582`. [[lat.md/spatial-realism#Grid truth]]

## What is broken / missing for an agent

1. **The whole-field swath is neutralized downstream** — see [stage-3](stage-3-per-field-intensity.md); the geometry is computed correctly but its output is overridden by a regional floor before damage and kill.
2. **Two divergent swath implementations.** The whole-field path is wind-aware (`weather.ts:1152`); the per-cell path `weather-field.ts#hailSwathForDay(seed, fieldId, day, hailProbability)` takes **no wind parameter** (`:64-69`) and uses its own constants (`HAIL_SWATH_HALFWIDTH_*`, `HAIL_SWATH_PEAK_*` at `:24-31`). They share a name but not geometry, so a `realism_v1` run can disagree with `standard` about which cells were hit.
3. The dead second guard `if (perpendicular > width) return 0;` remains at `weather.ts:1187` after the `width/2` guard at :1186 — unreachable and misleading.
4. The per-cell path only runs when `gridTickEnabled`/grid data is present; a default `standard --seed 1` run has no grid, so only the (floored) whole-field path applies.

## How to fix

- Consolidate on one geometry kernel: extend `hailSwathForDay` with `windDirectionDeg` and have `hailSwathIntensity` derive from the same constants/rotation; keep standard hashes bit-identical when no grid exists ([[lat.md/architecture#Rulesets and comparability]]).
- Delete the unreachable `perpendicular > width` branch at `weather.ts:1187`.
- Add a seeded test asserting that two fields on opposite sides of a swath receive different intensities and that the swath bearing rotates with `windDirectionDeg`, in both `standard` and `realism_v1`.
