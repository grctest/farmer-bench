# Heavy-rain crusting

## Scope

Does a post-planting heavy-rain day actually apply emergence loss and reduce emerged stand, rather than only printing a notice?

## What works

- **The curve is calibrated and deterministic.** [`CRUSTING_EMERGENCE`](../../../src/farmbench/engine/timing-curves.ts#L440) / [`crustingEmergenceLossFraction`](../../../src/farmbench/engine/timing-curves.ts#L450) return 0 at ≤ 25 mm or on non-`loam`/`clay_loam` textures, and a linear 20% → 35% loss over 25 → 75 mm. *source-verified, unit-tested.*
- **The weather series produces crusting-intensity rain.** For seed 1 the daily series has 133 rain days; regional days above 25 mm are day 45 (31.5 mm), 135 (26.5), 151 (46) and 178 (25.9). Field-level `fieldWeather` for F-001 is above 25 mm on days 45 (34.2), 54 (27.1), 64 (27.1), 135 (25.9), 151 (56.1) and 178 (42.5). [`dailyWeather`](../../../src/farmbench/engine/weather.ts#L460) and [`fieldWeather`](../../../src/farmbench/engine/weather.ts) are the live producers. *runtime-probed, source-verified.*
- **On a whole-field stand the loss is applied and persisted**, not just printed: seed 1 legacy control at day 55 (rain 27.1 mm) set `crustLossPct: 20.63`, `crustRain48hMm: 27.1`, `emergedPlantsPerAcre: 22350.59`; day 56 set `crustLossPct: 20.96`, `emerged: 17665.91`, `replantRecommended: true`. `withStandTelemetry` writes the fields and `get_field_status` / `get_replant_advice` read them back. *runtime-probed.*
- **Crusting feeds quality (yield) as well as telemetry**: `crustEmergenceFactor` multiplies `physicalQuality` in [`cropWeatherStress`](../../../src/farmbench/engine/crop-zones.ts#L2000), which becomes the per-tick daily quality product in `advanceFieldCrop`. *source-verified, runtime-probed.*
- **Rain does block field work through saturation.** On seed 1 the probe recorded `trafficable: false` (`soilTrafficabilityReason` → `saturated`) on day 55 and many following days; `plant_field` refuses with `FIELD_NOT_TRAFFICABLE` unless `trafficOverride: true`. Crusting itself is not a trafficability input. *runtime-probed, source-verified.*
- **Alerts fire for a crusted whole-field stand** (`crop:crust:F-001` at ≥ 10% loss, `crop:replant:F-001` when below threshold), both naming `get_replant_advice`. *runtime-probed.*

## What is broken or missing for an AI agent

1. **CRITICAL — crusting never runs on the default zoned field.** `SPATIAL_DEFAULTS` gives every field zones, and `plant_field` stores the stand on `zone.cropStand` (whole-field `field.cropStand` stays `undefined`). The only call to `cropWeatherStress` is in the whole-field branch of [`createAgronomySystem`](../../../src/farmbench/engine/agronomy.ts#L1647); the zone loop (`advanceAllZones`, ~line 2156, and its `qualityForZone` callback) has **no crust code and no crust telemetry**. Runtime probe seed 1: after planting day 51, day 55 rain = 27.1 mm, zone stands remained `stage: 'emergence'` with no `crustLossPct`; `field.cropStand` remained `null` through day 60. The entire heavy-rain crusting tech tree is unreachable through the public tool surface on default runs. *runtime-probed, source-verified.*
2. **The same rain event is applied twice on consecutive days in the whole-field path.** The guard `newCrustEvent = preEmergence && crustRain48hMm > priorRain48hMm + 0.5` (line 2021) re-fires on day D+1 when the 48 h total creeps up by 1.1 mm (`27.1 → 28.2`). Seed 1 applied 20.63% on day 55 then 20.96% on day 56, compounding to `28,160 → 17,665.9` emerged plants (a ~37% total loss) from one 27.1 mm event. The persisted `crustLossPct` reports only the latest event, not the cumulative loss, while `emergedPlantsPerAcre` compounds. *runtime-probed, source-verified.*
3. **No zone-level crust telemetry exists at all**, including in `observe-views.ts` `crustIncident` (which also reads `field.cropStand`) and `withStandTelemetry` (returns the field unchanged when `field.cropStand` is undefined). *source-verified.*
4. **`crustingStandFactor` is an unused advisory alias** (delegates to the loam curve) and is not a settlement path; the docs say so, but it still sits in the export surface beside the live function and can mislead.
5. **Trafficability docs drift**: `lat.md/weather.md` says non-trafficable days are freeze-driven because the wet threshold is rarely reached; the seed 1 probe found `trafficable: false` due to `saturated` from day 55 through day 60 (and again later). *runtime-probed, docs conflict.*

## Fixes

- **Wire the crusting calculation into the zone loop, not only the whole-field loop.** In `createAgronomySystem`'s `qualityForZone` callback, call a per-stand version of `cropWeatherStress` for each `zone.cropStand` (using the zone soil texture, `field.rainMmLast24h` + `localWeather.precipMm`) and multiply `crustEmergenceFactor` into the zone `physicalQuality`; call `withStandTelemetry`-equivalent for the zone's `cropStand`.
- **Stop re-applying one event.** Track the event's peak rain (or the simulated day the event was applied) on the stand and only apply a new loss when `crustRain48hMm` exceeds both the prior value and the previous event's peak, or when a new 48 h window starts independently. Make `crustLossPct` cumulative and keep the per-event loss in `crustEventLossPct`.
- Surface per-zone `crustLossPct`, `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `replantRecommended` in `get_field_status(include_zones)` and in `get_observation`.
- Fix `withStandTelemetry` consumers to address zone stands as a list rather than only the whole-field stand.
- Align `lat.md/weather.md` Work windows text with measured wet-threshold saturation days, or recalibrate `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`/`TRAFFICABILITY_MAX_WFPS` so the docs match.

## Evidence

- Evidence classes: `runtime-probed`, `source-verified`, `unit-tested`.
- Probes: seed 1 zoned field days 51–60; seed 1 legacy whole-field days 54–62; direct `dailyWeather`/`fieldWeather` enumeration for days 1–200.
- Existing tests: `tests/unit/engine/w5-crop-environment-wiring.test.ts` (crust thinning; zero loss outside band) passed.
- Related docs: [`lat.md/crops.md`](../../../lat.md/crops.md), [`lat.md/weather.md`](../../../lat.md/weather.md), [`lat.md/spatial-realism.md`](../../../lat.md/spatial-realism.md), [`lat.md/land-water.md`](../../../lat.md/land-water.md).

