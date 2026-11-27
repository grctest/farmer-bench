# Stage 3 — Heavy-rain crusting

**Question**: does a post-planting heavy-rain day actually apply emergence loss, or only print a notice?

## What works (source-verified + runtime-probed)

- **Rain events exist at crusting intensity**: runtime probe of `dailyWeather('1', day)` for days 1-365 found 4 days with ≥25 mm — day 45 (31.5 mm), 135 (26.5 mm), 151 (46.0 mm), 178 (25.9 mm). `lat.md/weather.md#Daily weather` documents the Gamma bands and scaling that produce these.
- **Calibrated curve**: `timing-curves.ts#CRUSTING_EMERGENCE` (lines 438-449) sets a 25 mm / 48 h threshold on `loam` and `clay_loam`, with 20-35 % emergence loss rising linearly to 75 mm; `#crustingEmergenceLossFraction` (lines 452-479) implements it.
- **Live consumption**: `crop-zones.ts#cropWeatherStress` (lines 1422-1472) builds `crustRain48hMm` from `field.rainMmLast24h + dayRainMm`, requires `preEmergence` (stage `planted`/`emergence`) and `newCrustEvent` (>0.5 mm increase), then applies the loss curve to `emergedPlantsPerAcre`. `agronomy.ts:1103-1110,1450-1463` writes `crustLossPct`, `emergedPlantsPerAcre`, `crustRain48hMm`, `replantRecommended` into stand telemetry.
- **Yield effect**: `agronomy.ts:1279` multiplies physical quality by `crustEmergenceFactor`. This is a real state mutation and settlement input, not a notice.
- **Deprecation handled**: `timing-curves.ts#crustingStandFactor` (lines 220-239) delegates to `crustingEmergenceLossFraction`, so published callers share one curve.

## What is broken / missing

- `crustingStandFactor` hard-codes soil texture `'loam'` (line 238), so any caller still using the legacy name gets loam behavior on a clay-loam or sandy field. Low impact because no live engine caller uses it (grep found only docs/tests), but it is a documented published symbol.
- The fallback accumulator at `crop-zones.ts:1435-1437` when `field.rainMmLast24h === undefined` uses `stand.crustRain48hMm * 0.875 + dayRainMm / 4` — a 12.5 % decay and quarter-rain weight that does not match the 24 h + 48 h accumulator semantics in `weather.ts#nextFieldRainAccumulator`. Before the first night update this understates the crusting window.
- `crop-operations.ts:1634-1671` rolling tool can halve both `crustRain48hMm` and `crustLossPct` when `earnsBonus`, or add 5 mm / 5 pp when rolling too wet — a second, independent crust state writer. Both writers are deterministic but use different curves; document the interaction or unify.

## Fix

Route the fallback through `nextFieldRainAccumulator` rather than the ad-hoc 0.875/0.25 weights; make `crustingStandFactor` accept an optional soil texture (default `'loam'`) rather than hard-coding it.
