# Stage 4 - Damage

## What works (source-verified)

- `src/farmbench/engine/yield.ts#hailDamageFactor({intensity, stage})` returns
  `1 - intensity * stageWeight` with stage weights (emergence 0.85, vegetative
  0.7, flowering 0.6, grain_fill 0.45, mature 0.25, planted 0.3), so harder-hit
  fields lose more and sensitive stages lose more.
- The agronomy tick multiplies it into `physicalQuality` (line 1848), so it
  compounds through the daily quality product into cumulative quality and yield.
- A young stand can be killed outright by hail via
  `src/farmbench/engine/crop-kill-gates.ts#HAIL_KILL_THRESHOLD` when swath
  intensity is high; out-of-band stands keep the full stand by design.
- A hail-driven replant recommendation exists (`hailReplantRecommended` in
  `crop-zones.ts#cropWeatherStress`: deathCause hail or damage >= 0.35).

## Gaps for an agent

- Stage weights are engine-owned and not published in the crop guide, so the
  agent cannot judge how urgent harvest-before-hail is for a given crop/stage
  (Low).
- Hail damage is a quality-channel loss, not a distinct limiter in the harvest
  explain block (Low).

## Verdict

**Functional**: swath intensity converts to real stand damage.
