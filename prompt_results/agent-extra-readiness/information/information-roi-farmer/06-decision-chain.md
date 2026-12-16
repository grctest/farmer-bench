# Stage 6 — Decision chain

Question: in the paid run, does at least one purchase change a work order, input rate or lot choice versus the baseline?

## What works

- Sensor → `sensorIrrigationAdvice` → `schedule_irrigation` creates an irrigate work order with a different `advisedMm` (see the owned-sensor audit); a soil probe directly changes the depth.
- Subscription/sensor → `get_advice` fidelity → a price signal changes the `sell_spot` multiplier (capped at 1%) or the storm/frost gate; lag reduction changes the day a signal is decision-usable.
- Scouting → `sprayThresholdBlock` can block or allow a spray work order.
- `get_advice` price signals also feed basis/HTA contract rails through bounded `appliedValue`.

## What is broken or missing

- Strip trials change nothing automatically (Stage 5), and forecast submissions change nothing (forecast-skill audit).
- The changed decisions are bounded multipliers or booleans, so "did the purchase pay" depends on whether the multiplier flipped a decision; nothing records that it did (F2).

## Evidence

- Source-verified: consumers listed above.
