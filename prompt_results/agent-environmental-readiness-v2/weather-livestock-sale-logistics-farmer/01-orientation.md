# Stage 1 - Orientation

## What works (source-verified)

- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts`, ~lines
  497-620) publishes 1-7 day point forecasts with p10/p50/p90 bands, and a
  `weather_premium` subscription unlocks the detailed bands. `lat.md/weather.md`
  documents the forecast contract.
- Booked processor pickups are persisted as `state.scheduled` items with
  `kind: 'processing'`, due year/day, product and amount
  (`src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`).
  They appear in the observation deadlines with amount and days-until
  (`src/farmbench/engine/observe-alerts.ts#scheduledDeadline`), and
  `get_herd_status` publishes the next one per herd as `processorPickupDue`
  plus `processorPickupRisk`
  (`src/farmbench/tools/registry/foundation.ts#herdStatus`, ~lines 331-371,
  697-706).
- Channel terms and buyer standing are visible in the sales observation slice
  (`src/farmbench/engine/observe-views.ts`, ~lines 2016-2031:
  `processorStandingKey`, `processorPriceMultiplier`, `processorTermsMultiplier`,
  `processorDeliveryStanding`). There is no `get_buyer_standing` tool; the
  previous report's "get_buyer_standing-style" wording was inaccurate.
- Sale-ready animals are readable through `manage_livestock action:cohort`/
  `batch_status`
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts#cohortStatusLivestock`,
  which uses `src/farmbench/engine/livestock-health.ts#cohortStatus`) and via
  observation alerts (`src/farmbench/engine/observe-alerts.ts`, ~line 4164),
  plus `manage_livestock action:processor_queue`.

## Gaps for an agent

- The risk band is computed from exact future weather at any horizon, not the
  forecast, and the forecast tool omits the climate regime the settlement uses
  (SL-03, Medium).
- The band has no miss probability or expected penalty (SL-08, Medium), and the
  pickup risk is not in the main observation, only in `get_herd_status`
  (SL-12, Medium).
- On day 365 the forecast tool returns an empty list (SL-17, Low).
- There is no action to reschedule or cancel a booked pickup (SL-02, Medium).

## Verdict

**Exposed but incomplete**: schedule, amount and a coarse risk band are visible;
a horizon-honest, probability-bearing pickup outlook is not.
