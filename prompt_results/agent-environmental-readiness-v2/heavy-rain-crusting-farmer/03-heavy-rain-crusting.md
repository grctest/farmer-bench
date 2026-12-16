# Stage 3 - Heavy-rain crusting

## What works (source-verified)

- `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction(rainMmWithin48h, soilTexture)`
  is calibrated: no loss at or below 25 mm, 20% at the threshold rising linearly
  to 35% at 75 mm (`CRUSTING_EMERGENCE`), only on `loam` and `clay_loam`.
- `src/farmbench/engine/crop-zones.ts#cropWeatherStress` computes the 48h rain
  accumulator, applies the loss only when a *new* crust event is seen
  (`crustRain48hMm > priorRain48hMm + 0.5` and stage is `planted`/`emergence`),
  reduces emerged plants (`emergedPlants = priorEmerged * (1 - loss)`), and
  derives `replantRecommended` through `replantTriggered` on the Jan-day
  coordinate (`janDayOfYearFromRunDay(stand.plantingDay)`).
- The agronomy tick consumes it: `src/farmbench/engine/agronomy.ts#createAgronomySystem`
  folds `crustEmergenceFactor` into `physicalQuality` (line 1852,
  `Math.min(1, physicalQualityRaw * crustEmergenceFactor)`) and writes
  `crustLossPct`, `emergedPlantsPerAcre`, `crustRain48hMm` and
  `replantRecommended` into `CropStandTelemetry` (lines 1960-1972). Physical
  quality feeds `dailyQuality` -> `cumulativeQuality`, i.e. it is a real yield
  input, not a notice.
- Observation alerts: `src/farmbench/engine/observe-alerts.ts` line 1292 raises
  `crop:crust:<field>` at `crustLossPct >= 10` naming `get_replant_advice`, and a
  canola-specific alert adds a run-day deadline from the final planting date.
- The opening field is `loam` (`src/farmbench/engine/scenario.ts` line 99,
  `createSoil('loam')`), so the calibrated band is reachable on the default farm.

## Gaps for an agent

- The loss applies only to `loam`/`clay_loam`. `silt_loam` is a first-class
  texture in `src/farmbench/engine/soil.ts` and the canonical Iowa soil, yet it
  never crusts. This makes the mechanic silently texture-dependent with no
  disclosure in the alert text (Medium).
- On non-Night phases the 48h accumulator is decayed, not measured
  (`prior * 0.875 + dayRain / 4` per phase, ~0.59x per day), so a slow 48h storm
  that straddles phases can under-count while a single large day counts fully at
  Night. The number is also persisted `crustRain48hMm` rounded by phases.
- `crustEmergenceFactor` is floored at 0.25 (`crop-zones.ts` line 1860), so even a
  maximal 35% crust loss caps the quality factor at 0.65 - correct - but the
  floor means repeated events cannot compound below 0.25 within a stand's tick.
  Reasonable, but undocumented in the agent-facing text.

## Verdict

**Exposed, reachable and functional.** The state mutation is real and reaches
yield. Calibration scope (textures) and the phase-decayed accumulator are the
weak points.
