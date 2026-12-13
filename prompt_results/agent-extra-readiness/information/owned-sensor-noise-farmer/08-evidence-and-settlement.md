# Stage 8 - Evidence and settlement

Verdict: **partial**. Source evidence shows the A/B should change the advice multiplier and keep NAV neutral, but the fixed-seed A/B was **not re-probed** in this batch.

## What the stage promises

A fixed-seed A/B (with and without the purchase) should show an advice/decision
change plus correct scoring, or the purchase is cosmetic.

## What the source predicts for a seed-1 A/B

- Without a sensor: `moistureNoiseMultiplier` = 1, error up to +/-12 mm,
  `confidencePct` = 0.
- With an installed soil probe: multiplier 0.62, error up to +/-7.44 mm,
  `confidencePct` = 38 (sensor-irrigation.ts:162-226; catalog
  info-sensors.ts:47-58).
- NAV: cash -24,000 cents (the probe price) and sensors +24,000 cents at
  purchase, so the total is unchanged until the 1,460-day lifetime expiry
  (scoring.ts:385-408).
- The recommendation (`advisedMm`) can differ because the seeded error is
  scaled by the multiplier; the exact hidden moisture is public anyway
  (stage 5).

## Existing test evidence

- `tests/unit/tools/information-economy.test.ts` exercises purchases.
- `tests/duplicate-installs.test.ts`, `tests/unit/contractfixes-info.test.ts`,
  `tests/unit/engine/effect-completeness.test.ts` cover the sensor seam.
- No test covers drift accrual, recalibration or expired-sensor advice; grep
  for `recalibrate` in tests returns no sensor test.

## What is missing for an AI agent

- The A/B itself: **not re-probed** (batch rule: no full suite, no game run).
- A regression test that an expired sensor stops tightening
  `sensorIrrigationAdvice` (currently it does not; SN-03).
- A reachable recalibration tool (SN-01).

Runtime: **not re-probed**.
