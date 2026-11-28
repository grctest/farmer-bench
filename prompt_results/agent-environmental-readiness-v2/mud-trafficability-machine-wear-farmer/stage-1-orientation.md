# Stage 1 — Orientation

Question: does the agent see soil moisture, frozen state and trafficability?

## Design intent

`lat.md/crops.md` and `lat.md/machinery-labor.md` make soil condition and wear state observable.

## What works (source-verified)

- `get_field_status` publishes soil moisture, `trafficable` and `soilTrafficabilityReason`-derived state; `get_machinery_status` publishes condition and fuel.
- `observe.ts:1947` publishes `mudWorkHours` with an enabling alert (`observe-alerts.ts:1120-1126`).

## What is broken / missing for an AI agent

- The published boolean can be stale relative to live soil (`scheduler/index.ts:827`, F-02), and the wet threshold in docs (~95%) disagrees with the two source constants (0.85/0.75, F-05).

## How to fix

Publish the live `soilTrafficabilityReason` alongside the cached boolean and align the documented thresholds.
