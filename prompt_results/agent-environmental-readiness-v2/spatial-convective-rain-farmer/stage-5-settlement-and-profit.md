# Stage 5 — Settlement and profit

**Design intent.** The prompt asks whether a fixed-seed 365-day year rewards spatial diversification, or whether correlation is cosmetic. `lat.md/scoring.md#NAV and outcomes` defines the score.

**Exposed / reachable / functional**

- Per-field rain from `fieldWeather` flows into `updateSoilWithFlux` (`agronomy-field-weather.ts:203-211`) → soil water → `etWaterQualityFactor`/waterlogging quality (`agronomy.ts:973-978`, `:1138-1154`) → `cumulativeQuality` → biological yield → graded lots and cash (`lat.md/crops.md#Yield and harvest`). Two fields with different convective correlation therefore settle differently on the same day; the mechanic is not cosmetic at the field level.
- Realism zone stands advance with field-local weather too (`agronomy.ts:1244-1260`), so within-field spatial variation can also reach settlement under `--ruleset realism_v1`.

**Broken / missing for an AI agent**

- There is **no spatial-correlation counterfactual**: `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`) has no spatial/weather-correlation lens, and the paired `environmental_steward`/`environmental_neglect` drivers vary unrelated quality setpoints.
- Because the agent cannot relocate fields (stage 4), no committed fixed-seed year can compare a diversified versus concentrated footprint; the prompt's example seed 1 is unprofitable (`docs/reference/scripted-year-baseline.json:16-21`; seeds 2/3 profitable at `:26-42`).
- `SPATIAL_WEATHER_CORRELATION` temperature/solar thresholds remain unconsumed, so the countywide portion of the calibration cannot be credited in a score.

**Fix.** Add a `spatial_correlation` scenario pair (clustered vs spread locations via the new siting tool) with a published NAV/variance delta on a profitable seed, and wire `spatialCorrelationPasses` into the crop weather quality path or document it as a calibration-only check.
