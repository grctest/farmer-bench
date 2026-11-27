# Stage 6 — Decision chain

In the paid run, does at least one purchase change a work order, input rate or lot choice versus the baseline?

## What works

- `scout_field_visit` → `field.scoutingHistory` → `field-work-resistance.ts#assertSprayScouting` gate and `crop-operations.ts#scoutingEfficacyFactor` is a genuine decision/settlement chain: buying the visit can unblock a spray and improve settled efficacy versus a run without it. **[source-verified]**
- `buy_sensor` and `subscribe` reduce noise multipliers (`src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`, `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`) that feed `scoutingObservation`'s noise and advice fidelity, so they can indirectly change scouting values. **[source-verified]**

## What is broken / missing

- `run_strip_trial` cannot change a lot/variety decision because no consumer reads the estimate (05-trial-output.md). **[source-verified]**
- `buy_sensor`/`subscribe` are blocked at the native schema boundary in a provider-driven A/B (03-purchase-exposures.md), so the only purchase reliably driveable through the public surface is `scout_field_visit`. **[source-verified]**
- No A/B was executed, so no observed decision delta is claimed. **[environment-verified]**

## Fix

Restore full purchase callability (schema fix) and add a trial-to-decision consumer; then a `--seed 1` A/B can be run with all four tools.
