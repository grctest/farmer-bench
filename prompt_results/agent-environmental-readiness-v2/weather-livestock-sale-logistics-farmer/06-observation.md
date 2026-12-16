# Stage 6 - Observation

## What works (source-verified)

- The herd status publishes pickup risk and due day, the sale tool returns the scheduled item id and terms, and a miss raises a notice with the reason and the penalty.
- Deadlines include the scheduled pickup through the persisted named-deadline projection.
- The forecast tool gives the same weather the risk band is about.

## Gaps for an agent

- **Pickup risk peeks at exact future weather.** `foundation.ts` computes the band with `weatherForStateRead(...)` for the *future due day* - the deterministic truth for that day - instead of `forecastWeather` with horizon-limited noise. The agent therefore gets an oracle-quality band while the forecast tool is noisy (High - the prompt's caveat says actual future weather rather than forecast).
- No probability or expected penalty is shown, only a band (Low).

## Fix

Resolve the risk band through `forecastWeatherWithConfidence(seed, dueDay, horizon, today)` (clamped to the 7-day horizon) and publish the p10/p50/p90 rain and heat, or omit the band when the due day is beyond the horizon.
