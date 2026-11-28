# Stage 1 — Orientation

Question: does the agent see which machines are idle and their lay-up state?

## Design intent

`lat.md/machinery-labor.md` makes idle storage and lay-up state agent-visible.

## What works (source-verified)

- `get_machinery_status` reports `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex` and `sprayerLayUp`.
- `observe.ts#buildObservation` publishes laid-up state with an exposure alert pointing to `lay_up_machine` (`observe.ts:1942-1954`; `observe-alerts.ts:2227`).

## What is broken / missing for an AI agent

- No `coldExposureCount` / `remainingExposureNights` readout (F-04), so the agent cannot see when an exposed machine has stopped degrading, or that further exposure is free.

## How to fix

Publish exposure counters and a `winterExposureEligible` flag in machinery status.
