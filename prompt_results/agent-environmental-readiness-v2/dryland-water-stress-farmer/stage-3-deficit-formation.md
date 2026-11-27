# Stage 3 — Deficit formation

**Verdict: The ET-deficit calculation is live, but the defining drought multiplier is unreachable on the example seed.** Dry-spell deficits form only from ordinary soil drying; the calibrated severe-drought event never arms, so ET potential stays generic.

## Design intent

`lat.md/crops.md#Yield and harvest` specifies `1 − Y/Ym = Ky × (1 − ETa/ETm)`; `lat.md/weather.md#Daily weather` makes ET0 part of the daily record; the persona expects stage-weighted deficits to accumulate during a dry spell.

## Traced caller chain

`agronomy.ts#etWaterQualityFactor:142-168` → `yield.ts#etDeficitYieldFactor:293-309` with `etActualMm = soilWeatherFlux.waterFlux.evapotranspirationMm` and `etPotentialMm = (localWeather.et0Mm × (drought ? 1.5 : 1)) / 4` (`agronomy.ts:1432-1443`) → stage via `waterStressStageFor` (`:1444-1448`) → `waterQuality` → `advanceFieldCrop` (`:1502-1507`).

## What works (source-verified)

- `etDeficitYieldFactor` clamps ETa/ETm to ≤1 and applies `1 − Ky × (1 − ratio)` (`yield.ts:307-309`), so a genuine soil-moisture shortfall lowers the water-quality channel.
- The drought branch raises ETm 1.5× and suppresses rain (`agronomy.ts:1437`, `agronomy-field-weather.ts:252,268`), widening deficits when an event is active.
- Telemetry `etDeficitFactor` is written to the stand (`agronomy.ts:1474-1479`) and observed (`observe-views.ts:2030-2031`).

## What is broken / missing for an AI agent (source-verified / probed)

- `[runtime-probed]` Replicating `createEventSystem`'s catalog roll for seed `"1"` across all 365 days × 4 phases with `uniform(seed,'events',day,rngPhaseCoordinate(0,phase,'event',id),0)` and `p_tick = 1-(1-p)^(1/1460)` produced **zero** triggers for `drought` (p=0.12), `frost`, `hail`, `heat_wave`, `flood`, `pest_outbreak`, `cold_snap` and `heat_dome`; seed `"2"` produced one `heat_wave` (day 50). This is a reimplementation of the source roll, not a full dispatcher run. Therefore the `drought ? …` branch never executes in the example season.
- `et0Mm` is `(tMean + 10)/5 + 0.5·u1` (`weather.ts:354`) — temperature-only, no crop coefficient or VPD — so "crop water demand" is really a generic atmospheric proxy.
- `etWaterQualityFactor` accepts `irrigated?: boolean` but never reads it (`agronomy.ts:143-168`); the rainfed-isolation flag is inert.

## How to fix

Add a fixed-seed drought scenario (or an `arm_drought` public tool / higher annual probability) so the 1.5× ET and rain suppression fire for the audit seed. Replace `et0Mm` in ETm with a crop-coefficient demand (`et0 × Kc(stage)`), and either consume or remove the `irrigated` argument. Add a seeded same-weather/different-soil-moisture counterfactual band.
