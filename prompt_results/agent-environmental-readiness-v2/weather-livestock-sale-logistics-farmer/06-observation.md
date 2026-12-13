# Stage 6 - Observation

Do pickup risk and discount signals surface in time to change the sale
decision?

## What works

- `get_herd_status` publishes `processorPickupRisk` (low/medium/high) for the
  next pickup with the same severity bands as the pickup outcome
  (`foundation.ts:310-350`).
- The farm observation publishes scheduled-item and herd fields including
  `processorPickupRisk` (`observe.ts:1295`), and the sale response reports the
  booked pickup day and id.
- The lifecycle verb guide tells the agent that pickup is a scheduled
  receivable item (`lifecycle-verbs.ts:83-95`).

## What is broken or missing

1. **The risk band is truth-based, not forecast-based.** It reads
   `weatherForStateRead` on the future due day (`foundation.ts:327-350`), so it
   does not match the forecast the agent can act on. Severity: Low.
2. **No notice precedes a miss.** The only pickup notice is
   `PROCESSOR_PICKUP_MISSED` after the Night settlement
   (`livestock.ts:708-718`); there is no pre-pickup warning with the expected
   penalty and an enabling tool.
3. **No discount signal in observation.** The graded penalty, the remaining
   receivable, and the cumulative penalty budget are not surfaced anywhere
   before or after the sale.
4. **The risk band is not tied to the sale decision.** Because there is no
   reschedule action, seeing the band cannot change the outcome (stage 3).

## Fixes

- Compute the band from `forecastWeather` with `forecastBasis` and confidence.
- Add a pre-pickup alert (one day ahead) with expected penalty range and an
  enabling tool.
- Publish the receivable's original amount, current amount and cumulative
  penalty in status and notices.
