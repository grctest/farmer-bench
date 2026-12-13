# Stage 1 - Orientation

Does the agent see pickup risk ahead - weather forecast, sale-ready animals,
processor pickup schedule and channel terms?

## What works

- The day's weather and 7-day forecast are state-derived
  (`weatherForStateRead`, `forecastWeather`,
  `lat.md/weather.md#Forecasts`), and the herd tick reads the same
  regime-aware day (`livestock.ts:400-406`).
- `get_herd_status` publishes `processorPickupRisk` (low/medium/high) for the
  next processing item of the herd's species, with the due day and the same
  severity bands as the pickup outcome (`foundation.ts:310-350`).
- Sale-ready status comes from `livestockMarketStatus`
  (`readyForMarket`, weight vs target, `livestock-health.ts:370-397`), and the
  sale tool publishes the resolved pickup day and scheduled id
  (`registry-livestock-sales.ts:1449-1467, 1650-1665`).
- Channel terms are readable through the marketing-channel tools
  (`lat.md/marketing-channels.md`), and the lifecycle verb guide explains that
  pickup is a scheduled receivable item, not a work order
  (`lifecycle-verbs.ts:36-46, 83-95`).

## What is broken or missing

1. **The risk band reads actual future weather, not the forecast.**
   `foundation.ts:327-350` resolves `weatherForStateRead` for the future due
   day - ground truth - instead of `forecastWeather` with its skill-limited
   error. The displayed band can be perfect while the agent's forecast-based
   plan is not, and it disagrees with the forecast the agent can query.
   Severity: Low.
2. **The risk band is one-sided.** It only projects the next scheduled pickup
   for the species; there is no view of the whole pickup queue, its dates, or
   the receivable amounts.
3. **No pre-emptive action is offered with the risk.** The status names the
   risk but there is no reschedule/cancel tool to act on it (stage 3).

## Fixes

- Compute the band from the same forecast surface the agent sees
  (`forecastWeather` at a clamped 0-7 day horizon) and mark it `forecastBasis`
  with confidence; keep the truth-based path for post-hoc verification.
- Publish the pickup queue (id, due day, amount, species, remaining penalty
  budget) in the herd or farm status.
- Add the reschedule action so the risk signal is actionable.
