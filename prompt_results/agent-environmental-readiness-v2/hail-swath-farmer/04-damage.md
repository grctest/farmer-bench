# Stage 4 - Damage

Evidence: **source-verified** from current `src/`. No runtime probe was run.

## What works (source-verified)

- `src/farmbench/engine/yield.ts#hailDamageFactor` (~434-454) returns
  `1 - intensity * stageWeight` with weights (emergence 0.85, vegetative 0.7,
  flowering 0.6, grain_fill 0.45, mature 0.25, planted 0.3, failed 0), so
  harder-hit and more sensitive stands lose more.
- Agronomy multiplies it into `physicalQuality` (`agronomy.ts` ~1848), which
  flows through `dailyQualityProduct` into `cumulativeQuality` and harvest
  (`phenology.ts` ~781-800).
- A young stand can be killed by hail via
  `crop-kill-gates.ts#HAIL_KILL_THRESHOLD` (0.6) when field intensity is high;
  background hail (≤0.3) can never kill (`crop-kill-gates.ts` ~220-229).
- A hail incident with real actions opens automatically
  (`events.ts` ~1102-1143; `emergency-response.ts` ~105-122).

## Gaps for an agent

- **Damage telemetry is unit-mixed** (H2). `hailDamagePct` is written as
  `(1 - hailQualityFactor) * 100` (`agronomy.ts` ~1974-1976, pinned by
  `tests/unit/engine/enh-weather-calibration.test.ts` ~255-260), but the alert,
  both replant flags and the flower overlay read it as a fraction
  (`observe-alerts.ts` ~1328-1335; `observability.ts` ~707-710, 2773-2776;
  `observe-views.ts` ~3887-3890; `crop-quality.ts` ~925-926). After any hail,
  `hailReplantRecommended` is effectively always true and the alert message is
  exaggerated 100x.
- **Zone stands never take partial hail damage** (H4): `advanceZoneTick`
  applies no hail quality factor (`crop-zones.ts` ~800-820), so zones only die
  at the kill threshold or not at all.
- **Damage telemetry is never cleared** (L4): `withStandTelemetry` merges only
  defined keys (`crop-zones.ts` ~1803-1814), so `hailDamagePct` persists after
  the event and keeps the alert/replant flags on.
- **The replant seam is dead** (L3): `CropWeatherStress.hailReplantRecommended`
  (`crop-zones.ts` ~1848-1854, 1899-1902) is computed from an input the only
  caller never supplies and is never read (`agronomy.ts` ~1603-1618).
- **Stage weights are unpublished** (L1), so an agent cannot judge urgency for a
  given crop/stage.
- **Hail is not a named limiter in the harvest explain block** (L2): it is
  folded into the quality split without a row
  (`observe-views.ts` ~2970+).

## Verdict

**Functional for whole-field stands**: swath intensity converts to real,
stage-weighted stand damage that reaches harvest. Zoned stands and the public
damage reads are not trustworthy yet.
