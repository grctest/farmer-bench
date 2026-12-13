# Findings and fixes - precision-agronomy-farmer

All findings are **source-verified** against current source (no runtime probe
authorized).

## Summary

Critical 0 - High 2 - Medium 1 - Low 0

| ID | Rank | Title |
|---|---|---|
| F08-01 | High | A 1-year strip trial can never reach a variety decision |
| PA-03 | High | `set_variable_irrigation` grants unverified caller multipliers up to 1.5 without normalisation |
| F08-02 | Medium | Sensor/subscription noise is advisory; information value is not priced |

## F08-01 (High): a 1-year strip trial can never reach a variety decision

- **Evidence:** source-verified. `src/farmbench/engine/strip-trials.ts#stripTrialEstimate`
  sets `confidence: 'high'` only when `results.length >= 3`; a trial with
  `durationYears = 1` (the published minimum, `STRIP_TRIAL_MIN_YEARS`) has exactly one
  season, so it is `'low'`. `#stripTrialVarietyDecision` returns `null` unless
  confidence is `'high'`, and `#settleStripTrialsNight` only records
  `recommendedVarietyId` from a non-null decision.
- **Where:** `strip-trials.ts#stripTrialEstimate`, `#stripTrialVarietyDecision`,
  `#settleStripTrialsNight`.
- **Why:** in a 365-day horizon only a 1-year trial can complete (2-3 year trials
  cannot), and that trial can never yield a decision. Information spend on trials
  therefore cannot change a later in-horizon decision, which contradicts the
  advertised 1-3 year experiment range. Separately, while the start-year season is
  pending, `nextResultYearIndex` returns `startYearIndex + 1` instead of the current
  year's day-300 result.
- **Fix:** grade confidence by estimate quality rather than a 3-season count - e.g.
  `high` when the 80% interval excludes zero with at least one season and enough
  replicates, `moderate` for a wider interval - or gate decisions on a configurable
  minimum confidence that a 1-year trial can satisfy; and return the actual next due
  year (`startYearIndex + completedYears` while that year's harvest day is ahead).
- **Positive regression:** a 1-year, 6-replicate trial with a large true difference
  yields a non-null decision at the day-300 settlement, and the alert's
  `daysUntilResult` counts down within the same year.
- **Negative regression:** a 1-year trial with overlapping variety yields returns
  `confidence` below the decision threshold, and no `recommendedVarietyId`.

## PA-03 (High): `set_variable_irrigation` grants unverified caller multipliers up to 1.5 without normalisation

- **Evidence:** source-verified. `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`
  accepts caller `rates[]` with `factor` in `[0.5, 1.5]` and known zone ids, with no
  cost, no evidence requirement and no normalisation. At settlement
  (`#settleVariableIrrigation`, consumed by `src/farmbench/engine/water-rights.ts:1835-1910`)
  each zone receives `effectiveMm = appliedMm * factor`, while water-right volume,
  irrigation energy and cost are computed from `appliedMm` (`volumeMl`,
  `energyKwh`, `costCents` at `water-rights.ts:1855-1890`).
- **Where:** `variable-irrigation.ts#setVariableIrrigation`,
  `#settleVariableIrrigation`; `water-rights.ts` irrigation settlement.
- **Why:** posting `factor: 1.5` on every zone yields 50% more root-zone water for
  the same charged volume, energy and water-right usage, with no measurement behind
  it. It is a free yield benefit from a caller-supplied number (the imagery path
  supplies the same field from noisy readings, but the standalone tool does not).
- **Fix:** normalise zone factors to an acreage-weighted mean of 1 before
  settlement (VRI redistributes a fixed pass rather than multiplying it), or clamp
  total effective mm to `appliedMm`; require a persisted prescription id (imagery or
  soil-test derived) for factors above 1; and reject factors that do not sum to the
  pass.
- **Positive regression:** with all zones at 1.5, the acreage-weighted effective mm
  equals `appliedMm * deliveryFactor`, and only the 1.0 baseline reaches that total.
- **Negative regression:** a caller cannot set factors without management zones, and
  a factor above 1 without a prescription is rejected as `VALIDATION_ERROR`.

## F08-02 (Medium): sensor/subscription noise is advisory; information value is not priced

- **Evidence:** source-verified. `sensorNoiseMultiplier`
  (`src/farmbench/engine/info-sensors.ts`) and `subscriptionNoiseMultiplier`
  (`info-subscriptions.ts`) feed scouting noise (`info-economy.ts:646`), trial noise
  (`info-economy.ts:949`) and moisture advice (`sensor-irrigation.ts:187`). No
  settlement reads sensor accuracy: yields, costs and prices are unchanged by it.
  `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts`) is
  described and implemented as descriptive - costs, precision and calibration, with
  no expected-return or ROI estimate.
- **Where:** `info-sensors.ts#sensorNoiseMultiplier`, `info-subscriptions.ts`,
  `info-value.ts#get_value_of_information`.
- **Why:** information purchases are real cash costs whose payoff is entirely
  agent-mediated, and the engine offers no way to compare spend with expected return.
  The noise reduction is real for observations but is not priced into any outcome.
- **Fix:** add an expected-value estimate (e.g. the distribution of advised
  irrigation/mm and scout detections weighted by their yield response) and publish
  it next to the costs in `get_value_of_information`; or explicitly mark the tool as
  non-ROI in the schema and docs and add a margin view for information spend.
- **Positive regression:** the VOI tool reports a positive expected return only when
  the noise reduction changes an advised action with a positive yield response, and
  zero when no decision changes.
- **Negative regression:** a sensor on a field with no crop or no decisions reports
  zero expected value, and no tool result exposes hidden truth.

## Prior findings re-checked (resolved)

- Imagery/sensor drift: `orderImagery` now multiplies noise by
  `weatherSensorMultiplier` (`src/farmbench/engine/imagery.ts#orderImagery`).
- VRI/management-zone reachability: live callers confirmed
  (`water-rights.ts:1835`, `imagery.ts#applyImageryPrescription`).
