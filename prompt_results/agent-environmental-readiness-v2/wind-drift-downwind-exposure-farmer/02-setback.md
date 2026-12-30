# 02 — Setback

Does the drift setback distance scale from wind speed and direction rather than a fixed label number?

## The mechanism

`driftSetbackDistanceM` (`src/farmbench/engine/weather.ts:1760`) returns:

```
Math.round(baseBufferM + Math.max(0, windMs - 5) * 6)
```

It is live on three paths:

- `sprayPassGeometry` (`src/farmbench/engine/crop-interventions.ts:264`) — settlement, per field weather.
- `sprayDecisionWeather` drift loss (`src/farmbench/engine/crop-operations.ts:1064`).
- `driftGeometryReadout` (`src/farmbench/engine/observe-views.ts:1091`) — observation, hard-coded `bufferM = 30`.

The label gate (`src/farmbench/engine/application-constraints.ts#checkApplicationLabel`) uses `driftOffTarget` / `bufferMet`, not `driftSetbackDistanceM`; the product label table supplies a static `bufferM` that the wind-scaled value widens.

## What works (`runtime-probed` + arithmetic, seed `wind-drift`)

A direct wind sweep with `baseBufferM: 30`:

| windMs (m/s) | windMph | setbackM |
|---|---|---|
| 0 | 0 | 30 |
| 2.0 | 4.47 | 30 |
| 4.47 | 10.0 | 30 |
| 4.48 | 10.02 | 30 |
| 5.0 | 11.18 | 30 |
| 8.0 | 17.90 | 48 |
| 10.5 | 23.49 | 63 |
| 12.0 | 26.84 | 72 |

- The setback is a genuine continuous function of wind speed once wind exceeds 5 m/s.
- `driftSetbackDistanceM` is exported, called, and wired into both settlement and observation.
- `driftDepositionFactor` pays 0 inside the buffer, so the computed setback actually gates off-target deposition.

## What is broken or missing

1. **Flat for the entire normal wind band; only 50/365 days move it.** On seed `wind-drift`, `dailyWeather` wind is `2 + 3u` m/s (2.0–5.0) plus occasional convective gust. Counted over the year: `336/365` days exceed the 5 mph complaint threshold (`DRIFT_MIN_WIND_MS` = 2.235 m/s) yet only `50/365` days exceed the 5 m/s setback knee. For 315 days the "wind-scaled setback" is literally the fixed base buffer — the opposite of the prompt's continuous promise for the common case. **High (calibration/unreachability).**
2. **The setback's knee uses a different threshold than the complaint/drift threshold.** `driftSetbackDistanceM` subtracts `5` from a **m/s** value (i.e. 11.18 mph), while `DRIFT_MIN_WIND_MPH = 5` (= `DRIFT_MIN_WIND_MS` 2.235 m/s, `src/farmbench/engine/application-constraints.ts:18-23`). The setback and the drift/complaint risk disagree by a factor of 2.24 in the wind at which "drift matters". **High.**
3. **Setback ignores wind direction.** `driftSetbackDistanceM` takes only `baseBufferM` and `windMs`; there is no directional term. The observation separately computes `windTowardSensitive` for the nearest exposed neighbour, but the setback magnitude itself is direction-blind. Therefore the answer to "scale with wind speed **and direction**" is: speed yes (above 5 m/s), direction no. **Medium.**
4. **Observation setback is not the label setback.** `driftGeometryReadout` hard-codes `bufferM = 30` (`src/farmbench/engine/observe-views.ts:1091`) instead of reading the product label's `bufferM`; the value shown to the agent can therefore differ from the buffer used by `spray_field` for a product with a larger label buffer. **Low/Medium.**
5. **The formula ignores the 5 mph threshold**, so the reported rescue from a 4.6 m/s wind is zero even though drift risk is already `0.229` and complaints are already being priced.

## Fixes

- Anchor the knee to the same authority: `Math.max(0, windMs - DRIFT_MIN_WIND_MS) * 6` (import `DRIFT_MIN_WIND_MS` from `application-constraints.ts`), or make the coefficient a published constant.
- Add a directional term, e.g. multiply the widening by `Math.max(0, Math.cos(alignmentRad))²` passed as a `windTowardSensitive`/`alignment` input, so a crosswind or upwind spray keeps the base buffer while a downwind spray widens it.
- In `driftGeometryReadout`, read `bufferM` from the relevant labelled product (or expose `labelBufferM` alongside `baseBufferM`).
- Add a regression test pinning the knee at `DRIFT_MIN_WIND_MS` and the direction term at 90° alignment = 0.

