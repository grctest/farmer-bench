# Stage 2 — Weather-driven mineralization

**Design intent.** `lat.md/crops.md#Soil` says warm wet days release N into the plant-available pool; the prompt requires a real flux, not a constant.

**Exposed / reachable / functional**

- `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:438-557`) is called on every field tick from `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts:203-211`) with `airTempC` from real field weather and ET/precip from the same source.
- It calls `dailyNitrogenMineralizationKgHa` (`soil.ts:510-517`, definition `:741-789`) with live soil temperature, water content relative to wilting point/field capacity/saturation, and moves active organic N → ammonium and total N (`soil.ts:541-546`). Temperature factor `2**((T-20)/10)` and a water factor make warm, moist days mineralize faster.
- `SOIL_NITROGEN_BASELINES.activeOrganicNitrogenKgHa` (2,500 for loam, `soil.ts:116-122`) provides a real, depletable source pool.

**Broken / missing for an AI agent**

- Mineralization flux is reported only inside `SoilUpdateResult.nitrogenProcessFlux` (`soil.ts:551-555`) and discarded by the caller (`agronomy-field-weather.ts:212` uses only `.soil`); it never reaches an observation or tool, so the agent cannot see that warm wet days are releasing N.
- No calibration check ties the 0.005/day rate (`soil.ts:754`) to a measured Iowa mineralization band.

**Fix.** Store `nitrogenProcessFlux` on the field stand/soil seam, accumulate it through `accumulateNitrogenProcessFlux`, and expose it in `get_nitrogen_balance` and `buildObservation`.
