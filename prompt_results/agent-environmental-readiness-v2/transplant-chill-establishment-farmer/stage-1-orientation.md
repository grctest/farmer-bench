# Stage 1 — Orientation

**Verdict: Partial — batch counts are published, but the per-batch readiness dates and night temperature are not.**

## Design intent

`lat.md/crops.md#Tillage strategy and field plans` says nurseries raise transplants into bounded, dated batches and the tools expose the cycle. `lat.md/crops.md#Planting timing and weather losses` promises cold checks; `lat.md/weather.md#Daily weather` supplies night temperature.

## What works

- [source-verified] `buildObservation` publishes a `transplantView` with `batchCount` and `readyBatches` (`observe-views.ts:3264-3276`) and attaches it to the observation (`observe.ts:2259,3128`).
- [source-verified] `plant_transplants` returns `profiles: TRANSPLANT_CROPS` (days-to-ready, window days, cost, bonus) on success (`tools/registry/crop-animal-expansion.ts:820-830`).
- [source-verified] `transplantAlerts` emits near-window/expiry alerts naming the batch and window (`transplants.ts:261-287`).

## What is broken or missing for the agent

- [source-verified] No read exposes `readyYearIndex/readyDay/readyThroughYearIndex/readyThroughDay` per batch, the night `tMinC`, or the computed `transplantWeatherFactor`; `transplantView` is only two counts (T-02).
- [source-verified] `plant_transplants` is a write tool; the agent cannot preview the chill factor before consuming the batch (T-02).

## How to fix

- Expand `transplantView` to a per-batch array with ready/through dates, the hand-off day's seeded `tMinC`, and `transplantWeatherFactor`, plus an `enablingTool: 'plant_transplants'` when ready (T-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Batch readout shows readiness/count but omits the weather factor (Medium). Open lens-level caveats: Medium Observation exposes only counts (see findings-and-fixes.md).
