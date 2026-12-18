# Stage 6 - Observation

## What works (source-verified)

- `get_herd_status` publishes `processorPickupRisk` (`low|medium|high`) and
  `processorPickupDue` (`id`, `dueDay`, `dueYearIndex`) for the next booked
  pickup per herd (`src/farmbench/tools/registry/foundation.ts#herdStatus`,
  ~lines 348-371, 697-706).
- A miss raises `PROCESSOR_PICKUP_MISSED` with the reason and the penalty
  percentage; `noticeEnablingTool` maps it to `sell_product`
  (`src/farmbench/engine/observe-alerts.ts`, ~line 4474).
- Scheduled pickups appear in the observation deadlines with amount and
  days-until (`observe-alerts.ts#scheduledDeadline`, ~lines 546-572).
- The forecast tool gives the agent a weather outlook with confidence bands
  (`get_weather_forecast`, `src/farmbench/tools/registry/observe.ts`, ~lines
  497-620).

## Gaps for an agent

- **The risk band peeks at exact future weather** - `weatherForStateRead` for
  the due day at any horizon, not a horizon-limited forecast - while the
  forecast tool omits the climate regime and heat-dome uplift the pickup
  settles against (SL-03, Medium, partially resolved).
- `HerdObservation.processorPickupRisk` is declared but never populated
  (`src/farmbench/engine/observe.ts`, ~line 1448); there is no pickup alert and
  the `get_herd_status` description does not mention the fields (SL-12,
  Medium).
- No miss probability or expected penalty is shown, only a band (SL-08,
  Medium); `processorPickupDue` omits the amount at risk.
- Herd pickup history (`pickupMisses`) is always `null` because nothing writes
  it (SL-09, Medium).
- On day 365 the forecast list is empty (SL-17, Low).

## Fix

Resolve the band through `forecastWeatherWithConfidence` with the same climate
context as settlement (clamped to the 7-day horizon, else `unknown`), publish
the p10/p50/p90 rain/heat, the miss probability and the expected penalty, feed
the same values into the main observation, and add a pickup-due alert with the
enabling tool.
