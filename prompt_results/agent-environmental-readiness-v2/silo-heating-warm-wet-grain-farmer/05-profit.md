# Stage 5 — Profit

Question: does a fixed-seed warm wet year show a real bushel loss versus an aerated counterfactual, with the event gate matching the risk predicate?

## What works

- **source-verified** the loss is real and reaches NAV: quantity and value fall, the shrink ledger is balanced, and the grade ages down. A warm wet fixed seed therefore shows a measurable loss.
- **source-verified** the event gate and the loss predicate share `SILO_HEATING_GRAIN_THRESHOLDS`/`SILO_HEATING_OILSEED_THRESHOLDS`, so they cannot disagree *if* the proposed event is ever wired.
- **source-verified** mitigation costs are priced, so the comparison "aerate vs. don't" has both arms.

## Gaps

- **source-verified** `SILO_HEATING_EVENT_PROPOSAL` is explicitly "not yet wired into events.ts" - there is no `silo_heating` event in the catalog, so the event gate never runs. The loss is deterministic instead, which is arguably better but means the "event" stage is only a proposal.
- **committed-artifact** the prompt notes a 1-day condition proxy; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares
  aerated vs. non-aerated storage. The counterfactual advantage is inferred.
- The 25 °C fallback can make aeration look useless (temperature unchanged) or make the loss fire in a cool unprobed bin.

## Fix

- Wire (or delete) the `silo_heating` event proposal, resolve the temperature from persisted bin/aeration state, and add a `grain_aerated`/`grain_warm_held` lens with a NAV metric.
