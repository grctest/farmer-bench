# Stage 1 — Orientation

Question: does the agent see soil moisture, frozen state and trafficability?

## What works

- **source-verified** `get_field_status` reads each field's persisted `trafficable` flag,
  soil water/mm, temperature, and the projection in `src/farmbench/engine/observe-views.ts`
  (trafficable at line 2379 and 3328).
- **source-verified** `get_observation` publishes per-field trafficability in the field
  records (lat.md `compliance-trade#Perception schemas and observation`).
- **source-verified** `get_action_capacity` publishes the day's schedulable slots, and
  `assessWorkWindow` (via `manage_work_windows read` with an optional fieldId) publishes the
  spray/harvest/outdoor verdicts.

## Gaps

- The reason string (`frozen` vs `saturated`) is computed by
  `soilTrafficabilityReason` but is not obviously carried on the field status; the agent sees
  a boolean and must infer why.
- There is no "next trafficable day" projection, even though the weather is seeded and a
  forecast exists.

## Fix

- `src/farmbench/engine/observe-views.ts`: include `trafficabilityReason` and a
  forecast-derived `nextTrafficableDay` on the field row.
