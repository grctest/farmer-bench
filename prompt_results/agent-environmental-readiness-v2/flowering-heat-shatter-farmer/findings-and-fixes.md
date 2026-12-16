# Findings and fixes - flowering heat and shatter

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Defining heat thresholds are effectively unreachable on the audit seeds

- Evidence: the prompt's caveat records it, and the source is consistent:
  `FLOWERING_HEAT_RULES` thresholds are 32-38 C (`timing-curves.ts`) while
  `MONTHLY_NORMALS` tMax peaks at 30 C (July) with +-1 C jitter plus a bounded
  persistent offset (`weather.ts`). Reaching 32 C at flowering needs an extreme
  draw.
- Impact: the flowering-heat branch is calibrated but rarely exercised, so the
  agent is not really rewarded for dodging heat and the benchmark does not
  measure it.
- Fix: add a warm-tail component to the generator (e.g. a seeded heat-wave
  multiplier that can push tMax to 35-38 C a few days per summer) or a
  scenario/seed that guarantees a heat event at flowering, plus a band test that
  asserts the threshold is crossed on that scenario.

## Medium

### M1. Graded heat loss collapses the calibrated band to its midpoint

- Evidence: `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`
  uses `(rule.minimumLossPctPerDay + rule.maximumLossPctPerDay) / 2`.
- Impact: corn always loses 7.5 pp/day; the published 5-10 band never varies
  with severity.
- Fix: interpolate the per-day loss by exceedance
  `(maxTempC - thresholdC) / (killThresholdC - thresholdC)` clamped 0..1.

### M2. Anthesis projection is not weather-updated

- Evidence: `lat.md/crops.md#Crop development` documents
  `predictedFloweringDayFor` as using `CALIBRATED_DAILY_GDD`; the forecast is
  only 7 days.
- Impact: planting-date steering cannot respond to the season's real heat.
- Fix: blend the 7-day weather forecast with normal GDD for the projection and
  label the basis; publish the projected anthesis window beside the planting
  window.

## Low

### L1. No anthesis sub-window

- Evidence: the stand stage is a coarse label; hot days count for the whole
  `flowering` stage.
- Fix: persist an anthesis start/end from GDD fractions and count hot days only
  inside it.

### L2. Heat/shatter not itemised in the explain block

- Evidence: `harvestExplainView` limiter rows do not include `floweringHotDays`
  or the shatter factor.
- Fix: add both as limiter rows with their own loss shares.

## Checked and working

- Hot days are counted only in the rule stage via `floweringHeatGroup`, and the
  graded and kill thresholds are applied by `evaluateCropKillGates`.
- `floweringHotDays` persists on the stand and the harvest lot.
- `shatterLossFactor`/`standingShatterPct` price late dryness both before and at
  harvest, and the calibrated soybean curve is live.
